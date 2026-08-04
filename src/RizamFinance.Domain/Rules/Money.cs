// Fungsi konversi nominal Rupiah ke satuan integer yang aman disimpan di database.
namespace RizamFinance.Domain.Rules;

public static class Money
{
    public const decimal MaximumAbsoluteAmount = 9_000_000_000_000m;

    // Ubah decimal ke integer agar perhitungan saldo tidak terkena error floating-point.
    public static long ToCents(decimal value, bool allowNegative = false)
    {
        if (!allowNegative && value < 0)
        {
            throw new ArgumentOutOfRangeException(nameof(value), "Nominal tidak boleh negatif.");
        }

        if (Math.Abs(value) > MaximumAbsoluteAmount)
        {
            throw new ArgumentOutOfRangeException(nameof(value), "Nominal melewati batas yang didukung.");
        }

        var rounded = decimal.Round(value, 2, MidpointRounding.AwayFromZero);
        if (rounded != value)
        {
            throw new ArgumentException("Nominal hanya boleh memiliki maksimal dua angka desimal.", nameof(value));
        }

        return decimal.ToInt64(rounded * 100m);
    }

    public static decimal FromCents(long cents) => cents / 100m;
}
