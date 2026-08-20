export const formatMoney = (amount, currency = "USD") => {
  const value = Number(amount) || 0;
  const formatted =
    value % 1 === 0 ? String(value) : value.toFixed(2);

  if (currency === "USD") {
    return `$${formatted}`;
  }

  return `${formatted} ${currency}`;
};

export const expressionLabel = (count) => {
  const words = [
    "Zero",
    "One",
    "Two",
    "Three",
    "Four",
    "Five",
    "Six",
    "Seven",
    "Eight",
    "Nine",
    "Ten",
  ];

  const word = words[count] || String(count);
  return count === 1 ? `${word} expression` : `${word} expressions`;
};
