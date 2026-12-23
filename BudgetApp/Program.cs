using System.Data;
using BudgetApp.Data;
using BudgetApp.Repositories;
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

        app.Start();

        new PhotinoWindow()
            .SetTitle("Budget Tracker")
            .SetUseOsDefaultSize(false)
            .SetSize(1280, 850)
            .Center()
            .Load(new Uri(app.Urls.First()))
            .WaitForClose(); // blocks here until the window is closed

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

        var app = builder.Build();

        app.UseDefaultFiles(); // "/" -> index.html
        app.UseStaticFiles();  // the built React files in wwwroot
        app.UseRouting();
        app.MapControllers();
        app.MapFallbackToFile("index.html"); // lets React Router handle /income, /expenses...

        return app;
    }
}
