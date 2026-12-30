using BudgetApp.Services;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace BudgetApp.Controllers;

public class BackupFolderRequest
{
    public string Folder { get; set; } = "";
}

public class RestoreRequest
{
    public string FileName { get; set; } = "";
}

[ApiController]
[Authorize]
[Route("api/[controller]")]
public class BackupController : ControllerBase
{
    private readonly BackupService _backups;
    private readonly FolderPicker _picker;

    public BackupController(BackupService backups, FolderPicker picker)
    {
        _backups = backups;
        _picker = picker;
    }

    [HttpGet]
    public IActionResult Get()
    {
        BackupSettings settings = _backups.GetSettings();
        return Ok(new
        {
            settings.Folder, settings.LastBackup, settings.LastError,
            BackupService.SuggestedFolder,
            CanBrowse = _picker.IsAvailable,
            FolderFound = settings.Folder != null && Directory.Exists(settings.Folder),
            Backups = _backups.ListBackups()
        });
    }

    [HttpPut("folder")]
    public IActionResult SetFolder(BackupFolderRequest request) => Try(() =>
    {
        _backups.SetFolder(request.Folder);
        return NoContent();
    });

    [HttpPost("browse")]
    public async Task<IActionResult> Browse()
    {
        string start = _backups.GetSettings().Folder ?? Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments);
        return Ok(new { folder = await _picker.PickAsync(start) });
    }

    [HttpPost]
    public IActionResult BackUpNow() => Try(() => Ok(_backups.BackUpNow()));

    [HttpPost("restore")]
    public async Task<IActionResult> Restore(RestoreRequest request)
    {
        IActionResult result = Try(() =>
        {
            _backups.Restore(request.FileName);
            return NoContent();
        });

        // The restored file may have different accounts, so everyone signs in again.
        if (result is NoContentResult)
            await HttpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
        return result;
    }

    private IActionResult Try(Func<IActionResult> action)
    {
        try
        {
            return action();
        }
        catch (BackupException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }
}
