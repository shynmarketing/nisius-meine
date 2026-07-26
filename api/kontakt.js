// ============================================================
// VERCEL SERVERLESS FUNCTION – /api/kontakt
// Nimmt die Daten des mehrstufigen Anfrageformulars entgegen
// (siehe assets/form-wizard.js) und verschickt sie per E-Mail
// über den Dienst "Resend" (https://resend.com). Diese Datei
// läuft NICHT im Browser, sondern serverseitig auf Vercel –
// deshalb ganz normales Node.js statt Browser-JavaScript.
// ============================================================

// Offizielles Resend-Paket laden (steht in package.json als Abhängigkeit) //
const { Resend } = require('resend');

// Resend-Client mit dem API-Key aus den Vercel-Umgebungsvariablen erzeugen.
// WICHTIG: Der Key darf NIE direkt im Code stehen, sondern wird im
// Vercel-Projekt unter Settings -> Environment Variables gesetzt.
const resend = new Resend(process.env.RESEND_API_KEY);

// Ziel-E-Mail-Adresse, an die jede Anfrage geschickt wird. Ebenfalls als
// Umgebungsvariable hinterlegt, damit man sie ohne Code-Änderung anpassen kann.
// Fällt auf die Platzhalter-Adresse zurück, falls die Variable fehlt.
const EMPFAENGER = process.env.CONTACT_TO_EMAIL || 'info@nisius-heizungsbau.de';

// Absender-Adresse, mit der Resend die Mail verschickt. Muss zu einer bei
// Resend verifizierten Domain gehören (siehe Hinweis unten in den Kommentaren).
const ABSENDER = process.env.CONTACT_FROM_EMAIL || 'anfrage@nisius-heizungsbau.de';

// Kleine Hilfsfunktion, die HTML-Sonderzeichen in Nutzereingaben entschärft,
// damit niemand über das Formular schädlichen HTML-Code in die E-Mail schmuggeln kann.
function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// Die eigentliche Funktion, die Vercel bei jedem Aufruf von /api/kontakt ausführt.
module.exports = async function handler(req, res) {

  // Nur POST-Anfragen akzeptieren – ein einfacher GET-Aufruf im Browser soll nichts auslösen.
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Methode nicht erlaubt' });
    return;
  }

  // Die vom Formular gesendeten Felder aus dem JSON-Body auslesen.
  const {
    haustyp,
    anlass,
    heizungsart,
    name,
    wohnort,
    telefon,
    email,
    baujahr,
    herstellerTyp,
    firma_website // das unsichtbare Honeypot-Feld gegen Spam-Bots
  } = req.body || {};

  // ---- Spam-Schutz: Honeypot-Feld ----
  // Menschen sehen dieses Feld nie (siehe .hp-field in form-wizard.css) und lassen es leer.
  // Bots, die automatisch alle Formularfelder befüllen, tragen hier oft trotzdem etwas ein.
  // Ist das Feld nicht leer, tun wir freundlich so, als wäre alles gut gelaufen (Status 200),
  // schicken aber tatsächlich KEINE E-Mail – so merkt der Bot nicht, dass er geblockt wurde.
  if (firma_website) {
    res.status(200).json({ ok: true });
    return;
  }

  // ---- Serverseitige Pflichtfeld-Prüfung ----
  // Auch wenn die Wizard-Oberfläche das schon prüft: niemals nur dem Browser vertrauen,
  // da Anfragen auch direkt (ohne unser Formular) an die Funktion geschickt werden könnten.
  if (!name || !wohnort || !telefon || !email) {
    res.status(400).json({ error: 'Name, Wohnort, Telefonnummer und E-Mail sind Pflichtfelder.' });
    return;
  }

  // Sehr einfache Prüfung, ob die E-Mail-Adresse grundsätzlich wie eine E-Mail aussieht.
  const emailWirktGueltig = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  if (!emailWirktGueltig) {
    res.status(400).json({ error: 'Bitte eine gültige E-Mail-Adresse angeben.' });
    return;
  }

  // ---- E-Mail-Inhalt zusammenbauen ----
  const htmlInhalt = `
    <h2>Neue Anfrage über das Kontaktformular</h2>
    <p><strong>Haustyp:</strong> ${escapeHtml(haustyp) || '– keine Angabe –'}</p>
    <p><strong>Anlass:</strong> ${escapeHtml(anlass) || '– keine Angabe –'}</p>
    <p><strong>Art der Heizung:</strong> ${escapeHtml(heizungsart) || '– keine Angabe –'}</p>
    <p><strong>Baujahr des Heizgerätes:</strong> ${escapeHtml(baujahr) || '– keine Angabe –'}</p>
    <p><strong>Hersteller und Typ:</strong> ${escapeHtml(herstellerTyp) || '– keine Angabe –'}</p>
    <hr>
    <p><strong>Name:</strong> ${escapeHtml(name)}</p>
    <p><strong>Wohnort:</strong> ${escapeHtml(wohnort)}</p>
    <p><strong>Telefon:</strong> ${escapeHtml(telefon)}</p>
    <p><strong>E-Mail:</strong> ${escapeHtml(email)}</p>
  `;

  // ---- E-Mail über Resend verschicken ----
  try {
    await resend.emails.send({
      from: ABSENDER, // Absenderadresse (muss bei Resend verifiziert sein, siehe Setup-Hinweis)
      to: EMPFAENGER, // Ziel-Postfach von Nisius Heizungsbau
      reply_to: email, // Klick auf "Antworten" geht direkt an die anfragende Person
      subject: 'Neue Anfrage über die Website – ' + name, // Betreffzeile mit Name der anfragenden Person
      html: htmlInhalt // der oben zusammengebaute, formatierte E-Mail-Inhalt
    });
    res.status(200).json({ ok: true }); // Erfolg an das Formular zurückmelden
  } catch (fehler) {
    console.error('Fehler beim E-Mail-Versand:', fehler); // Fehler im Vercel-Log sichtbar machen
    res.status(500).json({ error: 'E-Mail konnte nicht versendet werden.' }); // Fehler ans Formular zurückmelden
  }
};

// ============================================================
// SETUP-HINWEISE FÜR DIE INBETRIEBNAHME (einmalig nötig):
// 1. Bei https://resend.com kostenlos registrieren.
// 2. Eigene Domain (z. B. nisius-heizungsbau.de) dort verifizieren,
//    damit ABSENDER-Adressen von dieser Domain verschickt werden dürfen.
// 3. Einen API-Key erstellen.
// 4. Im Vercel-Projekt unter Settings -> Environment Variables anlegen:
//      RESEND_API_KEY   = der erstellte API-Key
//      CONTACT_TO_EMAIL = info@nisius-heizungsbau.de (oder die echte Adresse)
//      CONTACT_FROM_EMAIL = anfrage@nisius-heizungsbau.de (Adresse der eigenen Domain)
// 5. Projekt auf Vercel deployen – fertig, die Funktion ist automatisch aktiv.
// ============================================================
