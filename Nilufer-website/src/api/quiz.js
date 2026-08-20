import { apiClient, ensureCsrfCookie, unwrap } from "./client";

export const submitScentQuiz = async (payload) => {
  await ensureCsrfCookie();
  const res = await apiClient.post("/scent-quiz", payload);
  return unwrap(res) ?? res.data;
};
