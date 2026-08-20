import { apiClient, ensureCsrfCookie, unwrap } from "./client";

export const register = async (payload) => {
  await ensureCsrfCookie();
  const res = await apiClient.post("/auth/register", payload);
  const user = unwrap(res);

  if (!user) {
    throw new Error("Registration failed.");
  }

  return user;
};

export const login = async (payload) => {
  await ensureCsrfCookie();
  const res = await apiClient.post("/auth/login", payload);
  const user = unwrap(res);

  if (!user) {
    throw new Error("Login failed.");
  }

  return user;
};

export const logout = async () => {
  await ensureCsrfCookie();
  await apiClient.post("/auth/logout");
};

export const getMe = async () => {
  try {
    const res = await apiClient.get("/auth/me");
    return unwrap(res);
  } catch {
    return null;
  }
};

export const updateProfile = async (payload) => {
  await ensureCsrfCookie();
  const res = await apiClient.patch("/account/profile", payload);
  const user = unwrap(res);

  if (!user) {
    throw new Error("Unable to update profile.");
  }

  return user;
};

export const updatePassword = async (payload) => {
  await ensureCsrfCookie();
  await apiClient.patch("/account/password", payload);
};

export const forgotPassword = async (email) => {
  await ensureCsrfCookie();
  await apiClient.post("/auth/forgot-password", { email });
};

export const resetPassword = async (payload) => {
  await ensureCsrfCookie();
  await apiClient.post("/auth/reset-password", payload);
};
