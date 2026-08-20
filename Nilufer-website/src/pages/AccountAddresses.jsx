import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import AccountFrame from "../components/AccountFrame";
import { createAddress, deleteAddress, getAddresses } from "../api/checkout";
import { firstValidationMessage } from "../api/errors";
import { useAuth } from "../context/AuthContext";
import { useSettings } from "../context/SettingsContext";

const empty = {
  label: "Home",
  recipient_name: "",
  phone: "",
  country: "Lebanon",
  governorate: "Beirut",
  city: "",
  area: "",
  street: "",
  building: "",
  floor: "",
};

export default function AccountAddresses() {
  const { user } = useAuth();
  const { regions } = useSettings();
  const [addresses, setAddresses] = useState([]);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    if (!user) return undefined;
    getAddresses()
      .then((list) => {
        setAddresses(list);
        if (!list.length) setAdding(true);
      })
      .catch(() => {});
    return undefined;
  }, [user]);

  const setField = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  return (
    <AccountFrame
      title="Addresses"
      lead="Where the bottle should arrive."
      path="/account/addresses"
      description="Saved NİLÜFER delivery addresses."
      signInCopy="Sign in to manage addresses."
    >
      <div className="account-split account-address-split">
        <div className="account-panel luxury-scroll">
          <h2>Saved</h2>
          {addresses.length === 0 ? (
            <p className="account-muted">No addresses yet. Add one for cash on delivery.</p>
          ) : (
            <ul className="account-address-list">
              {addresses.map((address) => (
                <li key={address.id}>
                  <div>
                    <strong>{address.label}</strong>
                    <span>
                      {address.recipient_name}
                      {address.phone ? ` · ${address.phone}` : ""}
                    </span>
                    <span>
                      {[address.street, address.building, address.area, address.city, address.governorate]
                        .filter(Boolean)
                        .join(", ")}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="text-link"
                    onClick={async () => {
                      await deleteAddress(address.id);
                      setAddresses((current) => current.filter((item) => item.id !== address.id));
                    }}
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className={`account-panel account-add luxury-scroll ${adding ? "is-open" : ""}`}>
          <button
            type="button"
            className="account-add-toggle"
            aria-expanded={adding}
            onClick={() => setAdding((open) => !open)}
          >
            <h2>Add an address</h2>
            <ChevronDown size={18} />
          </button>

          {adding && (
        <form
          className="account-form account-add-form luxury-scroll"
          onSubmit={async (event) => {
            event.preventDefault();
            setError("");
            try {
              const created = await createAddress({
                ...form,
                is_default: addresses.length === 0,
              });
              setAddresses((current) => [...current, created]);
              setForm(empty);
              setAdding(false);
            } catch (err) {
              setError(firstValidationMessage(err));
            }
          }}
        >
          <div className="account-form-grid">
            <label>
              <span>Label</span>
              <input value={form.label} onChange={(event) => setField("label", event.target.value)} required />
            </label>
            <label>
              <span>Recipient</span>
              <input
                value={form.recipient_name}
                onChange={(event) => setField("recipient_name", event.target.value)}
                required
              />
            </label>
            <label>
              <span>Phone</span>
              <input value={form.phone} onChange={(event) => setField("phone", event.target.value)} required />
            </label>
            <label>
              <span>Street</span>
              <input value={form.street} onChange={(event) => setField("street", event.target.value)} required />
            </label>
            <label>
              <span>Building</span>
              <input value={form.building} onChange={(event) => setField("building", event.target.value)} required />
            </label>
            <label>
              <span>Area</span>
              <input value={form.area} onChange={(event) => setField("area", event.target.value)} required />
            </label>
            <label>
              <span>Governorate</span>
              <select
                value={form.governorate}
                onChange={(event) => setForm((current) => ({
                  ...current,
                  governorate: event.target.value,
                  city: "",
                }))}
              >
                {Object.keys(regions).map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
            <label>
              <span>City</span>
              <input
                value={form.city}
                onChange={(event) => setField("city", event.target.value)}
                required
              />
            </label>
          </div>
          {error && <p className="form-error">{error}</p>}
          <button className="button" type="submit">Save address</button>
        </form>
          )}
        </div>
      </div>
    </AccountFrame>
  );
}
