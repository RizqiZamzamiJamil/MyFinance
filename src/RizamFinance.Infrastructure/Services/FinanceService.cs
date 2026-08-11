// Fungsi bersama FinanceService untuk validasi input, menghitung saldo, dan membuat response transaksi.
using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using RizamFinance.Domain.Contracts;
using RizamFinance.Domain.Exceptions;
using RizamFinance.Domain.Models;
using RizamFinance.Domain.Rules;
using RizamFinance.Infrastructure.Data;

namespace RizamFinance.Infrastructure.Services;

public sealed partial class FinanceService(FinanceDbContext context, TimeProvider timeProvider)
{
    private readonly FinanceDbContext _context = context;
    private readonly TimeProvider _timeProvider = timeProvider;

    // Ubah nilai income atau expense dari request API menjadi EntryKind.
    private static EntryKind ParseTransactionKind(string value)
    {
        if (string.Equals(value, "income", StringComparison.OrdinalIgnoreCase))
        {
            return EntryKind.Income;
        }

        if (string.Equals(value, "expense", StringComparison.OrdinalIgnoreCase))
        {
            return EntryKind.Expense;
        }

        throw new FinanceValidationException("Jenis transaksi harus berupa income atau expense.");
    }

    private static string ToApiType(EntryKind kind) => kind switch
    {
        EntryKind.Income => "income",
        EntryKind.Expense => "expense",
        EntryKind.BalanceAdjustment => "adjustment",
        _ => throw new ArgumentOutOfRangeException(nameof(kind), kind, null),
    };

    // Rapikan nama kategori lalu pastikan panjangnya sesuai aturan aplikasi.
    private static string NormalizeName(string value, string fieldName)
    {
        var normalized = value?.Trim() ?? string.Empty;
        if (normalized.Length is < 2 or > 60)
        {
            throw new FinanceValidationException($"{fieldName} harus berisi 2 sampai 60 karakter.");
        }

        return normalized;
    }

    private static string NormalizeDescription(string value)
    {
        var normalized = value?.Trim() ?? string.Empty;
        if (normalized.Length is < 3 or > 240)
        {
            throw new FinanceValidationException("Keterangan harus berisi 3 sampai 240 karakter.");
        }

        return normalized;
    }

    private static string NormalizeColor(string value)
    {
        var normalized = value?.Trim() ?? string.Empty;
        if (!HexColorRegex().IsMatch(normalized))
        {
            throw new FinanceValidationException("Warna badge harus memakai format heksadesimal seperti #16d8f2.");
        }

        return normalized.ToLowerInvariant();
    }

    // Pastikan kategori dan subkategori tersedia, saling berhubungan, dan sesuai tipe transaksi.
    private async Task<(TransactionCategory Category, TransactionSubcategory Subcategory)> GetCategorySelectionAsync(
        Guid categoryId,
        Guid subcategoryId,
        EntryKind kind,
        CancellationToken cancellationToken)
    {
        var category = await _context.Categories
            .SingleOrDefaultAsync(item => item.Id == categoryId, cancellationToken)
            ?? throw new FinanceValidationException("Jenis transaksi yang dipilih tidak ditemukan.");
        if (category.Type != kind)
        {
            throw new FinanceValidationException("Jenis transaksi tidak sesuai dengan pemasukan atau pengeluaran yang dipilih.");
        }

        var subcategory = await _context.Subcategories
            .SingleOrDefaultAsync(item => item.Id == subcategoryId, cancellationToken)
            ?? throw new FinanceValidationException("Subjenis transaksi yang dipilih tidak ditemukan.");
        if (subcategory.CategoryId != category.Id)
        {
            throw new FinanceValidationException("Subjenis transaksi tidak termasuk dalam jenis transaksi tersebut.");
        }

        return (category, subcategory);
    }

    // Hitung saldo terbaru langsung dari seluruh entry yang tersimpan di ledger.
    private async Task<long> CalculateCurrentBalanceCentsAsync(CancellationToken cancellationToken)
    {
        var entries = await _context.LedgerEntries
            .AsNoTracking()
            .Select(item => new { item.Kind, item.AmountCents })
            .ToListAsync(cancellationToken);
        return CalculateBalance(entries.Select(item => (item.Kind, item.AmountCents)));
    }

    private static long CalculateBalance(IEnumerable<(EntryKind Kind, long AmountCents)> entries)
    {
        var balance = 0L;
        foreach (var entry in entries)
        {
            var signedAmount = entry.Kind switch
            {
                EntryKind.Income => entry.AmountCents,
                EntryKind.Expense => -entry.AmountCents,
                EntryKind.BalanceAdjustment => entry.AmountCents,
                _ => 0,
            };
            balance = checked(balance + signedAmount);
        }

        return balance;
    }

    // Ambil pengaturan tunggal; buat nilai default jika record tersebut belum ada.
    private async Task<FinanceSettings> GetSettingsEntityAsync(CancellationToken cancellationToken)
    {
        var settings = await _context.Settings
            .SingleOrDefaultAsync(item => item.Id == FinanceSettings.SingletonId, cancellationToken);
        if (settings is not null)
        {
            return settings;
        }

        settings = new FinanceSettings { UpdatedAt = _timeProvider.GetUtcNow() };
        _context.Settings.Add(settings);
        await _context.SaveChangesAsync(cancellationToken);
        return settings;
    }

    // Periksa status peringatan berdasarkan saldo terbaru lalu simpan jika status berubah.
    private async Task<BalanceAlertEvaluation> RefreshBalanceAlertAsync(
        long balanceCents,
        CancellationToken cancellationToken)
    {
        var settings = await GetSettingsEntityAsync(cancellationToken);
        var evaluation = BalanceAlertPolicy.Evaluate(
            balanceCents,
            settings.MinimumBalanceCents,
            settings.AlertActive);

        if (settings.AlertActive != evaluation.Active)
        {
            settings.AlertActive = evaluation.Active;
            settings.UpdatedAt = _timeProvider.GetUtcNow();
            await _context.SaveChangesAsync(cancellationToken);
        }

        return evaluation;
    }

    // Ubah entity ledger menjadi data transaksi yang siap dikirim ke frontend.
    private static TransactionDto ToTransactionDto(LedgerEntry entry)
    {
        var signedCents = entry.Kind switch
        {
            EntryKind.Income => entry.AmountCents,
            EntryKind.Expense => -entry.AmountCents,
            EntryKind.BalanceAdjustment => entry.AmountCents,
            _ => 0,
        };

        return new TransactionDto(
            entry.Id,
            ToApiType(entry.Kind),
            Money.FromCents(Math.Abs(entry.AmountCents)),
            Money.FromCents(signedCents),
            entry.Description,
            entry.OccurredAt,
            entry.HasExplicitTime,
            entry.Category is null ? null : new LookupDto(entry.Category.Id, entry.Category.Name),
            entry.Subcategory is null ? null : new LookupDto(entry.Subcategory.Id, entry.Subcategory.Name),
            entry.Category?.BadgeColor ?? "#64748b");
    }

    [GeneratedRegex("^#[0-9a-fA-F]{6}$", RegexOptions.CultureInvariant)]
    private static partial Regex HexColorRegex();
}
