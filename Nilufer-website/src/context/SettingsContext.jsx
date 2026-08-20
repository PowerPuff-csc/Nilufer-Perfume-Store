import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { getPublicSettings } from "../api/settings";

const SettingsContext = createContext(null);

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState({});

  useEffect(() => {
    getPublicSettings()
      .then(setSettings)
      .catch(() => {});
  }, []);

  const value = useMemo(() => {
    const payments = Array.isArray(settings.payments) ? settings.payments : [];
    const fallback = [
      {
        id: "cash_on_delivery",
        label: "Cash on delivery",
        enabled: true,
        note: "Pay when your order arrives.",
      },
    ];
    return {
      settings,
      payments: payments.length ? payments : fallback,
      giftWrapEnabled: Boolean(settings.gift_wrap_enabled?.value ?? settings.gift_wrap_enabled),
      giftWrapFee: Number(settings.gift_wrap_fee_usd?.amount ?? settings.gift_wrap_fee_usd ?? 8),
      freeShipping: Number(settings.free_shipping_threshold_usd?.amount ?? 0),
      regions: settings.lebanon_regions || {},
    };
  }, [settings]);

  return (
    <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
  );
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error("useSettings must be used within SettingsProvider");
  }
  return context;
}
