using Photino.NET;

namespace BudgetApp.Services;

/// <summary>Opens the normal Windows "choose a folder" box on top of the app window.</summary>
public class FolderPicker
{
    // Set once the window opens. Stays null in --dev mode, where there is no window.
    public PhotinoWindow? Window { get; set; }

    public bool IsAvailable => Window != null;

    // Returns null if the user cancels.
    public async Task<string?> PickAsync(string startFolder)
    {
        if (Window == null) return null;
        string[]? folders = await Window.ShowOpenFolderAsync("Choose where to save backups", startFolder);
        return folders?.FirstOrDefault(folder => !string.IsNullOrEmpty(folder));
    }
}
