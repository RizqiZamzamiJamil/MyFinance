// Aturan untuk menentukan status aman, mendekati target, atau di bawah target saldo.
namespace RizamFinance.Domain.Rules;

public static class BalanceAlertPolicy
{
    private const decimal ApproachPercentage = 0.10m;
    private const decimal RecoveryPercentage = 0.20m;

    // Tentukan status alert dari saldo, target minimum, dan status alert sebelumnya.
    public static BalanceAlertEvaluation Evaluate(
        long balanceCents,
        long minimumBalanceCents,
        bool wasActive)
    {
        if (minimumBalanceCents <= 0)
        {
            return BalanceAlertEvaluation.Disabled;
        }

        var approachThreshold = AddPercentage(minimumBalanceCents, ApproachPercentage);
        var recoveryThreshold = AddPercentage(minimumBalanceCents, RecoveryPercentage);
        // Alert muncul pada 10% di atas target dan baru hilang setelah mencapai 20% di atas target.
        var active = wasActive
            ? balanceCents < recoveryThreshold
            : balanceCents <= approachThreshold;

        if (!active)
        {
            return new(false, "safe", approachThreshold, recoveryThreshold, null);
        }

        var isCritical = balanceCents <= minimumBalanceCents;
        var message = isCritical
            ? "Segeralah berhemat. Saldo Anda sudah menyentuh atau berada di bawah target minimal."
            : "Segeralah berhemat. Saldo Anda mulai mendekati target minimal.";

        return new(
            true,
            isCritical ? "critical" : "warning",
            approachThreshold,
            recoveryThreshold,
            message);
    }

    private static long AddPercentage(long value, decimal percentage)
    {
        var addition = decimal.Round(value * percentage, 0, MidpointRounding.AwayFromZero);
        return checked(value + decimal.ToInt64(addition));
    }
}

public sealed record BalanceAlertEvaluation(
    bool Active,
    string Severity,
    long ApproachThresholdCents,
    long RecoveryThresholdCents,
    string? Message)
{
    public static BalanceAlertEvaluation Disabled { get; } = new(false, "disabled", 0, 0, null);
}
