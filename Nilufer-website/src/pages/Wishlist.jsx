import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import AccountFrame from "../components/AccountFrame";
import { useWishlist } from "../context/WishlistContext";
import { formatMoney } from "../lib/format";
import { onImageError } from "../lib/productVisuals";

export default function Wishlist() {
  const { items, toggle } = useWishlist();

  return (
    <AccountFrame
      title="Wishlist"
      lead="Scents you are still living with."
      path="/wishlist"
      description="Your saved NİLÜFER fragrances."
      requireAuth={false}
    >
      {items.length === 0 ? (
        <div className="account-empty">
          <h2>Nothing saved yet.</h2>
          <p>Keep a fragrance here until you are ready for the bottle.</p>
          <Link className="button" to="/collection">
            Explore the collection
            <ArrowUpRight size={15} />
          </Link>
        </div>
      ) : (
        <ul className="account-wish-list">
          {items.map((item) => (
            <li key={item.slug}>
              <Link to={`/product/${item.slug}`} className="account-wish-card">
                <div className="account-wish-image">
                  <img src={item.image} alt="" onError={onImageError} />
                </div>
                <div>
                  <span className="eyebrow">{item.line || "House"}</span>
                  <strong>{item.name}</strong>
                  <span>{formatMoney(item.price, item.currency)}</span>
                </div>
              </Link>
              <button type="button" className="text-link" onClick={() => toggle(item)}>
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </AccountFrame>
  );
}
