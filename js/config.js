// ─────────────────────────────────────────────
//  IMPOSTAZIONI: l'unico file da toccare di solito
// ─────────────────────────────────────────────
const CONFIG = {
  // Foglio Google pubblicato in formato CSV
  csv: "https://docs.google.com/spreadsheets/d/e/2PACX-1vQ5QJrE1qq0uw0RVWGv6Conu7au4iKztw66aWDnWj3CglwPA7r02y17Tb7p0FASyEC9RMaXSeqcipRP/pub?gid=1188386707&single=true&output=csv",

  // Cartella delle foto: nel foglio basta scrivere il nome del file
  cartellaFoto: "foto/",

  // Link del footer. Se un indirizzo è vuoto, la voce si vede ma non si clicca
  contatti: {
    Mail: "mailto:tommy31bianchi@gmail.com",
    Instagram: "https://www.instagram.com/tb.zip/",
    Portfolio: "portfolio.pdf",
    LinkedIn: "https://www.linkedin.com/in/tommaso-bianchi-1a5090437/",
  },

  // Categorie sempre visibili nel filtro, anche a (00).
  // Se nel foglio ne usi una nuova, compare da sola
  categorie: [
    "Abbigliamento", "Architettura", "Arte", "Attualità", "Autobiografia",
    "Automotive", "Biografia", "Business & Management", "Filosofia", "Fotografia", "Graphic design",
    "Interior design", "Materiali", "Metodi di produzione", "Narrativa",
    "Product design", "Psicologia", "Scrittura", "Semiotica", "Sociologia",
    "Sostenibilità", "Storia", "Tecnologia", "Altro",
  ],
};
