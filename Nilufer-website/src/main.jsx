import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import ErrorBoundary from "./components/ErrorBoundary";
import Analytics from "./components/Analytics";
import { AuthProvider } from "./context/AuthContext";
import { BagProvider } from "./context/BagContext";
import { CatalogProvider } from "./context/CatalogContext";
import { ProductTransitionProvider } from "./context/ProductTransitionContext";
import { SettingsProvider } from "./context/SettingsContext";
import { WishlistProvider } from "./context/WishlistContext";
import "./style.css";
import "./cinematic.css";
import "./bits/bits.css";
import "./product-cinema.css";
import "./scent.css";
import "./popular.css";

createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <AuthProvider>
      <SettingsProvider>
        <CatalogProvider>
          <BagProvider>
            <WishlistProvider>
              <ProductTransitionProvider>
                <Analytics />
                <ErrorBoundary>
                  <App />
                </ErrorBoundary>
              </ProductTransitionProvider>
            </WishlistProvider>
          </BagProvider>
        </CatalogProvider>
      </SettingsProvider>
    </AuthProvider>
  </BrowserRouter>,
);
