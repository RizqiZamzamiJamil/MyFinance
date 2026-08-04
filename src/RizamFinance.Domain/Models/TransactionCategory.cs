// Jenis transaksi utama, misalnya Transportasi, Makan, Gaji, atau Barang.
namespace RizamFinance.Domain.Models;

public sealed class TransactionCategory
{
    public Guid Id { get; set; }

    public string Name { get; set; } = string.Empty;

    public EntryKind Type { get; set; }

    public string BadgeColor { get; set; } = "#16d8f2";

    public DateTimeOffset CreatedAt { get; set; }

    public DateTimeOffset UpdatedAt { get; set; }

    public ICollection<TransactionSubcategory> Subcategories { get; set; } = [];

    public ICollection<LedgerEntry> Entries { get; set; } = [];
}
