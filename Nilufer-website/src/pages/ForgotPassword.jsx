import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import AuthScreen from "../components/AuthScreen";
import SeoHead from "../components/SeoHead";
import { forgotPassword } from "../api/auth";
import { firstValidationMessage } from "../api/errors";
import { ease } from "../lib/motion";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      await forgotPassword(email);
      setSent(true);
    } catch (err) {
      setError(firstValidationMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <SeoHead title="Forgot password" description="Reset your NİLÜFER account password." path="/forgot-password" />
      <AuthScreen
        eyebrow="Your account"
        title={["Reset", "your password."]}
        lead="Enter the email on your account. If it is registered, we will send a reset link."
      >
        {sent ? (
          <p className="checkout-guest-note">If that email is registered, a reset link is on its way.</p>
        ) : (
          <form className="auth-form" onSubmit={handleSubmit}>
            <motion.label
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35, duration: 0.6, ease }}
            >
              <span>Email address</span>
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                required
              />
            </motion.label>
            {error && <p className="form-error">{error}</p>}
            <motion.button
              className="auth-submit"
              type="submit"
              disabled={submitting}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.975 }}
              transition={{ duration: 0.28, ease }}
            >
              <span>{submitting ? "Sending…" : "Send reset link"}</span>
              <ArrowUpRight size={15} />
            </motion.button>
          </form>
        )}
        <p className="checkout-guest-note">
          <Link to="/login">Back to sign in</Link>
        </p>
      </AuthScreen>
    </>
  );
}
