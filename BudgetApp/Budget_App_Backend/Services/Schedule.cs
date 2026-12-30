using System.Globalization;
using BudgetApp.Budget_App_Backend.Models;

namespace BudgetApp.Services;

/// <summary>
/// Works out when repeating things happen: which days a bill is due, or a paycheck arrives, in a month.
/// </summary>
public static class Schedule
{
    public static readonly string[] Frequencies = ["Weekly", "BiWeekly", "Monthly", "Yearly"];

    // One entry per time the bill is due this month. null = due this month, but no day was given.
    public static List<DateOnly?> BillDates(Expense bill, BudgetMonth month)
    {
        DateOnly? firstDue = ParseDate(bill.Date);

        switch (bill.Frequency)
        {
            case "Weekly" or "BiWeekly" when firstDue is { } start:
                // Not before the first due date, so a new weekly bill doesn't add weeks already gone.
                return EveryFewDays(start, bill.Frequency, month)
                    .Where(date => date >= start).Select(date => (DateOnly?)date).ToList();

            case "Yearly" or "Annually":
                int dueMonth = bill.DueMonth ?? firstDue?.Month ?? month.Month;
                int? yearlyDay = bill.DueDay ?? (bill.DueMonth == null ? firstDue?.Day : null);
                return dueMonth != month.Month ? [] : [yearlyDay is { } d ? month.Day(d) : null];

            default:
                return [bill.DueDay is { } day ? month.Day(day) : null];
        }
    }

    // The date on an income source is any one payday. The rest are counted from it in both directions.
    public static List<DateOnly> Paydays(Income source, BudgetMonth month)
    {
        if (ParseDate(source.Date) is not { } payday) return [];

        return source.Frequency switch
        {
            "Weekly" or "BiWeekly" => EveryFewDays(payday, source.Frequency, month),
            "Yearly" or "Annually" => payday.Month == month.Month ? [month.Day(payday.Day)] : [],
            _ => [month.Day(payday.Day)]
        };
    }

    // Three-payday months count three paychecks, not an average.
    public static decimal ExpectedIncome(Income source, BudgetMonth month) =>
        ParseDate(source.Date) == null ? source.Amount : source.Amount * Paydays(source, month).Count;

    // Savings have no set day, so weekly amounts are averaged over the year.
    public static decimal PlannedSaving(Saving goal) => Math.Round(goal.Amount * goal.Frequency switch
    {
        "Weekly" => 52m / 12,
        "BiWeekly" => 26m / 12,
        "Yearly" or "Annually" => 1m / 12,
        _ => 1m
    }, 2);

    public static DateOnly? ParseDate(string? text) =>
        DateOnly.TryParseExact(text, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out DateOnly date)
            ? date
            : null;

    public static string FormatDate(DateOnly date) => date.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);

    private static List<DateOnly> EveryFewDays(DateOnly anchor, string frequency, BudgetMonth month)
    {
        int step = frequency == "Weekly" ? 7 : 14;

        // Days from the 1st to the next matching day. The extra "+ step) % step" keeps it
        // positive, because % in C# gives a negative answer for negative numbers.
        int offset = ((anchor.DayNumber - month.FirstDay.DayNumber) % step + step) % step;

        var dates = new List<DateOnly>();
        for (DateOnly date = month.FirstDay.AddDays(offset); date <= month.LastDay; date = date.AddDays(step))
        {
            dates.Add(date);
        }
        return dates;
    }
}
