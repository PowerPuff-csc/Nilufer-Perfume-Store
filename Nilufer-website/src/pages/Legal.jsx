import SeoHead from "../components/SeoHead";

export default function LegalPage({ title, path, children }) {
  return (
    <main className="checkout checkout-page legal-page">
      <SeoHead title={title} description={`${title} for the NİLÜFER house.`} path={path} />
      <p className="eyebrow">THE HOUSE</p>
      <h1>{title}</h1>
      <div className="legal-body">{children}</div>
    </main>
  );
}

export function Privacy() {
  return (
    <LegalPage title="Privacy" path="/privacy">
      <p>
        NİLÜFER (Beirut) keeps only what we need to fulfil an order: your name, email, phone, and delivery address.
        Guest checkouts are stored against the order, not a full account, unless you later register.
      </p>
      <p>
        Card payments are not offered. Orders are cash on delivery. We do not collect or store card numbers. Collection
        is recorded in our staff system when the order is handed over.
      </p>
      <p>
        Contact messages, scent quizzes, and custom fragrance requests are stored so the atelier can reply. You may ask
        us to delete this data by writing to the contact email on the site.
      </p>
    </LegalPage>
  );
}

export function Terms() {
  return (
    <LegalPage title="Terms" path="/terms">
      <p>
        Placing an order is a request to the atelier. We confirm availability, then prepare and deliver from Lebanon.
        Titles pass when the order is fulfilled.
      </p>
      <p>
        Cash on delivery is the only payment method. Custom fragrance requests are quotations until the house accepts
        them in writing.
      </p>
      <p>
        Prices are shown in the store currency. Promo codes may be withdrawn at any time. Lebanese law governs these
        terms.
      </p>
    </LegalPage>
  );
}

export function Shipping() {
  return (
    <LegalPage title="Shipping & returns" path="/shipping">
      <p>
        We deliver across Lebanon. Shipping may be complimentary above the threshold shown at checkout. Delivery windows
        are estimates, not guarantees.
      </p>
      <p>
        Inspect your order on arrival. Unused, unopened bottles may be returned within 14 days by contacting the house.
        Opened fragrance cannot be returned for hygiene reasons unless the product is faulty.
      </p>
      <p>
        Cash-on-delivery orders are paid to the courier or staff on handoff. Do not send money to any other channel for
        a website order.
      </p>
    </LegalPage>
  );
}
