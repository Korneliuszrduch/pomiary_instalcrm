import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import "./index.css";

// Wersjonowanie i wymuszenie odświeżenia cache
const APP_VERSION = "2026-09-05-fix-leads-hooks";
const BUILD_TIMESTAMP = Date.now();
console.log(`[CRM React] Wersja aplikacji: ${APP_VERSION}`);
console.log(`[CRM React] Timestamp: ${new Date().toISOString()}`);
console.log(`[CRM React] Build timestamp: ${BUILD_TIMESTAMP}`);

// Sprawdź czy nie ma starej wersji w cache
if (typeof window !== "undefined") {
  // Wyczyść service worker jeśli istnieje
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.getRegistrations().then((registrations) => {
      if (registrations.length > 0) {
        console.warn(`[CRM React] Znaleziono ${registrations.length} service worker(s) - czyszczenie...`);
        registrations.forEach((registration) => {
          registration.unregister().then(() => {
            console.log("[CRM React] Service worker wyrejestrowany");
          });
        });
      }
    });
  }

  // Wyczyść cache API jeśli istnieje
  if ("caches" in window) {
    caches.keys().then((cacheNames) => {
      if (cacheNames.length > 0) {
        console.warn(`[CRM React] Znaleziono ${cacheNames.length} cache(s) - czyszczenie...`);
        cacheNames.forEach((cacheName) => {
          caches.delete(cacheName).then(() => {
            console.log(`[CRM React] Cache "${cacheName}" wyczyszczony`);
          });
        });
      }
    });
  }

  const cachedVersion = sessionStorage.getItem("crm-react-version");
  if (cachedVersion && cachedVersion !== APP_VERSION) {
    console.warn(`[CRM React] Wykryto starą wersję w cache: ${cachedVersion} -> ${APP_VERSION}`);
    console.warn(`[CRM React] Czyszczenie storage...`);
    sessionStorage.clear();
    localStorage.removeItem("leadsFilters");
    // Wymuś pełne odświeżenie
    if (performance.navigation.type === 1) {
      console.warn(`[CRM React] Wykryto odświeżenie - wymuszanie pełnego przeładowania...`);
    }
  }
  sessionStorage.setItem("crm-react-version", APP_VERSION);
  sessionStorage.setItem("crm-react-build-timestamp", String(BUILD_TIMESTAMP));
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
