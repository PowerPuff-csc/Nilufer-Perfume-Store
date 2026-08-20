import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import AuthScreen from "../components/AuthScreen";
import SeoHead from "../components/SeoHead";
import { firstValidationMessage } from "../api/errors";
import { useAuth } from "../context/AuthContext";
import { ease } from "../lib/motion";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const next = searchParams.get("next") || "/";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      await login({ email, password });
      navigate(next);
    } catch (err) {
      setError(firstValidationMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <SeoHead title="Sign in" description="Sign in to your NİLÜFER account." path="/login" />
    <AuthScreen
      eyebrow="Your account"
      title={["Welcome", "back."]}
      lead="Sign in to complete your order and keep your ritual with NİLÜFER."
    >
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

        <motion.label
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45, duration: 0.6, ease }}
        >
          <span>Password</span>
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Your password"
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
          <span>{submitting ? "Signing in…" : "Sign in"}</span>
          <ArrowUpRight size={15} />
        </motion.button>
        <p className="checkout-guest-note">
          <Link to="/forgot-password">Forgot password?</Link>
        </p>
      </form>
    </AuthScreen>
    </>
  );
}
