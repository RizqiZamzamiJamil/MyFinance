// Pilihan jenis entry yang dapat disimpan di ledger keuangan.
namespace RizamFinance.Domain.Models;

public enum EntryKind
{
    Income = 1,
    Expense = 2,
    BalanceAdjustment = 3,
}
