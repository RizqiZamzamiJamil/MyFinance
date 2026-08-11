// Bagian FinanceService untuk riwayat transaksi, saldo manual, dan target saldo minimum.
using Microsoft.EntityFrameworkCore;
using RizamFinance.Domain.Contracts;
using RizamFinance.Domain.Exceptions;
using RizamFinance.Domain.Models;
using RizamFinance.Domain.Rules;

namespace RizamFinance.Infrastructure.Services;

public sealed partial class FinanceService
{
    // Digunakan halaman transaksi untuk mengambil ledger sesuai pencarian dan filter pengguna.
    public async Task<TransactionListDto> GetTransactionsAsync(
        TransactionQuery query,
        CancellationToken cancellationToken = default)
    {
        EntryKind? type = string.IsNullOrWhiteSpace(query.Type) ? null : ParseTransactionKind(query.Type);
        var entries = await _context.LedgerEntries
            .AsNoTracking()
            .Include(item => item.Category)
            .Include(item => item.Subcategory)
            .ToListAsync(cancellationToken);

        var filtered = entries.AsEnumerable();
        if (type is not null)
        {
            filtered = filtered.Where(item => item.Kind == type);
        }

        if (query.CategoryId is not null)
        {
            filtered = filtered.Where(item => item.CategoryId == query.CategoryId);
        }

        if (query.From is not null)
        {
            filtered = filtered.Where(item => item.OccurredAt >= query.From);
        }

        if (query.To is not null)
        {
            filtered = filtered.Where(item => item.OccurredAt <= query.To);
        }

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var search = query.Search.Trim();
            filtered = filtered.Where(item =>
                item.Description.Contains(search, StringComparison.CurrentCultureIgnoreCase)
                || (item.Category?.Name.Contains(search, StringComparison.CurrentCultureIgnoreCase) ?? false)
                || (item.Subcategory?.Name.Contains(search, StringComparison.CurrentCultureIgnoreCase) ?? false));
        }

        var ordered = filtered.OrderByDescending(item => item.OccurredAt).ToList();
        var limit = Math.Clamp(query.Limit, 1, 500);
        return new TransactionListDto(ordered.Take(limit).Select(ToTransactionDto).ToList(), ordered.Count);
    }

    // Validasi input lalu simpan pemasukan atau pengeluaran baru ke ledger.
    public async Task<TransactionDto> CreateTransactionAsync(
        TransactionRequest request,
        CancellationToken cancellationToken = default)
    {
        var kind = ParseTransactionKind(request.Type);
        var amountCents = ParsePositiveAmount(request.Amount);
        var description = NormalizeDescription(request.Description);
        ValidateOccurredAt(request.OccurredAt);
        var selection = await GetCategorySelectionAsync(
            request.CategoryId,
            request.SubcategoryId,
            kind,
            cancellationToken);
        var now = _timeProvider.GetUtcNow();

        var entry = new LedgerEntry
        {
            Id = Guid.NewGuid(),
            Kind = kind,
            AmountCents = amountCents,
            Description = description,
            OccurredAt = request.OccurredAt,
            HasExplicitTime = request.HasExplicitTime,
            CategoryId = selection.Category.Id,
            Category = selection.Category,
            SubcategoryId = selection.Subcategory.Id,
            Subcategory = selection.Subcategory,
            CreatedAt = now,
            UpdatedAt = now,
        };
        _context.LedgerEntries.Add(entry);
        await _context.SaveChangesAsync(cancellationToken);

        var balance = await CalculateCurrentBalanceCentsAsync(cancellationToken);
        await RefreshBalanceAlertAsync(balance, cancellationToken);
        return ToTransactionDto(entry);
    }

    // Perbarui transaksi biasa; entry penyesuaian saldo sengaja tidak boleh diedit.
    public async Task<TransactionDto> UpdateTransactionAsync(
        Guid id,
        TransactionRequest request,
        CancellationToken cancellationToken = default)
    {
        var entry = await _context.LedgerEntries
            .Include(item => item.Category)
            .Include(item => item.Subcategory)
            .SingleOrDefaultAsync(item => item.Id == id, cancellationToken)
            ?? throw new FinanceNotFoundException("Transaksi tidak ditemukan.");
        if (entry.Kind == EntryKind.BalanceAdjustment)
        {
            throw new FinanceConflictException("Riwayat penyesuaian saldo tidak dapat diubah.");
        }

        var kind = ParseTransactionKind(request.Type);
        var selection = await GetCategorySelectionAsync(
            request.CategoryId,
            request.SubcategoryId,
            kind,
            cancellationToken);
        ValidateOccurredAt(request.OccurredAt);

        entry.Kind = kind;
        entry.AmountCents = ParsePositiveAmount(request.Amount);
        entry.Description = NormalizeDescription(request.Description);
        entry.OccurredAt = request.OccurredAt;
        entry.HasExplicitTime = request.HasExplicitTime;
        entry.CategoryId = selection.Category.Id;
        entry.Category = selection.Category;
        entry.SubcategoryId = selection.Subcategory.Id;
        entry.Subcategory = selection.Subcategory;
        entry.UpdatedAt = _timeProvider.GetUtcNow();
        await _context.SaveChangesAsync(cancellationToken);

        var balance = await CalculateCurrentBalanceCentsAsync(cancellationToken);
        await RefreshBalanceAlertAsync(balance, cancellationToken);
        return ToTransactionDto(entry);
    }

    // Hapus transaksi biasa lalu periksa kembali status peringatan saldo.
    public async Task DeleteTransactionAsync(Guid id, CancellationToken cancellationToken = default)
    {
        var entry = await _context.LedgerEntries
            .SingleOrDefaultAsync(item => item.Id == id, cancellationToken)
            ?? throw new FinanceNotFoundException("Transaksi tidak ditemukan.");
        if (entry.Kind == EntryKind.BalanceAdjustment)
        {
            throw new FinanceConflictException("Riwayat penyesuaian saldo tidak dapat dihapus.");
        }

        _context.LedgerEntries.Remove(entry);
        await _context.SaveChangesAsync(cancellationToken);

        var balance = await CalculateCurrentBalanceCentsAsync(cancellationToken);
        await RefreshBalanceAlertAsync(balance, cancellationToken);
    }

    // Ubah saldo ke nilai yang diminta dengan mencatat selisih dari saldo saat ini.
    public async Task<TransactionDto> SetBalanceAsync(
        BalanceRequest request,
        CancellationToken cancellationToken = default)
    {
        long desiredBalance;
        try
        {
            desiredBalance = Money.ToCents(request.Balance, allowNegative: true);
        }
        catch (ArgumentException exception)
        {
            throw new FinanceValidationException(exception.Message);
        }

        var currentBalance = await CalculateCurrentBalanceCentsAsync(cancellationToken);
        // Nilai adjustment adalah selisih yang perlu ditambah atau dikurangi dari ledger.
        var adjustment = checked(desiredBalance - currentBalance);
        if (adjustment == 0)
        {
            throw new FinanceValidationException("Saldo baru sama dengan saldo saat ini.");
        }

        var now = _timeProvider.GetUtcNow();
        var entry = new LedgerEntry
        {
            Id = Guid.NewGuid(),
            Kind = EntryKind.BalanceAdjustment,
            AmountCents = adjustment,
            Description = NormalizeDescription(request.Description),
            OccurredAt = _timeProvider.GetLocalNow(),
            HasExplicitTime = true,
            CreatedAt = now,
            UpdatedAt = now,
        };
        _context.LedgerEntries.Add(entry);
        await _context.SaveChangesAsync(cancellationToken);
        await RefreshBalanceAlertAsync(desiredBalance, cancellationToken);

        return ToTransactionDto(entry);
    }

    // Kirim saldo, target minimum, dan batas peringatan yang tampil di halaman pengaturan.
    public async Task<FinancialSettingsDto> GetFinancialSettingsAsync(
        CancellationToken cancellationToken = default)
    {
        var settings = await GetSettingsEntityAsync(cancellationToken);
        var currentBalance = await CalculateCurrentBalanceCentsAsync(cancellationToken);
        var evaluation = await RefreshBalanceAlertAsync(currentBalance, cancellationToken);
        return new FinancialSettingsDto(
            Money.FromCents(currentBalance),
            Money.FromCents(settings.MinimumBalanceCents),
            evaluation.Active,
            Money.FromCents(evaluation.ApproachThresholdCents),
            Money.FromCents(evaluation.RecoveryThresholdCents));
    }

    // Simpan target minimum baru lalu hitung ulang apakah peringatan harus aktif.
    public async Task<FinancialSettingsDto> UpdateFinancialTargetAsync(
        FinancialTargetRequest request,
        CancellationToken cancellationToken = default)
    {
        long minimumBalance;
        try
        {
            minimumBalance = Money.ToCents(request.MinimumBalance);
        }
        catch (ArgumentException exception)
        {
            throw new FinanceValidationException(exception.Message);
        }

        var settings = await GetSettingsEntityAsync(cancellationToken);
        settings.MinimumBalanceCents = minimumBalance;
        settings.UpdatedAt = _timeProvider.GetUtcNow();
        await _context.SaveChangesAsync(cancellationToken);

        var currentBalance = await CalculateCurrentBalanceCentsAsync(cancellationToken);
        var evaluation = await RefreshBalanceAlertAsync(currentBalance, cancellationToken);
        return new FinancialSettingsDto(
            Money.FromCents(currentBalance),
            Money.FromCents(minimumBalance),
            evaluation.Active,
            Money.FromCents(evaluation.ApproachThresholdCents),
            Money.FromCents(evaluation.RecoveryThresholdCents));
    }

    // Ubah nominal transaksi ke integer dan tolak nilai nol atau negatif.
    private static long ParsePositiveAmount(decimal amount)
    {
        try
        {
            var cents = Money.ToCents(amount);
            if (cents <= 0)
            {
                throw new FinanceValidationException("Nominal transaksi harus lebih besar dari nol.");
            }

            return cents;
        }
        catch (FinanceValidationException)
        {
            throw;
        }
        catch (ArgumentException exception)
        {
            throw new FinanceValidationException(exception.Message);
        }
    }

    // Tolak tanggal sebelum tahun 2000 atau lebih dari satu hari di masa depan.
    private void ValidateOccurredAt(DateTimeOffset occurredAt)
    {
        if (occurredAt > _timeProvider.GetUtcNow().AddDays(1))
        {
            throw new FinanceValidationException("Tanggal transaksi tidak boleh lebih dari satu hari di masa depan.");
        }

        if (occurredAt < new DateTimeOffset(2000, 1, 1, 0, 0, 0, TimeSpan.Zero))
        {
            throw new FinanceValidationException("Tanggal transaksi terlalu lama dan tidak didukung.");
        }
    }
}
