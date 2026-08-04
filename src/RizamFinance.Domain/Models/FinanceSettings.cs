// Data pengaturan tunggal untuk target saldo minimum dan status peringatannya.
namespace RizamFinance.Domain.Models;

public sealed class FinanceSettings
{
    public const int SingletonId = 1;

    public int Id { get; set; } = SingletonId;

    public long MinimumBalanceCents { get; set; }

    public bool AlertActive { get; set; }

    public DateTimeOffset UpdatedAt { get; set; }
}
