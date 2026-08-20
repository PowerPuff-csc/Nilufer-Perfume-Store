import { NavLink, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ease } from "../lib/motion";

export default function AuthSwitch({ className = "", layoutId = "auth-toggle-pill" }) {
  const [searchParams] = useSearchParams();
  const next = searchParams.get("next") || "/";
  const query = `?next=${encodeURIComponent(next)}`;

  return (
    <div className={`auth-toggle ${className}`.trim()}>
      {[
        ["/login", "Sign in"],
        ["/register", "Register"],
      ].map(([to, label]) => (
        <NavLink
          key={to}
          to={`${to}${query}`}
          className={({ isActive }) =>
            `auth-toggle-link${isActive ? " is-active" : ""}`
          }
        >
          {({ isActive }) => (
            <>
              {isActive && (
                <motion.span
                  className="auth-toggle-pill"
                  layoutId={layoutId}
                  transition={{ duration: 0.38, ease }}
                />
              )}
              <span>{label}</span>
            </>
          )}
        </NavLink>
      ))}
    </div>
  );
}
