import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "sonner";

import { AuthProvider } from "@/context/AuthContext";
import { RealtimeProvider } from "@/context/RealtimeContext";
import { AppRoutes } from "@/routes/AppRoutes";

import "./styles.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <AuthProvider>
      <BrowserRouter>
        <RealtimeProvider>
          <AppRoutes />
          <Toaster position="top-right" richColors closeButton />
        </RealtimeProvider>
      </BrowserRouter>
    </AuthProvider>
  </StrictMode>,
);
