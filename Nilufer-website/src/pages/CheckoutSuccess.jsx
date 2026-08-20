import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { getOrder } from "../api/orders";
import SeoHead from "../components/SeoHead";
import { useBag } from "../context/BagContext";
import { formatMoney } from "../lib/format";

export default function CheckoutSuccess() {
  const [params] = useSearchParams();
  const { clearBag } = useBag();
  const [order, setOrder] = useState(null);
  const orderId = params.get("order");

  useEffect(() => {
    clearBag();
    if (!orderId) {
      return undefined;
    }
    getOrder(orderId).then(setOrder).catch(() => {});
    return undefined;
  }, [orderId, clearBag]);

  return (
    <main className="checkout checkout-success">
      <SeoHead title="Payment received" description="Your NİLÜFER payment is confirmed." path="/checkout/success" />
      <div className="checkout-success-inner">
        <p className="eyebrow">PAYMENT</p>
        <h1>Thank you.</h1>
        <p className="lead">
          {order
            ? `Order ${order.order_number} is confirmed. Total ${formatMoney(order.grand_total, order.currency)}.`
            : "If you completed payment, your order is with the atelier."}
        </p>
        <Link className="button" to={order ? `/account/orders/${order.id}` : "/track-order"}>
          {order ? "View order" : "Track order"}
        </Link>
      </div>
    </main>
  );
}
