// ============================================================
// FORM-WIZARD-LOGIK – nur für die Kontakt-Seite (kontakt.html)
// Dies ist die EINZIGE JavaScript-Datei im gesamten Projekt.
// Alle anderen Seiten funktionieren weiterhin ohne JavaScript
// (z. B. das Hamburger-Menü läuft rein über CSS). Nur für ein
// echtes, mehrstufiges Anfrageformular mit Live-Versand kommt
// man ohne etwas JavaScript nicht aus – deshalb diese bewusste
// Ausnahme, sauber getrennt in dieser einen Datei.
// ============================================================

// Warten, bis das komplette HTML-Dokument geladen ist, bevor wir
// auf Elemente zugreifen – sonst könnten Elemente noch fehlen.
document.addEventListener('DOMContentLoaded', function () {

  // -------- Grund-Elemente einsammeln --------
  var wizard = document.querySelector('.wizard'); // die äußere weiße Wizard-Karte
  if (!wizard) return; // Sicherheitsnetz: falls die Seite (noch) keinen Wizard enthält, hier abbrechen

  var steps = Array.prototype.slice.call(wizard.querySelectorAll('.wizard-step')); // alle 4 Schritt-Container als echtes Array (Haustyp, Anlass, Heizungsart, Kontaktdaten)
  var backBtn = wizard.querySelector('[data-wizard-back]'); // der "Zurück"-Pfeil
  var nextBtn = wizard.querySelector('[data-wizard-next]'); // der "Weiter"-Pfeil
  var progressFill = wizard.querySelector('.wizard-progress-fill'); // der grüne, wachsende Balken
  var hintEl = wizard.querySelector('.wizard-hint'); // Zeile für kurze Hinweistexte ("Bitte auswählen" usw.)
  var form = wizard.querySelector('form'); // das eigentliche <form>-Element, das am Ende abgeschickt wird
  var submitBtn = wizard.querySelector('[data-wizard-submit]'); // der finale Absende-Button in Schritt 4

  var currentStep = 0; // Index des aktuell sichtbaren Schritts, beginnt bei 0

  // -------- Hilfsfunktion: einen Hinweistext kurz anzeigen --------
  function showHint(text) {
    hintEl.textContent = text; // Text setzen
  }

  // -------- Hilfsfunktion: aktuellen Schritt anzeigen, alle anderen verstecken --------
  function renderStep() {
    steps.forEach(function (step, index) {
      step.classList.toggle('is-active', index === currentStep); // nur der aktuelle Schritt bekommt die Klasse "is-active"
    });
    var percent = ((currentStep + 1) / steps.length) * 100; // Fortschritt in Prozent berechnen
    progressFill.style.width = percent + '%'; // Fortschrittsbalken entsprechend breit machen
    backBtn.disabled = currentStep === 0; // "Zurück" ist auf dem ersten Schritt deaktiviert
    nextBtn.style.display = currentStep === steps.length - 1 ? 'none' : 'flex'; // "Weiter" auf dem letzten Schritt ausblenden (dort gibt es den Absende-Button)
    showHint(''); // alten Hinweistext beim Schrittwechsel wieder löschen
  }

  // -------- Hilfsfunktion: Auswahl-Kacheln innerhalb eines Schritts einsammeln --------
  function cardsInStep(step) {
    return Array.prototype.slice.call(step.querySelectorAll('.choice-card')); // alle Kacheln im übergebenen Schritt als Array
  }

  // -------- Klick-Verhalten der Auswahl-Kacheln einrichten (Haustyp, Anlass, Heizungsart) --------
  steps.forEach(function (step) {
    var isMulti = step.getAttribute('data-multi') === 'true'; // Mehrfachauswahl generell unterstützt, wird aktuell aber von keinem Schritt genutzt
    cardsInStep(step).forEach(function (card) {
      card.addEventListener('click', function () {
        if (isMulti) {
          card.classList.toggle('is-selected'); // Mehrfachauswahl: einfach an/aus schalten
        } else {
          cardsInStep(step).forEach(function (c) { c.classList.remove('is-selected'); }); // Einzelauswahl: erst alle im Schritt abwählen
          card.classList.add('is-selected'); // dann nur die geklickte Kachel markieren
        }
      });
    });
  });

  // -------- Prüfen, ob der aktuelle Schritt gültig ausgefüllt ist, bevor man weiter darf --------
  function validateCurrentStep() {
    var step = steps[currentStep];
    var kind = step.getAttribute('data-kind'); // "choice" = Auswahl-Kacheln, "text" = optionales Textfeld, "contact" = Kontaktdaten

    if (kind === 'choice') {
      var selected = step.querySelectorAll('.choice-card.is-selected');
      if (selected.length === 0) {
        showHint('Bitte wählen Sie mindestens eine Option aus, um fortzufahren.'); // Hinweis, falls noch nichts gewählt wurde
        return false;
      }
    }

    if (kind === 'contact') {
      var name = wizard.querySelector('[name="name"]').value.trim(); // Namensfeld auslesen
      var wohnort = wizard.querySelector('[name="wohnort"]').value.trim(); // Wohnort-Feld auslesen
      var telefon = wizard.querySelector('[name="telefon"]').value.trim(); // Telefonfeld auslesen
      var email = wizard.querySelector('[name="email"]').value.trim(); // E-Mail-Feld auslesen
      var consent = wizard.querySelector('[name="consent"]').checked; // Datenschutz-Checkbox auslesen
      if (!name || !wohnort || !telefon || !email) {
        showHint('Bitte füllen Sie Name, Wohnort, Telefonnummer und E-Mail aus.'); // Pflichtfelder fehlen
        return false;
      }
      if (!consent) {
        showHint('Bitte bestätigen Sie die Datenschutzbestimmungen.'); // Checkbox fehlt
        return false;
      }
    }
    return true; // alles in Ordnung, Schritt darf verlassen werden
  }

  // -------- Klick auf "Weiter" --------
  nextBtn.addEventListener('click', function () {
    if (!validateCurrentStep()) return; // bei fehlender Eingabe nicht weiterspringen
    if (currentStep < steps.length - 1) {
      currentStep++; // einen Schritt vorwärts
      renderStep();
    }
  });

  // -------- Klick auf "Zurück" --------
  backBtn.addEventListener('click', function () {
    if (currentStep > 0) {
      currentStep--; // einen Schritt zurück
      renderStep();
    }
  });

  // -------- Alle gesammelten Daten aus dem Wizard in ein einfaches Objekt packen --------
  function collectData() {
    function selectedValues(step) {
      return cardsInStep(step)
        .filter(function (c) { return c.classList.contains('is-selected'); }) // nur ausgewählte Kacheln
        .map(function (c) { return c.getAttribute('data-value'); }); // deren Wert auslesen
    }
    return {
      haustyp: selectedValues(steps[0])[0] || '', // Schritt 1: genau eine Auswahl (oder leer)
      anlass: selectedValues(steps[1])[0] || '', // Schritt 2: genau eine Auswahl (oder leer)
      heizungsart: selectedValues(steps[2])[0] || '', // Schritt 3: genau eine Auswahl (oder leer)
      name: wizard.querySelector('[name="name"]').value.trim(), // Schritt 4: Name (Pflichtfeld)
      wohnort: wizard.querySelector('[name="wohnort"]').value.trim(), // Schritt 4: Wohnort (Pflichtfeld)
      telefon: wizard.querySelector('[name="telefon"]').value.trim(), // Schritt 4: Telefon (Pflichtfeld)
      email: wizard.querySelector('[name="email"]').value.trim(), // Schritt 4: E-Mail (Pflichtfeld)
      baujahr: wizard.querySelector('[name="baujahr"]').value.trim(), // Schritt 4: Baujahr des Heizgeräts (optional)
      herstellerTyp: wizard.querySelector('[name="hersteller_typ"]').value.trim(), // Schritt 4: Hersteller und Typ (optional)
      // Ehrlichkeits-Feld gegen Spam-Bots: Menschen sehen und füllen dieses Feld nie aus.
      // Ist es trotzdem befüllt, weiß das Backend, dass hier ein Bot unterwegs war.
      firma_website: wizard.querySelector('[name="firma_website"]').value
    };
  }

  // -------- Formular-Absenden: verhindert den normalen Seiten-Reload und sendet die Daten per fetch --------
  form.addEventListener('submit', function (event) {
    event.preventDefault(); // Standard-Formularverhalten (Seitenneuladen) unterbinden
    if (!validateCurrentStep()) return; // letzte Prüfung der Kontaktdaten

    submitBtn.disabled = true; // Doppel-Klicks währen des Sendens verhindern
    submitBtn.textContent = 'Wird gesendet...'; // Rückmeldung an die Person, dass etwas passiert

    fetch('/api/kontakt', { // ruft die Vercel-Serverless-Funktion unter /api/kontakt auf
      method: 'POST', // Formulardaten werden per POST übertragen
      headers: { 'Content-Type': 'application/json' }, // wir senden reines JSON
      body: JSON.stringify(collectData()) // die eingesammelten Wizard-Daten als JSON-Text
    })
      .then(function (response) {
        if (!response.ok) throw new Error('Serverfehler'); // bei einer Fehler-Antwort in den catch-Block springen
        return response.json();
      })
      .then(function () {
        showResult(true); // Erfolgsmeldung anzeigen
      })
      .catch(function () {
        submitBtn.disabled = false; // Button wieder freigeben, damit ein erneuter Versuch möglich ist
        submitBtn.textContent = 'Formular absenden'; // Ursprungstext wiederherstellen
        showHint('Leider gab es ein Problem beim Senden. Bitte versuchen Sie es erneut oder rufen Sie uns direkt an.'); // Fehlermeldung
      });
  });

  // -------- Nach dem Absenden: Wizard-Inhalt durch eine Erfolgs- oder Fehlermeldung ersetzen --------
  function showResult(success) {
    var result = document.createElement('div'); // neuen Container für die Abschluss-Meldung erzeugen
    result.className = 'wizard-result ' + (success ? 'is-success' : 'is-error'); // grüne oder rote Variante
    result.innerHTML = success
      ? '<h2>Vielen Dank für Ihre Anfrage!</h2><p>Wir haben Ihre Angaben erhalten und melden uns innerhalb eines Werktags bei Ihnen.</p>'
      : '<h2>Etwas ist schiefgelaufen</h2><p>Bitte rufen Sie uns direkt an oder versuchen Sie es später erneut.</p>';
    steps.forEach(function (step) { step.remove(); }); // alle Schritt-Container entfernen
    wizard.querySelector('.wizard-nav').remove(); // Fortschrittsbalken und Pfeile entfernen, werden nicht mehr benötigt
    hintEl.remove(); // Hinweiszeile entfernen
    wizard.appendChild(result); // Abschluss-Meldung an die Stelle setzen
  }

  renderStep(); // beim Laden der Seite einmal den ersten Schritt korrekt anzeigen
});
