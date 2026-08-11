// Mengelola aktivasi, verifikasi, perubahan, dan penonaktifan PIN aplikasi.
using System.Security.Cryptography;
using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using RizamFinance.Domain.Contracts;
using RizamFinance.Domain.Exceptions;
using RizamFinance.Domain.Models;
using RizamFinance.Infrastructure.Data;

namespace RizamFinance.Infrastructure.Services;

public sealed partial class AppSecurityService(
    FinanceDbContext context,
    AppUnlockSession unlockSession,
    TimeProvider timeProvider)
{
    private const int DefaultPinIterations = 210_000;
    private const int SaltSize = 16;
    private const int HashSize = 32;
    private readonly FinanceDbContext _context = context;
    private readonly AppUnlockSession _unlockSession = unlockSession;
    private readonly TimeProvider _timeProvider = timeProvider;

    public async Task<AppLockStatusDto> GetStatusAsync(CancellationToken cancellationToken = default)
    {
        var settings = await GetSettingsAsync(cancellationToken);
        return new AppLockStatusDto(settings.AppLockEnabled);
    }

    // Middleware memakai fungsi ini untuk menutup semua endpoint data ketika sesi belum dibuka.
    public async Task<bool> IsAuthorizedAsync(
        string? sessionToken,
        CancellationToken cancellationToken = default)
    {
        var settings = await GetSettingsAsync(cancellationToken);
        return !settings.AppLockEnabled || _unlockSession.IsValid(sessionToken);
    }

    public async Task<AppLockSessionDto> EnableAsync(
        PinSetupRequest request,
        CancellationToken cancellationToken = default)
    {
        ValidatePin(request.Pin);
        var settings = await GetSettingsAsync(cancellationToken);
        if (settings.AppLockEnabled)
        {
            throw new FinanceConflictException("Kunci PIN sudah aktif.");
        }

        SetPin(settings, request.Pin);
        settings.AppLockEnabled = true;
        settings.UpdatedAt = _timeProvider.GetUtcNow();
        await _context.SaveChangesAsync(cancellationToken);
        return new AppLockSessionDto(true, _unlockSession.IssueToken());
    }

    public async Task<AppLockSessionDto> UnlockAsync(
        PinUnlockRequest request,
        CancellationToken cancellationToken = default)
    {
        ValidatePin(request.Pin);
        var settings = await GetSettingsAsync(cancellationToken);
        if (!settings.AppLockEnabled)
        {
            return new AppLockSessionDto(false, null);
        }

        VerifyStoredPin(settings, request.Pin);
        return new AppLockSessionDto(true, _unlockSession.IssueToken());
    }

    public async Task<AppLockSessionDto> ChangePinAsync(
        PinChangeRequest request,
        CancellationToken cancellationToken = default)
    {
        ValidatePin(request.CurrentPin);
        ValidatePin(request.NewPin);
        if (request.CurrentPin == request.NewPin)
        {
            throw new FinanceValidationException("PIN baru harus berbeda dari PIN lama.");
        }

        var settings = await GetSettingsAsync(cancellationToken);
        EnsureEnabled(settings);
        VerifyStoredPin(settings, request.CurrentPin);
        SetPin(settings, request.NewPin);
        settings.UpdatedAt = _timeProvider.GetUtcNow();
        await _context.SaveChangesAsync(cancellationToken);
        return new AppLockSessionDto(true, _unlockSession.IssueToken());
    }

    public async Task<AppLockSessionDto> DisableAsync(
        PinDisableRequest request,
        CancellationToken cancellationToken = default)
    {
        ValidatePin(request.Pin);
        var settings = await GetSettingsAsync(cancellationToken);
        EnsureEnabled(settings);
        VerifyStoredPin(settings, request.Pin);

        settings.AppLockEnabled = false;
        settings.PinHash = null;
        settings.PinSalt = null;
        settings.PinIterations = 0;
        settings.UpdatedAt = _timeProvider.GetUtcNow();
        await _context.SaveChangesAsync(cancellationToken);
        _unlockSession.Clear();
        return new AppLockSessionDto(false, null);
    }

    private async Task<FinanceSettings> GetSettingsAsync(CancellationToken cancellationToken)
    {
        return await _context.Settings.SingleAsync(
            item => item.Id == FinanceSettings.SingletonId,
            cancellationToken);
    }

    private void VerifyStoredPin(FinanceSettings settings, string pin)
    {
        var retryAfter = _unlockSession.GetRetryAfterSeconds();
        if (retryAfter > 0)
        {
            throw new FinanceConflictException(
                $"Terlalu banyak percobaan. Coba lagi dalam {retryAfter} detik.");
        }

        if (string.IsNullOrWhiteSpace(settings.PinHash)
            || string.IsNullOrWhiteSpace(settings.PinSalt)
            || settings.PinIterations <= 0)
        {
            throw new FinanceConflictException("Konfigurasi PIN tidak valid. Nonaktifkan data aplikasi untuk mengatur ulang.");
        }

        var salt = Convert.FromBase64String(settings.PinSalt);
        var expectedHash = Convert.FromBase64String(settings.PinHash);
        var candidateHash = Rfc2898DeriveBytes.Pbkdf2(
            pin,
            salt,
            settings.PinIterations,
            HashAlgorithmName.SHA256,
            expectedHash.Length);
        if (CryptographicOperations.FixedTimeEquals(expectedHash, candidateHash))
        {
            return;
        }

        _unlockSession.RegisterFailedAttempt();
        throw new FinanceValidationException("PIN tidak sesuai.");
    }

    private static void SetPin(FinanceSettings settings, string pin)
    {
        var salt = RandomNumberGenerator.GetBytes(SaltSize);
        var hash = Rfc2898DeriveBytes.Pbkdf2(
            pin,
            salt,
            DefaultPinIterations,
            HashAlgorithmName.SHA256,
            HashSize);
        settings.PinSalt = Convert.ToBase64String(salt);
        settings.PinHash = Convert.ToBase64String(hash);
        settings.PinIterations = DefaultPinIterations;
    }

    private static void EnsureEnabled(FinanceSettings settings)
    {
        if (!settings.AppLockEnabled)
        {
            throw new FinanceConflictException("Kunci PIN belum diaktifkan.");
        }
    }

    private static void ValidatePin(string? pin)
    {
        if (pin is null || !PinRegex().IsMatch(pin))
        {
            throw new FinanceValidationException("PIN harus terdiri dari tepat 6 digit angka.");
        }
    }

    [GeneratedRegex("^[0-9]{6}$", RegexOptions.CultureInvariant)]
    private static partial Regex PinRegex();
}
