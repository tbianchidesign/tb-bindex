// Wishlist e Archive: schede con foto e didascalia

const scheda = l => `
  <a class="scheda" href="libro.html?l=${l.id}">
    <span class="foto${l.retro ? " con-retro" : ""}">${immagine(l.copertina, l.titolo)}${l.sezione === "archive" ? immagine(l.retro) : ""}</span>
    <span class="nome">${esc(l.titolo)}</span>
    <span class="dove">${esc(l.sezione === "wishlist" ? l.autore : [l.luogo, l.anno].filter(Boolean).join(", "))}</span>
  </a>`;
const VUOTA = n => `<span class="scheda-vuota ${n}"></span>`;

// Wishlist: posti vuoti voluti. 1 = scheda, 0 = vuoto. Lo schema si ripete
const VUOTI_DESKTOP = [1, 1, 0, 1, 0, 1, 0, 1, 1];
const VUOTI_MOBILE = [1, 1, 0, 1, 1, 1, 0, 0];

function conVuoti(libri, schema) {
  const celle = []; let i = 0, k = 0;
  while (i < libri.length) celle.push(schema[k++ % schema.length] ? scheda(libri[i++]) : VUOTA(""));
  return celle.join("");
}

avvia((tutti, main) => {
  if (paginaAttiva === "Wishlist") {
    const libri = tutti.filter(l => l.sezione === "wishlist");
    const disegna = () => {
      main.innerHTML = `<h1 class="etichetta">I libri e le riviste che tengo sott’occhio</h1>
        <div class="schede">${conVuoti(libri, èDesktop() ? VUOTI_DESKTOP : VUOTI_MOBILE)}</div>`;
    };
    disegna();
    matchMedia("(min-width: 1024px)").addEventListener("change", disegna);
    return;
  }

  // Archive: una sezione per tipo. Se un tipo non ha elementi, la sezione non compare
  const storici = tutti.filter(l => l.sezione === "archive");
  const TIPI = [["Libro", "Libri"], ["Rivista", "Riviste"], ["Giornale", "Giornali"], ["Cartolina", "Cartoline"]];
  main.innerHTML = '<h1 class="nascosto">Archivio storico</h1>' + TIPI.map(([tipo, nome]) => {
    const suoi = storici.filter(l => semplice(l.tipo) === semplice(tipo));
    if (!suoi.length) return "";
    const grandi = suoi.filter(l => l.evidenza), altri = suoi.filter(l => !l.evidenza);
    return `<section class="sezione">
      <h2 class="etichetta">${nome}</h2>
      <div class="gruppo ${slug(nome)}">
        ${grandi.length ? `<div class="schede grandi">${grandi.map(scheda).join("")}</div>` : ""}
        ${altri.length ? `<div class="schede">${altri.map(scheda).join("")}</div>` : ""}
      </div></section>`;
  }).join("");
});
