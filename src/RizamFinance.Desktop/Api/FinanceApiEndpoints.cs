// Daftar endpoint HTTP yang digunakan financeApi React untuk mengakses data keuangan.
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;
using RizamFinance.Domain.Contracts;
using RizamFinance.Infrastructure.Services;

namespace RizamFinance.Desktop.Api;

public static class FinanceApiEndpoints
{
    // Daftarkan seluruh route /api dan teruskan prosesnya ke FinanceService.
    public static IEndpointRouteBuilder MapFinanceApi(this IEndpointRouteBuilder endpoints)
    {
        var api = endpoints.MapGroup("/api");

        // Endpoint keamanan tetap dapat dibuka sebelum pengguna memiliki token sesi.
        api.MapGet("/health", () => Results.Ok(new { status = "healthy" }));
        api.MapGet("/security/status", async (
            AppSecurityService securityService,
            CancellationToken cancellationToken) =>
            Results.Ok(await securityService.GetStatusAsync(cancellationToken)));
        api.MapPost("/security/setup", async (
            AppSecurityService securityService,
            PinSetupRequest request,
            CancellationToken cancellationToken) =>
            Results.Ok(await securityService.EnableAsync(request, cancellationToken)));
        api.MapPost("/security/unlock", async (
            AppSecurityService securityService,
            PinUnlockRequest request,
            CancellationToken cancellationToken) =>
            Results.Ok(await securityService.UnlockAsync(request, cancellationToken)));
        api.MapPut("/security/pin", async (
            AppSecurityService securityService,
            PinChangeRequest request,
            CancellationToken cancellationToken) =>
            Results.Ok(await securityService.ChangePinAsync(request, cancellationToken)));
        api.MapPost("/security/disable", async (
            AppSecurityService securityService,
            PinDisableRequest request,
            CancellationToken cancellationToken) =>
            Results.Ok(await securityService.DisableAsync(request, cancellationToken)));

        // Endpoint untuk mengambil seluruh isi dashboard.
        api.MapGet("/dashboard", async (
            FinanceService service,
            string? chartPeriod,
            CancellationToken cancellationToken) =>
            Results.Ok(await service.GetDashboardAsync(chartPeriod ?? "daily", cancellationToken)));

        // Endpoint daftar, tambah, ubah, dan hapus transaksi.
        api.MapGet("/transactions", async (
            FinanceService service,
            string? type,
            Guid? categoryId,
            string? search,
            DateTimeOffset? from,
            DateTimeOffset? to,
            int? limit,
            CancellationToken cancellationToken) =>
            Results.Ok(await service.GetTransactionsAsync(
                new TransactionQuery(type, categoryId, search, from, to, limit ?? 250),
                cancellationToken)));
        api.MapPost("/transactions", async (
            FinanceService service,
            TransactionRequest request,
            CancellationToken cancellationToken) =>
        {
            var created = await service.CreateTransactionAsync(request, cancellationToken);
            return Results.Created($"/api/transactions/{created.Id}", created);
        });
        api.MapPut("/transactions/{id:guid}", async (
            FinanceService service,
            Guid id,
            TransactionRequest request,
            CancellationToken cancellationToken) =>
            Results.Ok(await service.UpdateTransactionAsync(id, request, cancellationToken)));
        api.MapDelete("/transactions/{id:guid}", async (
            FinanceService service,
            Guid id,
            CancellationToken cancellationToken) =>
        {
            await service.DeleteTransactionAsync(id, cancellationToken);
            return Results.NoContent();
        });

        // Endpoint untuk mengubah saldo melalui entry penyesuaian di ledger.
        api.MapPost("/balance", async (
            FinanceService service,
            BalanceRequest request,
            CancellationToken cancellationToken) =>
            Results.Ok(await service.SetBalanceAsync(request, cancellationToken)));

        // Endpoint untuk membaca dan mengubah target saldo minimum.
        api.MapGet("/settings/financial", async (
            FinanceService service,
            CancellationToken cancellationToken) =>
            Results.Ok(await service.GetFinancialSettingsAsync(cancellationToken)));
        api.MapPut("/settings/financial", async (
            FinanceService service,
            FinancialTargetRequest request,
            CancellationToken cancellationToken) =>
            Results.Ok(await service.UpdateFinancialTargetAsync(request, cancellationToken)));

        // Endpoint daftar, tambah, ubah, dan hapus jenis transaksi.
        api.MapGet("/categories", async (
            FinanceService service,
            string? type,
            CancellationToken cancellationToken) =>
            Results.Ok(await service.GetCategoriesAsync(type, cancellationToken)));
        api.MapPost("/categories", async (
            FinanceService service,
            CategoryRequest request,
            CancellationToken cancellationToken) =>
        {
            var created = await service.CreateCategoryAsync(request, cancellationToken);
            return Results.Created($"/api/categories/{created.Id}", created);
        });
        api.MapPut("/categories/{id:guid}", async (
            FinanceService service,
            Guid id,
            CategoryRequest request,
            CancellationToken cancellationToken) =>
            Results.Ok(await service.UpdateCategoryAsync(id, request, cancellationToken)));
        api.MapDelete("/categories/{id:guid}", async (
            FinanceService service,
            Guid id,
            CancellationToken cancellationToken) =>
        {
            await service.DeleteCategoryAsync(id, cancellationToken);
            return Results.NoContent();
        });

        // Endpoint tambah, ubah, dan hapus subjenis transaksi.
        api.MapPost("/categories/{categoryId:guid}/subcategories", async (
            FinanceService service,
            Guid categoryId,
            SubcategoryRequest request,
            CancellationToken cancellationToken) =>
        {
            var created = await service.CreateSubcategoryAsync(categoryId, request, cancellationToken);
            return Results.Created($"/api/subcategories/{created.Id}", created);
        });
        api.MapPut("/subcategories/{id:guid}", async (
            FinanceService service,
            Guid id,
            SubcategoryRequest request,
            CancellationToken cancellationToken) =>
            Results.Ok(await service.UpdateSubcategoryAsync(id, request, cancellationToken)));
        api.MapDelete("/subcategories/{id:guid}", async (
            FinanceService service,
            Guid id,
            CancellationToken cancellationToken) =>
        {
            await service.DeleteSubcategoryAsync(id, cancellationToken);
            return Results.NoContent();
        });

        return endpoints;
    }
}
