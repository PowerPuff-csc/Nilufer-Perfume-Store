import { apiClient, ensureCsrfCookie, unwrap } from "./client";

export const requestCustomFragrance = async (payload) => {
  await ensureCsrfCookie();
  const res = await apiClient.post("/custom-fragrances", payload);
  return unwrap(res) ?? res.data;
};

export const saveCompositionLocally = (payload) => {
  const record = {
    ...payload,
    savedAt: new Date().toISOString(),
  };
  localStorage.setItem("nilufer-composition", JSON.stringify(record));
  return record;
};

export const readLocalComposition = () => {
  try {
    const raw = localStorage.getItem("nilufer-composition");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};
