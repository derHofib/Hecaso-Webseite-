/*
 * Kontaktadresse für „Vorführung anfragen“. Bewusst eine E-Mail-Adresse statt
 * eines Formulars: ein Formular bräuchte einen Mailversand auf dem Server und
 * würde Anfragen dort zwischenspeichern. Solange die Adresse nicht
 * eingerichtet ist, kennzeichnet die Seite sie als vorläufig.
 */
export const KONTAKT_EMAIL = "kontakt@hecaso.de";
export const KONTAKT_BESTAETIGT = false;

export const vorfuehrungLink = `mailto:${KONTAKT_EMAIL}?subject=${encodeURIComponent("Vorführung von hecaso")}&body=${encodeURIComponent(
  "Guten Tag,\n\nwir interessieren uns für eine Vorführung von hecaso.\n\nTräger:\nAnsprechperson:\nTelefon (optional):\nAnzahl Plätze (ungefähr):\nWunschtermine:\n",
)}`;
