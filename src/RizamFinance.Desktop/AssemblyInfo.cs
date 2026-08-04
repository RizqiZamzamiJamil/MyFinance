// Pengaturan resource WPF ketika style tidak ditemukan pada halaman atau aplikasi.
using System.Windows;

[assembly: ThemeInfo(
    ResourceDictionaryLocation.None,            // Tidak ada resource terpisah untuk tema Windows tertentu.
    ResourceDictionaryLocation.SourceAssembly   // Cari resource umum di assembly aplikasi ini.
)]
