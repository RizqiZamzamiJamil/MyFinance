// Bentuk data yang digunakan backend .NET dan financeApi React saat bertukar informasi.
namespace RizamFinance.Domain.Contracts;

// Data yang wajib dikirim frontend ketika membuat atau mengubah transaksi.
public sealed record TransactionRequest(
    string Type,
    decimal Amount,
    Guid CategoryId,
    Guid SubcategoryId,
    string Description,
    DateTimeOffset OccurredAt,
    bool HasExplicitTime);

public sealed record CategoryRequest(string Name, string Type, string BadgeColor);

public sealed record SubcategoryRequest(string Name);

public sealed record BalanceRequest(decimal Balance, string Description);

public sealed record FinancialTargetRequest(decimal MinimumBalance);

// Request keamanan dipisahkan agar PIN lama hanya diminta pada operasi yang sensitif.
public sealed record PinSetupRequest(string Pin);

public sealed record PinUnlockRequest(string Pin);

public sealed record PinChangeRequest(string CurrentPin, string NewPin);

public sealed record PinDisableRequest(string Pin);

public sealed record AppLockStatusDto(bool IsEnabled);

// Token sesi hanya berlaku selama proses aplikasi desktop masih berjalan.
public sealed record AppLockSessionDto(bool IsEnabled, string? SessionToken);

// Filter opsional yang diterima endpoint riwayat transaksi.
public sealed record TransactionQuery(
    string? Type = null,
    Guid? CategoryId = null,
    string? Search = null,
    DateTimeOffset? From = null,
    DateTimeOffset? To = null,
    int Limit = 250);

public sealed record LookupDto(Guid Id, string Name);

// Bentuk transaksi yang dikirim backend dan langsung digunakan oleh frontend.
public sealed record TransactionDto(
    Guid Id,
    string Type,
    decimal Amount,
    decimal SignedAmount,
    string Description,
    DateTimeOffset OccurredAt,
    bool HasExplicitTime,
    LookupDto? Category,
    LookupDto? Subcategory,
    string BadgeColor);

public sealed record TransactionListDto(IReadOnlyList<TransactionDto> Items, int Total);

public sealed record SubcategoryDto(Guid Id, string Name, int TransactionCount);

public sealed record CategoryDto(
    Guid Id,
    string Name,
    string Type,
    string BadgeColor,
    int TransactionCount,
    IReadOnlyList<SubcategoryDto> Subcategories);

public sealed record FinancialSettingsDto(
    decimal CurrentBalance,
    decimal MinimumBalance,
    bool AlertActive,
    decimal ApproachThreshold,
    decimal RecoveryThreshold);

public sealed record PeriodTotalsDto(decimal Income, decimal Expense, decimal Net);

public sealed record PeriodOverviewDto(
    PeriodTotalsDto Today,
    PeriodTotalsDto Week,
    PeriodTotalsDto Month,
    PeriodTotalsDto Year);

public sealed record ChartPointDto(string Key, string Label, decimal Income, decimal Expense);

public sealed record TransactionHighlightDto(
    Guid Id,
    string Description,
    decimal Amount,
    string Category,
    string Subcategory,
    DateTimeOffset OccurredAt);

public sealed record CategoryInsightDto(
    Guid Id,
    string Name,
    string BadgeColor,
    int Count,
    decimal Total);

public sealed record SpendingSliceDto(Guid Id, string Name, string Color, decimal Total, decimal Percentage);

public sealed record BalanceAlertDto(
    bool Active,
    string Severity,
    string? Message,
    decimal MinimumBalance,
    decimal ApproachThreshold,
    decimal RecoveryThreshold);

// Seluruh data dashboard dikirim sekaligus agar halaman cukup memanggil satu endpoint.
public sealed record DashboardDto(
    decimal CurrentBalance,
    PeriodOverviewDto Overview,
    IReadOnlyList<ChartPointDto> Chart,
    TransactionHighlightDto? LargestIncome,
    TransactionHighlightDto? LargestExpense,
    CategoryInsightDto? FrequentIncomeCategory,
    CategoryInsightDto? FrequentExpenseCategory,
    IReadOnlyList<SpendingSliceDto> SpendingBreakdown,
    IReadOnlyList<TransactionDto> RecentTransactions,
    BalanceAlertDto Alert,
    string ChartPeriod);
