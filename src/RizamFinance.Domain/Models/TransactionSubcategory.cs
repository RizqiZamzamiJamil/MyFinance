// Bentuk transaksi di bawah satu jenis, misalnya Bensin di bawah Transportasi.
namespace RizamFinance.Domain.Models;

public sealed class TransactionSubcategory
{
    public Guid Id { get; set; }

    public Guid CategoryId { get; set; }

    public TransactionCategory Category { get; set; } = null!;

    public string Name { get; set; } = string.Empty;

    public DateTimeOffset CreatedAt { get; set; }

    public DateTimeOffset UpdatedAt { get; set; }

    public ICollection<LedgerEntry> Entries { get; set; } = [];
}
