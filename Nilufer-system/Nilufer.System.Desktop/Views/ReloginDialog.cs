using Nilufer.System.Desktop.Infrastructure;
using Nilufer.System.Desktop.Models;
using Nilufer.System.Desktop.Services;

namespace Nilufer.System.Desktop.Views;

internal sealed class ReloginDialog : Form
{
    private readonly TextBox email = Ui.Field(320);
    private readonly TextBox password = Ui.Field(320);
    private readonly TextBox code = Ui.Field(320);
    private readonly Label status = Ui.Hint("Your session expired. Sign in again to keep working.");

    public ReloginDialog()
    {
        Text = "Sign in again";
        Ui.StyleDialog(this, 420, 340);
        password.UseSystemPasswordChar = true;
        email.Text = SessionContext.User?.Email ?? "";
        var save = Ui.Primary("Sign in", 140, 36);
        save.Click += async (_, _) => await SignInAsync();
        AcceptButton = save;
        var layout = Ui.Stack();
        layout.Controls.AddRange([
            status,
            Ui.Hint("Email"), email,
            Ui.Hint("Password"), password,
            Ui.Hint("Authenticator code"), code
        ]);
        Controls.Add(layout);
        Controls.Add(Ui.DialogFooter(save));
    }

    private async Task SignInAsync()
    {
        if (string.IsNullOrWhiteSpace(email.Text) || string.IsNullOrWhiteSpace(password.Text))
        {
            MessageBox.Show("Enter email and password.", "NİLÜFER", MessageBoxButtons.OK, MessageBoxIcon.Warning);
            return;
        }

        LoginResult result = await ApiClient.Instance.LoginAsync(new LoginRequest
        {
            Email = email.Text.Trim(),
            Password = password.Text,
            Code = string.IsNullOrWhiteSpace(code.Text) ? null : code.Text.Trim()
        });

        if (!result.Succeeded)
        {
            MessageBox.Show(result.Message, "Sign in failed", MessageBoxButtons.OK, MessageBoxIcon.Warning);
            return;
        }

        DialogResult = DialogResult.OK;
    }
}
