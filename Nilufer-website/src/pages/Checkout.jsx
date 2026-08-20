import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import BlurText from "../bits/BlurText";
import ShinyText from "../bits/ShinyText";
import SeoHead from "../components/SeoHead";
import { replaceCartWithBag } from "../api/cart";
import {
  createAddress,
  getAddresses,
  getCheckoutQuote,
  placeOrder,
} from "../api/checkout";
import { firstValidationMessage } from "../api/errors";
import { useAuth } from "../context/AuthContext";
import { useBag } from "../context/BagContext";
import { useSettings } from "../context/SettingsContext";
import { formatMoney } from "../lib/format";
import { ease } from "../lib/motion";
import { onImageError } from "../lib/productVisuals";

const emptyForm = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  street: "",
  building: "",
  area: "",
  city: "",
  governorate: "Beirut",
  country: "Lebanon",
  floor: "",
  note: "",
};

export default function Checkout() {
  const { bag, clearBag } = useBag();
  const { user, loading: authLoading } = useAuth();
  const { giftWrapEnabled, giftWrapFee, regions } = useSettings();
  const [form, setForm] = useState(emptyForm);
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [quote, setQuote] = useState(null);
  const [quoteError, setQuoteError] = useState("");
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState("");
  const [order, setOrder] = useState(null);
  const [giftWrap, setGiftWrap] = useState(false);
  const [giftNote, setGiftNote] = useState("");
  const [promoCode, setPromoCode] = useState("");

  const governorates = Object.keys(regions);

  const localSubtotal = useMemo(
    () => bag.reduce((total, item) => total + item.price * item.quantity, 0),
    [bag],
  );

  const shipping = quote ? Number(quote.shipping_total) || 0 : 0;
  const discount = quote ? Number(quote.discount_total) || 0 : 0;
  const wrapFee = giftWrap ? Number(quote?.gift_wrap_fee || giftWrapFee) : 0;
  const total = quote ? Number(quote.grand_total) : localSubtotal + shipping + wrapFee - discount;

  const quotePayload = useMemo(
    () => ({
      gift_wrap: giftWrap,
      promo_code: promoCode || undefined,
      payment_method: "cash_on_delivery",
    }),
    [giftWrap, promoCode],
  );

  useEffect(() => {
    if (!user) {
      return undefined;
    }

    setForm((current) => ({
      ...current,
      firstName: current.firstName || user.name?.split(" ")[0] || "",
      lastName: current.lastName || user.name?.split(" ").slice(1).join(" ") || "",
      email: user.email || current.email,
      phone: user.phone || current.phone,
    }));

    getAddresses()
      .then((list) => {
        setAddresses(list);
        const defaultAddress = list.find((item) => item.is_default) || list[0];
        if (defaultAddress) {
          setSelectedAddressId(String(defaultAddress.id));
        }
      })
      .catch(() => {});

    return undefined;
  }, [user]);

  useEffect(() => {
    if (!selectedAddressId || selectedAddressId === "new") {
      return;
    }

    const address = addresses.find((item) => String(item.id) === String(selectedAddressId));
    if (!address) {
      return;
    }

    const [firstName, ...rest] = String(address.recipient_name || "").split(" ");
    setForm((current) => ({
      ...current,
      firstName: firstName || current.firstName,
      lastName: rest.join(" ") || current.lastName,
      phone: address.phone || current.phone,
      street: address.street || "",
      building: address.building || "",
      area: address.area || "",
      city: address.city || "",
      governorate: address.governorate || current.governorate,
      country: address.country || "Lebanon",
      floor: address.floor || "",
      note: address.delivery_notes || current.note,
    }));
  }, [selectedAddressId, addresses]);

  useEffect(() => {
    if (bag.length === 0) {
      return undefined;
    }

    let active = true;

    replaceCartWithBag(bag)
      .then(() => getCheckoutQuote(quotePayload))
      .then((nextQuote) => {
        if (active) {
          setQuote(nextQuote);
          setQuoteError("");
        }
      })
      .catch(() => {
        if (active) {
          setQuoteError("Could not load totals. Check your connection and try again.");
        }
      });

    return () => {
      active = false;
    };
  }, [bag, quotePayload]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({
      ...current,
      [name]: value,
      ...(name === "governorate" ? { city: "" } : {}),
    }));

    if (
      ["street", "building", "area", "city", "governorate", "country", "floor"].includes(name)
    ) {
      setSelectedAddressId("new");
    }
  };

  const handlePlaceOrder = async (event) => {
    event.preventDefault();
    setPlacing(true);
    setError("");

    const phoneDigits = form.phone.replace(/\D/g, "");
    if (phoneDigits.length < 8) {
      setError("Enter a valid Lebanon phone number.");
      setPlacing(false);
      return;
    }

    if (giftWrap && giftNote.length > 240) {
      setError("Gift notes can be 240 characters at most.");
      setPlacing(false);
      return;
    }

    try {
      await replaceCartWithBag(bag);

      const shipping = {
        recipient_name: `${form.firstName} ${form.lastName}`.trim(),
        phone: form.phone,
        country: form.country,
        governorate: form.governorate,
        city: form.city,
        area: form.area,
        street: form.street,
        building: form.building,
        floor: form.floor || null,
        delivery_notes: form.note || null,
      };

      let shippingAddressId = selectedAddressId;
      const payload = {
        ...quotePayload,
        gift_note: giftWrap ? giftNote : undefined,
        customer_notes: form.note || undefined,
        customer_name: `${form.firstName} ${form.lastName}`.trim(),
        customer_email: form.email,
        customer_phone: form.phone,
        items: bag.map((item) => ({
          product_variant_id: item.variantId,
          quantity: item.quantity,
        })),
      };

      if (user && shippingAddressId && shippingAddressId !== "new") {
        payload.shipping_address_id = Number(shippingAddressId);
      } else if (user && (!shippingAddressId || shippingAddressId === "new")) {
        const address = await createAddress({
          label: "Home",
          ...shipping,
          is_default: true,
        });
        payload.shipping_address_id = address.id;
      } else {
        payload.shipping = shipping;
      }

      const nextQuote = await getCheckoutQuote(quotePayload);
      setQuote(nextQuote);

      const placed = await placeOrder(payload);

      clearBag();
      setOrder(placed);
    } catch (err) {
      setError(firstValidationMessage(err));
    } finally {
      setPlacing(false);
    }
  };

  if (order) {
    return (
      <main className="checkout checkout-success">
        <SeoHead title="Order received" description="Your NİLÜFER order is on its way." path="/checkout" />
        <motion.div
          className="checkout-success-inner"
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease }}
        >
          <p className="eyebrow">
            <ShinyText text="ORDER RECEIVED" />
          </p>
          <h1>
            <BlurText text="Your ritual" />
            <BlurText text="is on its way." delay={140} />
          </h1>
          <p className="lead">Thank you for choosing NİLÜFER.</p>
          <p className="checkout-order-ref">{order.order_number}</p>
          <p className="checkout-success-note">
            Prepared with care. Payment is collected on delivery.
          </p>
          <Link
            className="button"
            to={user ? `/account/orders/${order.id}` : "/track-order"}
          >
            {user ? "View order" : "Track order"}
            <ArrowUpRight size={15} />
          </Link>
        </motion.div>
      </main>
    );
  }

  if (authLoading) {
    return (
      <main className="checkout checkout-page">
        <p className="status-message">Preparing checkout…</p>
      </main>
    );
  }

  return (
    <main className="checkout checkout-page">
      <SeoHead title="Checkout" description="Complete your NİLÜFER order." path="/checkout" />
      {bag.length === 0 ? (
        <motion.div
          className="checkout-empty"
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease }}
        >
          <p className="eyebrow">YOUR BAG</p>
          <h2>
            Nothing has
            <br />
            bloomed yet.
          </h2>
          <p>Your bag is waiting for a first fragrance.</p>
          <Link className="button" to="/collection">
            Explore the collection
            <ArrowUpRight size={15} />
          </Link>
        </motion.div>
      ) : (
        <form className="checkout-layout" onSubmit={handlePlaceOrder}>
          <motion.section
            className="checkout-form"
            initial={{ opacity: 0, x: -25 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.9, ease }}
          >
            <div className="checkout-heading">
              <p className="eyebrow">
                <ShinyText text="NİLÜFER · CHECKOUT" />
              </p>
              <h1>
                <BlurText text="Almost" />
                <BlurText text="yours." delay={140} />
              </h1>
              <p className="checkout-intro">
                A final moment before your fragrance becomes part of your story.
              </p>
            </div>

            <div className="checkout-form-scroll luxury-scroll">
              <div className="checkout-section">
                <p className="eyebrow">01 · CONTACT</p>
                <h2>Your details</h2>
                {!user && (
                  <p className="checkout-guest-note">
                    Guest checkout is open. You can{" "}
                    <Link to="/login?next=/checkout">sign in</Link> to save addresses.
                  </p>
                )}
                <div className="form-grid">
                  <label>
                    <span>First name</span>
                    <input type="text" name="firstName" value={form.firstName} onChange={handleChange} required />
                  </label>
                  <label>
                    <span>Last name</span>
                    <input type="text" name="lastName" value={form.lastName} onChange={handleChange} required />
                  </label>
                </div>
                <div className="form-grid">
                  <label>
                    <span>Email address</span>
                    <input type="email" name="email" value={form.email} onChange={handleChange} required />
                  </label>
                  <label>
                    <span>Phone number</span>
                    <input type="tel" name="phone" value={form.phone} onChange={handleChange} placeholder="+961" required />
                  </label>
                </div>
              </div>

              <div className="checkout-section">
                <p className="eyebrow">02 · DELIVERY</p>
                <h2>Where should we send it?</h2>
                {addresses.length > 0 && (
                  <label>
                    <span>Saved address</span>
                    <select value={selectedAddressId} onChange={(event) => setSelectedAddressId(event.target.value)}>
                      {addresses.map((address) => (
                        <option key={address.id} value={address.id}>
                          {address.label} — {address.city}
                        </option>
                      ))}
                      <option value="new">Use a new address</option>
                    </select>
                  </label>
                )}
                <label>
                  <span>Street address</span>
                  <input type="text" name="street" value={form.street} onChange={handleChange} required />
                </label>
                    <div className="form-grid">
                      <label>
                        <span>Building</span>
                        <input type="text" name="building" value={form.building} onChange={handleChange} required />
                      </label>
                      <label>
                        <span>Area</span>
                        <input type="text" name="area" value={form.area} onChange={handleChange} required />
                      </label>
                    </div>
                    <div className="form-grid">
                      <label>
                        <span>Governorate</span>
                        <select name="governorate" value={form.governorate} onChange={handleChange} required>
                          {(governorates.length ? governorates : ["Beirut"]).map((item) => (
                            <option key={item} value={item}>{item}</option>
                          ))}
                        </select>
                      </label>
                      <label>
                        <span>City</span>
                        <input type="text" name="city" value={form.city} onChange={handleChange} required />
                      </label>
                    </div>
                    <div className="form-grid">
                      <label>
                        <span>Country</span>
                        <input type="text" name="country" value={form.country} onChange={handleChange} required />
                      </label>
                      <label>
                        <span>Floor</span>
                        <input type="text" name="floor" value={form.floor} onChange={handleChange} placeholder="Optional" />
                      </label>
                      </div>
                <label>
                  <span>Delivery note</span>
                  <textarea name="note" rows="2" value={form.note} onChange={handleChange} />
                </label>
              </div>

              <div className="checkout-section">
                <p className="eyebrow">03 · PAYMENT</p>
                <h2>Payment</h2>
                <div className="payment-options">
                  <label className="payment-method is-selected">
                    <span className="payment-dot" />
                    <div>
                      <strong>Pay on delivery</strong>
                      <small>No card is charged online. Payment is collected when your fragrance arrives.</small>
                    </div>
                  </label>
                </div>
              </div>
            </div>
          </motion.section>

          <motion.aside
            className="checkout-summary"
            initial={{ opacity: 0, x: 25 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.9, delay: 0.1, ease }}
          >
            <p className="eyebrow">YOUR RITUAL</p>
            <h2>Order summary</h2>
            <div className="checkout-products luxury-scroll">
              {bag.map((item) => (
                <div className="checkout-product" key={item.variantId}>
                  <div className="checkout-product-image">
                    <img src={item.image} alt={item.name} onError={onImageError} />
                  </div>
                  <div className="checkout-product-info">
                    <p className="eyebrow">{item.line}</p>
                    <strong>{item.name}</strong>
                    <span>Quantity · {item.quantity}</span>
                  </div>
                  <strong className="checkout-product-price">
                    {formatMoney(item.price * item.quantity, item.currency)}
                  </strong>
                </div>
              ))}
            </div>

            {giftWrapEnabled && (
              <label className="gift-wrap-toggle">
                <input
                  type="checkbox"
                  checked={giftWrap}
                  onChange={(event) => setGiftWrap(event.target.checked)}
                />
                <span>Gift wrapping {wrapFee > 0 ? `· ${formatMoney(wrapFee)}` : ""}</span>
              </label>
            )}
            {giftWrap && (
              <label>
                <span>Gift note</span>
                <textarea rows="2" maxLength={240} value={giftNote} onChange={(event) => setGiftNote(event.target.value)} />
              </label>
            )}

            <label>
              <span>Promo code</span>
              <input
                type="text"
                value={promoCode}
                onChange={(event) => setPromoCode(event.target.value.toUpperCase())}
                placeholder="WELCOME10"
              />
            </label>
            {quote?.promo_message && <p className="checkout-guest-note">{quote.promo_message}</p>}

            <div className="checkout-total">
              <p>
                <span>Subtotal</span>
                <strong>{formatMoney(localSubtotal)}</strong>
              </p>
              <p>
                <span>Delivery</span>
                <strong>{shipping > 0 ? formatMoney(shipping) : "Complimentary"}</strong>
              </p>
              {discount > 0 && (
                <p>
                  <span>Discount</span>
                  <strong>−{formatMoney(discount)}</strong>
                </p>
              )}
              {giftWrap && wrapFee > 0 && (
                <p>
                  <span>Gift wrap</span>
                  <strong>{formatMoney(wrapFee)}</strong>
                </p>
              )}
              <div className="checkout-divider" />
              <p className="grand-total">
                <span>Total</span>
                <strong>{formatMoney(total)}</strong>
              </p>
            </div>

            {quoteError && <p className="form-error">{quoteError}</p>}
            {error && <p className="form-error">{error}</p>}

            <button type="submit" className="button checkout-submit" disabled={placing || Boolean(quoteError)}>
              {placing ? "Placing order…" : "Place order"}
              <ArrowUpRight size={15} />
            </button>
            <p className="checkout-terms">
              By placing your order, you agree to our{" "}
              <Link to="/terms">terms</Link> and <Link to="/privacy">privacy</Link> pages.
            </p>
          </motion.aside>
        </form>
      )}
    </main>
  );
}
