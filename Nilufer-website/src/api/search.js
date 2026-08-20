import { apiClient, unwrap } from "./client";

export const searchStore = async (query) => {
  const res = await apiClient.get("/search", { params: { q: query } });
  const data = unwrap(res);

  if (Array.isArray(data)) {
    return { products: data, viralPerfumes: [] };
  }

  return {
    products: Array.isArray(data?.products) ? data.products : [],
    viralPerfumes: Array.isArray(data?.viralPerfumes)
      ? data.viralPerfumes
      : Array.isArray(data?.viral_perfumes)
        ? data.viral_perfumes
        : [],
  };
};
