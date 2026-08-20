import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import AccountFrame from "../components/AccountFrame";
import { getOrders } from "../api/orders";
import { useAuth } from "../context/AuthContext";
import { formatMoney } from "../lib/format";

const pretty = (value) =>
  String(value || "")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

const formatDate = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value.slice(0, 10);
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

export default function AccountOrders() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return undefined;

    getOrders()
      .then(setOrders)
      .catch((err) => setError(err.message || "Orders could not be loaded."))
      .finally(() => setLoading(false));

    return undefined;
  }, [user]);

  return (
    <AccountFrame
      title="Orders"
      lead="Every composition placed with NİLÜFER."
      path="/account/orders"
      description="Your NİLÜFER orders."
      signInCopy="Sign in to see your orders."
    >
      {error && <p className="form-error">{error}</p>}

      {loading ? (
        <p className="status-message">Gathering your orders…</p>
      ) : orders.length === 0 ? (
        <div className="account-empty">
          <h2>No orders yet.</h2>
          <p>When a bottle leaves the atelier, it will wait for you here.</p>
          <Link className="button" to="/collection">
            Explore the collection
            <ArrowUpRight size={15} />
          </Link>
        </div>
      ) : (
        <ul className="account-order-cards">
          {orders.map((order) => (
            <li key={order.id || order.order_number}>
              <Link to={`/account/orders/${order.id}`}>
                <div>
                  <p className="eyebrow">{pretty(order.status)}</p>
                  <strong>{order.order_number}</strong>
                  <span>
                    {formatDate(order.placed_at)}
                    {order.payment_status
                      ? ` · ${pretty(order.payment_status)}`
                      : ""}
                  </span>
                </div>
                <div className="account-order-cards-meta">
                  <b>{formatMoney(order.grand_total, order.currency)}</b>
                  <ArrowUpRight size={16} />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <p className="account-footnote">
        Need an update? <Link to="/track-order">Track an order</Link>
      </p>
    </AccountFrame>
  );
}
