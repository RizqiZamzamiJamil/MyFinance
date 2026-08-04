// Bagian FinanceService yang menyiapkan seluruh data untuk halaman dashboard.
using System.Globalization;
using Microsoft.EntityFrameworkCore;
using RizamFinance.Domain.Contracts;
using RizamFinance.Domain.Exceptions;
using RizamFinance.Domain.Models;
using RizamFinance.Domain.Rules;

namespace RizamFinance.Infrastructure.Services;

public sealed partial class FinanceService
{
    private static readonly CultureInfo IndonesianCulture = CultureInfo.GetCultureInfo("id-ID");

    // Ambil ledger lalu buat ringkasan periode, grafik, insight, dan status target saldo.
    public async Task<DashboardDto> GetDashboardAsync(
        string chartPeriod,
        CancellationToken cancellationToken = default)
    {
        var normalizedPeriod = chartPeriod.Trim().ToLowerInvariant();
        if (normalizedPeriod is not ("daily" or "weekly" or "monthly"))
        {
            throw new FinanceValidationException("Filter grafik harus berupa daily, weekly, atau monthly.");
        }

        var entries = await _context.LedgerEntries
            .AsNoTracking()
            .Include(item => item.Category)
            .Include(item => item.Subcategory)
            .ToListAsync(cancellationToken);
        var settings = await GetSettingsEntityAsync(cancellationToken);
        var currentBalance = CalculateBalance(entries.Select(item => (item.Kind, item.AmountCents)));
        var evaluation = await RefreshBalanceAlertAsync(currentBalance, cancellationToken);
        var now = _timeProvider.GetLocalNow().DateTime;

        var todayStart = now.Date;
        var tomorrowStart = todayStart.AddDays(1);
        var weekStart = StartOfWeek(todayStart);
        var monthStart = new DateTime(now.Year, now.Month, 1);
        var yearStart = new DateTime(now.Year, 1, 1);

        var overview = new PeriodOverviewDto(
            CalculatePeriodTotals(entries, todayStart, tomorrowStart),
            CalculatePeriodTotals(entries, weekStart, tomorrowStart),
            CalculatePeriodTotals(entries, monthStart, tomorrowStart),
            CalculatePeriodTotals(entries, yearStart, tomorrowStart));

        var largestIncome = entries
            .Where(item => item.Kind == EntryKind.Income)
            .OrderByDescending(item => item.AmountCents)
            .FirstOrDefault();
        var largestExpense = entries
            .Where(item => item.Kind == EntryKind.Expense)
            .OrderByDescending(item => item.AmountCents)
            .FirstOrDefault();

        return new DashboardDto(
            Money.FromCents(currentBalance),
            overview,
            BuildChart(entries, normalizedPeriod, now),
            ToHighlight(largestIncome),
            ToHighlight(largestExpense),
            BuildFrequentCategory(entries, EntryKind.Income),
            BuildFrequentCategory(entries, EntryKind.Expense),
            BuildSpendingBreakdown(entries, monthStart, tomorrowStart),
            entries.OrderByDescending(item => item.OccurredAt).Take(8).Select(ToTransactionDto).ToList(),
            new BalanceAlertDto(
                evaluation.Active,
                evaluation.Severity,
                evaluation.Message,
                Money.FromCents(settings.MinimumBalanceCents),
                Money.FromCents(evaluation.ApproachThresholdCents),
                Money.FromCents(evaluation.RecoveryThresholdCents)),
            normalizedPeriod);
    }

    // Hitung total pemasukan dan pengeluaran di antara tanggal mulai dan tanggal akhir.
    private static PeriodTotalsDto CalculatePeriodTotals(
        IEnumerable<LedgerEntry> entries,
        DateTime start,
        DateTime end)
    {
        var periodEntries = entries.Where(item =>
        {
            var occurredAt = item.OccurredAt.ToLocalTime().DateTime;
            return occurredAt >= start && occurredAt < end;
        });
        var income = periodEntries.Where(item => item.Kind == EntryKind.Income).Sum(item => item.AmountCents);
        var expense = periodEntries.Where(item => item.Kind == EntryKind.Expense).Sum(item => item.AmountCents);
        return new PeriodTotalsDto(
            Money.FromCents(income),
            Money.FromCents(expense),
            Money.FromCents(income - expense));
    }

    // Pilih pembagian data harian, mingguan, atau bulanan sesuai filter dashboard.
    private static List<ChartPointDto> BuildChart(
        IReadOnlyCollection<LedgerEntry> entries,
        string period,
        DateTime now)
    {
        return period switch
        {
            "daily" => BuildDailyChart(entries, now),
            "weekly" => BuildWeeklyChart(entries, now),
            "monthly" => BuildMonthlyChart(entries, now),
            _ => [],
        };
    }

    private static List<ChartPointDto> BuildDailyChart(
        IReadOnlyCollection<LedgerEntry> entries,
        DateTime now)
    {
        var start = now.Date.AddDays(-13);
        return Enumerable.Range(0, 14)
            .Select(offset =>
            {
                var pointStart = start.AddDays(offset);
                var pointEnd = pointStart.AddDays(1);
                var totals = CalculatePeriodTotals(entries, pointStart, pointEnd);
                return new ChartPointDto(
                    pointStart.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture),
                    pointStart.ToString("dd MMM", IndonesianCulture),
                    totals.Income,
                    totals.Expense);
            })
            .ToList();
    }

    private static List<ChartPointDto> BuildWeeklyChart(
        IReadOnlyCollection<LedgerEntry> entries,
        DateTime now)
    {
        var start = StartOfWeek(now.Date).AddDays(-49);
        return Enumerable.Range(0, 8)
            .Select(offset =>
            {
                var pointStart = start.AddDays(offset * 7);
                var pointEnd = pointStart.AddDays(7);
                var totals = CalculatePeriodTotals(entries, pointStart, pointEnd);
                return new ChartPointDto(
                    pointStart.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture),
                    $"{pointStart:dd MMM}",
                    totals.Income,
                    totals.Expense);
            })
            .ToList();
    }

    private static List<ChartPointDto> BuildMonthlyChart(
        IReadOnlyCollection<LedgerEntry> entries,
        DateTime now)
    {
        var start = new DateTime(now.Year, now.Month, 1).AddMonths(-11);
        return Enumerable.Range(0, 12)
            .Select(offset =>
            {
                var pointStart = start.AddMonths(offset);
                var pointEnd = pointStart.AddMonths(1);
                var totals = CalculatePeriodTotals(entries, pointStart, pointEnd);
                return new ChartPointDto(
                    pointStart.ToString("yyyy-MM", CultureInfo.InvariantCulture),
                    pointStart.ToString("MMM yy", IndonesianCulture),
                    totals.Income,
                    totals.Expense);
            })
            .ToList();
    }

    private static TransactionHighlightDto? ToHighlight(LedgerEntry? entry)
    {
        if (entry is null)
        {
            return null;
        }

        return new TransactionHighlightDto(
            entry.Id,
            entry.Description,
            Money.FromCents(entry.AmountCents),
            entry.Category?.Name ?? "Tanpa jenis",
            entry.Subcategory?.Name ?? "Tanpa subjenis",
            entry.OccurredAt);
    }

    // Cari kategori yang paling sering digunakan untuk satu tipe transaksi.
    private static CategoryInsightDto? BuildFrequentCategory(
        IEnumerable<LedgerEntry> entries,
        EntryKind kind)
    {
        var group = entries
            .Where(item => item.Kind == kind && item.Category is not null)
            .GroupBy(item => item.CategoryId)
            .Select(items => new
            {
                Category = items.First().Category!,
                Count = items.Count(),
                Total = items.Sum(item => item.AmountCents),
            })
            .OrderByDescending(item => item.Count)
            .ThenByDescending(item => item.Total)
            .FirstOrDefault();

        return group is null
            ? null
            : new CategoryInsightDto(
                group.Category.Id,
                group.Category.Name,
                group.Category.BadgeColor,
                group.Count,
                Money.FromCents(group.Total));
    }

    // Buat persentase enam kategori pengeluaran terbesar untuk grafik bulan ini.
    private static List<SpendingSliceDto> BuildSpendingBreakdown(
        IEnumerable<LedgerEntry> entries,
        DateTime start,
        DateTime end)
    {
        var groups = entries
            .Where(item =>
            {
                var occurredAt = item.OccurredAt.ToLocalTime().DateTime;
                return item.Kind == EntryKind.Expense
                    && item.Category is not null
                    && occurredAt >= start
                    && occurredAt < end;
            })
            .GroupBy(item => item.CategoryId)
            .Select(items => new
            {
                Category = items.First().Category!,
                Total = items.Sum(item => item.AmountCents),
            })
            .OrderByDescending(item => item.Total)
            .Take(6)
            .ToList();
        var overall = groups.Sum(item => item.Total);

        return groups.Select(item => new SpendingSliceDto(
                item.Category.Id,
                item.Category.Name,
                item.Category.BadgeColor,
                Money.FromCents(item.Total),
                overall == 0
                    ? 0
                    : decimal.Round(item.Total * 100m / overall, 1, MidpointRounding.AwayFromZero)))
            .ToList();
    }

    private static DateTime StartOfWeek(DateTime date)
    {
        var offset = ((int)date.DayOfWeek + 6) % 7;
        return date.Date.AddDays(-offset);
    }
}
