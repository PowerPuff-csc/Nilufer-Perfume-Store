import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { getCart, replaceCartWithBag } from "../api/cart";
import { sceneImageFor } from "../lib/productVisuals";
import { useAuth } from "./AuthContext";

const STORAGE_KEY = "nilufer-bag";
const BagContext = createContext(null);

const loadBag = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

const mapCartItems = (items) =>
  (items || [])
    .filter((item) => item.variantId)
    .map((item) => ({
      variantId: item.variantId,
      slug: item.productSlug,
      name: item.productName,
      line: item.variantLabel || "",
      image: item.image || sceneImageFor({ slug: item.productSlug }),
      price: Number(item.unit_price) || 0,
      currency: item.currency || "USD",
      quantity: Number(item.quantity) || 1,
    }));

export function BagProvider({ children }) {
  const { user } = useAuth();
  const [bag, setBag] = useState(loadBag);
  const skipSync = useRef(false);
  const hydrated = useRef(false);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bag));
  }, [bag]);

  useEffect(() => {
    if (!user) {
      hydrated.current = false;
      return undefined;
    }

    let active = true;

    (async () => {
      try {
        const cart = await getCart();
        if (!active) {
          return;
        }

        const serverItems = mapCartItems(cart.items);
        const local = loadBag();

        if (local.length === 0 && serverItems.length) {
          skipSync.current = true;
          setBag(serverItems);
        } else if (local.length) {
          await replaceCartWithBag(local);
        }
      } catch {
        // Keep the local bag if the server cart is unavailable.
      } finally {
        if (active) {
          hydrated.current = true;
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [user?.id]);

  useEffect(() => {
    if (!user || !hydrated.current) {
      return undefined;
    }

    if (skipSync.current) {
      skipSync.current = false;
      return undefined;
    }

    const timer = window.setTimeout(() => {
      replaceCartWithBag(bag).catch(() => {});
    }, 450);

    return () => window.clearTimeout(timer);
  }, [bag, user]);

  const add = (product, quantity = 1) => {
    if (!product?.variantId) {
      return;
    }

    setBag((currentBag) => {
      const existing = currentBag.find(
        (item) => item.variantId === product.variantId,
      );

      if (existing) {
        return currentBag.map((item) =>
          item.variantId === product.variantId
            ? { ...item, quantity: item.quantity + quantity }
            : item,
        );
      }

      return [
        ...currentBag,
        {
          variantId: product.variantId,
          slug: product.slug,
          name: product.name,
          line: product.line,
          image: product.image,
          price: product.price,
          currency: product.currency,
          quantity,
        },
      ];
    });
  };

  const increaseQuantity = (variantId) => {
    setBag((currentBag) =>
      currentBag.map((item) =>
        item.variantId === variantId
          ? { ...item, quantity: item.quantity + 1 }
          : item,
      ),
    );
  };

  const decreaseQuantity = (variantId) => {
    setBag((currentBag) =>
      currentBag
        .map((item) =>
          item.variantId === variantId
            ? { ...item, quantity: item.quantity - 1 }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  };

  const removeProduct = (variantId) => {
    setBag((currentBag) =>
      currentBag.filter((item) => item.variantId !== variantId),
    );
  };

  const clearBag = () => setBag([]);

  const value = useMemo(
    () => ({
      bag,
      add,
      increaseQuantity,
      decreaseQuantity,
      removeProduct,
      clearBag,
    }),
    [bag],
  );

  return (
    <BagContext.Provider value={value}>
      {children}
    </BagContext.Provider>
  );
}

export function useBag() {
  const context = useContext(BagContext);

  if (!context) {
    throw new Error("useBag must be used within BagProvider");
  }

  return context;
}
