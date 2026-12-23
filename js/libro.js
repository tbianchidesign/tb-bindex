// Pagina di un libro, una rivista o un elemento dell'archivio

const MESI = ["gen", "feb", "mar", "apr", "mag", "giu", "lug", "ago", "set", "ott", "nov", "dic"];

avvia((tutti, main) => {
  const id = new URLSearchParams(location.search).get("l");
  const l = tutti.find(x => x.id === id);
  if (!l) { document.title = "Pagina non trovata – TB B.INDEX"; main.innerHTML = NON_TROVATA; return; }
  document.title = l.titolo + " – TB B.INDEX";

  // "Torna" riporta alla pagina da cui viene l'elemento, con la ricerca o il filtro di prima
  let ricerca = ""; try { ricerca = sessionStorage.getItem("tb-index") || ""; } catch {}
  const TORNA = {
    index: ["all’index", "index.html" + ricerca],
    archive: ["all’archive", "archive.html"],
    wishlist: ["alla wishlist", "wishlist.html"],
  }[l.sezione];

  // Precedente e successivo restano nella stessa sezione. Nell'archivio restano anche nello stesso
  // tipo (giornali con giornali...), nell'ordine della pagina Archive: prima quelli in evidenza
  const vicini = tutti.filter(x => x.sezione === l.sezione && (l.sezione !== "archive" || semplice(x.tipo) === semplice(l.tipo)));
  if (l.sezione === "archive") vicini.sort((a, b) => b.evidenza - a.evidenza);
  const i = vicini.indexOf(l);
  const prima = vicini[i - 1], dopo = vicini[i + 1];
  const foto = [l.copertina, l.retro].filter(Boolean);
  const p = (testo, classe = "") => testo ? `<p${classe && ` class="${classe}"`}>${testo}</p>` : "";
  const gruppoA = p(l.isbn && "ISBN: " + esc(l.isbn)) + p(l.lingua && "Lingua: " + esc(l.lingua)) +
    (l.link ? `<a href="${esc(l.link)}" target="_blank" rel="noopener">Link</a>` : "");
  const gruppoB = p(l.pagine && "N. pagine: " + esc(l.pagine)) +
    p(l.letto && l.sezione === "index" && `Letto nel: ${MESI[l.letto.m - 1]}-${l.letto.a}`);
  const voto = l.voto && l.sezione !== "wishlist" ? esc(l.voto) + "/5" : "";
  const stato = l.sezione === "archive" ? "" : esc(l.stato);

  main.innerHTML = `
  <a class="torna" href="${esc(TORNA[1])}">← Torna ${TORNA[0]}</a>
  <article>
    <div class="testa${foto.length ? "" : " senza-foto"}">
      ${foto.length ? `<div class="foto-libro">${immagine(foto[0], "Copertina di " + l.titolo, false)}</div>` : ""}
      ${foto.length > 1 ? `<button type="button" class="cambia-foto" aria-label="Cambia foto">← Foto <span>1</span>/${foto.length} →</button>` : ""}
      <div class="testo-libro">
        <p class="numero">#${l.numero}</p>
        <div class="titolo-libro">
          <h1>${esc(l.titolo)}</h1>
          ${p([l.autore, l.editore, l.anno].filter(Boolean).map(esc).join(" — "), "autori")}
          <div class="stato">
            <p class="temi">${esc(l.temi.join(", "))}</p>
            <p class="letto">${stato}</p><p class="voto">${voto}</p>
            <p class="consigliato">${l.consigliato ? "Consigliato" : ""}</p>
          </div>
        </div>
      </div>
    </div>
    ${gruppoA || gruppoB || l.note ? `<div class="dati">
      <div class="dati-a">${gruppoA}</div><div class="dati-b">${gruppoB}</div>
      ${l.note ? `<p class="etichetta-note">Note:</p><p class="note">${esc(l.note)}</p>` : ""}
    </div>` : '<div class="dati vuoti"></div>'}
    ${l.doppia ? `<div class="doppia">${immagine(l.doppia, "Doppia pagina di " + l.titolo)}</div>` : ""}
  </article>
  <nav class="frecce" aria-label="Altri elementi">
    ${prima ? `<a rel="prev" href="libro.html?l=${prima.id}">← Precedente</a>` : "<span></span>"}
    ${dopo ? `<a rel="next" href="libro.html?l=${dopo.id}">Successivo →</a>` : ""}
  </nav>`;

  // Fronte e retro: la metà sinistra del testo torna indietro, la destra va avanti
  const bottone = $(".cambia-foto");
  if (bottone) {
    let ora = 0; new Image().src = foto[1];
    const cambia = passo => {
      ora = (ora + passo + foto.length) % foto.length;
      $(".foto-libro").innerHTML = immagine(foto[ora], (ora ? "Retro di " : "Copertina di ") + l.titolo, false);
      $("span", bottone).textContent = ora + 1;
    };
    bottone.addEventListener("click", e => {
      const r = bottone.getBoundingClientRect();
      cambia(e.detail && e.clientX < r.left + r.width / 2 ? -1 : 1);
    });
    $(".foto-libro").addEventListener("click", () => cambia(1));
  }
});
