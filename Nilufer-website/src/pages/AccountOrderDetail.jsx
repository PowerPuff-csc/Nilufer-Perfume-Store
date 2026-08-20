import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import AccountFrame from "../components/AccountFrame";
import { getOrder } from "../api/orders";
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
    month: "long",
    year: "numeric",
  });
};

export default function AccountOrderDetail() {
  const { publicId } = useParams();
  const { user } = useAuth();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return undefined;
    getOrder(publicId)
      .then(setOrder)
      .catch((err) => setError(err.message || "This order could not be opened."));
    return undefined;
  }, [user, publicId]);

  const shipping = (order?.addresses || []).find((item) => item.type === "shipping")
    || (order?.addresses || [])[0];
  const invoiceHref = `${import.meta.env.VITE_API_URL ?? "/api/v1"}/account/orders/${order?.id}/invoice`;

  return (
    <AccountFrame
      title={order?.order_number || "Order"}
      lead={order ? formatDate(order.placed_at) : "A single composition, in full."}
      path={`/account/orders/${publicId}`}
      description="NİLÜFER order detail."
      signInCopy="Sign in to see this order."
    >
      {error && <p className="form-error">{error}</p>}

      {order && (
        <div className="account-detail">
          <ul className="account-status-row">
            <li>
              <span>Status</span>
              <strong>{pretty(order.status)}</strong>
            </li>
            <li>
              <span>Payment</span>
              <strong>{pretty(order.payment_status)}</strong>
            </li>
            <li>
              <span>Fulfillment</span>
              <strong>{pretty(order.fulfillment_status)}</strong>
            </li>
            <li>
              <span>Method</span>
              <strong>{pretty(order.payment_method)}</strong>
            </li>
          </ul>

          <section className="account-panel">
            <h2>The bottle</h2>
            <ul className="account-line-items">
              {(order.items || []).map((item) => (
                <li key={item.sku || `${item.product_name}-${item.variant_name}`}>
                  <div>
                    <strong>{item.product_name}</strong>
                    <span>
                      {item.variant_name} · Qty {item.quantity}
                    </span>
                  </div>
                  <b>{formatMoney(item.line_total, order.currency)}</b>
                </li>
              ))}
            </ul>
            <dl className="account-totals">
              <div>
                <dt>Subtotal</dt>
                <dd>{formatMoney(order.subtotal, order.currency)}</dd>
              </div>
              {Number(order.shipping_total) > 0 && (
                <div>
                  <dt>Delivery</dt>
                  <dd>{formatMoney(order.shipping_total, order.currency)}</dd>
                </div>
              )}
              {Number(order.discount_total) > 0 && (
                <div>
                  <dt>Gift of the house</dt>
                  <dd>−{formatMoney(order.discount_total, order.currency)}</dd>
                </div>
              )}
              <div className="is-total">
                <dt>Total</dt>
                <dd>{formatMoney(order.grand_total, order.currency)}</dd>
              </div>
            </dl>
          </section>

          {shipping && (
            <section className="account-panel">
              <h2>Delivery</h2>
              <p>
                {shipping.recipient_name}
                {shipping.phone ? ` · ${shipping.phone}` : ""}
              </p>
              <p>
                {[shipping.street, shipping.building, shipping.floor, shipping.area]
                  .filter(Boolean)
                  .join(", ")}
              </p>
              <p>
                {[shipping.city, shipping.governorate, shipping.country]
                  .filter(Boolean)
                  .join(", ")}
              </p>
              {order.gift_wrap ? <p className="account-note">Gift wrap requested.</p> : null}
              {order.gift_note ? <p className="account-note">{order.gift_note}</p> : null}
            </section>
          )}

          <div className="account-actions">
            <a className="button" href={invoiceHref} target="_blank" rel="noreferrer">
              Invoice
              <ArrowUpRight size={15} />
            </a>
            <Link className="text-link" to="/account/orders">
              All orders
            </Link>
          </div>
        </div>
      )}
    </AccountFrame>
  );
}
