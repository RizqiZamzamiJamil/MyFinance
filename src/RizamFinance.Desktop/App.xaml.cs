// Entry point aplikasi desktop yang menyalakan API lokal sebelum membuka window WPF.
using System.Windows;
using RizamFinance.Desktop.Hosting;
using Velopack;

namespace RizamFinance.Desktop;

public partial class App : Application
{
    private LocalApiHost? _apiHost;

    // Beri Velopack kesempatan menangani proses install atau update sebelum UI dibuka.
    [STAThread]
    public static void Main(string[] args)
    {
        VelopackApp.Build().Run();

        var application = new App();
        application.InitializeComponent();
        application.Run();
    }

    // Jalankan API terlebih dahulu, lalu buka WebView menggunakan URL yang dihasilkan API.
    protected override async void OnStartup(StartupEventArgs e)
    {
        base.OnStartup(e);
        ShutdownMode = ShutdownMode.OnMainWindowClose;

        try
        {
            _apiHost = await LocalApiHost.StartAsync();
            // dotnet watch otomatis memakai Vite; aplikasi biasa memakai frontend hasil build.
            var customInterfaceUrl = Environment.GetEnvironmentVariable("RIZAMFINANCE_DEV_URL");
            var interfaceUrl = !string.IsNullOrWhiteSpace(customInterfaceUrl)
                ? customInterfaceUrl
                : LocalApiHost.IsWatchMode
                    ? "http://127.0.0.1:5173"
                    : _apiHost.BaseUrl;
            MainWindow = new MainWindow(interfaceUrl, _apiHost.BaseUrl);
            MainWindow.Show();
        }
        catch (Exception exception)
        {
            MessageBox.Show(
                $"RizamFinance tidak dapat dimulai.\n\n{exception.Message}",
                "RizamFinance",
                MessageBoxButton.OK,
                MessageBoxImage.Error);
            Shutdown(1);
        }
    }

    // Hentikan API lokal ketika window ditutup agar port dan koneksi database ikut dilepas.
    protected override void OnExit(ExitEventArgs e)
    {
        if (_apiHost is not null)
        {
            _apiHost.DisposeAsync().AsTask().GetAwaiter().GetResult();
        }

        base.OnExit(e);
    }
}
