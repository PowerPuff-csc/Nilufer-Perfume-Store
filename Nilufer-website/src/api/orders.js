import { apiClient, ensureCsrfCookie, unwrap } from "./client";

export const getOrders = async () => {
  const res = await apiClient.get("/account/orders");
  const data = unwrap(res);
  return Array.isArray(data) ? data : [];
};

export const getOrder = async (publicId) => {
  const res = await apiClient.get(`/account/orders/${publicId}`);
  return unwrap(res);
};

export const trackOrder = async (payload) => {
  await ensureCsrfCookie();
  const res = await apiClient.post("/track-order", payload);
  const tracked = unwrap(res);

  if (!tracked) {
    throw new Error("This order could not be found.");
  }

  return tracked;
};
