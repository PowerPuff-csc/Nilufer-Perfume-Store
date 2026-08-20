import { apiClient, unwrap } from "./client";

export const getViralPerfumes = async () => {
  const res = await apiClient.get("/viral-perfumes");
  const data = unwrap(res);
  return Array.isArray(data) ? data : [];
};

export const getViralPerfume = async (slug) => {
  const res = await apiClient.get(`/viral-perfumes/${slug}`);
  return unwrap(res);
};
