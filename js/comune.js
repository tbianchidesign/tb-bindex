// Parti condivise da tutte le pagine: header, footer, menu, lettura del foglio

// ── Piccoli aiuti ─────────────────────────────
const $ = (sel, dove = document) => dove.querySelector(sel);
const $$ = (sel, dove = document) => [...dove.querySelectorAll(sel)];

// Rende innocuo il testo del foglio prima di metterlo nella pagina
const esc = t => String(t ?? "").replace(/[&<>"']/g, c =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// Minuscolo e senza accenti, per cercare e confrontare
const semplice = t => String(t ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
const slug = t => semplice(t).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const zeri = (n, quanti) => String(n).padStart(quanti, "0");
const èSi = t => semplice(t).startsWith("si");
const èDesktop = () => matchMedia("(min-width: 1024px)").matches;

// ── Header, menu e footer ─────────────────────
const PAGINE = [["Archive", "archive.html"], ["Wishlist", "wishlist.html"], ["About", "about.html"]];
const paginaAttiva = document.body.dataset.pagina || "";
const voceMenu = ([nome, file]) =>
  `<a href="${file}"${nome === paginaAttiva ? ' class="attivo" aria-current="page"' : ""}>${nome}</a>`;
const dataSalvata = () => { try { return localStorage.getItem("tb-aggiornato") || ""; } catch { return ""; } };
const NOTE = `<p>Tommaso Bianchi’s books and magazines index ©2026</p><p class="aggiornato">${dataSalvata()}</p>`;

function scriviHeader() {
  document.body.insertAdjacentHTML("afterbegin", `
  <header class="header">
    <a class="logo" href="index.html">TB B.INDEX</a>
    <nav class="nav" aria-label="Pagine">${PAGINE.map(voceMenu).join("")}</nav>
    <button class="apri-menu" aria-expanded="false" aria-controls="menu" aria-label="Apri il menu">
      <svg class="tre-linee" width="37" height="18" viewBox="0 0 37 18" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round"><path d="M1 1h35M1 9h35M1 17h35"/></svg>
      <svg class="ics" width="37" height="18" viewBox="0 0 37 18" fill="none" stroke="#000" stroke-width="2"><path d="M.4.9l36.2 16.2M36.6.9L.4 17.1"/></svg>
    </button>
  </header>
  <div class="menu" id="menu" hidden>
    <nav aria-label="Menu">${[["Index", "index.html"], ...PAGINE].map(voceMenu).join("")}</nav>
    <div class="note-sito">${NOTE}</div>
  </div>`);

  const bottone = $(".apri-menu"), menu = $("#menu");
  const apri = si => {
    menu.hidden = !si;
    document.documentElement.classList.toggle("menu-aperto", si);
    bottone.setAttribute("aria-expanded", si);
    bottone.setAttribute("aria-label", si ? "Chiudi il menu" : "Apri il menu");
  };
  bottone.addEventListener("click", () => apri(menu.hidden));
  addEventListener("keydown", e => { if (e.key === "Escape" && !menu.hidden) { apri(false); bottone.focus(); } });
  matchMedia("(min-width: 1024px)").addEventListener("change", e => { if (e.matches) apri(false); });
  addEventListener("pageshow", () => apri(false));
}

// Su computer la mail si apre in Gmail, già indirizzata; su telefono nell'app di posta
const conMouse = matchMedia("(hover: hover) and (pointer: fine)").matches;
const indirizzo = url => conMouse && url.startsWith("mailto:")
  ? "https://mail.google.com/mail/?view=cm&fs=1&to=" + encodeURIComponent(url.slice(7)) : url;

function scriviFooter() {
  const link = Object.entries(CONFIG.contatti).map(([nome, dove]) => {
    const url = indirizzo(dove);
    const fuori = /^https?:|\.pdf$/i.test(url) ? ' target="_blank" rel="noopener"' : "";
    return `<a${url ? ` href="${esc(url)}"${fuori}` : ""}>${nome}</a>`;
  }).join("");
  $("main").insertAdjacentHTML("afterend", `
  <footer class="footer">
    <p class="info">Per maggiori informazioni:</p>
    <nav class="contatti" aria-label="Contatti">${link}</nav>
    <a class="logo" href="index.html">TB B.INDEX</a>
    <div class="note-sito">${NOTE}</div>
  </footer>`);
}

// ── Lettura del foglio ────────────────────────
// Trasforma il testo CSV in righe, rispettando virgolette, virgole e a capo
function leggiCSV(testo) {
  const righe = []; let riga = [], cella = "", dentro = false;
  for (let i = 0; i < testo.length; i++) {
    const c = testo[i];
    if (dentro) {
      if (c === '"' && testo[i + 1] === '"') { cella += '"'; i++; }
      else if (c === '"') dentro = false;
      else cella += c;
    } else if (c === '"') dentro = true;
    else if (c === ",") { riga.push(cella); cella = ""; }
    else if (c === "\n") { riga.push(cella); righe.push(riga); riga = []; cella = ""; }
    else if (c !== "\r") cella += c;
  }
  if (cella || riga.length) { riga.push(cella); righe.push(riga); }
  return righe;
}

// "20/12/2026 23.12.47" oppure "2026-12-20" → { g, m, a }
function leggiData(t) {
  let p = String(t || "").match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/);
  if (p) return { g: +p[1], m: +p[2], a: +p[3] };
  p = String(t || "").match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  return p ? { g: +p[3], m: +p[2], a: +p[1] } : null;
}

const linkSicuro = t => (/^https?:\/\//i.test(t) ? t : "");
const foto = t => !t ? "" : linkSicuro(t) || CONFIG.cartellaFoto + t.split("/").map(encodeURIComponent).join("/");

// ── Ordine cronologico ────────────────────────
// I numeri della stessa testata stanno vicini, dal più vecchio al più recente (anno, poi numero).
// Le testate si seguono in base al loro numero più vecchio. La testata è il titolo prima di "#" o di una cifra:
// "Urania #078" e "Urania #096" → "urania". Chi non ha l'anno va in fondo
const TIPI = [["Libro", "Libri"], ["Rivista", "Riviste"], ["Giornale", "Giornali"], ["Cartolina", "Cartoline"]];
const testata = l => semplice(l.titolo).split(/\s*#|\s+\d/)[0];
const annoDi = l => +(l.anno.match(/\d{4}/) || [9999])[0];
const numeroDi = l => +(l.titolo.match(/(?:#|\s)(\d+)/) || [0, 0])[1];

function cronologico(elenco) {
  const prima = new Map(), posto = new Map();
  elenco.forEach(l => {
    const t = testata(l);
    prima.set(t, Math.min(prima.get(t) ?? 9999, annoDi(l)));
    if (!posto.has(t)) posto.set(t, posto.size);
  });
  return [...elenco].sort((a, b) => {
    const x = testata(a), y = testata(b);
    return prima.get(x) - prima.get(y) || posto.get(x) - posto.get(y) || annoDi(a) - annoDi(b) || numeroDi(a) - numeroDi(b);
  });
}

// Riordina sul posto: le riviste dell'index occupano gli stessi posti di prima, i libri non si muovono
function ordinaPerData(libri) {
  const rimetti = (scelti, ordinati) => {
    const posti = libri.flatMap((l, i) => (scelti.includes(l) ? i : []));
    posti.forEach((p, i) => (libri[p] = ordinati[i]));
  };
  const riviste = libri.filter(l => l.sezione === "index" && semplice(l.tipo) === "rivista");
  rimetti(riviste, cronologico(riviste));
  // Archivio: come nella pagina, prima i libri, poi riviste, giornali e cartoline
  const storici = libri.filter(l => l.sezione === "archive");
  const tipo = l => (TIPI.findIndex(([t]) => semplice(t) === semplice(l.tipo)) + 1) || 99;
  rimetti(storici, cronologico(storici).sort((a, b) => tipo(a) - tipo(b)));
}

function preparaDati(testo) {
  const [testa = [], ...righe] = leggiCSV(testo.replace(/^\ufeff/, ""));
  const nomi = testa.map(semplice);
  if (!nomi.includes("titolo")) throw new Error("Nel foglio non trovo la colonna Titolo");
  const usati = {}; let ultima = 0;

  const libri = righe.map(r => {
    const v = nome => (r[nomi.indexOf(semplice(nome))] || "").trim();
    return v("Titolo") ? v : null;
  }).filter(Boolean).map(v => {
    const inserito = leggiData(v("Informazioni cronologiche"));
    if (inserito) ultima = Math.max(ultima, inserito.a * 10000 + inserito.m * 100 + inserito.g);
    let id = slug(v("Titolo")) || "senza-titolo";
    usati[id] = (usati[id] || 0) + 1;
    if (usati[id] > 1) id += "-" + usati[id];
    const storico = èSi(v("Archivio storico")), stato = v("Stato");
    return {
      id, titolo: v("Titolo"), tipo: v("Tipologia"), stato,
      autore: v("Autore"), editore: v("Editore"), anno: v("Anno"), luogo: v("Luogo di origine"),
      temi: v("Categoria").split(",").map(t => t.trim()).filter(Boolean),
      isbn: v("ISBN").replace(/[^0-9Xx]/g, ""), pagine: v("Numero pagine"), lingua: v("Lingua"),
      link: linkSicuro(v("Link")), voto: v("Rating"), consigliato: èSi(v("Consigliato")),
      note: v("Note"), letto: leggiData(v("Data lettura")), evidenza: èSi(v("In evidenza")),
      copertina: foto(v("Copertina")), retro: foto(v("Foto retro copertina")), doppia: foto(v("Foto doppia pagina")),
      sezione: semplice(stato) === "da comprare" ? "wishlist" : storico ? "archive" : "index",
    };
  });

  // Riviste e archivio vanno in ordine cronologico, il resto segue le righe del foglio.
  // La numerazione si fa dopo, così ogni sezione è senza buchi
  ordinaPerData(libri);
  const conta = {};
  libri.forEach(l => (l.numero = zeri(conta[l.sezione] = (conta[l.sezione] || 0) + 1, 3)));

  if (ultima) {
    const t = String(ultima), data = `Aggiornato in data ${t.slice(6)}-${t.slice(4, 6)}-${t.slice(0, 4)}`;
    $$(".aggiornato").forEach(p => (p.textContent = data));
    try { localStorage.setItem("tb-aggiornato", data); } catch {}
  }
  return libri;
}

// Il foglio resta in memoria per 2 minuti: passando da una pagina all'altra non si riscarica.
// Se invece si ricarica la pagina, lo si chiede sempre di nuovo a Google
const ricaricata = performance.getEntriesByType("navigation")[0]?.type === "reload";
async function caricaLibri() {
  if (!ricaricata) try {
    const m = JSON.parse(sessionStorage.getItem("tb-foglio") || "null");
    if (m && m.csv === CONFIG.csv && Date.now() - m.ora < 120000) return preparaDati(m.testo);
  } catch {}
  const r = await fetch(CONFIG.csv, { cache: "no-store" });
  if (!r.ok) throw new Error("Il foglio ha risposto " + r.status);
  const testo = await r.text(), libri = preparaDati(testo);
  try { sessionStorage.setItem("tb-foglio", JSON.stringify({ csv: CONFIG.csv, ora: Date.now(), testo })); } catch {}
  return libri;
}

// ── Messaggi a tutta pagina ───────────────────
const messaggio = (righe, azione) =>
  `<div class="messaggio">${righe.map(r => `<p>${r}</p>`).join("")}${azione}</div>`;
const NON_TROVATA = messaggio(["404 pagina non trovata...", "Ho venduto il libro"], '<a href="index.html">Torna all’index</a>');

// Mostra "Caricamento...", legge il foglio e poi disegna la pagina
async function avvia(disegna) {
  const main = $("main");
  document.body.classList.add("carica");
  main.innerHTML = '<p class="caricamento" role="status">Caricamento...</p>';
  try {
    const libri = await caricaLibri();
    document.body.classList.remove("carica");
    main.innerHTML = "";
    disegna(libri, main);
  } catch (errore) {
    console.error(errore);
    document.body.classList.remove("carica");
    main.innerHTML = messaggio(["Non riesco a leggere i dati"], '<button type="button">Riprova</button>');
    $("button", main).addEventListener("click", () => location.reload());
  }
}

// Una foto che non si carica lascia il riquadro grigio
addEventListener("error", e => { if (e.target.tagName === "IMG") e.target.remove(); }, true);
const immagine = (src, alt = "", pigra = true) =>
  src ? `<img src="${esc(src)}" alt="${esc(alt)}"${pigra ? ' loading="lazy"' : ""} decoding="async">` : "";

scriviHeader();
scriviFooter();
