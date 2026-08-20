import { apiClient, ensureCsrfCookie } from "./client";

export const sendContactMessage = async (payload) => {
  await ensureCsrfCookie();
  const res = await apiClient.post("/contact", payload);
  return res.data;
};
