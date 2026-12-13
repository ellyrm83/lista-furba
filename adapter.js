// Lista Furba – versione autonoma (GitHub Pages + Firebase, piano gratuito).
// Fornisce all'app le stesse funzioni che usava dentro Claude. Niente account: la famiglia
// condivide un codice segreto che sta nel link (?f=...). Chi ha il link vede e modifica la stessa spesa.
(function () {
  // se qualcosa si rompe, lo mostro in basso (così si può mandare a Claude) invece di lasciare la pagina bianca
  addEventListener("error", e => { try { let b = document.getElementById("lferr"); if (!b) { b = document.createElement("div"); b.id = "lferr"; b.style.cssText = "position:fixed;left:8px;right:8px;top:8px;z-index:2000;background:#F7E0DE;color:#7A2A20;border-radius:12px;padding:8px 12px;font:12px system-ui"; b.onclick = () => b.remove(); (document.body || document.documentElement).appendChild(b); } b.textContent = "Errore: " + (e.message || "") + " (" + String(e.filename || "").split("/").pop() + ":" + (e.lineno || "") + ")"; } catch (x) {} });
  // spia: se la pagina si ricarica da sola più di 3 volte in 15 secondi lo scrivo in alto, con il motivo se lo conosco
  try { const now = Date.now(); const a = JSON.parse(sessionStorage.getItem("lf.loads") || "[]").filter(t => now - t < 15000); a.push(now); sessionStorage.setItem("lf.loads", JSON.stringify(a));
    if (a.length > 3) { let why = []; try { why = JSON.parse(sessionStorage.getItem("lf.reloads") || "[]").map(x => x.why); } catch (e) {}
      const show = () => { const b = document.createElement("div"); b.style.cssText = "position:fixed;left:8px;right:8px;top:8px;z-index:2000;background:#F7E0DE;color:#7A2A20;border-radius:12px;padding:8px 12px;font:12px system-ui"; b.onclick = () => b.remove(); b.textContent = "L'app si è ricaricata da sola " + a.length + " volte in 15 secondi. Motivo: " + (why.length ? why.join(", ") : "sconosciuto (forse memoria del telefono)") + ". Fai uno screenshot e mandalo a Claude."; document.body.appendChild(b); };
      document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", show) : show(); } } catch (e) {}
  const LS = "listafurba.famiglia";
  const rnd = n => { const a = new Uint8Array(n); crypto.getRandomValues(a); return Array.from(a, b => "abcdefghijkmnpqrstuvwxyz23456789"[b % 32]).join(""); };
  const qs = new URLSearchParams(location.search);
  let fam = (qs.get("f") || "").replace(/[^a-z0-9]/gi, "").toLowerCase();
  if (fam.length < 20) { try { fam = localStorage.getItem(LS) || ""; } catch (e) {} }
  if (fam.length < 20) fam = rnd(24);
  // ogni lista ha la sua copia sul telefono: cambiare lista non deve mai mescolare o sovrascrivere i dati
  try { const prev = localStorage.getItem(LS) || fam, old = localStorage.getItem("listafurba.v1");
    if (old && !localStorage.getItem("listafurba.v1." + prev)) { localStorage.setItem("listafurba.v1." + prev, old); if (localStorage.getItem("listafurba.v1.dirty")) localStorage.setItem("listafurba.v1." + prev + ".dirty", "1"); }
    localStorage.removeItem("listafurba.v1"); localStorage.removeItem("listafurba.v1.dirty"); } catch (e) {}
  try { localStorage.setItem(LS, fam); } catch (e) {}
  // invito (come InTurno): resta salvato per questa lista, così anche l'app aggiunta alla Home entra da sola
  { const inv = (qs.get("inv") || "").replace(/[^a-z0-9]/gi, "").toLowerCase(); if (inv.length >= 20) { try { localStorage.setItem("listafurba.inv." + fam, inv); } catch (e) {} } }
  if (qs.get("f") !== fam) { qs.set("f", fam); history.replaceState(null, "", location.pathname + "?" + qs + location.hash); }
  const famLink = () => location.origin + location.pathname + "?f=" + fam;
  window.__famLink = famLink;
  // icona sulla schermata Home: si apre sempre con il codice della famiglia (su iPhone ha una memoria separata da Safari)
  // icona sulla Home / sul desktop: si apre sempre con il codice famiglia e, sul telefono di Elisa, con la sua chiave di amministratrice
  const fixManifest = () => { const l = document.querySelector('link[rel="manifest"]'); if (!l) return;
    let key = ""; try { key = qs.get("admin") || localStorage.getItem("listafurba.adminKey") || ""; } catch (e) {}
    let inv = ""; try { inv = localStorage.getItem("listafurba.inv." + fam) || ""; } catch (e) {}
    const abs = p => new URL(p, location.href).href, start = location.pathname + "?f=" + fam + (key ? "&admin=" + encodeURIComponent(key) : "") + (inv && !key ? "&inv=" + inv : "");
    const m = { name: "Lista Furba", short_name: "Lista Furba", id: location.pathname + "?f=" + fam, start_url: abs(start), scope: abs("./"), display: "standalone", background_color: "#f6f4ef", theme_color: "#1F2A4D",
      icons: [{ src: abs("icon-192.png"), sizes: "192x192", type: "image/png", purpose: "any" }, { src: abs("icon-512.png"), sizes: "512x512", type: "image/png", purpose: "any" }, { src: abs("icon-512.png"), sizes: "512x512", type: "image/png", purpose: "maskable" }] };
    try { l.href = URL.createObjectURL(new Blob([JSON.stringify(m)], { type: "application/manifest+json" })); } catch (e) { l.href = "manifest.webmanifest?f=" + fam; } };
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", fixManifest) : fixManifest();

  let fs = null;
  try { if (window.firebase && window.LISTAFURBA_FIREBASE) { const app = firebase.initializeApp(window.LISTAFURBA_FIREBASE, "listafurba"); fs = app.firestore(); window.__lfApp = app; try { fs.settings({ experimentalAutoDetectLongPolling: true, merge: true }); } catch (e) {} try { fs.enablePersistence({ synchronizeTabs: true }).catch(() => {}); } catch (e) {} } } catch (e) { fs = null; }

  window.__lf = { fs, fam, rnd };
  const banner = t => { const f = () => { let b = document.getElementById("lfbar"); if (!b) { b = document.createElement("div"); b.id = "lfbar"; b.style.cssText = "position:fixed;left:8px;right:8px;bottom:8px;z-index:99;background:#fff3cd;color:#5a4500;border-radius:12px;padding:8px 12px;font:13px system-ui;box-shadow:0 2px 10px #0002"; b.onclick = () => b.remove(); document.body.appendChild(b); } b.textContent = t; }; document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", f) : f(); };

  // documento della famiglia: listafurba/<codice>
  function famDoc() {
    const ref = fs ? fs.collection("listafurba").doc(fam) : null; let warned = false;
    const fail = e => { if (!warned) { warned = true; banner(e && e.code === "permission-denied" ? "⚠️ Questo telefono non ha ancora l'accesso alla lista: i dati restano solo qui." : "📴 Senza rete: i dati restano su questo telefono e si sincronizzano appena torna la connessione."); } };
    // storico: prima di scrivere sopra la lista condivisa, ne conserva la versione precedente (al massimo ogni 10 minuti,
    // ma sempre se la nuova versione ha meno prodotti o meno liste): così niente si perde se un telefono sbaglia
    let last = null, lastHist = 0;
    const count = j => { try { const d = JSON.parse(j); return [(d.items || []).length, (d.lists || []).length]; } catch (e) { return [0, 0]; } };
    const keep = d => { if (d && d.json) last = d; return d; };
    const hist = async nuovo => {
      if (!ref || !last || !last.json || last.json === nuovo.json) return;
      const [ai, al] = count(last.json), [ni, nl] = count(nuovo.json);
      if (ai === 0 && al <= 1) return;
      if (Date.now() - lastHist < 600000 && ni >= ai && nl >= al) return;
      lastHist = Date.now();
      try { await ref.collection("storico").doc(String(Date.now())).set({ json: last.json, ts: last.ts || 0, by: last.by || "", salvato: Date.now() }); } catch (e) {}
    };
    return {
      get: () => ref ? ref.get().then(s => keep(s.exists ? s.data() : null)).catch(e => { fail(e); throw e; }) : Promise.reject(new Error("offline")),
      set: async d => { if (!ref) return; const n = (d.json || "").length; if (n > 950000) { banner("⚠️ I dati sono troppo grandi per la condivisione: elimina vecchi scontrini o volantini caricati."); return; }
        await hist(d); await ref.set(d).catch(e => { fail(e); throw e; }); last = d; },
      onSnapshot: (next, bad) => ref ? ref.onSnapshot(s => next(keep(s.exists ? s.data() : null)), e => { fail(e); bad && bad(e); }) : () => {},
    };
  }
  const empty = { docs: [], size: 0, empty: true };
  const db = { collection: name => ({ doc: id => (name === "famiglia" && id === "stato" ? famDoc() : { get: async () => null, set: async () => {}, onSnapshot: () => () => {} }), get: async () => empty }), doc: () => ({ get: async () => null, set: async () => {} }) };

  const downloads = { save: async ({ filename, data }) => {
    const blob = data instanceof Blob ? data : new Blob([data], { type: "application/octet-stream" });
    const file = new File([blob], filename, { type: blob.type || "application/octet-stream" });
    if (navigator.canShare && navigator.canShare({ files: [file] }) && /iphone|ipad|android/i.test(navigator.userAgent)) { try { await navigator.share({ files: [file], title: filename }); return { status: "saved" }; } catch (e) { if (e && e.name === "AbortError") throw { code: "declined" }; } }
    const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000); return { status: "saved" };
  } };
  const user = { id: async () => null, name: async () => "", me: async () => ({ id: null, name: "" }) };

  // dettatura con il riconoscimento vocale del telefono (se c'è)
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const dictation = SR ? (() => { let r = null; const cb = { p: () => {}, f: () => {}, s: () => {} };
    return { onPartial: f => (cb.p = f), onFinal: f => (cb.f = f), onState: f => (cb.s = f), stop: async () => { if (r) r.stop(); },
      start: async () => { r = new SR(); r.lang = "it-IT"; r.interimResults = true; r.continuous = false;
        r.onstart = () => cb.s({ state: "listening" }); r.onend = () => cb.s({ state: "idle" }); r.onerror = () => cb.s({ state: "idle" });
        r.onresult = e => { let fin = "", par = ""; for (let k = e.resultIndex; k < e.results.length; k++) { const t = e.results[k][0].transcript; e.results[k].isFinal ? (fin += t) : (par += t); } if (par) cb.p({ text: par }); if (fin) cb.f({ text: fin.trim() }); };
        r.start(); } }; })() : null;

  // senza Claude non c'è la lettura delle foto: nascondo i pulsanti che la usano
  document.documentElement.classList.add("lf-solo");
  const st = document.createElement("style"); st.textContent = ".lf-solo [data-sread],.lf-solo #acam{display:none!important}"; document.head.appendChild(st);
  window.claude = { standalone: true, use: async n => n === "db" ? (window.__lfReady || Promise.resolve()).then(() => db) : n === "downloads" ? downloads : n === "user" ? user : n === "dictation" ? dictation : null };

  // pulsante "Link per la famiglia"
  document.addEventListener("click", async e => {
    const b = e.target.closest && e.target.closest("[data-famlink]"); if (!b) return;
    let key = ""; try { key = localStorage.getItem("listafurba.adminKey") || ""; } catch (x) {}
    if (b.dataset.famlink === "pari" && !key) { alert("Per farlo, apri una volta il tuo link speciale con ?admin= su questo telefono, poi torna qui."); return; }
    const link = famLink() + (b.dataset.famlink === "pari" ? "&admin=" + key : ""), txt = (b.dataset.famlink === "pari" ? "Ecco la nostra Lista Furba (stesso accesso mio, non inoltrarlo): " : "Ecco la nostra Lista Furba della spesa: ") + link;
    if (b.dataset.famlink === "wa" || b.dataset.famlink === "pari") { location.href = "https://wa.me/?text=" + encodeURIComponent(txt); return; }
    if (navigator.share) { try { await navigator.share({ title: "Lista Furba", text: txt, url: link }); return; } catch (x) {} }
    try { await navigator.clipboard.writeText(link); b.textContent = "Link copiato ✓"; } catch (x) { prompt("Copia il link", link); }
  });
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
