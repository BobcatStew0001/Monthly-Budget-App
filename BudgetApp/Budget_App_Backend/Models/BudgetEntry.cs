
namespace BudgetApp.Budget_App_Backend.Models;

public abstract class BudgetEntry
{
    public decimal Amount { get; set; }
    public string Frequency { get; set; }
    public int ID { get; set; }
    public int CategoryId { get; set;}

    // Archived = removed from the plan, but kept because past months still point to it.
    public bool Archived { get; set; }
    // The first month this entry belongs to, like "2026-12".
    public string? StartMonth { get; set; }

    public BudgetEntry()
    {
        
    }

    public BudgetEntry(decimal amount, string frequency)
    {
        Amount = amount;
        Frequency = frequency;
        
        
        
    }
}