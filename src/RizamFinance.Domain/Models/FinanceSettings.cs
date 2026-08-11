// Data pengaturan tunggal untuk target saldo, peringatan, dan kunci PIN aplikasi.
namespace RizamFinance.Domain.Models;

public sealed class FinanceSettings
{
    public const int SingletonId = 1;

    public int Id { get; set; } = SingletonId;

    public long MinimumBalanceCents { get; set; }

    public bool AlertActive { get; set; }

    public bool AppLockEnabled { get; set; }

    public string? PinHash { get; set; }

    public string? PinSalt { get; set; }

    public int PinIterations { get; set; }

    public DateTimeOffset UpdatedAt { get; set; }
}
