import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import { prefersReducedMotion, sceneImageFor } from "../lib/productVisuals";

const ProductTransitionContext = createContext(null);

export function ProductTransitionProvider({ children }) {
  const [handoff, setHandoff] = useState(null);
  const destinationRef = useRef(null);
  const overlayRef = useRef(null);

  const startFromCard = useCallback(({ event, product, imageEl }) => {
    if (prefersReducedMotion() || !product || !imageEl) {
      return false;
    }

    event.preventDefault();
    const rect = imageEl.getBoundingClientRect();

    setHandoff({
      id: String(product.id || product.slug),
      slug: product.slug,
      name: product.name,
      image: product.image || sceneImageFor(product),
      from: {
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height,
      },
      phase: "capture",
    });

    return true;
  }, []);

  const setDestination = useCallback((node) => {
    destinationRef.current = node;
  }, []);

  const finish = useCallback(() => {
    setHandoff((current) =>
      current ? { ...current, phase: "done" } : null,
    );
    window.setTimeout(() => setHandoff(null), 420);
  }, []);

  const clear = useCallback(() => setHandoff(null), []);

  const value = useMemo(
    () => ({
      handoff,
      overlayRef,
      destinationRef,
      startFromCard,
      setDestination,
      finish,
      clear,
      setHandoff,
    }),
    [handoff, startFromCard, setDestination, finish, clear],
  );

  return (
    <ProductTransitionContext.Provider value={value}>
      {children}
    </ProductTransitionContext.Provider>
  );
}

export function useProductTransition() {
  const context = useContext(ProductTransitionContext);

  if (!context) {
    throw new Error(
      "useProductTransition must be used within ProductTransitionProvider",
    );
  }

  return context;
}
