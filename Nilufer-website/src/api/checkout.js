import { apiClient, ensureCsrfCookie, unwrap } from "./client";

export const getAddresses = async () => {
  const res = await apiClient.get("/account/addresses");
  const data = unwrap(res);
  return Array.isArray(data) ? data : [];
};

export const createAddress = async (payload) => {
  await ensureCsrfCookie();
  const res = await apiClient.post("/account/addresses", payload);
  const address = unwrap(res);

  if (!address) {
    throw new Error("Unable to save address.");
  }

  return address;
};

export const updateAddress = async (id, payload) => {
  await ensureCsrfCookie();
  const res = await apiClient.put(`/account/addresses/${id}`, payload);
  return unwrap(res);
};

export const deleteAddress = async (id) => {
  await ensureCsrfCookie();
  await apiClient.delete(`/account/addresses/${id}`);
};

export const getCheckoutQuote = async (payload = {}) => {
  await ensureCsrfCookie();
  const res = await apiClient.post("/checkout/quote", payload);
  const quote = unwrap(res);

  if (!quote) {
    throw new Error("Unable to calculate checkout totals.");
  }

  return quote;
};

export const placeOrder = async (payload) => {
  await ensureCsrfCookie();
  const res = await apiClient.post("/orders", payload);
  const order = unwrap(res);

  if (!order) {
    throw new Error("Unable to place order.");
  }

  return order;
};
