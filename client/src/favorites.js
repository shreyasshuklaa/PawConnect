import { useMemo, useSyncExternalStore } from "react";
import { notify } from "./notify";

function storageKey() {
  const user = JSON.parse(localStorage.getItem("user") || "null");
  return "paw:favourites:" + (user?.id || user?._id || "guest");
}

function subscribe(listener) {
  window.addEventListener("storage", listener);
  window.addEventListener("paw:saved", listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener("paw:saved", listener);
  };
}

function read() {
  return localStorage.getItem(storageKey()) || "[]";
}

function parse(raw) {
  try {
    return JSON.parse(raw).filter(id => typeof id === "string" && /^[a-f0-9]{24}$/i.test(id));
  } catch {
    return [];
  }
}

export function useFavorites() {
  const raw = useSyncExternalStore(subscribe, read);
  return useMemo(() => parse(raw), [raw]);
}

export function toggleFavorite(id, name) {
  const ids = parse(read());
  const saved = ids.includes(id);
  try {
    localStorage.setItem(storageKey(), JSON.stringify(saved ? ids.filter(key => key !== id) : [id, ...ids]));
    window.dispatchEvent(new Event("paw:saved"));
    notify(name + (saved ? " removed from favourites" : " saved to favourites"));
  } catch {
    notify("Could not update favourites in this browser.", true);
  }
}
