import { apiClient, unwrap } from "./client";

export const getPublicSettings = async () => {
  const res = await apiClient.get("/settings/public");
  return unwrap(res) || {};
};
