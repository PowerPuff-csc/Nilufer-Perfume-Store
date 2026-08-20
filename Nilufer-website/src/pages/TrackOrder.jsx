import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import BlurText from "../bits/BlurText";
import ShinyText from "../bits/ShinyText";
import { trackOrder } from "../api/orders";
import { firstValidationMessage } from "../api/errors";
import { ease } from "../lib/motion";
import SeoHead from "../components/SeoHead";

const emptyForm = {
  order_number: "",
  email: "",
  phone: "",
};

export default function TrackOrder() {
  const [form, setForm] = useState(emptyForm);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    setResult(null);

    try {
      const tracked = await trackOrder({
        order_number: form.order_number || undefined,
        email: form.email || undefined,
        phone: form.phone || undefined,
      });
      setResult(tracked);
    } catch (err) {
      setError(firstValidationMessage(err) || "This order could not be found.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="checkout checkout-page track-page">
      <SeoHead title="Track order" description="Follow a NİLÜFER order with your order number." path="/track-order" />
      <motion.div
        className="track-page-inner"
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease }}
      >
        <p className="eyebrow">
          <ShinyText text="ORDER CARE" />
        </p>
        <h1>
          <BlurText text="Track" />
          <BlurText text="your order." delay={140} />
        </h1>
        <p className="checkout-intro">
          Enter your order number and the email used at checkout.
        </p>

        <form className="checkout-form track-form" onSubmit={handleSubmit}>
          <label>
            <span>Order number</span>
            <input
              name="order_number"
              value={form.order_number}
              onChange={handleChange}
              placeholder="NLF-20260817-XXXXXX"
              required
            />
          </label>

          <div className="form-grid">
            <label>
              <span>Email</span>
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="you@example.com"
                required
              />
            </label>
            <label>
              <span>Phone</span>
              <input
                name="phone"
                value={form.phone}
                onChange={handleChange}
                placeholder="+961"
              />
            </label>
          </div>

          {error && <p className="form-error">{error}</p>}

          <button className="button" type="submit" disabled={loading}>
            {loading ? "Looking…" : "Track order"}
            <ArrowUpRight size={15} />
          </button>
        </form>

        {result && (
          <div className="track-result">
            <p className="eyebrow">{result.status}</p>
            <h2>{result.order_number}</h2>
            <p>Payment · {result.payment_status}</p>
            <p>Fulfillment · {result.fulfillment_status}</p>
            <ul>
              {(result.items || []).map((item) => (
                <li key={`${item.product_name}-${item.variant_name}`}>
                  {item.product_name} · {item.variant_name} × {item.quantity}
                </li>
              ))}
            </ul>
          </div>
        )}

        <Link className="text-link" to="/account/orders">
          View orders in your account
        </Link>
      </motion.div>
    </main>
  );
}
