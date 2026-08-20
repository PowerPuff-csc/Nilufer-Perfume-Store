using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using Nilufer.System.Desktop.Configuration;
using Nilufer.System.Desktop.Models;

namespace Nilufer.System.Desktop.Services;

public sealed class ApiClient : IDisposable
{
    public static ApiClient Instance { get; } = new();

    public static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true,
        PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower,
        NumberHandling = JsonNumberHandling.AllowReadingFromString,
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull
    };

    private readonly HttpClient httpClient;
    private string? accessToken;

    public event Action? Unauthorized;

    private ApiClient()
    {
        httpClient = new HttpClient
        {
            Timeout = TimeSpan.FromSeconds(20)
        };
        Configure(ApiSettings.BaseUrl);
    }

    public void Configure(string baseUrl)
    {
        httpClient.BaseAddress = new Uri(baseUrl.EndsWith('/') ? baseUrl : baseUrl + "/");
    }

    public void SetToken(string? token)
    {
        accessToken = token;
        httpClient.DefaultRequestHeaders.Authorization = string.IsNullOrWhiteSpace(token)
            ? null
            : new AuthenticationHeaderValue("Bearer", token);
    }

    public async Task<T> GetAsync<T>(string path)
    {
        using HttpResponseMessage response = await httpClient.GetAsync(path);
        return await ReadAsync<T>(response);
    }

    public async Task<string> GetTextAsync(string path)
    {
        using HttpResponseMessage response = await httpClient.GetAsync(path);
        return await EnsureSuccessAsync(response);
    }

    public async Task<T> PostAsync<T>(string path, object? body = null)
    {
        using HttpResponseMessage response = await httpClient.PostAsJsonAsync(path, body, JsonOptions);
        return await ReadAsync<T>(response);
    }

    public async Task PostAsync(string path, object? body = null)
    {
        using HttpResponseMessage response = await httpClient.PostAsJsonAsync(path, body, JsonOptions);
        await EnsureSuccessAsync(response);
    }

    public async Task<T> PutAsync<T>(string path, object? body = null)
    {
        using HttpResponseMessage response = await httpClient.PutAsJsonAsync(path, body, JsonOptions);
        return await ReadAsync<T>(response);
    }

    public async Task DeleteAsync(string path)
    {
        using HttpResponseMessage response = await httpClient.DeleteAsync(path);
        await EnsureSuccessAsync(response);
    }

    public async Task<T> PatchAsync<T>(string path, object? body = null)
    {
        using var request = new HttpRequestMessage(HttpMethod.Patch, path)
        {
            Content = JsonContent.Create(body, options: JsonOptions)
        };
        using HttpResponseMessage response = await httpClient.SendAsync(request);
        return await ReadAsync<T>(response);
    }

    public async Task PatchAsync(string path, object? body = null)
    {
        using var request = new HttpRequestMessage(HttpMethod.Patch, path)
        {
            Content = JsonContent.Create(body, options: JsonOptions)
        };
        using HttpResponseMessage response = await httpClient.SendAsync(request);
        await EnsureSuccessAsync(response);
    }

    public async Task UploadFileAsync(string path, string filePath)
    {
        using var content = new MultipartFormDataContent();
        await using FileStream stream = File.OpenRead(filePath);
        content.Add(new StreamContent(stream), "file", Path.GetFileName(filePath));
        using HttpRequestMessage request = new(HttpMethod.Post, path) { Content = content };
        using HttpResponseMessage response = await httpClient.SendAsync(request);
        await EnsureSuccessAsync(response);
    }

    public async Task<LoginResult> LoginAsync(LoginRequest request)
    {
        try
        {
            ApiEnvelope<LoginPayload>? payload = await PostAsync<ApiEnvelope<LoginPayload>>(
                "admin/auth/login",
                request);

            if (payload?.Data?.User is null || string.IsNullOrWhiteSpace(payload.Data.Token))
            {
                return new LoginResult
                {
                    Succeeded = false,
                    Message = payload?.Message ?? "The server returned an incomplete sign-in response."
                };
            }

            SetToken(payload.Data.Token);
            SessionContext.Set(payload.Data.User, payload.Data.Token);

            return new LoginResult
            {
                Succeeded = true,
                Message = payload.Message ?? "Admin login successful.",
                AccessToken = payload.Data.Token,
                User = payload.Data.User
            };
        }
        catch (ApiException exception)
        {
            return new LoginResult { Succeeded = false, Message = exception.Message };
        }
        catch (HttpRequestException)
        {
            return new LoginResult
            {
                Succeeded = false,
                Message = "Cannot reach the NİLÜFER backend. Start Laravel with php artisan serve."
            };
        }
        catch (TaskCanceledException)
        {
            return new LoginResult
            {
                Succeeded = false,
                Message = "The server took too long to respond. Please try again."
            };
        }
    }

    public async Task LogoutAsync()
    {
        try
        {
            if (!string.IsNullOrWhiteSpace(accessToken))
            {
                await PostAsync("admin/auth/logout");
            }
        }
        catch (Exception)
        {
            // Token may already be invalid; still clear the local session.
        }
        finally
        {
            SetToken(null);
            SessionContext.Clear();
        }
    }

    private async Task<T> ReadAsync<T>(HttpResponseMessage response)
    {
        string body = await EnsureSuccessAsync(response);
        T? value = JsonSerializer.Deserialize<T>(body, JsonOptions);
        return value ?? throw new ApiException("The server returned an empty response.", (int)response.StatusCode);
    }

    private async Task<string> EnsureSuccessAsync(HttpResponseMessage response)
    {
        string body = await response.Content.ReadAsStringAsync();

        if (response.StatusCode == global::System.Net.HttpStatusCode.Unauthorized)
        {
            string path = response.RequestMessage?.RequestUri?.AbsolutePath ?? "";
            if (!path.Contains("/auth/login", StringComparison.OrdinalIgnoreCase))
            {
                Unauthorized?.Invoke();
            }

            throw new ApiException("Your session expired. Please sign in again.", 401);
        }

        if (response.IsSuccessStatusCode)
        {
            return body;
        }

        string message = $"The backend returned {(int)response.StatusCode}.";
        string? details = null;

        try
        {
            using JsonDocument document = JsonDocument.Parse(body);
            if (document.RootElement.TryGetProperty("message", out JsonElement messageElement))
            {
                message = messageElement.GetString() ?? message;
            }

            if (document.RootElement.TryGetProperty("errors", out JsonElement errors))
            {
                var builder = new StringBuilder();
                foreach (JsonProperty field in errors.EnumerateObject())
                {
                    foreach (JsonElement item in field.Value.EnumerateArray())
                    {
                        builder.AppendLine($"{field.Name}: {item.GetString()}");
                    }
                }

                details = builder.ToString().Trim();
                if (!string.IsNullOrWhiteSpace(details))
                {
                    message = $"{message}\n{details}";
                }
            }
        }
        catch (JsonException)
        {
            details = body;
        }

        throw new ApiException(message, (int)response.StatusCode, details);
    }

    public void Dispose() => httpClient.Dispose();
}

public sealed class ApiEnvelope<T>
{
    public T? Data { get; set; }

    public string? Message { get; set; }
}

public sealed class ApiList<T>
{
    public List<T> Data { get; set; } = [];

    public InventoryMeta? Meta { get; set; }
}

public sealed class LoginPayload
{
    public AuthenticatedUser? User { get; set; }

    public string? Token { get; set; }
}
