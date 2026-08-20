import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { addToWishlist, getWishlist, removeFromWishlist } from "../api/wishlist";
import { useAuth } from "./AuthContext";
import { mapProduct } from "../lib/products";

const STORAGE_KEY = "nilufer-wishlist";
const WishlistContext = createContext(null);

const loadLocal = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

export function WishlistProvider({ children }) {
  const { user } = useAuth();
  const [items, setItems] = useState(loadLocal);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    if (!user) {
      return undefined;
    }

    let active = true;
    getWishlist()
      .then((list) => {
        if (!active) {
          return;
        }
        setItems(list.map(mapProduct));
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [user]);

  const has = useCallback(
    (product) => items.some((item) => item.slug === product?.slug || item.id === product?.id),
    [items],
  );

  const toggle = useCallback(
    async (product) => {
      if (!product) {
        return;
      }

      const exists = has(product);
      setItems((current) =>
        exists
          ? current.filter((item) => item.slug !== product.slug)
          : [...current, product],
      );

      if (!user) {
        return;
      }

      try {
        if (exists) {
          await removeFromWishlist(product.slug);
        } else {
          await addToWishlist(product.slug);
        }
      } catch {
        // Keep the optimistic local state.
      }
    },
    [has, user],
  );

  const value = useMemo(() => ({ items, has, toggle }), [items, has, toggle]);

  return (
    <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>
  );
}

export function useWishlist() {
  const context = useContext(WishlistContext);
  if (!context) {
    throw new Error("useWishlist must be used within WishlistProvider");
  }
  return context;
}
