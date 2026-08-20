import { apiClient, ensureCsrfCookie, unwrap } from "./client";

export const getWishlist = async () => {
  const res = await apiClient.get("/wishlist");
  const data = unwrap(res);
  return Array.isArray(data) ? data : [];
};

export const addToWishlist = async (productIdOrSlug) => {
  await ensureCsrfCookie();
  await apiClient.post(`/wishlist/${productIdOrSlug}`);
};

export const removeFromWishlist = async (productIdOrSlug) => {
  await ensureCsrfCookie();
  await apiClient.delete(`/wishlist/${productIdOrSlug}`);
};
