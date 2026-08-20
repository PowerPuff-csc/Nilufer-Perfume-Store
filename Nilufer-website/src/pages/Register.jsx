import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import AuthScreen from "../components/AuthScreen";
import SeoHead from "../components/SeoHead";
import { firstValidationMessage } from "../api/errors";
import { useAuth } from "../context/AuthContext";
import { ease } from "../lib/motion";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const next = searchParams.get("next") || "/";
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirm: "",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (form.password !== form.confirm) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);

    try {
      await register({
        name: form.name,
        email: form.email,
        phone: form.phone || undefined,
        password: form.password,
      });
      navigate(next);
    } catch (err) {
      setError(firstValidationMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <SeoHead title="Create account" description="Create a NİLÜFER account to save addresses and orders." path="/register" />
    <AuthScreen
      eyebrow="The house"
      title={["Begin", "your ritual."]}
      lead="Create an account to place an order with the atelier."
    >
      <form className="auth-form auth-form--split" onSubmit={handleSubmit}>
        {[
          ["name", "Full name", "text", "Your name", true, "auth-field-full"],
          ["email", "Email address", "email", "you@example.com", true, ""],
          ["phone", "Phone number", "tel", "+961", false, ""],
          ["password", "Password", "password", "At least 8 characters", true, ""],
          ["confirm", "Confirm password", "password", "Repeat password", true, ""],
        ].map(([name, label, type, placeholder, required, fieldClass], index) => (
          <motion.label
            key={name}
            className={fieldClass}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.22 + index * 0.06, duration: 0.5, ease }}
          >
            <span>{label}</span>
            <input
              type={type}
              name={name}
              value={form[name]}
              onChange={handleChange}
              placeholder={placeholder}
              minLength={type === "password" ? 8 : undefined}
              required={required}
            />
          </motion.label>
        ))}

        {error && <p className="form-error">{error}</p>}

        <motion.button
          className="auth-submit"
          type="submit"
          disabled={submitting}
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.975 }}
          transition={{ duration: 0.28, ease }}
        >
          <span>{submitting ? "Creating account…" : "Create account"}</span>
          <ArrowUpRight size={15} />
        </motion.button>
      </form>
    </AuthScreen>
    </>
  );
}
