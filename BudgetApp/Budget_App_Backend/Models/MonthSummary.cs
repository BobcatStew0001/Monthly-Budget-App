namespace BudgetApp.Budget_App_Backend.Models;

/// <summary>Everything the Overview page shows for one month.</summary>
public class MonthSummary
{
    public string Month { get; set; } = "";

    public decimal IncomePlanned { get; set; }
    public decimal IncomeActual { get; set; }
    public decimal ExpensesPlanned { get; set; }
    public decimal ExpensesActual { get; set; }
    public decimal SavingsPlanned { get; set; }
    public decimal SavingsActual { get; set; }

    // Unpaid bills, and savings that were planned but not put in yet.
    public decimal StillToPay { get; set; }
    public decimal StillToSave { get; set; }

    // Leftover money the user chose to bring in from last month. null = not answered yet.
    public decimal? Carryover { get; set; }
    // What last month really ended with. null when there is nothing to ask about.
    public decimal? PreviousLeftover { get; set; }

    public decimal MoneyLeft => IncomeActual + (Carryover ?? 0) - ExpensesActual - SavingsActual;
    public decimal SafeToSpend => MoneyLeft - StillToPay - StillToSave;
}

/// <summary>One month of the charts.</summary>
public class MonthHistory
{
    public string Month { get; set; } = "";
    public decimal Paychecks { get; set; }
    public decimal OneTimeIncome { get; set; }
    public decimal ExpectedIncome { get; set; }
    public decimal Expenses { get; set; }
    public decimal Savings { get; set; }
    public Dictionary<int, decimal> ExpensesByCategory { get; set; } = [];
}

/// <summary>One payday and the bills due before the next one.</summary>
public class PayPeriod
{
    public string Payday { get; set; } = "";
    // The day before the next payday, or null if the next payday isn't known.
    public string? EndDate { get; set; }
    // False when the paycheck is only expected.
    public bool Received { get; set; }
    public decimal Amount { get; set; }
    public List<Bill> Bills { get; set; } = [];
    public decimal BillsTotal => Bills.Sum(bill => bill.Paid ? bill.Actual ?? 0 : Math.Max(bill.Planned, bill.Actual ?? 0));
    public decimal Left => Amount - BillsTotal;
}

public class PaycheckPlan
{
    public List<PayPeriod> Periods { get; set; } = [];
    // Due before the first payday the app knows about.
    public List<Bill> BeforeFirstPayday { get; set; } = [];
    public int BillsWithoutDueDate { get; set; }
}
