import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { getProducts } from "../api/catalog";
import { mapProduct } from "../lib/products";

const CatalogContext = createContext(null);

export function CatalogProvider({ children }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getProducts();
      setProducts(Array.isArray(data) ? data.map(mapProduct) : []);
    } catch (err) {
      setError(err.message || "Unable to load the collection.");
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const value = useMemo(
    () => ({
      products,
      loading,
      error,
      refresh: load,
    }),
    [products, loading, error],
  );

  return (
    <CatalogContext.Provider value={value}>
      {children}
    </CatalogContext.Provider>
  );
}

export function useCatalog() {
  const context = useContext(CatalogContext);

  if (!context) {
    throw new Error("useCatalog must be used within CatalogProvider");
  }

  return context;
}
