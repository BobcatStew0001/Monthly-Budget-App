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
        AddUserIdColumns(connection);
    }

    // Databases created before logins existed have no user_id column.
    // SQLite has no "ADD COLUMN IF NOT EXISTS", so check each table first.
    private static void AddUserIdColumns(SqliteConnection connection)
    {
        foreach (string table in new[] { "incomes", "expenses", "savings" })
        {
            bool hasUserId = connection
                .Query<string>($"SELECT name FROM pragma_table_info('{table}')")
                .Contains("user_id");

            if (!hasUserId)
            {
                connection.Execute($"ALTER TABLE {table} ADD COLUMN user_id INTEGER REFERENCES users(id)");
            }
        }
    }

    // IF NOT EXISTS makes this safe to run on every launch.
    // Money is REAL so that whole and decimal amounts read back as the same type.
    // Dates stay as TEXT (yyyy-MM-dd), matching the string properties in the models.
    // Usernames ignore case (COLLATE NOCASE), so "Zach" and "zach" are the same account.
    // Only a salted hash of the password is stored, never the password itself.
    private const string Schema = """
        CREATE TABLE IF NOT EXISTS users (
            id            INTEGER PRIMARY KEY AUTOINCREMENT,
            username      TEXT    NOT NULL UNIQUE COLLATE NOCASE,
            password_hash TEXT    NOT NULL,
            created_at    TEXT    NOT NULL
        );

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
