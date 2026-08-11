// Host ASP.NET Core yang menjalankan API dan frontend React di dalam aplikasi desktop.
using System.Net;
using System.Net.Sockets;
using System.IO;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using RizamFinance.Desktop.Api;
using RizamFinance.Domain.Exceptions;
using RizamFinance.Infrastructure.Data;
using RizamFinance.Infrastructure.Services;

namespace RizamFinance.Desktop.Hosting;

public sealed partial class LocalApiHost : IAsyncDisposable
{
    private readonly WebApplication _application;

    private LocalApiHost(WebApplication application, string baseUrl)
    {
        _application = application;
        BaseUrl = baseUrl;
    }

    public string BaseUrl { get; }

    // dotnet watch menandakan aplikasi sedang dijalankan untuk development.
    public static bool IsWatchMode => string.Equals(
        Environment.GetEnvironmentVariable("DOTNET_WATCH"),
        "1",
        StringComparison.Ordinal);

    // Jalankan backend pada localhost, siapkan database, lalu kembalikan URL untuk WebView.
    public static async Task<LocalApiHost> StartAsync(CancellationToken cancellationToken = default)
    {
        var port = ResolvePort();
        var baseUrl = $"http://127.0.0.1:{port}";
        var webRoot = Path.Combine(AppContext.BaseDirectory, "wwwroot");
        // Pastikan wwwroot berisi hasil build React sebelum backend dijalankan.
        if (!File.Exists(Path.Combine(webRoot, "index.html")))
        {
            throw new InvalidOperationException(
                "Berkas antarmuka tidak ditemukan. Jalankan build frontend sebelum membuka aplikasi.");
        }

        var options = new WebApplicationOptions
        {
            ApplicationName = typeof(LocalApiHost).Assembly.GetName().Name,
            ContentRootPath = AppContext.BaseDirectory,
            WebRootPath = webRoot,
        };
        var builder = WebApplication.CreateBuilder(options);
        builder.WebHost.UseUrls(baseUrl);
        builder.Logging.ClearProviders();
        builder.Logging.AddDebug();

        // Simpan finance.db di folder data pengguna agar tetap ada setelah aplikasi diperbarui.
        var databaseDirectory = ResolveDatabaseDirectory();
        Directory.CreateDirectory(databaseDirectory);
        var connectionString = new SqliteConnectionStringBuilder
        {
            DataSource = Path.Combine(databaseDirectory, "finance.db"),
            Mode = SqliteOpenMode.ReadWriteCreate,
            Cache = SqliteCacheMode.Shared,
            ForeignKeys = true,
            Pooling = true,
        }.ToString();

        // Daftarkan database initializer dan FinanceService agar dapat digunakan endpoint API.
        builder.Services.AddSingleton(TimeProvider.System);
        builder.Services.AddDbContext<FinanceDbContext>(database => database.UseSqlite(connectionString));
        builder.Services.AddScoped<FinanceDatabaseInitializer>();
        builder.Services.AddScoped<FinanceService>();
        builder.Services.AddSingleton<AppUnlockSession>();
        builder.Services.AddScoped<AppSecurityService>();
        // Izinkan frontend Vite mengakses API saat React dan .NET dijalankan terpisah.
        builder.Services.AddCors(cors => cors.AddPolicy("development", policy =>
            policy.WithOrigins("http://127.0.0.1:5173", "http://localhost:5173")
                .AllowAnyHeader()
                .AllowAnyMethod()));

        var application = builder.Build();
        // Setiap request melewati header keamanan dan penanganan error berikut.
        application.Use(async (context, next) =>
        {
            context.Response.Headers.XContentTypeOptions = "nosniff";
            context.Response.Headers.XFrameOptions = "DENY";
            context.Response.Headers.ContentSecurityPolicy =
                "default-src 'self'; img-src 'self' data:; font-src 'self'; "
                + "style-src 'self' 'unsafe-inline'; script-src 'self'; "
                + "connect-src 'self' http://127.0.0.1:5173 http://localhost:5173";
            try
            {
                if (RequiresUnlockedSession(context.Request)
                    && !await IsAuthorizedAsync(context, context.RequestAborted))
                {
                    await WriteProblemAsync(
                        context,
                        StatusCodes.Status401Unauthorized,
                        "Aplikasi terkunci",
                        "Masukkan PIN untuk membuka data keuangan.");
                    return;
                }

                await next();
            }
            catch (FinanceException exception)
            {
                // Ubah error validasi, data tidak ditemukan, atau konflik menjadi status HTTP yang sesuai.
                var statusCode = exception switch
                {
                    FinanceValidationException => StatusCodes.Status400BadRequest,
                    FinanceNotFoundException => StatusCodes.Status404NotFound,
                    FinanceConflictException => StatusCodes.Status409Conflict,
                    _ => StatusCodes.Status400BadRequest,
                };
                await WriteProblemAsync(
                    context,
                    statusCode,
                    "Permintaan tidak dapat diproses",
                    exception.Message);
            }
            catch (Exception exception)
            {
                // Catat error tak terduga, tetapi kirim pesan umum agar detail internal tidak tampil di UI.
                var logger = context.RequestServices.GetRequiredService<ILogger<LocalApiHost>>();
                LogUnhandledApiError(logger, exception);
                await WriteProblemAsync(
                    context,
                    StatusCodes.Status500InternalServerError,
                    "Terjadi kesalahan pada aplikasi",
                    "RizamFinance tidak dapat menyelesaikan permintaan ini.");
            }
        });
        application.UseCors("development");
        // Layani file React, route /api, dan index.html sebagai fallback halaman frontend.
        application.UseDefaultFiles();
        application.UseStaticFiles();
        application.MapFinanceApi();
        application.MapFallbackToFile("index.html");

        // Buat database dan data awal sebelum API mulai menerima request dari frontend.
        await using (var scope = application.Services.CreateAsyncScope())
        {
            var initializer = scope.ServiceProvider.GetRequiredService<FinanceDatabaseInitializer>();
            var seedDemo = string.Equals(
                Environment.GetEnvironmentVariable("RIZAMFINANCE_SEED_DEMO"),
                "1",
                StringComparison.Ordinal);
            await initializer.InitializeAsync(seedDemo, cancellationToken);
        }

        await application.StartAsync(cancellationToken);
        return new LocalApiHost(application, baseUrl);
    }

    // Hentikan server maksimal dalam lima detik ketika aplikasi desktop ditutup.
    public async ValueTask DisposeAsync()
    {
        using var cancellation = new CancellationTokenSource(TimeSpan.FromSeconds(5));
        await _application.StopAsync(cancellation.Token);
        await _application.DisposeAsync();
    }

    [LoggerMessage(EventId = 1, Level = LogLevel.Error, Message = "Unhandled local API error")]
    private static partial void LogUnhandledApiError(ILogger logger, Exception exception);

    // Mode development memakai database terpisah agar data aplikasi terinstal tidak berubah.
    private static string ResolveDatabaseDirectory()
    {
        var overrideDirectory = Environment.GetEnvironmentVariable("RIZAMFINANCE_DATA_DIR");
        if (!string.IsNullOrWhiteSpace(overrideDirectory))
        {
            return Path.GetFullPath(overrideDirectory);
        }

        var applicationDataFolder = IsWatchMode ? "RizamFinance-Dev" : "RizamFinance";
        return Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
            applicationDataFolder);
    }

    // Mode development memakai port 5107 agar proxy Vite langsung terhubung ke API.
    private static int ResolvePort()
    {
        var configuredPort = Environment.GetEnvironmentVariable("RIZAMFINANCE_PORT");
        if (int.TryParse(configuredPort, out var port) && port is > 1024 and <= 65535)
        {
            return port;
        }

        if (IsWatchMode)
        {
            return 5107;
        }

        using var listener = new TcpListener(IPAddress.Loopback, 0);
        listener.Start();
        return ((IPEndPoint)listener.LocalEndpoint).Port;
    }

    private static bool RequiresUnlockedSession(HttpRequest request)
    {
        if (!request.Path.StartsWithSegments("/api")
            || HttpMethods.IsOptions(request.Method))
        {
            return false;
        }

        return request.Path.Value is not "/api/health"
            and not "/api/security/status"
            and not "/api/security/setup"
            and not "/api/security/unlock";
    }

    // Validasi token terhadap sesi in-memory; token ini otomatis hilang saat proses aplikasi ditutup.
    private static async Task<bool> IsAuthorizedAsync(
        HttpContext context,
        CancellationToken cancellationToken)
    {
        var securityService = context.RequestServices.GetRequiredService<AppSecurityService>();
        var sessionToken = context.Request.Headers["X-RizamFinance-Session"].FirstOrDefault();
        return await securityService.IsAuthorizedAsync(sessionToken, cancellationToken);
    }

    // Tulis Problem Details secara eksplisit agar frontend selalu menerima pesan error, termasuk dari middleware.
    private static async Task WriteProblemAsync(
        HttpContext context,
        int statusCode,
        string title,
        string detail)
    {
        context.Response.StatusCode = statusCode;
        context.Response.ContentType = "application/problem+json";
        await context.Response.WriteAsJsonAsync(
            new { title, status = statusCode, detail },
            cancellationToken: context.RequestAborted);
    }
}
