// Menyiapkan database SQLite dan data awal sebelum API mulai menerima request.
using Microsoft.EntityFrameworkCore;
using RizamFinance.Domain.Models;

namespace RizamFinance.Infrastructure.Data;

public sealed class FinanceDatabaseInitializer(FinanceDbContext context, TimeProvider timeProvider)
{
    // Buat database, pengaturan, dan kategori bawaan jika belum tersedia.
    public async Task InitializeAsync(bool seedDemoData, CancellationToken cancellationToken = default)
    {
        SQLitePCL.Batteries_V2.Init();
        await context.Database.EnsureCreatedAsync(cancellationToken);

        // Aktifkan WAL agar proses membaca dan menulis database lokal dapat berjalan lebih stabil.
        var connection = context.Database.GetDbConnection();
        await connection.OpenAsync(cancellationToken);
        await using (var command = connection.CreateCommand())
        {
            command.CommandText = "PRAGMA journal_mode=WAL;";
            await command.ExecuteScalarAsync(cancellationToken);
        }

        // EnsureCreated tidak menambah kolom pada database lama, jadi upgrade kecil ini menjaga data versi 1.0.0 tetap utuh.
        await EnsureSecurityColumnsAsync(connection, cancellationToken);
        await EnsureTransactionTimeColumnAsync(connection, cancellationToken);

        // Tambahkan pengaturan default pada database yang baru dibuat.
        if (!await context.Settings.AnyAsync(cancellationToken))
        {
            context.Settings.Add(new FinanceSettings
            {
                UpdatedAt = timeProvider.GetUtcNow(),
            });
        }

        // Tambahkan contoh jenis dan subjenis hanya jika pengguna belum memiliki kategori.
        if (!await context.Categories.AnyAsync(cancellationToken))
        {
            context.Categories.AddRange(CreateDefaultCategories(timeProvider.GetUtcNow()));
        }

        await context.SaveChangesAsync(cancellationToken);

        if (seedDemoData && !await context.LedgerEntries.AnyAsync(cancellationToken))
        {
            await SeedDemoDataAsync(cancellationToken);
        }
    }

    private static async Task EnsureSecurityColumnsAsync(
        System.Data.Common.DbConnection connection,
        CancellationToken cancellationToken)
    {
        var columns = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        await using (var command = connection.CreateCommand())
        {
            command.CommandText = "PRAGMA table_info('FinanceSettings');";
            await using var reader = await command.ExecuteReaderAsync(cancellationToken);
            while (await reader.ReadAsync(cancellationToken))
            {
                columns.Add(reader.GetString(1));
            }
        }

        var upgrades = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
        {
            ["AppLockEnabled"] = "ALTER TABLE FinanceSettings ADD COLUMN AppLockEnabled INTEGER NOT NULL DEFAULT 0;",
            ["PinHash"] = "ALTER TABLE FinanceSettings ADD COLUMN PinHash TEXT NULL;",
            ["PinSalt"] = "ALTER TABLE FinanceSettings ADD COLUMN PinSalt TEXT NULL;",
            ["PinIterations"] = "ALTER TABLE FinanceSettings ADD COLUMN PinIterations INTEGER NOT NULL DEFAULT 0;",
        };

        foreach (var (column, sql) in upgrades)
        {
            if (columns.Contains(column))
            {
                continue;
            }

            await using var command = connection.CreateCommand();
            command.CommandText = sql;
            await command.ExecuteNonQueryAsync(cancellationToken);
        }
    }

    // Tambahkan penanda waktu tanpa menghapus transaksi yang sudah tersimpan pada versi sebelumnya.
    private static async Task EnsureTransactionTimeColumnAsync(
        System.Data.Common.DbConnection connection,
        CancellationToken cancellationToken)
    {
        var hasExplicitTimeColumn = false;
        await using (var command = connection.CreateCommand())
        {
            command.CommandText = "PRAGMA table_info('LedgerEntries');";
            await using var reader = await command.ExecuteReaderAsync(cancellationToken);
            while (await reader.ReadAsync(cancellationToken))
            {
                if (string.Equals(reader.GetString(1), "HasExplicitTime", StringComparison.OrdinalIgnoreCase))
                {
                    hasExplicitTimeColumn = true;
                    break;
                }
            }
        }

        if (hasExplicitTimeColumn)
        {
            return;
        }

        await using (var command = connection.CreateCommand())
        {
            command.CommandText = "ALTER TABLE LedgerEntries ADD COLUMN HasExplicitTime INTEGER NOT NULL DEFAULT 0;";
            await command.ExecuteNonQueryAsync(cancellationToken);
        }

        // Penyesuaian saldo dibuat otomatis pada waktu kejadian, jadi jamnya tetap ditampilkan.
        await using (var command = connection.CreateCommand())
        {
            command.CommandText = "UPDATE LedgerEntries SET HasExplicitTime = 1 WHERE Kind = 'BalanceAdjustment';";
            await command.ExecuteNonQueryAsync(cancellationToken);
        }
    }

    // Isi transaksi contoh ketika mode demo diaktifkan dan ledger masih kosong.
    private async Task SeedDemoDataAsync(CancellationToken cancellationToken)
    {
        var categories = await context.Categories
            .Include(category => category.Subcategories)
            .ToListAsync(cancellationToken);
        var now = timeProvider.GetLocalNow();

        var entries = new List<LedgerEntry>
        {
            CreateAdjustment(8_500_000m, "Saldo awal untuk mode demo", now.AddMonths(-3)),
            CreateEntry(EntryKind.Income, 7_500_000m, "Gaji bulanan", now.AddMonths(-2).AddDays(-5), categories, "Gaji", "Bulanan"),
            CreateEntry(EntryKind.Expense, 680_000m, "Servis rutin kendaraan", now.AddMonths(-2).AddDays(2), categories, "Transportasi", "Service"),
            CreateEntry(EntryKind.Expense, 245_000m, "Belanja kebutuhan rumah", now.AddMonths(-2).AddDays(6), categories, "Barang", "Utilitas"),
            CreateEntry(EntryKind.Income, 1_350_000m, "Proyek desain sampingan", now.AddMonths(-1).AddDays(-8), categories, "Bisnis", "Jasa"),
            CreateEntry(EntryKind.Expense, 350_000m, "Tagihan internet", now.AddMonths(-1).AddDays(-3), categories, "Tagihan", "Internet"),
            CreateEntry(EntryKind.Expense, 185_000m, "Makan bersama keluarga", now.AddMonths(-1).AddDays(1), categories, "Makan", "Makanan Berat"),
            CreateEntry(EntryKind.Income, 7_850_000m, "Gaji dan lembur", now.AddDays(-18), categories, "Gaji", "Lembur"),
            CreateEntry(EntryKind.Expense, 420_000m, "Bensin bulan ini", now.AddDays(-14), categories, "Transportasi", "Bensin"),
            CreateEntry(EntryKind.Expense, 275_000m, "Perlengkapan gaming", now.AddDays(-10), categories, "Barang", "Gaming"),
            CreateEntry(EntryKind.Expense, 78_000m, "Makan siang", now.AddDays(-7), categories, "Makan", "Makanan Berat"),
            CreateEntry(EntryKind.Income, 750_000m, "Bonus penyelesaian proyek", now.AddDays(-5), categories, "Gaji", "Bonus"),
            CreateEntry(EntryKind.Expense, 110_000m, "Tiket perjalanan", now.AddDays(-4), categories, "Transportasi", "Tiket"),
            CreateEntry(EntryKind.Expense, 45_000m, "Kopi dan camilan", now.AddDays(-2), categories, "Makan", "Jajan"),
            CreateEntry(EntryKind.Expense, 325_000m, "Langganan aplikasi kerja", now.AddDays(-1), categories, "Tagihan", "Langganan"),
            CreateEntry(EntryKind.Income, 500_000m, "Komisi penjualan", now.AddHours(-8), categories, "Bisnis", "Komisi"),
        };

        context.LedgerEntries.AddRange(entries);
        await context.SaveChangesAsync(cancellationToken);
    }

    private LedgerEntry CreateEntry(
        EntryKind kind,
        decimal amount,
        string description,
        DateTimeOffset occurredAt,
        IEnumerable<TransactionCategory> categories,
        string categoryName,
        string subcategoryName)
    {
        var category = categories.Single(item => item.Type == kind && item.Name == categoryName);
        var subcategory = category.Subcategories.Single(item => item.Name == subcategoryName);
        var utcNow = timeProvider.GetUtcNow();

        return new LedgerEntry
        {
            Id = Guid.NewGuid(),
            Kind = kind,
            AmountCents = Domain.Rules.Money.ToCents(amount),
            Description = description,
            OccurredAt = occurredAt,
            HasExplicitTime = false,
            CategoryId = category.Id,
            SubcategoryId = subcategory.Id,
            CreatedAt = utcNow,
            UpdatedAt = utcNow,
        };
    }

    private LedgerEntry CreateAdjustment(decimal amount, string description, DateTimeOffset occurredAt)
    {
        var utcNow = timeProvider.GetUtcNow();
        return new LedgerEntry
        {
            Id = Guid.NewGuid(),
            Kind = EntryKind.BalanceAdjustment,
            AmountCents = Domain.Rules.Money.ToCents(amount, allowNegative: true),
            Description = description,
            OccurredAt = occurredAt,
            HasExplicitTime = true,
            CreatedAt = utcNow,
            UpdatedAt = utcNow,
        };
    }

    // Daftar jenis dan subjenis bawaan yang dibuat saat aplikasi pertama kali digunakan.
    private static IEnumerable<TransactionCategory> CreateDefaultCategories(DateTimeOffset now)
    {
        yield return CreateCategory(EntryKind.Income, "Gaji", "#059669", now, "Bulanan", "Lembur", "Bonus");
        yield return CreateCategory(EntryKind.Income, "Bisnis", "#16d8f2", now, "Penjualan", "Jasa", "Komisi");
        yield return CreateCategory(EntryKind.Income, "Investasi", "#027dfd", now, "Dividen", "Bunga", "Capital Gain");
        yield return CreateCategory(EntryKind.Income, "Lainnya", "#8b5cf6", now, "Hadiah", "Pengembalian", "Dana Tambahan");

        yield return CreateCategory(
            EntryKind.Expense,
            "Transportasi",
            "#027dfd",
            now,
            "Bensin",
            "Service",
            "Ganti Part",
            "Modifikasi",
            "Pajak",
            "Tiket");
        yield return CreateCategory(EntryKind.Expense, "Makan", "#f59e0b", now, "Makanan Berat", "Jajan", "Minum");
        yield return CreateCategory(
            EntryKind.Expense,
            "Barang",
            "#8b5cf6",
            now,
            "Transportasi",
            "Asesoris",
            "Utilitas",
            "Perawatan Diri",
            "Gaming");
        yield return CreateCategory(EntryKind.Expense, "Tagihan", "#ef4444", now, "Listrik", "Air", "Internet", "Telepon", "Langganan");
        yield return CreateCategory(EntryKind.Expense, "Kesehatan", "#059669", now, "Obat", "Dokter", "Asuransi", "Olahraga");
        yield return CreateCategory(EntryKind.Expense, "Hiburan", "#16d8f2", now, "Film", "Game", "Wisata", "Hobi");
    }

    private static TransactionCategory CreateCategory(
        EntryKind type,
        string name,
        string color,
        DateTimeOffset now,
        params string[] subcategories)
    {
        var category = new TransactionCategory
        {
            Id = Guid.NewGuid(),
            Name = name,
            Type = type,
            BadgeColor = color,
            CreatedAt = now,
            UpdatedAt = now,
        };

        foreach (var subcategoryName in subcategories)
        {
            category.Subcategories.Add(new TransactionSubcategory
            {
                Id = Guid.NewGuid(),
                Name = subcategoryName,
                CreatedAt = now,
                UpdatedAt = now,
            });
        }

        return category;
    }
}
