using BudgetApp.Budget_App_Backend.Models;
using BudgetApp.Repositories;

namespace BudgetApp.Services;

/// <summary>The math behind the Overview page: totals, safe to spend, leftovers and pay periods.</summary>
public class BudgetSummaryService
{
    private readonly MonthService _months;
    private readonly IBudgetRepository _budget;
    private readonly IBillRepository _bills;
    private readonly IPaycheckRepository _paychecks;
    private readonly IIncomeRepository _incomes;

    public BudgetSummaryService(MonthService months, IBudgetRepository budget, IBillRepository bills,
        IPaycheckRepository paychecks, IIncomeRepository incomes)
    {
        _months = months;
        _budget = budget;
        _bills = bills;
        _paychecks = paychecks;
        _incomes = incomes;
    }

    public MonthSummary GetSummary(int userId, BudgetMonth month)
    {
        _months.Prepare(userId, month);

        MonthSummary summary = GetTotals(userId, month);
        summary.PreviousLeftover = GetPreviousLeftover(userId, month);
        return summary;
    }

    private MonthSummary GetTotals(int userId, BudgetMonth month)
    {
        List<Bill> bills = _bills.GetMonth(userId, month).ToList();
        Dictionary<int, decimal> savingTargets = _budget.GetTargets(userId, month, "saving");
        Dictionary<int, decimal> saved = _budget.SavedByGoal(userId, month);

        return new MonthSummary
        {
            Month = month.ToString(),
            IncomePlanned = _budget.GetTargets(userId, month, "income").Values.Sum(),
            IncomeActual = _paychecks.GetMonth(userId, month).Sum(p => p.Amount),
            ExpensesPlanned = bills.Where(b => !b.IsOneTime).Sum(b => b.Planned),
            ExpensesActual = bills.Sum(b => b.Actual ?? 0),
            SavingsPlanned = savingTargets.Values.Sum(),
            SavingsActual = saved.Values.Sum(),
            StillToPay = bills.Sum(b => b.StillToPay),
            // Goal by goal, so extra money in one goal doesn't hide that another is short.
            StillToSave = savingTargets.Sum(t => Math.Max(t.Value - saved.GetValueOrDefault(t.Key), 0)),
            Carryover = _budget.GetCarryover(userId, month)
        };
    }

    // Only asked once last month is really over, and only if something happened in it.
    private decimal? GetPreviousLeftover(int userId, BudgetMonth month)
    {
        if (month > BudgetMonth.Current) return null;

        MonthSummary previous = GetTotals(userId, month.AddMonths(-1));
        bool wasUsed = previous.IncomeActual != 0 || previous.ExpensesActual != 0 || previous.SavingsActual != 0;
        return wasUsed ? previous.MoneyLeft : null;
    }

    public List<MonthHistory> GetHistory(int userId, BudgetMonth lastMonth, int count)
    {
        _months.Prepare(userId, lastMonth);

        var history = new List<MonthHistory>();
        for (int i = count - 1; i >= 0; i--)
        {
            BudgetMonth month = lastMonth.AddMonths(-i);
            List<Paycheck> paychecks = _paychecks.GetMonth(userId, month).ToList();
            List<Bill> spent = _bills.GetMonth(userId, month).Where(b => b.Actual > 0).ToList();

            history.Add(new MonthHistory
            {
                Month = month.ToString(),
                Paychecks = paychecks.Where(p => !p.IsOneTime).Sum(p => p.Amount),
                OneTimeIncome = paychecks.Where(p => p.IsOneTime).Sum(p => p.Amount),
                ExpectedIncome = _budget.GetTargets(userId, month, "income").Values.Sum(),
                Expenses = spent.Sum(b => b.Actual!.Value),
                Savings = _budget.SavedByGoal(userId, month).Values.Sum(),
                ExpensesByCategory = spent.GroupBy(b => b.CategoryId)
                    .ToDictionary(group => group.Key, group => group.Sum(b => b.Actual!.Value))
            });
        }
        return history;
    }

    /// <summary>
    /// Splits a month by payday. Each paycheck covers the bills due from that day until the day before the next one,
    /// so the last paycheck of a month also shows the bills due early the next month.
    /// </summary>
    public PaycheckPlan GetPaycheckPlan(int userId, BudgetMonth month)
    {
        BudgetMonth next = month.AddMonths(1);
        _months.Prepare(userId, month);
        _months.Prepare(userId, next);

        SortedDictionary<DateOnly, PayPeriod> paydays = FindPaydays(userId, month);

        List<Bill> thisMonth = _bills.GetMonth(userId, month).ToList();
        List<(DateOnly Due, Bill Bill)> dated = thisMonth.Concat(_bills.GetMonth(userId, next))
            .Where(b => b.DueDate != null)
            .Select(b => (Schedule.ParseDate(b.DueDate)!.Value, b))
            .OrderBy(b => b.Value).ToList();

        var plan = new PaycheckPlan { BillsWithoutDueDate = thisMonth.Count(b => b.DueDate == null && !b.IsOneTime) };
        List<DateOnly> days = paydays.Keys.ToList();

        for (int i = 0; i < days.Count; i++)
        {
            DateOnly start = days[i];
            // With no later payday to stop at, show a month's worth of bills.
            DateOnly? nextPayday = i + 1 < days.Count ? days[i + 1] : null;
            DateOnly end = nextPayday?.AddDays(-1) ?? start.AddMonths(1).AddDays(-1);

            bool startsThisMonth = BudgetMonth.From(start) == month;
            bool reachesThisMonth = start < month.FirstDay && end >= month.FirstDay;
            if (!startsThisMonth && !reachesThisMonth) continue;

            PayPeriod period = paydays[start];
            period.EndDate = nextPayday == null ? null : Schedule.FormatDate(end);
            period.Bills = dated.Where(b => b.Due >= start && b.Due <= end).Select(b => b.Bill).ToList();

            // Last month's paycheck is only worth showing if it still has bills to cover this month.
            if (startsThisMonth || period.Bills.Count > 0) plan.Periods.Add(period);
        }

        if (plan.Periods.Count > 0)
        {
            DateOnly firstShown = Schedule.ParseDate(plan.Periods[0].Payday)!.Value;
            plan.BeforeFirstPayday = dated
                .Where(b => b.Due < firstShown && b.Due >= month.FirstDay).Select(b => b.Bill).ToList();
        }
        return plan;
    }

    // Paychecks that arrived, plus the ones still expected.
    private SortedDictionary<DateOnly, PayPeriod> FindPaydays(int userId, BudgetMonth month)
    {
        var paydays = new SortedDictionary<DateOnly, PayPeriod>();
        BudgetMonth[] window = [month.AddMonths(-1), month, month.AddMonths(1)];

        List<Paycheck> received = window
            .SelectMany(m => _paychecks.GetMonth(userId, m)).Where(p => !p.IsOneTime).ToList();

        foreach (Paycheck paycheck in received)
        {
            Add(Schedule.ParseDate(paycheck.Date)!.Value, paycheck.Amount, received: true);
        }

        DateOnly today = DateOnly.FromDateTime(DateTime.Today);
        foreach (Income source in _incomes.GetAllIncome(userId))
        {
            foreach (DateOnly payday in window.SelectMany(m => Schedule.Paydays(source, m)))
            {
                // Paydays shift around holidays, so a paycheck within 3 days counts as this one.
                bool alreadyReceived = received.Any(p => p.IncomeId == source.ID &&
                    Math.Abs(Schedule.ParseDate(p.Date)!.Value.DayNumber - payday.DayNumber) <= 3);

                if (payday >= today && !alreadyReceived) Add(payday, source.Amount, received: false);
            }
        }
        return paydays;

        void Add(DateOnly date, decimal amount, bool received)
        {
            if (!paydays.TryGetValue(date, out PayPeriod? period))
            {
                period = new PayPeriod { Payday = Schedule.FormatDate(date), Received = true };
                paydays[date] = period;
            }
            period.Amount += amount;
            period.Received &= received;
        }
    }
}
