import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "@/App";
import { ProveedorStore } from "@/store";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ProveedorStore>
      <App />
    </ProveedorStore>
  </StrictMode>
);
