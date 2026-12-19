// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

"use client";

import { useSyncExternalStore } from "react";
import { createLocalStore } from "@/lib/utils/local-store";

/**
 * Opt-in: also show the site's text in the voice language. Off by default,
 * so the site stays in English unless the visitor turns it on. Saved on the device.
 */
export const siteText = createLocalStore<boolean>("yatra-site-text", (raw) => raw === true, false);

export function useSiteText(): boolean {
  return useSyncExternalStore(siteText.subscribe, siteText.get, siteText.getServer);
}

/** Fired when site text can't be translated right now (no AI); the picker shows a note. */
export const SITE_TEXT_UNAVAILABLE_EVENT = "yatra:site-text-unavailable";

/** Instant translations for the header and common buttons, so they switch without waiting for the AI. */
const SEED: Record<string, Record<string, string>> = {
  hi: {
    Explore: "घूमें",
    Map: "नक्शा",
    Hotels: "होटल",
    Kids: "बच्चे",
    Metro: "मेट्रो",
    Transport: "यातायात",
    Nearby: "आस-पास",
    SOS: "SOS",
    "Plan My Trip": "यात्रा प्लान करें",
    "Plan my trip": "यात्रा प्लान करें",
    Search: "खोजें",
    "Open menu": "मेनू खोलें",
    "Close menu": "मेनू बंद करें",
    "Welcome to": "स्वागत है",
    Lucknow: "लखनऊ",
    Listen: "सुनें",
    Save: "सेव करें",
    Saved: "सेव किया",
    Share: "शेयर करें",
    Directions: "रास्ता",
    Home: "होम",
    Trips: "ट्रिप",
    Help: "मदद",
  },
  es: {
    Explore: "Explorar",
    Map: "Mapa",
    Hotels: "Hoteles",
    Kids: "Niños",
    Metro: "Metro",
    Transport: "Transporte",
    Nearby: "Cerca",
    SOS: "SOS",
    "Plan My Trip": "Planear viaje",
    "Plan my trip": "Planear viaje",
    Search: "Buscar",
    "Open menu": "Abrir menú",
    "Close menu": "Cerrar menú",
    "Welcome to": "Bienvenido a",
    Listen: "Escuchar",
    Save: "Guardar",
    Saved: "Guardado",
    Share: "Compartir",
    Directions: "Cómo llegar",
    Home: "Inicio",
    Trips: "Viajes",
    Help: "Ayuda",
  },
};

const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "CODE", "PRE", "TEXTAREA", "INPUT", "SELECT", "OPTION", "KBD"]);
// Maps, tiles and anything marked translate="no" keep their own text.
const SKIP_CLOSEST = '[translate="no"], .notranslate, .leaflet-container, .maplibregl-map, [contenteditable="true"]';
const ATTRS = ["placeholder", "aria-label", "title"] as const;
const BATCH = 50;
const BATCH_CHARS = 3500;

const hasWords = (s: string) => /[A-Za-z]{2,}/.test(s);

/**
 * Translates the page's visible text in place, the way a reader would
 * expect: only the words change, never the markup, so React keeps
 * working and the layout keeps its shape. New text (route changes, cards
 * loading) is picked up as it appears. `stop()` puts the English back.
 */
export function startSiteTranslation(lang: string): () => void {
  const short = lang.split("-")[0];
  const storeKey = `yatra-site-text-${short}`;
  const cache = new Map<string, string>(Object.entries(SEED[short] ?? {}));
  try {
    const saved = JSON.parse(localStorage.getItem(storeKey) ?? "{}") as Record<string, string>;
    for (const [k, v] of Object.entries(saved)) if (typeof v === "string") cache.set(k, v);
  } catch {
    /* no saved translations */
  }

  const originals = new Map<Text, string>(); // node -> English
  const applied = new WeakMap<Text, string>(); // node -> what we wrote
  const attrOriginals = new Map<Element, Map<string, string>>();
  const pending = new Set<string>();
  // Text that changes several times a second (a typing demo) stays as it is.
  const lastChange = new WeakMap<Node, number>();
  const volatile = new WeakSet<Node>();
  const inFlight = new Set<string>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;
  let failed = false;

  const html = document.documentElement;
  const prevLang = html.lang;
  html.lang = lang;
  html.dataset.siteLang = short;

  function skip(el: Element | null): boolean {
    if (!el) return true;
    if (SKIP_TAGS.has(el.tagName)) return true;
    return !!el.closest(SKIP_CLOSEST);
  }

  function translated(english: string): string | undefined {
    const key = english.trim();
    const hit = cache.get(key);
    if (hit === undefined) return undefined;
    const lead = english.match(/^\s*/)?.[0] ?? "";
    const trail = english.match(/\s*$/)?.[0] ?? "";
    return lead + hit + trail;
  }

  function want(key: string) {
    if (key.length <= 600 && !failed && !cache.has(key) && !inFlight.has(key)) {
      pending.add(key);
      timer ??= setTimeout(flush, 150);
    }
  }

  function visitText(node: Text) {
    const value = node.nodeValue ?? "";
    if (applied.get(node) === value || volatile.has(node)) return; // our own write, or animating text
    if (!hasWords(value) || skip(node.parentElement)) return;
    originals.set(node, value);
    const out = translated(value);
    if (out !== undefined) {
      applied.set(node, out);
      node.nodeValue = out;
    } else want(value.trim());
  }

  function visitAttrs(el: Element) {
    if (skip(el)) return;
    for (const name of ATTRS) {
      const value = el.getAttribute(name);
      if (!value || !hasWords(value)) continue;
      let saved = attrOriginals.get(el);
      if (saved?.has(`~${name}`) && saved.get(`~${name}`) === value) continue; // our own write
      if (!saved) attrOriginals.set(el, (saved = new Map()));
      saved.set(name, value);
      const out = translated(value);
      if (out !== undefined) {
        saved.set(`~${name}`, out);
        el.setAttribute(name, out);
      } else want(value.trim());
    }
  }

  function scan(root: Node) {
    if (root.nodeType === Node.TEXT_NODE) return visitText(root as Text);
    if (root.nodeType !== Node.ELEMENT_NODE) return;
    const el = root as Element;
    if (skip(el)) return;
    visitAttrs(el);
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (n.nodeType === Node.TEXT_NODE) visitText(n as Text);
      else visitAttrs(n as Element);
    }
  }

  function save() {
    const seed = SEED[short] ?? {};
    const out: Record<string, string> = {};
    let count = 0;
    for (const [k, v] of cache) {
      if (seed[k] === v) continue;
      out[k] = v;
      if (++count >= 3000) break;
    }
    try {
      localStorage.setItem(storeKey, JSON.stringify(out));
    } catch {
      /* storage full: translations still work for this visit */
    }
  }

  async function flush() {
    timer = undefined;
    if (stopped || pending.size === 0) return;
    const batch: string[] = [];
    let chars = 0;
    for (const key of pending) {
      if (batch.length >= BATCH || chars + key.length > BATCH_CHARS) break;
      batch.push(key);
      chars += key.length;
    }
    for (const key of batch) {
      pending.delete(key);
      inFlight.add(key);
    }
    try {
      const res = await fetch("/api/ai/localize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ texts: batch, lang }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as { texts?: string[] };
      if (!Array.isArray(data.texts) || data.texts.length !== batch.length) throw new Error("bad reply");
      batch.forEach((key, i) => cache.set(key, data.texts![i]));
      save();
    } catch (err) {
      // 429 means wait and retry; anything else means no AI right now.
      if (String((err as Error).message) === "429") {
        batch.forEach((k) => pending.add(k));
        timer ??= setTimeout(flush, 8000);
      } else if (!failed) {
        failed = true;
        window.dispatchEvent(new CustomEvent(SITE_TEXT_UNAVAILABLE_EVENT));
      }
    } finally {
      batch.forEach((k) => inFlight.delete(k));
    }
    if (stopped) return;
    for (const node of originals.keys()) if (!node.isConnected) originals.delete(node);
    observer.disconnect();
    scan(document.body);
    observer.observe(document.body, OBSERVE);
    if (pending.size > 0 && !failed) timer ??= setTimeout(flush, 400);
  }

  const OBSERVE: MutationObserverInit = { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: [...ATTRS] };
  const observer = new MutationObserver((records) => {
    for (const r of records) {
      if (r.type === "characterData") {
        const now = performance.now();
        const prev = lastChange.get(r.target);
        lastChange.set(r.target, now);
        if (prev !== undefined && now - prev < 1000) volatile.add(r.target);
        visitText(r.target as Text);
      }
      else if (r.type === "attributes") visitAttrs(r.target as Element);
      else r.addedNodes.forEach(scan);
    }
  });

  scan(document.body);
  observer.observe(document.body, OBSERVE);

  return function stop() {
    stopped = true;
    clearTimeout(timer);
    observer.disconnect();
    for (const [node, english] of originals) {
      if (node.isConnected && applied.get(node) === node.nodeValue) node.nodeValue = english;
    }
    for (const [el, saved] of attrOriginals) {
      for (const name of ATTRS) {
        const english = saved.get(name);
        if (english !== undefined && el.getAttribute(name) === saved.get(`~${name}`)) el.setAttribute(name, english);
      }
    }
    html.lang = prevLang || "en";
    delete html.dataset.siteLang;
  };
}
