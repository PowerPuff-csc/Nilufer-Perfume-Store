import { apiClient, unwrap } from "./client";

export const getProducts = async (filters = {}) => {
  const res = await apiClient.get("/products", {
    params: { per_page: 50, ...filters },
  });

  return unwrap(res) ?? [];
};

export const getProductBySlug = async (slug) => {
  const res = await apiClient.get(`/products/${encodeURIComponent(slug)}`);
  return unwrap(res);
};
