// Lista Furba – accesso solo su autorizzazione di Elisa o Fabio.
// Ogni telefono riceve un'identità anonima (niente registrazione). Chi non è approvato vede solo
// la richiesta di accesso; Elisa (amministratrice) approva o rifiuta da Altro → Accessi.
(function () {
  const L = window.__lf || {}; const fs = L.fs, fam = L.fam, app = window.__lfApp;
  const OKKEY = "listafurba.ok." + fam, NAMES = "listafurba.nomiListe";
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const qs = new URLSearchParams(location.search);
  // Elisa: la sua chiave resta nell'indirizzo del suo telefono, così l'app salvata sulla Home (che su iPhone ha una memoria separata da Safari)
  // la riconosce subito come amministratrice, senza chiedere nome né approvazione
  let adminKey = qs.get("admin");
  if (adminKey) { try { localStorage.setItem("listafurba.adminKey", adminKey); } catch (e) {} }
  else { try { adminKey = localStorage.getItem("listafurba.adminKey") || null; } catch (e) {} if (adminKey) { qs.set("admin", adminKey); history.replaceState(null, "", location.pathname + "?" + qs + location.hash); } }
  let uid = null, isAdmin = false, mode = "old", why = "", writer = true;
  window.__lfAccess = { get admin() { return isAdmin; }, get mode() { return mode; }, get writer() { return writer; } };

  const nomi = () => { let m = {}; try { m = JSON.parse(localStorage.getItem(NAMES) || "{}"); } catch (e) {} if (!m.pcwfe7rfda5cq9rshspv3ffu) m.pcwfe7rfda5cq9rshspv3ffu = "Mamma"; return m; };
  const nomeLista = f => f === fam ? "la tua lista" : (nomi()[f] ? "lista «" + nomi()[f] + "»" : "lista nuova (…" + f.slice(-5) + ")");

  function gate(html) {
    let g = document.getElementById("lfgate");
    if (!g) { g = document.createElement("div"); g.id = "lfgate"; g.style.cssText = "position:fixed;inset:0;z-index:1000;background:#FBFAF7;color:#1F2A4D;display:flex;align-items:center;justify-content:center;padding:24px;font:16px system-ui,-apple-system,sans-serif"; (document.body || document.documentElement).appendChild(g); }
    g.innerHTML = '<div style="max-width:380px;width:100%">' + html + "</div>";
    return g;
  }
  const btn = "min-height:52px;width:100%;border-radius:14px;border:0;background:#1F2A4D;color:#fff;font-size:17px;font-weight:700;margin-top:12px";
  const inp = "min-height:52px;width:100%;box-sizing:border-box;border-radius:14px;border:1px solid #d9d4cb;background:#fff;padding:0 14px;font-size:17px;margin-top:8px";

  // freno ai ricaricamenti: al massimo 2 ogni 20 secondi, così la pagina non "trema" ricaricandosi all'infinito
  function safeGo(why, fn) {
    let a = []; const now = Date.now();
    try { a = JSON.parse(sessionStorage.getItem("lf.reloads") || "[]").filter(x => now - x.t < 20000); } catch (e) {}
    if (a.length >= 2) { window.__lfLoop = why; return false; }
    a.push({ t: now, why }); try { sessionStorage.setItem("lf.reloads", JSON.stringify(a)); } catch (e) {}
    fn(); return true;
  }
  function goTo(v) { try { localStorage.setItem("listafurba.famiglia", v); localStorage.setItem("listafurba.ok." + v, "1"); } catch (e) {} safeGo("passaggio alla lista …" + v.slice(-5), () => location.replace(location.pathname + "?f=" + v + location.hash)); }
  // invito: chi apre un link d'invito valido entra subito nella sua lista, senza approvazione (come InTurno)
  let invNote = "";
  async function joinInvite() {
    let inv = ""; try { inv = localStorage.getItem("listafurba.inv." + fam) || ""; } catch (e) {}
    if (inv.length < 20 || !uid) return false;
    const iref = fs.collection("listafurba_inviti").doc(inv);
    try {
      const s = await iref.get(); if (!s.exists) { invNote = "Questo invito non esiste più."; return false; }
      const d = s.data() || {};
      if (d.fam !== fam) return false;
      if ((d.usi || 0) >= (d.max || 0) || Date.now() > (d.scade || 0)) { invNote = "Questo invito è scaduto o è già stato usato."; return false; }
      const b = fs.batch();
      b.set(fs.collection("listafurba").doc(fam).collection("membri").doc(uid), { nome: d.nome || "", ts: Date.now(), invito: inv });
      b.update(iref, { usi: (d.usi || 0) + 1 });
      await b.commit();
      return true;
    } catch (e) { return false; } // inviti non attivi o non validi: resta la richiesta di accesso
  }
  function askScreen() {
    const ref = fs.collection("listafurba").doc(fam).collection("lfRichieste").doc(uid);
    const draw = (sent, nome) => {
      const g = gate(sent
        ? '<h1 style="font-size:26px;margin:0 0 8px">Richiesta inviata ✓</h1><p style="color:#5b6275;line-height:1.5">Elisa o Fabio devono approvare l\'accesso di <b>' + esc(nome) + '</b>. Appena approvano, la lista si apre da sola: puoi lasciare aperta questa pagina o tornare più tardi.</p>'
        : '<h1 style="font-size:26px;margin:0 0 8px">🔒 Lista Furba è privata</h1>' + (invNote ? '<p style="color:#7A2A20;line-height:1.5">' + esc(invNote) + '</p>' : '') + '<p style="color:#5b6275;line-height:1.5">Per usarla serve l\'autorizzazione di Elisa o Fabio. Scrivi il tuo nome e invia la richiesta.</p><input id="lfnome" style="' + inp + '" placeholder="Il tuo nome" autocomplete="name" maxlength="50"><button id="lfask" style="' + btn + '">Chiedi accesso</button><p id="lferr" style="color:#B03A2E"></p>');
      const b = g.querySelector("#lfask");
      if (b) b.onclick = async () => { const n = g.querySelector("#lfnome").value.trim(); if (!n) { g.querySelector("#lfnome").focus(); return; } b.disabled = true; try { await ref.set({ nome: n, ts: Date.now() }); draw(true, n); } catch (e) { b.disabled = false; g.querySelector("#lferr").textContent = "Non riesco a inviare: controlla la connessione e riprova."; } };
    };
    ref.get().then(s => draw(s.exists, s.exists ? s.data().nome : ""), () => draw(false));
    fs.collection("listafurba").doc(fam).collection("membri").doc(uid).onSnapshot(s => { if (s.exists) { const v = (s.data() || {}).vai; if (v && v !== fam) { goTo(v); return; } try { localStorage.setItem(OKKEY, "1"); } catch (e) {} if (!safeGo("accesso approvato", () => location.reload())) gate('<h1 style="font-size:24px;margin:0 0 8px">Accesso approvato</h1><p style="color:#5b6275">Firebase però non mi fa ancora aprire la lista. Chiudi l\'app e riaprila tra qualche minuto.</p>'); } }, () => {});
  }

  async function check() {
    if (!fs || !app || !app.auth) { why = "Firebase non caricato"; return; } // senza Firebase: funziona come prima, solo su questo telefono
    const auth = app.auth();
    try {
      const u = await new Promise(res => { const off = auth.onAuthStateChanged(x => { off(); res(x); }); });
      uid = (u || (await auth.signInAnonymously()).user).uid;
    } catch (e) { why = "accesso non verificabile (" + ((e && e.code) || "errore") + ")"; return; } // accesso anonimo non disponibile: resta il funzionamento di prima
    const cfg = fs.collection("listafurba_admin").doc("config");
    // già amministratrice su questo telefono/app? altrimenti, se c'è la chiave, mi aggiungo (senza togliere gli altri amministratori)
    try { await cfg.get({ source: "server" }); isAdmin = true; } catch (e) { isAdmin = false; }
    if (!isAdmin && adminKey) {
      try { await cfg.update({ admins: firebase.firestore.FieldValue.arrayUnion(uid), key: adminKey }); }
      catch (e) { if (e && e.code === "not-found") { try { await cfg.set({ admins: [uid], key: adminKey }); } catch (x) {} } }
      try { await cfg.get({ source: "server" }); isAdmin = true; } catch (e) { isAdmin = false; }
    }
    if (isAdmin) writer = true;
    mode = "new";
    if (isAdmin) { try { localStorage.setItem(OKKEY, "1"); } catch (e) {} return; }
    try { await fs.collection("listafurba").doc(fam).get({ source: "server" }); try { localStorage.setItem(OKKEY, "1"); } catch (e) {}
      try { const m = await fs.collection("listafurba").doc(fam).collection("membri").doc(uid).get(); const v = m.exists && m.data().vai; if (v && v !== fam) { goTo(v); return new Promise(() => {}); } } catch (e) {}
      return; }
    catch (e) {
      if (e && e.code === "permission-denied") {
        // regole nuove attive e questo telefono non è approvato
        // invito valido: entra subito (prima di tutto, così il telefono resta registrato)
        if (await joinInvite()) { try { localStorage.setItem(OKKEY, "1"); } catch (x) {} return; }
        // se questo telefono ha già la sua copia della lista, la mostro comunque (i dati sono già qui): niente blocco
        let local = null; try { local = localStorage.getItem("listafurba.v1." + fam); } catch (x) {}
        if (local && local.length > 50) { why = "questo telefono non è riconosciuto da Firebase: lista solo su questo telefono"; return; }
        try { localStorage.removeItem(OKKEY); } catch (x) {}
        askScreen(); return new Promise(() => {}); // l'app non carica i dati finché non è approvato
      }
      // senza rete: entra solo chi era già stato approvato su questo telefono
      let ok = false; try { ok = localStorage.getItem(OKKEY) === "1"; } catch (x) {}
      if (!ok) { gate('<h1 style="font-size:24px;margin:0 0 8px">Serve la connessione</h1><p style="color:#5b6275">La prima volta Lista Furba deve collegarsi a internet per verificare l\'accesso.</p><button style="' + btn + '" onclick="location.reload()">Riprova</button>'); return new Promise(() => {}); }
    }
  }
  // se Firebase non risponde (succede sull'icona della Home di iPhone), dopo 8 secondi l'app parte comunque con i dati del telefono
  window.__lfReady = Promise.race([check(), new Promise(r => setTimeout(() => { if (mode !== "new") why = why || "Firebase non risponde"; r(); }, 8000))]);

  // ——— pannello Accessi (solo amministratrice) dentro Altro ———
  async function fillPanel(box) {
    box.dataset.filled = "1";
    if (!window.__lfReady) return;
    await window.__lfReady;
    const sig = '<p class="mute" style="margin:8px 0 0;font-size:12px">Lista …' + esc(fam.slice(-5)) + (uid ? ' · telefono …' + esc(uid.slice(-5)) : '') + '</p>';
    if (mode !== "new") { box.innerHTML = '<b>🔒 Accessi</b><p class="mute" style="margin:4px 0 0">Non riesco a verificare l\'accesso: ' + esc(why || "motivo sconosciuto") + '. Chiudi e riapri l\'app.</p>' + sig; return; }
    if (!isAdmin) { box.innerHTML = '<b>🔒 Lista privata</b><p class="mute" style="margin:4px 0 0">Solo Elisa e Fabio possono far entrare altre persone. Se qualcuno deve usarla, chiedilo a loro.</p>' + sig + '<button class="btn s" id="lfkey" style="margin-top:10px">Sono Elisa o Fabio: inserisci la chiave</button>';
      box.querySelector("#lfkey").onclick = () => { let k = prompt("Incolla la chiave amministratrice (la parte dopo «admin=» nel link speciale, oppure il campo «key» in Firebase → listafurba_admin → config)"); if (!k) return; k = k.trim().replace(/^.*[?&]admin=/, "").replace(/[&#\s].*$/, ""); if (!k) return; try { localStorage.setItem("listafurba.adminKey", k); } catch (e) {} const q = new URLSearchParams(location.search); q.set("admin", k); location.replace(location.pathname + "?" + q + location.hash); };
      return; }
    box.innerHTML = sig.replace('margin:8px 0 0','margin:0 0 6px') + '<b>🔒 Accessi</b><p class="mute" style="margin:4px 0 8px">Entra solo chi approvi tu. Un link inoltrato da altri porta solo a una richiesta qui sotto.</p><div id="lfreq">Carico…</div><div id="lfmem" style="margin-top:12px"></div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn p" data-famlink="pari">Dai a Fabio il tuo stesso accesso</button><button class="btn" data-famlink="wa">Invia il link della tua lista</button><button class="btn" id="lfnew">Invita qualcuno con una lista sua</button></div><p class="mute" style="margin:8px 0 0;font-size:13px">«Stesso accesso»: chi lo apre usa la tua stessa lista e può modificarla e approvare come te, senza richiesta. Mandalo solo a Fabio. «Invita»: chi apre il link entra subito nella sua lista personale, senza la tua approvazione (vale 14 giorni, per massimo 3 telefoni o app). Gli altri link richiedono la tua approvazione.</p>';
    const reqBox = box.querySelector("#lfreq"), memBox = box.querySelector("#lfmem");
    const loadReq = async () => {
      try {
        const qsn = await fs.collectionGroup("lfRichieste").get();
        const rows = qsn.docs.map(d => ({ id: d.id, fam: d.ref.parent.parent.id, ...d.data() })).sort((a, b) => (b.ts || 0) - (a.ts || 0));
        reqBox.innerHTML = rows.length ? "<b style='font-size:14px'>Richieste in attesa</b>" + rows.map(r => '<div class="it" style="flex-wrap:wrap;gap:6px"><span class="sp" style="flex-basis:100%"><b>' + esc(r.nome) + '</b><br><span class="mute" style="font-size:13px">vuole entrare nella ' + esc(nomeLista(r.fam)) + '</span></span>' + (r.fam !== fam ? '<button class="btn s p" data-lfin="' + esc(r.fam) + "/" + esc(r.id) + '">Nella tua lista</button>' : '') + '<button class="btn s' + (r.fam === fam ? ' p' : '') + '" data-lfok="' + esc(r.fam) + "/" + esc(r.id) + '">' + (r.fam === fam ? 'Approva' : 'Lista separata') + '</button><button class="btn s" data-lfno="' + esc(r.fam) + "/" + esc(r.id) + '">Rifiuta</button></div>').join("") : '<p class="mute" style="margin:0">Nessuna richiesta in attesa.</p>';
      } catch (e) { reqBox.innerHTML = '<p class="mute" style="margin:0">Non riesco a leggere le richieste (connessione?).</p>'; }
    };
    const loadMem = async () => {
      try {
        const m = await fs.collection("listafurba").doc(fam).collection("membri").get();
        memBox.innerHTML = "<b style='font-size:14px'>Chi usa la tua lista</b>" + (m.docs.length ? m.docs.map(d => '<div class="it"><span class="sp">' + esc(d.data().nome || "Senza nome") + '</span><button class="btn s" data-lfdel="' + esc(d.id) + '">Togli</button></div>').join("") : '<p class="mute" style="margin:0">Solo tu.</p>');
      } catch (e) { memBox.innerHTML = ""; }
    };
    box.onclick = async e => {
      const t = e.target.closest("button"); if (!t) return;
      if (t.dataset.lfin) {
        const [f, id] = t.dataset.lfin.split("/"); t.disabled = true; const famRef = fs.collection("listafurba").doc(f);
        try { const r = await famRef.collection("lfRichieste").doc(id).get(); const nome = (r.exists && r.data().nome) || "";
          const b = fs.batch(); b.set(fs.collection("listafurba").doc(fam).collection("membri").doc(id), { nome, ts: Date.now() }); b.set(famRef.collection("membri").doc(id), { nome, ts: Date.now(), vai: fam }); b.delete(famRef.collection("lfRichieste").doc(id)); await b.commit();
        } catch (x) { alert("Non ci sono riuscita: controlla la connessione."); }
        loadReq(); loadMem(); return;
      }
      if (t.dataset.lfok || t.dataset.lfno) {
        const [f, id] = (t.dataset.lfok || t.dataset.lfno).split("/"); t.disabled = true;
        const famRef = fs.collection("listafurba").doc(f);
        try {
          if (t.dataset.lfok) {
            const r = await famRef.collection("lfRichieste").doc(id).get();
            if (f !== fam && !nomi()[f]) { const n = prompt("Come chiami questa lista? (es. Mamma)", (r.exists && r.data().nome) || ""); if (n) { const m = nomi(); m[f] = n; localStorage.setItem(NAMES, JSON.stringify(m)); } }
            const b = fs.batch(); b.set(famRef.collection("membri").doc(id), { nome: (r.exists && r.data().nome) || "", ts: Date.now() }); b.delete(famRef.collection("lfRichieste").doc(id)); await b.commit();
          } else await famRef.collection("lfRichieste").doc(id).delete();
        } catch (x) { alert("Non ci sono riuscita: controlla la connessione."); }
        loadReq(); loadMem(); return;
      }
      if (t.dataset.lfdel) { if (!confirm("Togliere l'accesso a questa persona? Non potrà più aprire la lista.")) return; try { await fs.collection("listafurba").doc(fam).collection("membri").doc(t.dataset.lfdel).delete(); } catch (x) {} loadMem(); return; }
      if (t.id === "lfnew") {
        const n = prompt("Per chi è la nuova lista? (es. Zio Mario)"); if (!n) return;
        const code = L.rnd(24), inv = L.rnd(24); const m = nomi(); m[code] = n; localStorage.setItem(NAMES, JSON.stringify(m));
        let link = location.origin + location.pathname + "?f=" + code, ok = true;
        try { await fs.collection("listafurba_inviti").doc(inv).set({ fam: code, nome: n, usi: 0, max: 3, scade: Date.now() + 14 * 864e5, ts: Date.now() }); link += "&inv=" + inv; }
        catch (x) { ok = false; }
        const txt = "Ti regalo Lista Furba, la lista della spesa furba! Apri questo link e aggiungila alla schermata Home: " + link;
        if (!ok) alert("Gli inviti non sono ancora attivi (mancano le regole Firebase): il link funziona lo stesso, ma quando lo apre dovrai approvarlo tu qui.");
        if (navigator.share) { try { await navigator.share({ title: "Lista Furba", text: txt, url: link }); return; } catch (x) {} }
        location.href = "https://wa.me/?text=" + encodeURIComponent(txt);
      }
    };
    loadReq(); loadMem();
  }
  new MutationObserver(() => { const b = document.getElementById("lfacc"); if (b && b.dataset.filled !== "1") fillPanel(b); }).observe(document.documentElement, { childList: true, subtree: true });
})();
