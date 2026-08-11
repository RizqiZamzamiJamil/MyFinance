// Code-behind window yang menyiapkan WebView2 dan memuat frontend React.
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Windows;
using Microsoft.Web.WebView2.Core;

namespace RizamFinance.Desktop;

public partial class MainWindow : Window
{
    private readonly Uri _interfaceOrigin;
    private readonly Uri _apiOrigin;

    // Simpan alamat frontend dan API sebagai daftar origin yang boleh dibuka WebView.
    public MainWindow(string interfaceUrl, string apiUrl)
    {
        InitializeComponent();
        Title = BuildWindowTitle();
        _interfaceOrigin = new Uri(interfaceUrl);
        _apiOrigin = new Uri(apiUrl);
        Loaded += HandleLoadedAsync;
    }

    // Ambil versi dari metadata build agar title bar selalu mengikuti versi aplikasi dan installer.
    private static string BuildWindowTitle()
    {
        var assembly = typeof(MainWindow).Assembly;
        var informationalVersion = assembly
            .GetCustomAttribute<AssemblyInformationalVersionAttribute>()?
            .InformationalVersion;
        var displayVersion = informationalVersion?.Split('+', 2)[0];

        return string.IsNullOrWhiteSpace(displayVersion)
            ? "RizamFinance"
            : $"RizamFinance v{displayVersion}";
    }

    // Saat window tampil, siapkan environment WebView2 lalu buka halaman frontend.
    private async void HandleLoadedAsync(object sender, RoutedEventArgs e)
    {
        try
        {
            _ = CoreWebView2Environment.GetAvailableBrowserVersionString();
            // Cache dan data WebView disimpan di LocalAppData agar terpisah dari file instalasi.
            var userDataPath = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "RizamFinance",
                "WebView2");
            Directory.CreateDirectory(userDataPath);

            var environment = await CoreWebView2Environment.CreateAsync(userDataFolder: userDataPath);
            await FinanceWebView.EnsureCoreWebView2Async(environment);
            ConfigureWebView();
            FinanceWebView.Source = _interfaceOrigin;
        }
        catch (WebView2RuntimeNotFoundException)
        {
            var result = MessageBox.Show(
                "Microsoft Edge WebView2 Runtime diperlukan untuk membuka RizamFinance. Buka halaman unduhan resmi sekarang?",
                "Komponen WebView2 belum tersedia",
                MessageBoxButton.YesNo,
                MessageBoxImage.Warning);
            if (result == MessageBoxResult.Yes)
            {
                Process.Start(new ProcessStartInfo
                {
                    FileName = "https://developer.microsoft.com/microsoft-edge/webview2/",
                    UseShellExecute = true,
                });
            }

            Close();
        }
        catch (Exception exception)
        {
            MessageBox.Show(
                $"Antarmuka RizamFinance tidak dapat dimuat.\n\n{exception.Message}",
                "RizamFinance",
                MessageBoxButton.OK,
                MessageBoxImage.Error);
            Close();
        }
    }

    // Atur fitur WebView, blokir popup, dan cegah navigasi ke alamat di luar aplikasi.
    private void ConfigureWebView()
    {
        FinanceWebView.CoreWebView2.Settings.AreDevToolsEnabled = Debugger.IsAttached;
        FinanceWebView.CoreWebView2.Settings.AreDefaultContextMenusEnabled = Debugger.IsAttached;
        FinanceWebView.CoreWebView2.Settings.IsStatusBarEnabled = false;
        FinanceWebView.CoreWebView2.Settings.IsPasswordAutosaveEnabled = false;
        FinanceWebView.CoreWebView2.Settings.IsGeneralAutofillEnabled = false;
        FinanceWebView.CoreWebView2.NewWindowRequested += (_, args) => args.Handled = true;
        FinanceWebView.CoreWebView2.NavigationStarting += (_, args) =>
        {
            if (!IsAllowedNavigation(args.Uri))
            {
                args.Cancel = true;
            }
        };
        FinanceWebView.CoreWebView2.NavigationCompleted += (_, _) =>
        {
            LoadingPanel.Visibility = Visibility.Collapsed;
            FinanceWebView.Visibility = Visibility.Visible;
        };
        FinanceWebView.CoreWebView2.ProcessFailed += (_, _) => FinanceWebView.Reload();
    }

    // Izinkan navigasi hanya jika protocol, host, dan port sama dengan frontend atau API.
    private bool IsAllowedNavigation(string target)
    {
        return Uri.TryCreate(target, UriKind.Absolute, out var uri)
            && (HasSameOrigin(uri, _interfaceOrigin) || HasSameOrigin(uri, _apiOrigin));
    }

    private static bool HasSameOrigin(Uri candidate, Uri allowed)
    {
        return string.Equals(candidate.Scheme, allowed.Scheme, StringComparison.OrdinalIgnoreCase)
            && string.Equals(candidate.Host, allowed.Host, StringComparison.OrdinalIgnoreCase)
            && candidate.Port == allowed.Port;
    }
}
