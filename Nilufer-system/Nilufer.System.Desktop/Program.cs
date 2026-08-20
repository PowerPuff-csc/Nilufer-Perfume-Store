using Nilufer.System.Desktop.Configuration;
using Nilufer.System.Desktop.Infrastructure;
using Nilufer.System.Desktop.Models;
using Nilufer.System.Desktop.Services;
using Nilufer.System.Desktop.Views;

namespace Nilufer.System.Desktop;

static class Program
{
    [STAThread]
    static void Main()
    {
        ApplicationConfiguration.Initialize();
        Application.SetUnhandledExceptionMode(UnhandledExceptionMode.CatchException);
        Application.ThreadException += (_, e) =>
            MessageBox.Show(e.Exception.Message, "NİLÜFER", MessageBoxButtons.OK, MessageBoxIcon.Warning);
        ApiSettings.Load();
        Maison.Ensure();
        ApiClient.Instance.Configure(ApiSettings.BaseUrl);
        Application.Run(new Form1());
    }
}
