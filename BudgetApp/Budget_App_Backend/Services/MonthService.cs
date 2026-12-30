using System.Data;
using BudgetApp.Budget_App_Backend.Models;
using Dapper;

namespace BudgetApp.Services;

/// <summary>
/// Copies the monthly plan into each month.
/// Past months are filled in once and never touched again, so editing the plan can't rewrite history.
/// The current month and later ones follow the plan, except for bills already marked paid.
/// </summary>
public class MonthService
{
    private readonly IDbConnection _connection;

    public MonthService(IDbConnection connection)
    {
        _connection = connection;
    }

    /// <summary>Makes sure a month is filled in. Call this before reading its bills or targets.</summary>
    public void Prepare(int userId, BudgetMonth month)
    {
        InTransaction(transaction =>
        {
            CatchUp(userId, transaction);
            if (month > BudgetMonth.Current) FillMonth(userId, month, transaction);
        });
    }

    /// <summary>
    /// Runs a change to the plan, then updates the current and later months to match.
    /// Months that already passed are filled in from the OLD plan first.
    /// </summary>
    public T ChangePlan<T>(int userId, Func<IDbTransaction, T> change)
    {
        T result = default!;
        InTransaction(transaction =>
        {
            CatchUp(userId, transaction);
            result = change(transaction);

            string current = BudgetMonth.Current.ToString();
            var monthsToUpdate = _connection.Query<string>(
                "SELECT DISTINCT month FROM bills WHERE user_id=@userId AND month > @current " +
                "UNION SELECT DISTINCT month FROM month_targets WHERE user_id=@userId AND month > @current",
                new { userId, current }, transaction).Append(current).ToList();

            foreach (string text in monthsToUpdate)
            {
                if (BudgetMonth.TryParse(text, out BudgetMonth month)) FillMonth(userId, month, transaction);
            }
        });
        return result;
    }

    // Fills every month from the start of the plan up to now that hasn't been filled yet.
    // Without this, skipping February and then editing the plan in March would change February.
    private void CatchUp(int userId, IDbTransaction transaction)
    {
        BudgetMonth current = BudgetMonth.Current;

        string? firstText = _connection.ExecuteScalar<string?>(
            """
            SELECT MIN(start_month) FROM (
                SELECT start_month FROM incomes  WHERE user_id=@userId
                UNION ALL SELECT start_month FROM expenses WHERE user_id=@userId
                UNION ALL SELECT start_month FROM savings  WHERE user_id=@userId)
            """, new { userId }, transaction);

        BudgetMonth month = BudgetMonth.TryParse(firstText, out BudgetMonth first) && first < current ? first : current;

        // An old mistyped date shouldn't create decades of bills.
        BudgetMonth earliest = current.AddMonths(-24);
        if (month < earliest) month = earliest;

        var filled = _connection.Query<string>(
            "SELECT month FROM months WHERE user_id=@userId", new { userId }, transaction).ToHashSet();

        for (; month <= current; month = month.AddMonths(1))
        {
            if (month < current && filled.Contains(month.ToString())) continue;

            FillMonth(userId, month, transaction);
            _connection.Execute("INSERT OR IGNORE INTO months (user_id, month) VALUES (@userId, @month)",
                new { userId, month = month.ToString() }, transaction);
        }
    }

    private void FillMonth(int userId, BudgetMonth month, IDbTransaction transaction)
    {
        FillBills(userId, month, transaction);

        var incomes = _connection.Query<Income>(
            "SELECT * FROM incomes WHERE user_id=@userId AND archived=0 AND start_month<=@month",
            new { userId, month = month.ToString() }, transaction);
        FillTargets(userId, month, "income",
            incomes.ToDictionary(i => i.ID, i => Schedule.ExpectedIncome(i, month)), transaction);

        var savings = _connection.Query<Saving>(
            "SELECT * FROM savings WHERE user_id=@userId AND archived=0 AND start_month<=@month",
            new { userId, month = month.ToString() }, transaction);
        FillTargets(userId, month, "saving",
            savings.ToDictionary(s => s.ID, Schedule.PlannedSaving), transaction);
    }

    private void FillBills(int userId, BudgetMonth month, IDbTransaction transaction)
    {
        string monthText = month.ToString();

        var plan = _connection.Query<Expense>(
            "SELECT * FROM expenses WHERE user_id=@userId AND archived=0 AND start_month<=@monthText",
            new { userId, monthText }, transaction);

        // Every (bill, slot) the plan wants this month. Weekly bills get slots 0, 1, 2, 3...
        var wanted = new HashSet<(int ExpenseId, int Slot)>();

        foreach (Expense expense in plan)
        {
            List<DateOnly?> dates = Schedule.BillDates(expense, month);
            for (int slot = 0; slot < dates.Count; slot++)
            {
                wanted.Add((expense.ID, slot));

                // New bill: add it. Already there and unpaid: update it. Paid or removed by the user: leave it alone.
                _connection.Execute(
                    """
                    INSERT INTO bills (user_id, expense_id, month, slot, name, category_id, due_date, planned)
                    VALUES (@userId, @ExpenseId, @monthText, @slot, @Name, @CategoryId, @DueDate, @Amount)
                    ON CONFLICT (expense_id, month, slot) DO UPDATE
                    SET name=excluded.name, category_id=excluded.category_id,
                        due_date=excluded.due_date, planned=excluded.planned
                    WHERE bills.paid=0 AND bills.skipped=0
                    """,
                    new
                    {
                        userId, monthText, slot,
                        ExpenseId = expense.ID,
                        Name = string.IsNullOrWhiteSpace(expense.Description) ? $"Expense #{expense.ID}" : expense.Description,
                        expense.CategoryId,
                        DueDate = dates[slot] is { } date ? Schedule.FormatDate(date) : null,
                        expense.Amount
                    }, transaction);
            }
        }

        // Bills no longer in the plan go away, unless money was already spent on them.
        var untouched = _connection.Query<Bill>(
            "SELECT * FROM bills WHERE user_id=@userId AND month=@monthText " +
            "AND expense_id IS NOT NULL AND paid=0 AND actual IS NULL",
            new { userId, monthText }, transaction);

        foreach (Bill bill in untouched.Where(b => !wanted.Contains((b.ExpenseId!.Value, b.Slot))))
        {
            _connection.Execute("DELETE FROM bills WHERE id=@Id", new { bill.Id }, transaction);
        }
    }

    private void FillTargets(
        int userId, BudgetMonth month, string kind, Dictionary<int, decimal> planned, IDbTransaction transaction)
    {
        string monthText = month.ToString();
        _connection.Execute("DELETE FROM month_targets WHERE user_id=@userId AND month=@monthText AND kind=@kind",
            new { userId, monthText, kind }, transaction);

        foreach ((int sourceId, decimal amount) in planned)
        {
            _connection.Execute(
                "INSERT INTO month_targets (user_id, month, kind, source_id, planned) " +
                "VALUES (@userId, @monthText, @kind, @sourceId, @amount)",
                new { userId, monthText, kind, sourceId, amount }, transaction);
        }
    }

    // Everything inside succeeds together or not at all.
    private void InTransaction(Action<IDbTransaction> work)
    {
        bool openedHere = _connection.State != ConnectionState.Open;
        if (openedHere) _connection.Open();
        try
        {
            using IDbTransaction transaction = _connection.BeginTransaction();
            work(transaction);
            transaction.Commit();
        }
        finally
        {
            if (openedHere) _connection.Close();
        }
    }
}
