// Index: lista e griglia, ricerca, filtro, ordine

avvia((tutti, main) => {
  const libri = tutti.filter(l => l.sezione === "index");
  // Stati nel filtro: chiave nell'indirizzo, valore nel foglio, nome mostrato e parole che la ricerca riconosce
  const STATI = [
    { id: "da-leggere", nel: "da leggere", nome: "Da leggere", parole: ["da leggere", "leggere", "non letti", "non letto"] },
    { id: "letti", nel: "letto", nome: "Letti", parole: ["letti", "letto"] },
  ];
  const haStato = (l, id) => !id || semplice(l.stato) === STATI.find(x => x.id === id).nel;
  const numero = l => l.numero + (semplice(l.tipo) === "rivista" ? " mag" : "");

  // Lo stato sta nell'indirizzo: così "indietro" e i link condivisi funzionano
  const q = new URLSearchParams(location.search);
  // Il sito si apre sulla griglia. La lista ha ?vista=lista; un link con ricerca, stato, tema o ordine apre la lista
  const conRicerca = p => ["cerca", "stato", "tema", "ordine"].some(c => p.has(c));
  const s = {
    griglia: q.has("vista") ? q.get("vista") !== "lista" : !conRicerca(q),
    cerca: q.get("cerca") || "",
    stato: STATI.some(x => x.id === q.get("stato")) ? q.get("stato") : "",
    temi: q.getAll("tema"),
    ordine: ["az", "za", "titolo-az", "titolo-za", "numero-za"].includes(q.get("ordine")) ? q.get("ordine") : "",
    filtro: false,       // pannello del filtro aperto
    campo: !!q.get("cerca"), // campo di ricerca aperto (mobile)
  };
  function salva() {
    const p = new URLSearchParams();
    if (s.cerca) p.set("cerca", s.cerca);
    if (s.stato) p.set("stato", s.stato);
    s.temi.forEach(t => p.append("tema", t));
    if (s.ordine) p.set("ordine", s.ordine);
    if (!s.griglia) p.set("vista", "lista");
    else if (conRicerca(p)) p.set("vista", "griglia");
    history.replaceState(null, "", location.pathname + (p.toString() ? "?" + p : ""));
    try { sessionStorage.setItem("tb-index", location.search); } catch {}
  }

  // ── Struttura fissa: si costruisce una volta sola ──
  main.innerHTML = `
    <h1 class="nascosto">TB B.INDEX</h1>
    <div class="barra">
      <button class="lente icona" type="button" aria-label="Cerca">
        <svg width="17" height="17" viewBox="0 0 17 17" fill="none" stroke="currentColor" stroke-width="1.25"><circle cx="6.9" cy="6.9" r="6.25"/><path d="M11.6 11.6l4.9 4.9"/></svg>
      </button>
      <div class="cerca">
        <input type="text" id="cerca" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" placeholder="Cerca titolo, autore..." aria-label="Cerca titolo o autore">
      </div>
      <button class="svuota" type="button" aria-label="Chiudi la ricerca">X</button>
      <button class="switch" type="button" role="switch" aria-label="Vista a griglia"><span>Lista</span><i></i><span>Griglia</span></button>
      <button class="filtra" type="button" aria-expanded="false" aria-controls="filtro"></button>
    </div>
    <div id="filtro" class="filtro" role="group" aria-label="Filtra per stato e tema"></div>
    <div id="risultati"></div>
    <p class="nascosto" role="status" id="annuncio"></p>`;
  const barra = $(".barra"), campo = $("#cerca"), risultati = $("#risultati"), pannello = $("#filtro");
  campo.value = s.cerca;

  // ── Calcoli ──
  const conTemi = (l, temi) => temi.every(t => l.temi.includes(t));
  // La ricerca guarda l'inizio delle parole di titolo e autore: "me" trova "mestiere", non "James"
  const inParole = t => semplice(t).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  function trovati() {
    const parole = inParole(s.cerca);
    let lista = libri.filter(l => haStato(l, s.stato) && conTemi(l, s.temi) &&
      parole.every(p => inParole(l.titolo + " " + l.autore).some(x => x.startsWith(p))));
    // "da leggere" e "letti" mostrano i libri con quello stato. Mentre si scrive basta l'inizio,
    // ma solo se nessun titolo o autore corrisponde
    const frase = parole.join(" ");
    const stato = frase.length > 2 && STATI.find(x => x.parole.some(p => p === frase || !lista.length && p.startsWith(frase)));
    if (stato) lista = libri.filter(l => haStato(l, stato.id));
    if (!s.ordine) return lista;
    if (s.ordine === "numero-za") return lista.reverse();
    const verso = s.ordine.endsWith("za") ? -1 : 1;
    const perTitolo = (a, b) => a.titolo.localeCompare(b.titolo, "it", { numeric: true });
    if (s.ordine.startsWith("titolo")) return lista.sort((a, b) => verso * perTitolo(a, b));
    // Ordine per cognome del primo autore, poi per titolo. Chi non ha autore va in fondo
    const cognome = l => semplice(l.autore.split(",")[0]).split(/\s+/).pop();
    return lista.sort((a, b) => !a.autore - !b.autore ||
      verso * (cognome(a).localeCompare(cognome(b), "it") || perTitolo(a, b)));
  }
  function categorie() {
    const tutte = new Set([...CONFIG.categorie, ...libri.flatMap(l => l.temi)]);
    return [...tutte].sort((a, b) => (a === "Altro") - (b === "Altro") || a.localeCompare(b, "it"));
  }

  // Filtri accesi, per scriverli sopra i risultati
  const accesi = () => [...STATI.filter(x => x.id === s.stato).map(x => x.nome), ...s.temi];
  const etichetta = () => (s.stato ? "Filtro" : "Tema");
  const temaAttivo = () => accesi().length && !s.filtro
    ? `<button type="button" class="tema-attivo" data-apri><span>${etichetta()}</span><b>${esc(accesi().join(", "))}</b></button>` : "";

  // ── Disegno ──
  // Ordini possibili: "" = per numero, poi autore (az, za), titolo e numero al contrario.
  // PASSI dice cosa succede cliccando un'intestazione: ordine di adesso → ordine nuovo
  const PASSI = {
    autore: { az: "za", za: "", altro: "az" },
    titolo: { "titolo-az": "titolo-za", "titolo-za": "", altro: "titolo-az" },
    numero: { "": "numero-za", altro: "" },
  };
  const prossimo = colonna => PASSI[colonna][s.ordine] ?? PASSI[colonna].altro;
  const attiva = colonna => s.ordine !== "" && s.ordine in PASSI[colonna] || (colonna === "numero" && s.ordine === "numero-za");
  const freccia = ordine => (ordine.endsWith("za") ? " ↑" : " ↓");
  const segno = colonna => (attiva(colonna) ? freccia(s.ordine) : "");
  // Intestazione cliccabile: blu con freccia se attiva, freccia di anteprima in hover
  const ordinabile = (colonna, classe, testo) =>
    `<button type="button" class="${classe}${attiva(colonna) ? " attivo" : ""}" data-ordina="${colonna}" data-freccia="${freccia(prossimo(colonna))}">${testo}${segno(colonna)}</button>`;
  function lista(trovati) {
    const attivi = esc(accesi().join(", ")), blu = c => (attiva(c) ? ' class="attivo"' : "");
    return `
    ${temaAttivo()}
    <div class="intestazione colonne">
      ${ordinabile("numero", "num", `# (${zeri(trovati.length, 3)})`)}
      ${ordinabile("titolo", "tit", "Titolo")}
      ${ordinabile("autore", "aut", "Autore")}
      <button type="button" class="tit-aut" data-ordina="autore"><b${blu("titolo")}>Titolo${segno("titolo")}</b> e <b${blu("autore")}>autore${segno("autore")}</b></button>
      <span class="tema">${etichetta()}${attivi ? `: <b>${attivi}</b>` : ""}</span>
      <span class="anno">Anno</span>
    </div>
    <ul class="lista">${trovati.map(l => `
      <li><a class="riga colonne" href="libro.html?l=${l.id}" data-foto="${esc(l.copertina)}">
        <span class="num">${numero(l)}</span><span class="tit">${esc(l.titolo)}</span>
        <span class="aut">${esc(l.autore)}</span><span class="tema">${esc(l.temi.join(", "))}</span>
        <span class="anno">${esc(l.anno)}</span></a></li>`).join("")}
    </ul>`;
  }
  // Griglia in ordine casuale: cambia a ogni apertura o ricarica del sito,
  // ma resta uguale se apri un libro e torni indietro
  function mescola(elenco) {
    let seme = 0;
    try { seme = ricaricata ? 0 : +sessionStorage.getItem("tb-ordine"); } catch {}
    if (!seme) seme = 1 + Math.floor(Math.random() * 2147483645);
    try { sessionStorage.setItem("tb-ordine", seme); } catch {}
    const caso = () => (seme = seme * 48271 % 2147483647) / 2147483647;
    const m = [...elenco];
    for (let i = m.length - 1; i > 0; i--) {
      const j = Math.floor(caso() * (i + 1));
      [m[i], m[j]] = [m[j], m[i]];
    }
    return m;
  }
  const mescolati = mescola(libri);
  let colonneOra = 0;
  const quante = () => (èDesktop() ? 8 : innerWidth >= 600 ? 4 : 2);
  function griglia(trovati) {
    const n = colonneOra = quante(), colonne = Array.from({ length: n }, () => []);
    mescolati.filter(l => trovati.includes(l)).forEach((l, i) => colonne[i % n].push(`
      <a class="copertina" href="libro.html?l=${l.id}" aria-label="${esc(l.titolo)}">${immagine(l.copertina)}
        <span class="dati-hover"><span>${numero(l)}</span><span>${esc(l.titolo)}</span><span>${esc(l.autore)}</span></span></a>`));
    return `${temaAttivo()}
    <div class="muro">${colonne.map(c => `<div>${c.join("")}</div>`).join("")}</div>`;
  }
  function filtro() {
    const voce = (dato, nome, attiva, n) =>
      `<button type="button" class="voce" ${dato} title="${esc(nome)}" aria-pressed="${attiva}"${n || attiva ? "" : " disabled"}>
        <span>${esc(nome)}</span><i>(${zeri(n, 2)})</i>${attiva ? "<i>(X)</i>" : ""}</button>`;
    pannello.innerHTML = STATI.map(x => voce(`data-stato="${x.id}"`, x.nome, s.stato === x.id,
        libri.filter(l => haStato(l, x.id) && conTemi(l, s.temi)).length)).join("") +
      categorie().map(c => voce(`data-tema="${esc(c)}"`, c, s.temi.includes(c),
        libri.filter(l => haStato(l, s.stato) && conTemi(l, [...s.temi, c])).length)).join("");
  }
  const ICONA_FILTRO = '<svg width="15" height="15" viewBox="0 0 15 15" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linejoin="round"><path d="M1.25.62h12.5a.63.63 0 0 1 .63.63v2.24a.63.63 0 0 1-.19.44L9.38 8.75v5a.63.63 0 0 1-.63.63h-2.5a.63.63 0 0 1-.63-.63v-5L.8 3.93a.63.63 0 0 1-.18-.44V1.25a.63.63 0 0 1 .63-.63z"/></svg>';

  function disegna() {
    salva();
    nascondiAnteprima();
    const cercando = !!s.cerca.trim(), n = accesi().length ? ` (${accesi().length})` : "";
    barra.classList.toggle("in-griglia", s.griglia);
    barra.classList.toggle("cercando", cercando);
    barra.classList.toggle("campo-aperto", s.campo);
    $(".switch").setAttribute("aria-checked", s.griglia);
    const aperto = s.filtro && !cercando && !s.campo;
    const bottone = $(".filtra");
    bottone.setAttribute("aria-expanded", aperto);
    bottone.setAttribute("aria-label", (aperto ? "Chiudi il filtro" : "Filtra") + n);
    bottone.classList.toggle("con-temi", !!n && !aperto);
    bottone.innerHTML = `<span class="testo"><u>Filtra${aperto ? "" : n}</u>${aperto ? " X" : ""}</span>
      <span class="simbolo">${aperto ? "X" : n.trim() + ICONA_FILTRO}</span>`;
    pannello.hidden = !aperto;
    if (aperto) filtro();

    const t = trovati();
    if (cercando && !t.length) risultati.innerHTML =
      messaggio(["Nessun risultato per:", `<span class="chiave">“${esc(s.cerca.trim())}”</span>`], '<button type="button" data-tutto>Mostra tutto</button>');
    else risultati.innerHTML = s.griglia ? griglia(t) : lista(t);
    risultati.className = aperto ? "sotto-filtro" : "";
    $("#annuncio").textContent = `${t.length} risultati`;
  }

  // ── Azioni ──
  function azzeraRicerca() { s.cerca = campo.value = ""; s.campo = false; disegna(); }
  campo.addEventListener("input", () => {
    s.cerca = campo.value;
    if (s.cerca.trim()) { s.stato = ""; s.temi = []; s.filtro = false; }
    disegna();
  });
  campo.addEventListener("keydown", e => {
    if (e.key === "Escape") { azzeraRicerca(); campo.blur(); }
    if (e.key === "Enter") campo.blur();
  });
  $(".lente").addEventListener("click", () => { s.campo = true; s.filtro = false; disegna(); campo.focus(); });
  $(".svuota").addEventListener("click", azzeraRicerca);
  $(".switch").addEventListener("click", () => { s.griglia = !s.griglia; disegna(); });
  $(".filtra").addEventListener("click", () => { s.filtro = !s.filtro; disegna(); });
  pannello.addEventListener("click", e => {
    const st = e.target.closest("[data-stato]");
    if (st) {
      const id = st.dataset.stato;
      s.stato = s.stato === id ? "" : id;
      disegna();
      return $(`[data-stato="${id}"]`, pannello).focus({ preventScroll: true });
    }
    const v = e.target.closest("[data-tema]"); if (!v) return;
    const t = v.dataset.tema;
    s.temi = s.temi.includes(t) ? s.temi.filter(x => x !== t) : [...s.temi, t];
    disegna();
    $$("[data-tema]", pannello).find(b => b.dataset.tema === t)?.focus({ preventScroll: true });
  });
  risultati.addEventListener("click", e => {
    const testa = e.target.closest("[data-ordina]");
    if (testa) {
      s.ordine = prossimo(testa.dataset.ordina);
      const classe = testa.classList[0];
      disegna();
      $(".intestazione ." + classe).focus({ preventScroll: true });
    }
    if (e.target.closest("[data-tutto]")) azzeraRicerca();
    if (e.target.closest("[data-apri]")) { s.filtro = true; disegna(); }
  });
  addEventListener("resize", () => { if (s.griglia && quante() !== colonneOra) disegna(); });

  // ── Copertina che segue il cursore sulla lista ──
  const DISTANZA = 48; // pixel tra il cursore e la copertina
  let ante, x, y, px, py, giro, rigaOra;
  const seguiMouse = matchMedia("(hover: hover) and (min-width: 1024px)");
  const calmo = matchMedia("(prefers-reduced-motion: reduce)");
  function nascondiAnteprima() { rigaOra = null; if (ante) ante.hidden = true; cancelAnimationFrame(giro); giro = 0; }
  function muovi() {
    const l = ante.offsetWidth, h = ante.offsetHeight, bordo = 60;
    const dx = x + DISTANZA + l > innerWidth - bordo ? x - DISTANZA - l : x + DISTANZA;
    const dy = Math.max(20, Math.min(y - 20, innerHeight - h - 20));
    const k = calmo.matches || px === undefined ? 1 : 0.16;
    px = px === undefined ? dx : px + (dx - px) * k;
    py = py === undefined ? dy : py + (dy - py) * k;
    ante.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px)`;
    giro = requestAnimationFrame(muovi);
  }
  risultati.addEventListener("mousemove", e => {
    if (!seguiMouse.matches) return;
    const riga = e.target.closest(".riga");
    if (!riga) return nascondiAnteprima();
    x = e.clientX; y = e.clientY;
    if (!ante) { ante = document.createElement("div"); ante.className = "anteprima"; ante.hidden = true; document.body.append(ante); }
    if (riga !== rigaOra) { rigaOra = riga; ante.innerHTML = immagine(riga.dataset.foto, "", false); }
    if (ante.hidden) { ante.hidden = false; px = py = undefined; }
    if (!giro) giro = requestAnimationFrame(muovi);
  });
  risultati.addEventListener("mouseleave", nascondiAnteprima);
  addEventListener("scroll", nascondiAnteprima, { passive: true });

  disegna();
});
