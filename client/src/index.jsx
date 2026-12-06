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
import "./styles/tokens.css";
import "./styles/components.css";
import "./index.css";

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
                background: "#171720",
                color: "#f4f4f6",
                border: "1px solid rgba(255, 255, 255, 0.14)",
                borderRadius: "12px",
                fontSize: "0.875rem",
                boxShadow: "0 12px 32px rgba(0, 0, 0, 0.45)",
              },
              success: {
                iconTheme: {
                  primary: "#34d399",
                  secondary: "#13131a",
                },
              },
              error: {
                iconTheme: {
                  primary: "#f87171",
                  secondary: "#13131a",
                },
              },
            }}
          />
        </HelmetProvider>
      </QueryProvider>
    </Router>
  </React.StrictMode>,
);
