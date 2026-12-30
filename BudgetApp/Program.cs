using System.Data;
using BudgetApp.Budget_App_Backend.Models;
using BudgetApp.Data;
using BudgetApp.Repositories;
using BudgetApp.Services;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Identity;
using Microsoft.Data.Sqlite;
using Photino.NET;

namespace BudgetApp;

public static class Program
{
    // Windows requires the thread that owns a window to be single-threaded (STA).
    // That's why this is a classic Main method instead of top-level statements.
    [STAThread]
    public static void Main(string[] args)
    {
        try
        {
            Run(args);
        }
        catch (Exception ex)
        {
            // There is no console window, so save startup errors to a file.
            Directory.CreateDirectory(Database.DataFolder);
            File.WriteAllText(Path.Combine(Database.DataFolder, "error.log"), ex.ToString());
            throw;
        }
    }

    private static void Run(string[] args)
    {
        // "dotnet run -- --dev" starts only the API on port 5000,
        // so "npm run dev" keeps working while you change the frontend.
        bool devMode = args.Contains("--dev");

        Database.Initialize();

        // Port 0 = let Windows pick any free port, so nothing can clash.
        // 127.0.0.1 = only this computer can connect.
        WebApplication app = BuildWebApp(devMode ? "http://127.0.0.1:5000" : "http://127.0.0.1:0");

        if (devMode)
        {
            app.Run();
            return;
        }

        // On its own thread, so a slow USB drive doesn't delay the window.
        Task backup = Task.Run(app.Services.GetRequiredService<BackupService>().BackUpIfDue);

        app.Start();

        PhotinoWindow window = new PhotinoWindow()
            .SetTitle("Budget Tracker")
            .SetUseOsDefaultSize(false)
            // SetSize counts real pixels, so on a high-resolution screen the window would open tiny.
            // Opening maximized fits every screen. The size is what you get after un-maximizing.
            .SetSize(1320, 900)
            .Center()
            .SetMaximized(true)
            .Load(new Uri(app.Urls.First()));

        app.Services.GetRequiredService<FolderPicker>().Window = window;
        window.WaitForClose(); // blocks here until the window is closed

        backup.Wait(TimeSpan.FromSeconds(30)); // let a backup finish if the app is closed right away

        app.StopAsync().GetAwaiter().GetResult();
    }

    private static WebApplication BuildWebApp(string url)
    {
        // Published: wwwroot sits beside the .exe. "dotnet run": it's in the project folder.
        string appFolder = AppContext.BaseDirectory;
        bool isPublished = Directory.Exists(Path.Combine(appFolder, "wwwroot"));

        var builder = WebApplication.CreateBuilder(new WebApplicationOptions
        {
            ContentRootPath = isPublished ? appFolder : Directory.GetCurrentDirectory()
        });
        builder.WebHost.UseUrls(url);

        Dapper.DefaultTypeMap.MatchNamesWithUnderscores = true;

        builder.Services.AddControllers();
        builder.Services.AddScoped<IDbConnection>(_ => new SqliteConnection(Database.ConnectionString));
        builder.Services.AddScoped<IIncomeRepository, IncomeRepository>();
        builder.Services.AddScoped<IExpenseRepository, ExpenseRepository>();
        builder.Services.AddScoped<ISavingRepository, SavingRepository>();
        builder.Services.AddScoped<IBudgetRepository, BudgetRepository>();
        builder.Services.AddScoped<IUserRepository, UserRepository>();
        builder.Services.AddScoped<IBillRepository, BillRepository>();
        builder.Services.AddScoped<IPaycheckRepository, PaycheckRepository>();
        builder.Services.AddScoped<IDepositRepository, DepositRepository>();
        builder.Services.AddScoped<MonthService>();
        builder.Services.AddScoped<BudgetSummaryService>();
        builder.Services.AddSingleton<BackupService>();
        builder.Services.AddSingleton<FolderPicker>();
        builder.Services.AddScoped<IPasswordHasher<User>, PasswordHasher<User>>();

        // Logins use a cookie the browser sends with every /api call.
        builder.Services
            .AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)
            .AddCookie(options =>
            {
                options.Cookie.Name = "BudgetTracker.Auth";
                options.Cookie.HttpOnly = true;                    // page scripts can't read it
                options.Cookie.SameSite = SameSiteMode.Strict;     // other websites can't use it
                options.ExpireTimeSpan = TimeSpan.FromHours(8);
                options.SlidingExpiration = true;

                // This is an API, so answer 401/403 instead of redirecting to an MVC login page.
                options.Events.OnRedirectToLogin = context =>
                {
                    context.Response.StatusCode = StatusCodes.Status401Unauthorized;
                    return Task.CompletedTask;
                };
                options.Events.OnRedirectToAccessDenied = context =>
                {
                    context.Response.StatusCode = StatusCodes.Status403Forbidden;
                    return Task.CompletedTask;
                };
            });
        builder.Services.AddAuthorization();

        var app = builder.Build();

        app.UseDefaultFiles(); // "/" -> index.html
        app.UseStaticFiles();  // the built React files in wwwroot
        app.UseRouting();
        app.UseAuthentication(); // reads the cookie: who is this?
        app.UseAuthorization();  // enforces [Authorize]: are they allowed?
        app.MapControllers();
        app.MapFallbackToFile("index.html"); // lets React Router handle /income, /expenses...

        return app;
    }
}
