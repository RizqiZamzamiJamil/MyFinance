// Jenis error bisnis yang diterjemahkan API menjadi status 400, 404, atau 409.
namespace RizamFinance.Domain.Exceptions;

public abstract class FinanceException(string message) : Exception(message);

public sealed class FinanceValidationException(string message) : FinanceException(message);

public sealed class FinanceNotFoundException(string message) : FinanceException(message);

public sealed class FinanceConflictException(string message) : FinanceException(message);
