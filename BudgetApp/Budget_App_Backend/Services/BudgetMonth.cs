using System.Globalization;

namespace BudgetApp.Services;

/// <summary>
/// A calendar month, stored and sent as text like "2026-12".
/// Text in this shape sorts in date order, so SQL can compare months with &lt; and &gt;.
/// </summary>
public readonly record struct BudgetMonth(int Year, int Month) : IComparable<BudgetMonth>
{
    public static BudgetMonth Current => From(DateOnly.FromDateTime(DateTime.Today));

    public DateOnly FirstDay => new(Year, Month, 1);
    public DateOnly LastDay => new(Year, Month, DateTime.DaysInMonth(Year, Month));

    public static BudgetMonth From(DateOnly date) => new(date.Year, date.Month);

    public BudgetMonth AddMonths(int count) => From(FirstDay.AddMonths(count));

    public static bool TryParse(string? text, out BudgetMonth month)
    {
        bool ok = DateOnly.TryParseExact(text + "-01", "yyyy-MM-dd",
            CultureInfo.InvariantCulture, DateTimeStyles.None, out DateOnly date);

        // Anything outside this range is a typo, and would make the app fill in centuries of bills.
        ok = ok && date.Year is >= 2000 and <= 2100;
        month = ok ? From(date) : default;
        return ok;
    }

    // A day that doesn't exist this month becomes the last day: the 31st is due on February 28.
    public DateOnly Day(int day) => new(Year, Month, Math.Clamp(day, 1, LastDay.Day));

    public int CompareTo(BudgetMonth other) => FirstDay.CompareTo(other.FirstDay);
    public static bool operator <(BudgetMonth a, BudgetMonth b) => a.CompareTo(b) < 0;
    public static bool operator >(BudgetMonth a, BudgetMonth b) => a.CompareTo(b) > 0;
    public static bool operator <=(BudgetMonth a, BudgetMonth b) => a.CompareTo(b) <= 0;
    public static bool operator >=(BudgetMonth a, BudgetMonth b) => a.CompareTo(b) >= 0;

    public override string ToString() => FirstDay.ToString("yyyy-MM", CultureInfo.InvariantCulture);
}
