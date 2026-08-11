// Satu catatan keuangan yang ikut membentuk saldo pengguna.
namespace RizamFinance.Domain.Models;

public sealed class LedgerEntry
{
    public Guid Id { get; set; }

    public EntryKind Kind { get; set; }

    // Pemasukan dan pengeluaran disimpan positif; penyesuaian saldo dapat bernilai negatif.
    public long AmountCents { get; set; }

    public string Description { get; set; } = string.Empty;

    public DateTimeOffset OccurredAt { get; set; }

    // Menandai bahwa pengguna memang mengisi waktu, sehingga UI tidak menampilkan jam bawaan.
    public bool HasExplicitTime { get; set; }

    public DateTimeOffset CreatedAt { get; set; }

    public DateTimeOffset UpdatedAt { get; set; }

    public Guid? CategoryId { get; set; }

    public TransactionCategory? Category { get; set; }

    public Guid? SubcategoryId { get; set; }

    public TransactionSubcategory? Subcategory { get; set; }
}
