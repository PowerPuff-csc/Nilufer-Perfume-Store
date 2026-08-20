using System.Text.Json;

namespace Nilufer.System.Desktop.Configuration;

public static class ApiSettings
{
    public static string BaseUrl { get; private set; } = "http://127.0.0.1:8000/api/v1/";

    public static Uri BaseUri => new(BaseUrl);

    public static void Load()
    {
        string path = Path.Combine(AppContext.BaseDirectory, "appsettings.json");
        if (File.Exists(path))
        {
            using JsonDocument document = JsonDocument.Parse(File.ReadAllText(path));
            if (document.RootElement.TryGetProperty("Api", out JsonElement api)
                && api.TryGetProperty("BaseUrl", out JsonElement url)
                && url.GetString() is { Length: > 0 } configured)
            {
                BaseUrl = configured;
            }
        }

        string? env = Environment.GetEnvironmentVariable("NILUFER_API_BASE_URL");
        if (!string.IsNullOrWhiteSpace(env))
        {
            BaseUrl = env.Trim();
        }

        if (!BaseUrl.EndsWith('/'))
        {
            BaseUrl += "/";
        }
    }
}
