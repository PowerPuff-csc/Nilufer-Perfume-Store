import axios from "axios";
import { normalizeAxiosError } from "./errors";

const getLocale = () => {
  const storedLocale = localStorage.getItem("nilufer-locale");

  if (storedLocale && storedLocale.trim()) {
    return storedLocale;
  }

  const browserLocale = navigator.language?.split("-")[0];
  return browserLocale || "en";
};

const readCookie = (name) => {
  if (typeof document === "undefined") {
    return null;
  }

  const prefix = `${name}=`;
  const row = document.cookie.split("; ").find((cookie) => cookie.startsWith(prefix));

  if (!row) {
    return null;
  }

  return decodeURIComponent(row.slice(prefix.length));
};

const axiosDefaults = {
  withCredentials: true,
  withXSRFToken: true,
  timeout: 10000,
  xsrfCookieName: "XSRF-TOKEN",
  xsrfHeaderName: "X-XSRF-TOKEN",
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
};

export const apiClient = axios.create({
  ...axiosDefaults,
  headers: { ...axiosDefaults.headers },
  baseURL: import.meta.env.VITE_API_URL ?? "/api/v1",
});

export const getBackendUrl = () => {
  const apiUrl = import.meta.env.VITE_API_URL ?? "/api/v1";

  if (!/^https?:\/\//i.test(apiUrl)) {
    return "";
  }

  return apiUrl.replace(/\/api\/v\d+\/?$/, "");
};

export const ensureCsrfCookie = async () => {
  await axios.get(`${getBackendUrl()}/sanctum/csrf-cookie`, {
    ...axiosDefaults,
    headers: { ...axiosDefaults.headers },
  });
};

apiClient.interceptors.request.use((config) => {
  const headers = config.headers ?? {};
  headers["X-Locale"] = getLocale();

  const xsrfToken = readCookie("XSRF-TOKEN");
  if (xsrfToken) {
    headers["X-XSRF-TOKEN"] = xsrfToken;
  }

  config.headers = headers;
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    throw normalizeAxiosError(error);
  },
);

export const unwrap = (response) => response?.data?.data ?? null;
