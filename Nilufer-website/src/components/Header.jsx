import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  Menu,
  Minus,
  Plus,
  ShoppingBag,
  X,
} from "lucide-react";
import AuthSwitch from "./AuthSwitch";
import Magnet from "../bits/Magnet";
import { useAuth } from "../context/AuthContext";
import { useBag } from "../context/BagContext";
import { formatMoney } from "../lib/format";
import { ease } from "../lib/motion";
import { onImageError } from "../lib/productVisuals";

const links = [
  ["Home", "/"],
  ["Collection", "/collection"],
  ["Find your scent", "/find-your-scent"],
  ["Shop", "/shop"],
  ["Create Your Scent", "/create-your-scent"],
  ["Contact", "/contact"],
];

export default function Header() {
  const { bag, increaseQuantity, decreaseQuantity, removeProduct } = useBag();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [bagOpen, setBagOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    setMenuOpen(false);
    navigate("/");
  };

  useEffect(() => {
    if (!menuOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event) => {
      if (event.key === "Escape") setMenuOpen(false);
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  return (
    <>
      <header>
        <Link className="logo" to="/">
          NİLÜFER
        </Link>

        <nav>
          {links.map(([label, to]) => (
            <NavLink key={to} to={to} end={to === "/"}>
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="header-actions">
          {user ? (
            <>
              <Link className="header-account" to="/account">
                Account
              </Link>
              <button
                className="header-account"
                type="button"
                onClick={handleLogout}
              >
                Sign out
              </button>
            </>
          ) : (
            <AuthSwitch className="header-auth-toggle" layoutId="header-auth-toggle-pill" />
          )}

          <Magnet padding={28} magnetStrength={3}>
            <button
              className="bag"
              onClick={() => setBagOpen(true)}
              aria-label="Open shopping bag"
            >
              <ShoppingBag size={18} />
              <em>{bag.length}</em>
            </button>
          </Magnet>

          <button
            className="mobile-menu"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
          >
            <Menu size={22} />
          </button>
        </div>
      </header>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            className="mobile-overlay"
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            initial="hidden"
            animate="show"
            exit="exit"
            variants={{
              hidden: { y: "-100%" },
              show: {
                y: 0,
                transition: { duration: 0.7, ease, when: "beforeChildren" },
              },
              exit: { y: "-100%", transition: { duration: 0.55, ease } },
            }}
          >
            <div className="mobile-overlay-bar">
              <Link
                className="logo mobile-logo"
                to="/"
                onClick={() => setMenuOpen(false)}
              >
                NİLÜFER
              </Link>
              <button
                className="close"
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Close menu"
              >
                <X />
              </button>
            </div>

            <motion.nav
              className="mobile-links"
              aria-label="Primary"
              variants={{
                hidden: {},
                show: {
                  transition: { staggerChildren: 0.055, delayChildren: 0.08 },
                },
              }}
            >
              {links.map(([label, to], index) => (
                <motion.div
                  key={to}
                  variants={{
                    hidden: { y: 22, opacity: 0 },
                    show: {
                      y: 0,
                      opacity: 1,
                      transition: { duration: 0.45, ease },
                    },
                  }}
                >
                  <NavLink
                    to={to}
                    end={to === "/"}
                    onClick={() => setMenuOpen(false)}
                  >
                    <span className="mobile-link-index">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="mobile-link-label">{label}</span>
                  </NavLink>
                </motion.div>
              ))}
            </motion.nav>

            <div className="mobile-overlay-foot">
              {user ? (
                <>
                  <Link to="/account" onClick={() => setMenuOpen(false)}>
                    Account
                  </Link>
                  <Link to="/account/orders" onClick={() => setMenuOpen(false)}>
                    Orders
                  </Link>
                  <button type="button" onClick={handleLogout}>
                    Sign out
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" onClick={() => setMenuOpen(false)}>
                    Sign in
                  </Link>
                  <Link to="/register" onClick={() => setMenuOpen(false)}>
                    Register
                  </Link>
                </>
              )}
              <span>Beirut</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {bagOpen && (
          <motion.aside
            className="drawer luxury-scroll"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.55, ease }}
          >
            <button
              className="close"
              onClick={() => setBagOpen(false)}
              aria-label="Close shopping bag"
            >
              <X />
            </button>

            <p className="eyebrow">Your ritual</p>
            <h2>Your bag</h2>

            {bag.length === 0 ? (
              <div className="empty-bag">
                <p>Your bag is waiting for a first bloom.</p>

                <Link
                  className="text-link"
                  to="/collection"
                  onClick={() => setBagOpen(false)}
                >
                  Explore the collection
                </Link>
              </div>
            ) : (
              <>
                <div className="bag-items">
                  {bag.map((item) => (
                    <motion.div
                      className="bag-item"
                      key={item.variantId}
                      layout
                    >
                      <div className="bag-item-image">
                        <img src={item.image} alt={item.name} onError={onImageError} />
                      </div>

                      <div className="bag-item-content">
                        <p className="eyebrow">{item.line}</p>
                        <h3>{item.name}</h3>
                        <p>{formatMoney(item.price, item.currency)}</p>

                        <div className="bag-quantity">
                          <button
                            onClick={() =>
                              decreaseQuantity(item.variantId)
                            }
                            aria-label={`Decrease ${item.name} quantity`}
                          >
                            <Minus size={12} />
                          </button>

                          <span>{item.quantity}</span>

                          <button
                            onClick={() =>
                              increaseQuantity(item.variantId)
                            }
                            aria-label={`Increase ${item.name} quantity`}
                          >
                            <Plus size={12} />
                          </button>
                        </div>

                        <button
                          className="remove-item"
                          onClick={() => removeProduct(item.variantId)}
                        >
                          Remove
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>

                <div className="bag-summary">
                  <span>Subtotal</span>
                  <strong>
                    {formatMoney(
                      bag.reduce(
                        (total, item) =>
                          total + item.price * item.quantity,
                        0,
                      ),
                    )}
                  </strong>
                </div>

                <Link
                  className="button bag-checkout"
                  to="/checkout"
                  onClick={() => setBagOpen(false)}
                >
                  Continue to checkout
                  <ArrowUpRight size={15} />
                </Link>
              </>
            )}
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}
