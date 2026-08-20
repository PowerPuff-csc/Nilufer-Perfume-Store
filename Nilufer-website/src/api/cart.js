import { apiClient, ensureCsrfCookie, unwrap } from "./client";

export const getCart = async () => {
  const res = await apiClient.get("/cart");
  return unwrap(res) ?? { id: "", items: [] };
};

export const addCartItem = async (productVariantId, quantity = 1) => {
  await ensureCsrfCookie();
  const res = await apiClient.post("/cart/items", {
    product_variant_id: productVariantId,
    quantity,
  });
  return unwrap(res) ?? { id: "", items: [] };
};

export const updateCartItem = async (itemId, quantity) => {
  await ensureCsrfCookie();
  const res = await apiClient.patch(`/cart/items/${itemId}`, { quantity });
  return unwrap(res) ?? { id: "", items: [] };
};

export const removeCartItem = async (itemId) => {
  await ensureCsrfCookie();
  const res = await apiClient.delete(`/cart/items/${itemId}`);
  return unwrap(res) ?? { id: "", items: [] };
};

export const replaceCartWithBag = async (bag) => {
  const cart = await getCart();
  const items = cart.items ?? [];

  for (const item of items) {
    await removeCartItem(item.id);
  }

  for (const item of bag) {
    if (!item.variantId) {
      continue;
    }

    await addCartItem(item.variantId, item.quantity);
  }

  return getCart();
};
