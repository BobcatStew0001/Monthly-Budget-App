namespace BudgetApp.Budget_App_Backend.Models;

/// <summary>One expense in one month: either a recurring bill or a one-time expense.</summary>
public class Bill
{
    public int Id { get; set; }
    // The plan entry this came from, or null for a one-time expense.
    public int? ExpenseId { get; set; }
    public string Month { get; set; } = "";
    public int Slot { get; set; }
    public string Name { get; set; } = "";
    public int CategoryId { get; set; }
    public string? DueDate { get; set; }
    public decimal Planned { get; set; }
    // null until something has been spent on it.
    public decimal? Actual { get; set; }
    public bool Paid { get; set; }

    public bool IsOneTime => ExpenseId == null;

    // A part-paid bill, like groceries halfway through the month, only needs the rest.
    public decimal StillToPay => Paid ? 0 : Math.Max(Planned - (Actual ?? 0), 0);
}

public class OneTimeExpenseRequest
{
    public string Name { get; set; } = "";
    public int CategoryId { get; set; }
    public decimal Amount { get; set; }
    public string Date { get; set; } = "";
}

public class BillAmountRequest
{
    public decimal? Actual { get; set; }
}

public class BillPaidRequest
{
    public bool Paid { get; set; }
}
