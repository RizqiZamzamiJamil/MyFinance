// Menyimpan token buka kunci sementara dan membatasi percobaan PIN selama aplikasi berjalan.
using System.Security.Cryptography;
using System.Text;

namespace RizamFinance.Infrastructure.Services;

public sealed class AppUnlockSession(TimeProvider timeProvider)
{
    private const int MaximumFailedAttempts = 5;
    private static readonly TimeSpan LockoutDuration = TimeSpan.FromSeconds(30);
    private readonly object _sync = new();
    private readonly TimeProvider _timeProvider = timeProvider;
    private string? _activeToken;
    private int _failedAttempts;
    private DateTimeOffset? _lockedUntil;

    // Token sengaja diganti setelah pengaturan PIN berubah agar sesi lama langsung tidak berlaku.
    public string IssueToken()
    {
        var token = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32));
        lock (_sync)
        {
            _activeToken = token;
            _failedAttempts = 0;
            _lockedUntil = null;
        }

        return token;
    }

    public bool IsValid(string? candidate)
    {
        lock (_sync)
        {
            if (string.IsNullOrEmpty(_activeToken) || string.IsNullOrEmpty(candidate))
            {
                return false;
            }

            var expectedBytes = Encoding.UTF8.GetBytes(_activeToken);
            var candidateBytes = Encoding.UTF8.GetBytes(candidate);
            return expectedBytes.Length == candidateBytes.Length
                && CryptographicOperations.FixedTimeEquals(expectedBytes, candidateBytes);
        }
    }

    public int GetRetryAfterSeconds()
    {
        lock (_sync)
        {
            if (_lockedUntil is null)
            {
                return 0;
            }

            var remaining = _lockedUntil.Value - _timeProvider.GetUtcNow();
            if (remaining <= TimeSpan.Zero)
            {
                _lockedUntil = null;
                _failedAttempts = 0;
                return 0;
            }

            return Math.Max(1, (int)Math.Ceiling(remaining.TotalSeconds));
        }
    }

    public void RegisterFailedAttempt()
    {
        lock (_sync)
        {
            _failedAttempts++;
            if (_failedAttempts >= MaximumFailedAttempts)
            {
                _failedAttempts = 0;
                _lockedUntil = _timeProvider.GetUtcNow().Add(LockoutDuration);
            }
        }
    }

    public void Clear()
    {
        lock (_sync)
        {
            _activeToken = null;
            _failedAttempts = 0;
            _lockedUntil = null;
        }
    }
}
