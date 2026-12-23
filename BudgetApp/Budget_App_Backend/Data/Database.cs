using Dapper;
using Microsoft.Data.Sqlite;

namespace BudgetApp.Data;

/// <summary>
/// Knows where the SQLite file lives and creates the tables on first launch.
/// </summary>
public static class Database
{
    // Windows: C:\Users\<name>\AppData\Local\BudgetTracker
    // Each Windows user gets their own folder, so data never travels with the app.
    public static string DataFolder { get; } = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
        "BudgetTracker");

    public static string FilePath { get; } = Path.Combine(DataFolder, "budget.db");

    public static string ConnectionString { get; } =
        new SqliteConnectionStringBuilder { DataSource = FilePath }.ToString();

    public static void Initialize()
    {
        Directory.CreateDirectory(DataFolder);

        using var connection = new SqliteConnection(ConnectionString);
        connection.Open();
        connection.Execute(Schema);
    }

    // IF NOT EXISTS makes this safe to run on every launch.
    // Money is REAL so that whole and decimal amounts read back as the same type.
    // Dates stay as TEXT (yyyy-MM-dd), matching the string properties in the models.
    private const string Schema = """
        CREATE TABLE IF NOT EXISTS incomes (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            amount      REAL    NOT NULL,
            frequency   TEXT    NOT NULL,
            category_id INTEGER NOT NULL,
            source      TEXT,
            date        TEXT
        );

        CREATE TABLE IF NOT EXISTS expenses (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            amount      REAL    NOT NULL,
            frequency   TEXT    NOT NULL,
            category_id INTEGER NOT NULL,
            description TEXT,
            date        TEXT,
            trend       TEXT
        );

        CREATE TABLE IF NOT EXISTS savings (
            id             INTEGER PRIMARY KEY AUTOINCREMENT,
            amount         REAL    NOT NULL,
            frequency      TEXT    NOT NULL,
            category_id    INTEGER NOT NULL,
            goal_name      TEXT,
            target_amount  REAL    NOT NULL DEFAULT 0,
            current_amount REAL    NOT NULL DEFAULT 0,
            deadline       TEXT,
            priority       TEXT
        );
        """;
}
