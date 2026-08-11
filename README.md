# RizamFinance

RizamFinance adalah aplikasi desktop Windows untuk mencatat dan memantau keuangan pribadi secara lokal tanpa akun.

## Fitur

- isi dan ubah saldo dengan riwayat penyesuaian;
- tambah, ubah, hapus, cari, dan filter pemasukan atau pengeluaran;
- keterangan, tanggal, jenis, subjenis, dan badge pada setiap transaksi;
- CRUD jenis dan subjenis transaksi;
- dashboard saldo, uang masuk, uang keluar, dan nilai bersih;
- grafik harian, mingguan, dan bulanan;
- ringkasan transaksi terbesar dan jenis transaksi paling sering digunakan;
- target saldo minimum dengan peringatan otomatis;
- saldo dan target aman tersembunyi secara default;
- kunci aplikasi opsional menggunakan PIN 6 digit;
- database lokal dan dapat digunakan secara offline.

## Stack

| Elemen             | Stack                                |
| ------------------ | ------------------------------------ |
| Frontend           | React 19, Vite 8, Tailwind CSS 4     |
| Backend            | ASP.NET Core Minimal API dan Kestrel |
| Database           | SQLite, Entity Framework Core 10     |
| Grafik dan ikon UI | Recharts, Lucide React               |
| Font               | Poppins                              |
| Desktop            | .NET 10, C#, WPF, WebView2           |
| Installer          | Velopack, self-contained `win-x64`   |

Data pengguna tersimpan di `%LOCALAPPDATA%\RizamFinance\finance.db` dan tidak dikirim ke server eksternal.

## Run aplikasi untuk development

Prasyarat:

- Windows 10/11 x64;
- Git;
- .NET SDK 10.0.302;
- Node.js `^20.19.0` atau `>=22.12.0`;
- Microsoft Edge WebView2 Runtime.

### 1. Clone repository

```cmd
git clone https://github.com/RizqiZamzamiJamil/Rizam_Finance.git
cd Rizam_Finance
```

### 2. Install dependency

```cmd
dotnet restore .\RizamFinance.sln
cd frontend
npm install
```

### 3. Jalankan aplikasi

Gunakan dua terminal.

Terminal pertama, dari folder `frontend`:

```cmd
npm run dev
```

Terminal kedua, masuk ke root proyek lalu jalankan .NET:

```cmd
cd Rizam_Finance
dotnet watch --project .\src\RizamFinance.Desktop\RizamFinance.Desktop.csproj run
```

Window RizamFinance akan terbuka otomatis.

- frontend berjalan di `http://127.0.0.1:5173`;
- API .NET berjalan di `http://127.0.0.1:5107`;
- database development tersimpan di `%LOCALAPPDATA%\RizamFinance-Dev\finance.db`.

Frontend juga dapat dibuka langsung melalui browser di `http://127.0.0.1:5173`. Terminal .NET harus tetap berjalan karena data berasal dari API lokal .NET.

## Membuat installer EXE

Jalankan dari Command Prompt pada root proyek:

```cmd
dotnet tool restore
scripts\package 1.1.0
```

Hasil installer:

```text
artifacts\1.1.0\installer\RizamFinance-1.1.0-Setup.exe
```

## Instalasi untuk pengguna

1. Pastikan Windows 10/11 x64 dan Microsoft Edge WebView2 Runtime tersedia.
2. Jika RizamFinance sedang terbuka, tutup aplikasinya terlebih dahulu. Installer 1.1.0 dapat memperbarui instalasi 1.0.0.
3. Jalankan `RizamFinance-1.1.0-Setup.exe`.
4. Ikuti proses instalasi, lalu buka RizamFinance dari Shortcut Desktop atau Start Menu.
