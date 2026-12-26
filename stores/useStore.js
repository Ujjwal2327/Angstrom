// stores/useStore.js — who is signed in, shared by everything in the browser.
import { useEffect } from "react";
import { create } from "zustand";
import { readJson } from "@/lib/readJson";

// me: undefined while unknown, then { signedIn, username?, ... }.
const useStore = create(() => ({ me: undefined }));

let latest = 0;

export async function refreshMe() {
  const request = ++latest;
  let me;
  try {
    const response = await fetch("/api/me", { cache: "no-store" });
    const data = await readJson(response);
    if (!response.ok) throw new Error(data.error);
    me = data;
  } catch {
    // Show the signed-out controls; the next navigation tries again.
    me = { signedIn: false, failed: true };
  }
  // An older answer must not overwrite a newer one.
  if (request === latest) useStore.setState({ me });
}

export function useMe() {
  const me = useStore((state) => state.me);
  useEffect(() => {
    // Nothing asked yet: ask once, however many components want to know.
    if (useStore.getState().me === undefined && latest === 0) refreshMe();
  }, []);
  return me;
}
