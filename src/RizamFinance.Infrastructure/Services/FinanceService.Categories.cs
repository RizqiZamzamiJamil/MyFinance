// Bagian FinanceService untuk menambah, membaca, mengubah, dan menghapus jenis serta subjenis transaksi.
using Microsoft.EntityFrameworkCore;
using RizamFinance.Domain.Contracts;
using RizamFinance.Domain.Exceptions;
using RizamFinance.Domain.Models;

namespace RizamFinance.Infrastructure.Services;

public sealed partial class FinanceService
{
    // Ambil jenis dan subjenis transaksi beserta jumlah transaksi yang memakainya.
    public async Task<IReadOnlyList<CategoryDto>> GetCategoriesAsync(
        string? type,
        CancellationToken cancellationToken = default)
    {
        EntryKind? requestedType = string.IsNullOrWhiteSpace(type) ? null : ParseTransactionKind(type);
        var categories = await _context.Categories
            .AsNoTracking()
            .Include(item => item.Entries)
            .Include(item => item.Subcategories)
                .ThenInclude(item => item.Entries)
            .AsSplitQuery()
            .ToListAsync(cancellationToken);

        return categories
            .Where(item => requestedType is null || item.Type == requestedType)
            .OrderBy(item => item.Type)
            .ThenBy(item => item.Name)
            .Select(item => new CategoryDto(
                item.Id,
                item.Name,
                ToApiType(item.Type),
                item.BadgeColor,
                item.Entries.Count,
                item.Subcategories
                    .OrderBy(subcategory => subcategory.Name)
                    .Select(subcategory => new SubcategoryDto(
                        subcategory.Id,
                        subcategory.Name,
                        subcategory.Entries.Count))
                    .ToList()))
            .ToList();
    }

    // Buat jenis transaksi baru setelah nama, tipe, dan warna badge dinyatakan valid.
    public async Task<CategoryDto> CreateCategoryAsync(
        CategoryRequest request,
        CancellationToken cancellationToken = default)
    {
        var type = ParseTransactionKind(request.Type);
        var name = NormalizeName(request.Name, "Nama jenis transaksi");
        var color = NormalizeColor(request.BadgeColor);

        if (await _context.Categories.AnyAsync(
                item => item.Type == type && item.Name == name,
                cancellationToken))
        {
            throw new FinanceConflictException("Jenis transaksi dengan nama tersebut sudah tersedia.");
        }

        var now = _timeProvider.GetUtcNow();
        var category = new TransactionCategory
        {
            Id = Guid.NewGuid(),
            Name = name,
            Type = type,
            BadgeColor = color,
            CreatedAt = now,
            UpdatedAt = now,
        };
        _context.Categories.Add(category);
        await _context.SaveChangesAsync(cancellationToken);

        return new CategoryDto(category.Id, category.Name, ToApiType(category.Type), category.BadgeColor, 0, []);
    }

    // Perbarui nama atau warna; tipe tidak boleh berubah jika jenis sudah dipakai transaksi.
    public async Task<CategoryDto> UpdateCategoryAsync(
        Guid id,
        CategoryRequest request,
        CancellationToken cancellationToken = default)
    {
        var category = await _context.Categories
            .Include(item => item.Entries)
            .Include(item => item.Subcategories)
                .ThenInclude(item => item.Entries)
            .AsSplitQuery()
            .SingleOrDefaultAsync(item => item.Id == id, cancellationToken)
            ?? throw new FinanceNotFoundException("Jenis transaksi tidak ditemukan.");

        var type = ParseTransactionKind(request.Type);
        var name = NormalizeName(request.Name, "Nama jenis transaksi");
        var color = NormalizeColor(request.BadgeColor);

        if (category.Type != type && category.Entries.Count > 0)
        {
            throw new FinanceConflictException(
                "Jenis pemasukan/pengeluaran tidak dapat diubah karena kategori sudah digunakan pada transaksi.");
        }

        if (await _context.Categories.AnyAsync(
                item => item.Id != id && item.Type == type && item.Name == name,
                cancellationToken))
        {
            throw new FinanceConflictException("Jenis transaksi dengan nama tersebut sudah tersedia.");
        }

        category.Name = name;
        category.Type = type;
        category.BadgeColor = color;
        category.UpdatedAt = _timeProvider.GetUtcNow();
        await _context.SaveChangesAsync(cancellationToken);

        return new CategoryDto(
            category.Id,
            category.Name,
            ToApiType(category.Type),
            category.BadgeColor,
            category.Entries.Count,
            category.Subcategories
                .OrderBy(item => item.Name)
                .Select(item => new SubcategoryDto(item.Id, item.Name, item.Entries.Count))
                .ToList());
    }

    // Hapus jenis transaksi jika belum pernah dipakai pada ledger.
    public async Task DeleteCategoryAsync(Guid id, CancellationToken cancellationToken = default)
    {
        var category = await _context.Categories
            .Include(item => item.Entries)
            .Include(item => item.Subcategories)
            .SingleOrDefaultAsync(item => item.Id == id, cancellationToken)
            ?? throw new FinanceNotFoundException("Jenis transaksi tidak ditemukan.");

        if (category.Entries.Count > 0)
        {
            throw new FinanceConflictException(
                "Jenis transaksi tidak dapat dihapus karena masih digunakan. Ubah transaksi terkait terlebih dahulu.");
        }

        _context.Categories.Remove(category);
        await _context.SaveChangesAsync(cancellationToken);
    }

    // Tambahkan subjenis baru ke jenis transaksi yang dipilih.
    public async Task<SubcategoryDto> CreateSubcategoryAsync(
        Guid categoryId,
        SubcategoryRequest request,
        CancellationToken cancellationToken = default)
    {
        var categoryExists = await _context.Categories.AnyAsync(item => item.Id == categoryId, cancellationToken);
        if (!categoryExists)
        {
            throw new FinanceNotFoundException("Jenis transaksi tidak ditemukan.");
        }

        var name = NormalizeName(request.Name, "Nama subjenis transaksi");
        if (await _context.Subcategories.AnyAsync(
                item => item.CategoryId == categoryId && item.Name == name,
                cancellationToken))
        {
            throw new FinanceConflictException("Subjenis transaksi dengan nama tersebut sudah tersedia.");
        }

        var now = _timeProvider.GetUtcNow();
        var subcategory = new TransactionSubcategory
        {
            Id = Guid.NewGuid(),
            CategoryId = categoryId,
            Name = name,
            CreatedAt = now,
            UpdatedAt = now,
        };
        _context.Subcategories.Add(subcategory);
        await _context.SaveChangesAsync(cancellationToken);

        return new SubcategoryDto(subcategory.Id, subcategory.Name, 0);
    }

    // Ubah nama subjenis tanpa memindahkannya ke jenis transaksi lain.
    public async Task<SubcategoryDto> UpdateSubcategoryAsync(
        Guid id,
        SubcategoryRequest request,
        CancellationToken cancellationToken = default)
    {
        var subcategory = await _context.Subcategories
            .Include(item => item.Entries)
            .SingleOrDefaultAsync(item => item.Id == id, cancellationToken)
            ?? throw new FinanceNotFoundException("Subjenis transaksi tidak ditemukan.");
        var name = NormalizeName(request.Name, "Nama subjenis transaksi");

        if (await _context.Subcategories.AnyAsync(
                item => item.Id != id && item.CategoryId == subcategory.CategoryId && item.Name == name,
                cancellationToken))
        {
            throw new FinanceConflictException("Subjenis transaksi dengan nama tersebut sudah tersedia.");
        }

        subcategory.Name = name;
        subcategory.UpdatedAt = _timeProvider.GetUtcNow();
        await _context.SaveChangesAsync(cancellationToken);

        return new SubcategoryDto(subcategory.Id, subcategory.Name, subcategory.Entries.Count);
    }

    // Hapus subjenis hanya jika belum pernah dipakai pada transaksi.
    public async Task DeleteSubcategoryAsync(Guid id, CancellationToken cancellationToken = default)
    {
        var subcategory = await _context.Subcategories
            .Include(item => item.Entries)
            .SingleOrDefaultAsync(item => item.Id == id, cancellationToken)
            ?? throw new FinanceNotFoundException("Subjenis transaksi tidak ditemukan.");

        if (subcategory.Entries.Count > 0)
        {
            throw new FinanceConflictException(
                "Subjenis transaksi tidak dapat dihapus karena masih digunakan pada transaksi.");
        }

        _context.Subcategories.Remove(subcategory);
        await _context.SaveChangesAsync(cancellationToken);
    }
}
