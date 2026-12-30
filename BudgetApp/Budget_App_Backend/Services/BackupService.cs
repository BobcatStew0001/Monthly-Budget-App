using System.Globalization;
using System.Text.Json;
using System.Text.RegularExpressions;
using BudgetApp.Data;
using Dapper;
using Microsoft.Data.Sqlite;

namespace BudgetApp.Services;

public class BackupSettings
{
    // null until the user picks a folder. Backups stay off until then.
    public string? Folder { get; set; }
    public DateTime? LastBackup { get; set; }
    // Why the last automatic backup failed, or null if it worked.
    public string? LastError { get; set; }
}

public record BackupFile(string Name, DateTime SavedAt, long SizeInBytes);

/// <summary>A problem worth showing to the user word for word.</summary>
public class BackupException(string message) : Exception(message);

/// <summary>
/// Saves dated copies of the whole database and restores them.
/// The settings live in their own file, because restoring an old database must not bring back old settings.
/// </summary>
public partial class BackupService
{
    private const int BackupsToKeep = 10;
    private static readonly TimeSpan TimeBetweenBackups = TimeSpan.FromDays(7);
    private static readonly string SettingsPath = Path.Combine(Database.DataFolder, "backup-settings.json");

    // Only one backup or restore at a time.
    private readonly Lock _lock = new();

    public static string SuggestedFolder => Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments), "Budget Tracker Backups");

    public BackupSettings GetSettings()
    {
        try
        {
            return File.Exists(SettingsPath)
                ? JsonSerializer.Deserialize<BackupSettings>(File.ReadAllText(SettingsPath)) ?? new BackupSettings()
                : new BackupSettings();
        }
        catch (Exception ex) when (ex is JsonException or IOException)
        {
            return new BackupSettings();
        }
    }

    public void SetFolder(string folder)
    {
        folder = folder.Trim();
        if (!Path.IsPathFullyQualified(folder))
            throw new BackupException("Enter the full folder path, like C:\\Users\\You\\Documents\\Budget Tracker Backups.");

        lock (_lock)
        {
            try
            {
                Directory.CreateDirectory(folder);
                // Creating a folder doesn't prove files can be saved in it, so try one.
                string test = Path.Combine(folder, $".budget-test-{Guid.NewGuid():N}");
                File.WriteAllText(test, "");
                File.Delete(test);
            }
            catch (Exception ex) when (IsFileProblem(ex))
            {
                throw new BackupException("The app can't save files in that folder. Pick a different one.");
            }

            BackupSettings settings = GetSettings();
            settings.Folder = folder;
            settings.LastError = null;
            SaveSettings(settings);
        }
    }

    public List<BackupFile> ListBackups()
    {
        string? folder = GetSettings().Folder;
        if (folder == null || !Directory.Exists(folder)) return [];

        return new DirectoryInfo(folder).GetFiles("budget-*.db")
            .Where(file => BackupName().IsMatch(file.Name))
            .OrderByDescending(file => file.LastWriteTime)
            .Select(file => new BackupFile(file.Name, file.LastWriteTime, file.Length))
            .ToList();
    }

    public BackupFile BackUpNow()
    {
        lock (_lock)
        {
            BackupSettings settings = GetSettings();
            string folder = RequireFolder(settings);

            string saved = SaveCopy(folder, "budget");
            DeleteOldBackups(folder);

            settings.LastBackup = DateTime.Now;
            settings.LastError = null;
            SaveSettings(settings);

            var file = new FileInfo(saved);
            return new BackupFile(file.Name, file.LastWriteTime, file.Length);
        }
    }

    /// <summary>Runs when the app opens. A failed backup must never stop the app from starting.</summary>
    public void BackUpIfDue()
    {
        BackupSettings settings = GetSettings();
        if (settings.Folder == null) return;
        if (settings.LastBackup is { } last && DateTime.Now - last < TimeBetweenBackups) return;

        try
        {
            BackUpNow();
        }
        catch (Exception ex)
        {
            settings.LastError = ex is BackupException
                ? ex.Message
                : "The automatic backup didn't work. Try backing up from Settings.";
            try { SaveSettings(settings); }
            catch (Exception saveError) when (IsFileProblem(saveError)) { /* nothing more to try */ }
        }
    }

    public void Restore(string fileName)
    {
        lock (_lock)
        {
            string folder = RequireFolder(GetSettings());

            // Only names from the list, so nobody can point this at another file on the computer.
            if (ListBackups().All(backup => backup.Name != fileName))
                throw new BackupException("That backup isn't in your backup folder anymore.");

            string backupPath = Path.Combine(folder, fileName);
            CheckBackup(backupPath);

            // In case the wrong backup was picked.
            SaveCopy(folder, "budget-before-restore");

            using (var backup = Open(backupPath, SqliteOpenMode.ReadOnly))
            using (var live = Open(Database.FilePath, SqliteOpenMode.ReadWrite))
            {
                backup.BackupDatabase(live);
            }

            // Open connections may still remember the old data.
            SqliteConnection.ClearAllPools();
            Database.Initialize(); // an old backup may need upgrading
        }
    }

    private static string RequireFolder(BackupSettings settings)
    {
        if (settings.Folder == null) throw new BackupException("Choose a backup folder first.");

        // Not created here on purpose: a missing folder usually means the USB drive isn't plugged in.
        if (!Directory.Exists(settings.Folder))
            throw new BackupException($"The backup folder isn't available: {settings.Folder}. If it's on a USB drive, plug it in and try again.");

        return settings.Folder;
    }

    private static string SaveCopy(string folder, string prefix)
    {
        // Copied under a temporary name first, so a half-finished copy never looks like a real backup.
        string temporary = Path.Combine(folder, $".{prefix}-{Guid.NewGuid():N}.tmp");
        try
        {
            using (var live = Open(Database.FilePath, SqliteOpenMode.ReadOnly))
            using (var copy = Open(temporary, SqliteOpenMode.ReadWriteCreate))
            {
                live.BackupDatabase(copy);
            }

            string stamp = DateTime.Now.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
            string path = Path.Combine(folder, $"{prefix}-{stamp}.db");
            if (File.Exists(path))
            {
                stamp = DateTime.Now.ToString("yyyy-MM-dd-HHmmss", CultureInfo.InvariantCulture);
                path = Path.Combine(folder, $"{prefix}-{stamp}.db");
            }
            File.Move(temporary, path, overwrite: true);
            return path;
        }
        catch (Exception ex) when (IsFileProblem(ex) || ex is SqliteException)
        {
            throw new BackupException("The backup couldn't be saved. Check that the folder still has room and isn't read-only.");
        }
        finally
        {
            try { File.Delete(temporary); }
            catch (Exception ex) when (IsFileProblem(ex)) { /* leftover temp file, harmless */ }
        }
    }

    private static void DeleteOldBackups(string folder)
    {
        // Only files this app named. The copies made before a restore are never deleted.
        var old = new DirectoryInfo(folder).GetFiles("budget-*.db")
            .Where(file => DatedBackupName().IsMatch(file.Name))
            .OrderByDescending(file => file.LastWriteTime)
            .Skip(BackupsToKeep);

        foreach (FileInfo file in old)
        {
            try { file.Delete(); }
            catch (Exception ex) when (IsFileProblem(ex)) { /* in use: try again next time */ }
        }
    }

    private static void CheckBackup(string path)
    {
        try
        {
            using var backup = Open(path, SqliteOpenMode.ReadOnly);
            bool healthy = backup.ExecuteScalar<string>("PRAGMA integrity_check") == "ok";
            bool isBudget = backup.ExecuteScalar<int>(
                "SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name IN ('users', 'expenses')") == 2;

            if (!healthy || !isBudget) throw new BackupException("That backup file is damaged, so nothing was changed.");

            if (backup.ExecuteScalar<int>("PRAGMA user_version") > Database.CurrentVersion)
                throw new BackupException("That backup was made by a newer version of Budget Tracker. Update the app first.");
        }
        catch (SqliteException)
        {
            throw new BackupException("That backup file is damaged, so nothing was changed.");
        }
    }

    // Pooling off, so files aren't kept open and a USB drive can be unplugged.
    private static SqliteConnection Open(string path, SqliteOpenMode mode)
    {
        var connection = new SqliteConnection(new SqliteConnectionStringBuilder
        {
            DataSource = path, Mode = mode, Pooling = false
        }.ToString());
        connection.Open();
        return connection;
    }

    private static void SaveSettings(BackupSettings settings) =>
        File.WriteAllText(SettingsPath, JsonSerializer.Serialize(settings));

    private static bool IsFileProblem(Exception ex) =>
        ex is IOException or UnauthorizedAccessException or ArgumentException or NotSupportedException;

    // budget-2026-12-29.db or budget-2026-12-29-185100.db
    [GeneratedRegex(@"^budget-\d{4}-\d{2}-\d{2}(-\d{6})?\.db$")]
    private static partial Regex DatedBackupName();

    // The same, plus the copies made just before a restore.
    [GeneratedRegex(@"^budget-(before-restore-)?\d{4}-\d{2}-\d{2}(-\d{6})?\.db$")]
    private static partial Regex BackupName();
}
