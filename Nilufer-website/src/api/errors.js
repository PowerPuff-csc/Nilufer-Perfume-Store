export const normalizeAxiosError = (err) => {
  const isAxios = err && err.isAxiosError;

  if (!isAxios) {
    return { message: String(err ?? "Unknown error"), original: err };
  }

  const response = err.response;

  if (!response) {
    return {
      message: "Network error or no response from server",
      original: err,
    };
  }

  const status = response.status;
  const data = response.data;

  if (data && typeof data === "object") {
    const message =
      data.message || response.statusText || "API error";
    const errors = data.errors || undefined;

    return { message, status, validation: errors, original: err };
  }

  return {
    message: response.statusText || "API error",
    status,
    original: err,
  };
};

export const firstValidationMessage = (error) => {
  if (!error?.validation) {
    return error?.message || "Something went wrong.";
  }

  const first = Object.values(error.validation)[0];

  if (Array.isArray(first) && first[0]) {
    return first[0];
  }

  return error.message || "Please check the form and try again.";
};
