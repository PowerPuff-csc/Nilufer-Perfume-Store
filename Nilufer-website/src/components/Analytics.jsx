import { useEffect } from "react";
import { useLocation } from "react-router-dom";

export default function Analytics() {
  const location = useLocation();

  useEffect(() => {
    const domain = import.meta.env.VITE_PLAUSIBLE_DOMAIN;
    const ga = import.meta.env.VITE_GA_ID;

    if (domain && !document.getElementById("nilufer-plausible")) {
      const script = document.createElement("script");
      script.id = "nilufer-plausible";
      script.defer = true;
      script.setAttribute("data-domain", domain);
      script.src = "https://plausible.io/js/script.js";
      document.head.appendChild(script);
    }

    if (ga && !document.getElementById("nilufer-ga")) {
      const script = document.createElement("script");
      script.id = "nilufer-ga";
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${ga}`;
      document.head.appendChild(script);
      window.dataLayer = window.dataLayer || [];
      window.gtag = function gtag() {
        window.dataLayer.push(arguments);
      };
      window.gtag("js", new Date());
      window.gtag("config", ga);
    }
  }, []);

  useEffect(() => {
    const path = `${location.pathname}${location.search}`;
    if (window.plausible) {
      window.plausible("pageview", { u: window.location.href });
    }
    if (window.gtag && import.meta.env.VITE_GA_ID) {
      window.gtag("event", "page_view", { page_path: path });
    }
  }, [location.pathname, location.search]);

  return null;
}
