import { useEffect, useState } from "react";
import AccountFrame from "../components/AccountFrame";
import { updatePassword } from "../api/auth";
import { firstValidationMessage } from "../api/errors";
import { useAuth } from "../context/AuthContext";

export default function AccountProfile() {
  const { user, updateProfile } = useAuth();
  const [name, setName] = useState(user?.name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [password, setPassword] = useState({
    current_password: "",
    password: "",
    password_confirmation: "",
  });

  useEffect(() => {
    if (!user) return;
    setName(user.name || "");
    setPhone(user.phone || "");
  }, [user]);

  return (
    <AccountFrame
      title="Profile"
      lead="The name on the door, and the key that opens it."
      path="/account/profile"
      description="Update your NİLÜFER account."
      signInCopy="Sign in to edit your profile."
    >
      <div className="account-split account-profile-split">
        <form
          className="account-panel account-form luxury-scroll"
          onSubmit={async (event) => {
            event.preventDefault();
            setError("");
            setMessage("");
            try {
              await updateProfile({ name, phone });
              setMessage("Profile saved.");
            } catch (err) {
              setError(firstValidationMessage(err));
            }
          }}
        >
          <h2>Details</h2>
          <label>
            <span>Name</span>
            <input value={name} onChange={(event) => setName(event.target.value)} required />
          </label>
          <label>
            <span>Email</span>
            <input value={user?.email || ""} disabled />
          </label>
          <label>
            <span>Phone</span>
            <input value={phone} onChange={(event) => setPhone(event.target.value)} />
          </label>
          <div className="account-form-foot">
            {message && <p className="status-message">{message}</p>}
            {error && <p className="form-error">{error}</p>}
            <button className="button" type="submit">Save profile</button>
          </div>
        </form>

        <form
          className="account-panel account-form luxury-scroll"
          onSubmit={async (event) => {
            event.preventDefault();
            setError("");
            setMessage("");
            try {
              await updatePassword(password);
              setMessage("Password updated.");
              setPassword({ current_password: "", password: "", password_confirmation: "" });
            } catch (err) {
              setError(firstValidationMessage(err));
            }
          }}
        >
          <h2>Password</h2>
          <label>
            <span>Current</span>
            <input
              type="password"
              value={password.current_password}
              onChange={(event) =>
                setPassword((current) => ({ ...current, current_password: event.target.value }))
              }
              required
            />
          </label>
          <label>
            <span>New</span>
            <input
              type="password"
              value={password.password}
              onChange={(event) =>
                setPassword((current) => ({ ...current, password: event.target.value }))
              }
              required
            />
          </label>
          <label>
            <span>Confirm</span>
            <input
              type="password"
              value={password.password_confirmation}
              onChange={(event) =>
                setPassword((current) => ({
                  ...current,
                  password_confirmation: event.target.value,
                }))
              }
              required
            />
          </label>
          <button className="button" type="submit">Update password</button>
        </form>
      </div>
    </AccountFrame>
  );
}
