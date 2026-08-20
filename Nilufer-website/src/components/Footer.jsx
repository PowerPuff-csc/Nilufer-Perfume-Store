import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer>
      <div>
        © 2026 NİLÜFER · Beirut
        <nav className="footer-links" aria-label="House">
          <Link to="/contact">Contact</Link>
          <Link to="/collection">Collection</Link>
          <Link to="/search">Search</Link>
          <Link to="/wishlist">Wishlist</Link>
          <Link to="/account">Account</Link>
          <Link to="/shop">Shop</Link>
          <Link to="/find-your-scent">Find your scent</Link>
          <Link to="/track-order">Track order</Link>
          <Link to="/privacy">Privacy</Link>
          <Link to="/terms">Terms</Link>
          <Link to="/shipping">Shipping</Link>
        </nav>
      </div>
      <span>Where fragrance comes into bloom.</span>
    </footer>
  );
}
