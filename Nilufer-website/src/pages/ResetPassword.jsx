import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import AuthScreen from "../components/AuthScreen";
import SeoHead from "../components/SeoHead";
import { resetPassword } from "../api/auth";
import { firstValidationMessage } from "../api/errors";
import { ease } from "../lib/motion";

export default function ResetPassword() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";
  const [email, setEmail] = useState(searchParams.get("email") || "");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (password !== passwordConfirmation) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      await resetPassword({
        token,
        email,
        password,
        password_confirmation: passwordConfirmation,
      });
      navigate("/login");
    } catch (err) {
      setError(firstValidationMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <SeoHead title="Choose a new password" description="Set a new password for your NİLÜFER account." path="/reset-password" />
      <AuthScreen
        eyebrow="Your account"
        title={["Choose", "a new password."]}
        lead="Use at least eight characters. In production the house asks for a stronger mix."
      >
        <form className="auth-form" onSubmit={handleSubmit}>
          <motion.label
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.6, ease }}
          >
            <span>Email address</span>
            <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
          </motion.label>
          <motion.label
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.6, ease }}
          >
            <span>New password</span>
            <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={8} required />
          </motion.label>
          <motion.label
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.6, ease }}
          >
            <span>Confirm password</span>
            <input
              type="password"
              value={passwordConfirmation}
              onChange={(event) => setPasswordConfirmation(event.target.value)}
              minLength={8}
              required
            />
          </motion.label>
          {error && <p className="form-error">{error}</p>}
          <motion.button
            className="auth-submit"
            type="submit"
            disabled={submitting || !token}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.975 }}
            transition={{ duration: 0.28, ease }}
          >
            <span>{submitting ? "Saving…" : "Update password"}</span>
            <ArrowUpRight size={15} />
          </motion.button>
        </form>
        <p className="checkout-guest-note">
          <Link to="/login">Back to sign in</Link>
        </p>
      </AuthScreen>
    </>
  );
}
