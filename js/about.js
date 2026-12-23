// Statistiche: libri e riviste letti per anno, contati dalla colonna "Data lettura"

const grafico = $("#grafico");
caricaLibri().then(libri => {
  const letti = libri.filter(l => l.sezione === "index" && semplice(l.stato) === "letto" && l.letto);
  if (!letti.length) return;
  const anni = letti.map(l => l.letto.a), primo = Math.min(...anni), ultimo = Math.max(...anni);
  const conta = []; for (let a = primo; a <= ultimo; a++) conta.push([a, anni.filter(x => x === a).length]);
  const massimo = Math.max(...conta.map(c => c[1]));
  grafico.style.setProperty("--anni", conta.length);
  grafico.innerHTML = conta.map(([a, n]) =>
    `<div${n === massimo ? ' class="massimo"' : ""} role="listitem" aria-label="${a}: ${n}"><i style="--h:${n / massimo}"><b>${n}</b></i><span>${a}</span></div>`).join("");
  grafico.classList.add("pieno");
}).catch(console.error);
