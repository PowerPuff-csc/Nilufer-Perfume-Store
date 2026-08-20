import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import SeoHead from "../components/SeoHead";
import { searchStore } from "../api/search";
import { mapProduct } from "../lib/products";

export default function Search() {
  const [params, setParams] = useSearchParams();
  const query = params.get("q") || "";
  const [input, setInput] = useState(query);
  const [products, setProducts] = useState([]);
  const [viral, setViral] = useState([]);

  useEffect(() => {
    setInput(query);
    if (!query.trim() || query.trim().length < 2) {
      setProducts([]);
      setViral([]);
      return undefined;
    }
    searchStore(query).then((result) => {
      setProducts((result.products || []).map(mapProduct));
      setViral(result.viralPerfumes || []);
    });
    return undefined;
  }, [query]);

  return (
    <main className="checkout checkout-page">
      <SeoHead title={query ? `Search · ${query}` : "Search"} description="Search the NİLÜFER collection and shop." path="/search" />
      <p className="eyebrow">SEARCH</p>
      <h1>Find a scent.</h1>
      <form
        className="search-form"
        onSubmit={(event) => {
          event.preventDefault();
          setParams({ q: input });
        }}
      >
        <input value={input} onChange={(event) => setInput(event.target.value)} placeholder="Bella Donna, rose, Beirut…" />
        <button className="button" type="submit">Search</button>
      </form>
      <div className="search-results">
        {products.map((product) => (
          <Link key={product.slug} to={`/product/${product.slug}`}>
            <strong>{product.name}</strong>
            <span>{product.line}</span>
          </Link>
        ))}
        {viral.map((perfume) => (
          <Link key={perfume.slug} to={`/shop/${perfume.slug}`}>
            <strong>{perfume.name}</strong>
            <span>{perfume.brand}</span>
          </Link>
        ))}
      </div>
    </main>
  );
}
