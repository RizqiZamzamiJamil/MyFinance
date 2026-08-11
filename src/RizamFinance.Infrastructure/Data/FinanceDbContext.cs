// Konfigurasi tabel SQLite dan hubungan antar-model menggunakan Entity Framework Core.
using Microsoft.EntityFrameworkCore;
using RizamFinance.Domain.Models;

namespace RizamFinance.Infrastructure.Data;

public sealed class FinanceDbContext(DbContextOptions<FinanceDbContext> options) : DbContext(options)
{
    public DbSet<LedgerEntry> LedgerEntries => Set<LedgerEntry>();

    public DbSet<TransactionCategory> Categories => Set<TransactionCategory>();

    public DbSet<TransactionSubcategory> Subcategories => Set<TransactionSubcategory>();

    public DbSet<FinanceSettings> Settings => Set<FinanceSettings>();

    // Tentukan nama tabel, panjang kolom, index, dan aturan relasi database.
    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        var entry = modelBuilder.Entity<LedgerEntry>();
        entry.ToTable("LedgerEntries");
        entry.HasKey(item => item.Id);
        entry.Property(item => item.Kind).HasConversion<string>().HasMaxLength(32);
        entry.Property(item => item.Description).HasMaxLength(240);
        entry.HasIndex(item => item.OccurredAt);
        entry.HasIndex(item => item.Kind);
        // Kategori atau subkategori tidak boleh dihapus selama masih dipakai ledger.
        entry.HasOne(item => item.Category)
            .WithMany(category => category.Entries)
            .HasForeignKey(item => item.CategoryId)
            .OnDelete(DeleteBehavior.Restrict);
        entry.HasOne(item => item.Subcategory)
            .WithMany(subcategory => subcategory.Entries)
            .HasForeignKey(item => item.SubcategoryId)
            .OnDelete(DeleteBehavior.Restrict);

        var category = modelBuilder.Entity<TransactionCategory>();
        category.ToTable("TransactionCategories");
        category.HasKey(item => item.Id);
        category.Property(item => item.Name).HasMaxLength(60).UseCollation("NOCASE");
        category.Property(item => item.Type).HasConversion<string>().HasMaxLength(16);
        category.Property(item => item.BadgeColor).HasMaxLength(7);
        // Nama jenis harus unik di dalam kelompok pemasukan atau pengeluaran.
        category.HasIndex(item => new { item.Type, item.Name }).IsUnique();

        var subcategory = modelBuilder.Entity<TransactionSubcategory>();
        subcategory.ToTable("TransactionSubcategories");
        subcategory.HasKey(item => item.Id);
        subcategory.Property(item => item.Name).HasMaxLength(60).UseCollation("NOCASE");
        subcategory.HasIndex(item => new { item.CategoryId, item.Name }).IsUnique();
        // Jika jenis belum dipakai dan dihapus, seluruh subjenis di bawahnya ikut dihapus.
        subcategory.HasOne(item => item.Category)
            .WithMany(categoryItem => categoryItem.Subcategories)
            .HasForeignKey(item => item.CategoryId)
            .OnDelete(DeleteBehavior.Cascade);

        var settings = modelBuilder.Entity<FinanceSettings>();
        settings.ToTable("FinanceSettings");
        settings.HasKey(item => item.Id);
        settings.Property(item => item.Id).ValueGeneratedNever();
        settings.Property(item => item.PinHash).HasMaxLength(128);
        settings.Property(item => item.PinSalt).HasMaxLength(64);
    }
}
