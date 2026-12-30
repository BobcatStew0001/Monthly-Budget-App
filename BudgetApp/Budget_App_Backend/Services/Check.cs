using BudgetApp.Budget_App_Backend.Models;

namespace BudgetApp.Services;

/// <summary>
/// Checks what the forms send before it reaches the database.
/// Each method returns a message to show the user, or null when everything is fine.
/// </summary>
public static class Check
{
    private const decimal MaxAmount = 100_000_000;

    public static string? Expense(Expense e) =>
        Name(e.Description, "Give the bill a name.")
        ?? Amount(e.Amount)
        ?? Frequency(e.Frequency)
        ?? (e.DueDay is < 1 or > 31 ? "The due day must be from 1 to 31." : null)
        ?? (e.DueMonth is < 1 or > 12 ? "Pick the month this bill is due." : null)
        ?? (e.Frequency == "Yearly" && e.DueMonth == null ? "Pick the month this bill is due." : null)
        ?? (IsWeekly(e.Frequency) ? Date(e.Date, "Pick the first due date.") : null);

    public static string? Income(Income i) =>
        Name(i.Source, "Give the income source a name.")
        ?? Amount(i.Amount)
        ?? Frequency(i.Frequency)
        // Without a payday there's no way to tell whether a month has two paychecks or three.
        ?? (IsWeekly(i.Frequency) || !string.IsNullOrEmpty(i.Date) ? Date(i.Date, "Pick any recent or upcoming payday.") : null);

    public static string? Saving(Saving s) =>
        Name(s.GoalName, "Give the goal a name.")
        ?? Amount(s.Amount) ?? Amount(s.TargetAmount) ?? Amount(s.CurrentAmount)
        ?? Frequency(s.Frequency)
        ?? (string.IsNullOrEmpty(s.Deadline) ? null : Date(s.Deadline, "Pick a valid deadline."));

    public static string? OneTimeExpense(OneTimeExpenseRequest r) =>
        Name(r.Name, "Give the expense a name.") ?? AboveZero(r.Amount) ?? Date(r.Date, "Pick a date.");

    public static string? Paycheck(Paycheck p) =>
        Name(p.Source, "Say where the money came from.") ?? AboveZero(p.Amount) ?? Date(p.Date, "Pick the date you were paid.");

    public static string? Deposit(Deposit d) =>
        (d.Amount == 0 ? "Enter an amount above $0." : Amount(Math.Abs(d.Amount))) ?? Date(d.Date, "Pick a date.");

    public static string? Amount(decimal amount) =>
        amount is < 0 or > MaxAmount ? "Enter an amount from $0 to $100,000,000." : null;

    private static string? AboveZero(decimal amount) =>
        amount <= 0 ? "Enter an amount above $0." : Amount(amount);

    private static string? Name(string? name, string message) =>
        string.IsNullOrWhiteSpace(name) ? message : name.Trim().Length > 100 ? "Keep the name under 100 characters." : null;

    private static string? Frequency(string frequency) =>
        Schedule.Frequencies.Contains(frequency) ? null : "Pick how often this repeats.";

    private static string? Date(string? date, string message) =>
        Schedule.ParseDate(date) is { Year: >= 2000 and <= 2100 } ? null : message;

    private static bool IsWeekly(string frequency) => frequency is "Weekly" or "BiWeekly";
}
