/**
 * Application Entry Point
 */
import "material-symbols/outlined.css";
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter as Router } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { HelmetProvider } from "@dr.pogodin/react-helmet";

import { QueryProvider } from "./app/providers";
import App from "./App";
import "./index.css";

// Unregister any leftover dev Service Worker (e.g. older devOptions builds) so localhost dev hits the network cleanly
if (import.meta.env.DEV && typeof navigator !== "undefined" && "serviceWorker" in navigator) {
  navigator.serviceWorker
    .getRegistrations()
    .then((regs) => regs.forEach((reg) => reg.unregister()))
    .catch(() => {});
}

const root = ReactDOM.createRoot(document.getElementById("root"));

root.render(
  <React.StrictMode>
    <Router>
      <QueryProvider>
        <HelmetProvider>
          <App />
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 3800,
              style: {
                background: "#09090b",
                color: "#f5f5f7",
                border: "1px solid rgba(255, 255, 255, 0.1)",
                borderRadius: "9999px",
                padding: "10px 16px",
                fontSize: "0.875rem",
                boxShadow: "0 16px 40px rgba(0, 0, 0, 0.85)",
              },
              success: {
                iconTheme: {
                  primary: "#34d399",
                  secondary: "#000000",
                },
              },
              error: {
                iconTheme: {
                  primary: "#f87171",
                  secondary: "#000000",
                },
              },
            }}
          />
        </HelmetProvider>
      </QueryProvider>
    </Router>
  </React.StrictMode>,
);
