using Nilufer.System.Desktop.Models;

namespace Nilufer.System.Desktop.Services;

public static class SessionContext
{
    public static AuthenticatedUser? User { get; private set; }

    public static string? Token { get; private set; }

    public static IReadOnlyList<string> Permissions { get; private set; } = [];

    public static void Set(AuthenticatedUser user, string token)
    {
        User = user;
        Token = token;
        Permissions = user.Permissions ?? [];
    }

    public static void Clear()
    {
        User = null;
        Token = null;
        Permissions = [];
    }

    public static bool Can(string permission)
    {
        if (User is null)
        {
            return false;
        }

        if (string.Equals(User.Role, "owner", StringComparison.OrdinalIgnoreCase))
        {
            return true;
        }

        return Permissions.Contains(permission, StringComparer.OrdinalIgnoreCase);
    }

    public static bool CanAny(params string[] permissions) => permissions.Any(Can);

    public static string DisplayName =>
        string.IsNullOrWhiteSpace(User?.FullName) ? "there" : User.FullName.Split(' ')[0];
}
