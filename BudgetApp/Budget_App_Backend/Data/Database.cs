using System.Globalization;
using Dapper;
using Microsoft.Data.Sqlite;

namespace BudgetApp.Data;

/// <summary>
/// Knows where the SQLite file lives, creates the tables on first launch,
/// and upgrades databases made by earlier versions of the app.
/// </summary>
public static class Database
{
    // Stored inside the file itself (PRAGMA user_version), so the app can tell
    // which upgrades a database still needs. Databases made before this was added say 0.
    public const int CurrentVersion = 2;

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

        int version = connection.ExecuteScalar<int>("PRAGMA user_version");
        if (version > CurrentVersion)
        {
            throw new InvalidOperationException(
                "This budget file was saved by a newer version of Budget Tracker. Update the app to open it.");
        }

        bool hasExistingData = connection.ExecuteScalar<int>(
            "SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name='expenses'") > 0;

        if (hasExistingData && version < CurrentVersion)
        {
            SaveCopyBeforeUpgrade(connection);
        }

        // All or nothing: if any step fails, the file is left exactly as it was.
        using var transaction = connection.BeginTransaction();
        connection.Execute(Schema, transaction: transaction);

        foreach (string table in new[] { "incomes", "expenses", "savings" })
        {
            AddColumn(connection, transaction, table, "user_id", "INTEGER REFERENCES users(id)");
            AddColumn(connection, transaction, table, "archived", "INTEGER NOT NULL DEFAULT 0");
            AddColumn(connection, transaction, table, "start_month", "TEXT");
        }
        AddColumn(connection, transaction, "expenses", "due_day", "INTEGER");
        AddColumn(connection, transaction, "expenses", "due_month", "INTEGER");
        AddColumn(connection, transaction, "users", "recovery_hash", "TEXT");

        SetStartMonths(connection, transaction);

        connection.Execute(MonthlySchema, transaction: transaction);
        connection.Execute($"PRAGMA user_version = {CurrentVersion}", transaction: transaction);
        transaction.Commit();
    }

    private static void SaveCopyBeforeUpgrade(SqliteConnection connection)
    {
        string copyPath = Path.Combine(DataFolder, $"budget-before-v{CurrentVersion}.db");
        if (File.Exists(copyPath)) return;

        // Pooling off so the file isn't kept open after the copy is made.
        using var copy = new SqliteConnection(
            new SqliteConnectionStringBuilder { DataSource = copyPath, Pooling = false }.ToString());
        copy.Open();
        connection.BackupDatabase(copy);
    }

    // SQLite has no "ADD COLUMN IF NOT EXISTS", so check each table first.
    private static void AddColumn(
        SqliteConnection connection, SqliteTransaction transaction, string table, string column, string definition)
    {
        bool exists = connection
            .Query<string>($"SELECT name FROM pragma_table_info('{table}')", transaction: transaction)
            .Contains(column);

        if (!exists)
        {
            connection.Execute($"ALTER TABLE {table} ADD COLUMN {column} {definition}", transaction: transaction);
        }
    }

    // Entries made before months existed start in the month they were dated,
    // or this month if they have no usable date.
    private static void SetStartMonths(SqliteConnection connection, SqliteTransaction transaction)
    {
        string thisMonth = DateTime.Today.ToString("yyyy-MM", CultureInfo.InvariantCulture);

        foreach (string table in new[] { "incomes", "expenses" })
        {
            connection.Execute(
                $"""
                 UPDATE {table}
                 SET start_month = CASE
                     WHEN date GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-*' AND substr(date, 1, 7) < @thisMonth
                     THEN substr(date, 1, 7) ELSE @thisMonth END
                 WHERE start_month IS NULL
                 """, new { thisMonth }, transaction);
        }
        connection.Execute("UPDATE savings SET start_month = @thisMonth WHERE start_month IS NULL",
            new { thisMonth }, transaction);
    }

    // IF NOT EXISTS makes this safe to run on every launch.
    // Money is REAL so that whole and decimal amounts read back as the same type.
    // Dates stay as TEXT (yyyy-MM-dd), matching the string properties in the models.
    // Usernames ignore case (COLLATE NOCASE), so "Zach" and "zach" are the same account.
    // Only a salted hash of the password is stored, never the password itself.
    //
    // incomes, expenses and savings hold the PLAN: what someone expects every month.
    // What really happened lives in the MonthlySchema tables below.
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

    // bills:         one row per bill per month. expense_id is empty for one-time expenses.
    // paychecks:     one row per payment received. income_id is empty for one-time income.
    // deposits:      one row per deposit. A withdrawal is a negative amount.
    // month_targets: each month's own copy of the expected income and planned savings.
    // months:        which months have been filled in from the plan.
    // carryovers:    the answer to "start this month with last month's leftover?"
    private const string MonthlySchema = """
        CREATE TABLE IF NOT EXISTS bills (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id     INTEGER NOT NULL REFERENCES users(id),
            expense_id  INTEGER REFERENCES expenses(id),
            month       TEXT    NOT NULL,
            slot        INTEGER NOT NULL DEFAULT 0,
            name        TEXT    NOT NULL,
            category_id INTEGER NOT NULL,
            due_date    TEXT,
            planned     REAL    NOT NULL,
            actual      REAL,
            paid        INTEGER NOT NULL DEFAULT 0,
            skipped     INTEGER NOT NULL DEFAULT 0,
            UNIQUE (expense_id, month, slot)
        );
        CREATE INDEX IF NOT EXISTS ix_bills_user_month ON bills (user_id, month);

        CREATE TABLE IF NOT EXISTS paychecks (
            id        INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id   INTEGER NOT NULL REFERENCES users(id),
            income_id INTEGER REFERENCES incomes(id),
            source    TEXT    NOT NULL,
            amount    REAL    NOT NULL,
            date      TEXT    NOT NULL
        );
        CREATE INDEX IF NOT EXISTS ix_paychecks_user_date ON paychecks (user_id, date);

        CREATE TABLE IF NOT EXISTS deposits (
            id        INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id   INTEGER NOT NULL REFERENCES users(id),
            saving_id INTEGER NOT NULL REFERENCES savings(id),
            amount    REAL    NOT NULL,
            date      TEXT    NOT NULL
        );
        CREATE INDEX IF NOT EXISTS ix_deposits_user_date ON deposits (user_id, date);

        CREATE TABLE IF NOT EXISTS month_targets (
            user_id   INTEGER NOT NULL REFERENCES users(id),
            month     TEXT    NOT NULL,
            kind      TEXT    NOT NULL,
            source_id INTEGER NOT NULL,
            planned   REAL    NOT NULL,
            PRIMARY KEY (user_id, month, kind, source_id)
        );

        CREATE TABLE IF NOT EXISTS months (
            user_id INTEGER NOT NULL REFERENCES users(id),
            month   TEXT    NOT NULL,
            PRIMARY KEY (user_id, month)
        );

        CREATE TABLE IF NOT EXISTS carryovers (
            user_id INTEGER NOT NULL REFERENCES users(id),
            month   TEXT    NOT NULL,
            amount  REAL    NOT NULL,
            PRIMARY KEY (user_id, month)
        );
        """;
}
