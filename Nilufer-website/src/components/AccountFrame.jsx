import { Link, NavLink } from "react-router-dom";
import { motion } from "framer-motion";
import SeoHead from "./SeoHead";
import Noise from "../bits/Noise";
import ShinyText from "../bits/ShinyText";
import { useAuth } from "../context/AuthContext";
import { ease } from "../lib/motion";

const NAV = [
  { to: "/account", label: "Atelier", end: true },
  { to: "/account/orders", label: "Orders" },
  { to: "/account/profile", label: "Profile" },
  { to: "/account/addresses", label: "Addresses" },
  { to: "/wishlist", label: "Wishlist" },
];

export default function AccountFrame({
  title,
  lead,
  path,
  description,
  requireAuth = true,
  signInCopy = "Sign in to the atelier.",
  children,
}) {
  const { user, loading } = useAuth();

  const stage = (content) => (
    <main className="account-scene">
      <SeoHead title={title} description={description} path={path} />
      <div className="account-scene-bg" aria-hidden="true">
        <div className="account-scene-photo" />
        <div className="account-scene-shade" />
        <Noise patternAlpha={10} patternRefreshInterval={5} />
      </div>
      {content}
    </main>
  );

  if (loading) {
    return stage(<p className="status-message">Opening your atelier…</p>);
  }

  if (requireAuth && !user) {
    return stage(
      <div className="account-scene-inner">
        <div className="account-empty">
          <p className="eyebrow">
            <ShinyText text="YOUR ATELIER" />
          </p>
          <h2>{signInCopy}</h2>
          <Link className="button" to={`/login?next=${encodeURIComponent(path || "/account")}`}>
            Sign in
          </Link>
        </div>
      </div>,
    );
  }

  return stage(
    <motion.div
      className="account-scene-inner"
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, ease }}
    >
      <div className="account-heading">
        <p className="eyebrow">
          <ShinyText text="YOUR ATELIER" />
        </p>
        <h1>{title}</h1>
        {lead ? <p className="account-lead">{lead}</p> : null}
      </div>

      <div className="account-nav" role="navigation" aria-label="Account">
        {NAV.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end}>
              {item.label}
            </NavLink>
          ))}
        </div>

        <div className="account-scene-body luxury-scroll">
          {children}
        </div>
    </motion.div>,
  );
}
