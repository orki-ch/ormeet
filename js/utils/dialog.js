// Dialoge wie in Orki (jquery-confirm, $.confirm / $.alert) als Promise: bestätigen, Hinweis, Eingabe.
// Abbrechen steht links, der bestätigende Knopf ganz rechts.
// Texte werden escaped (sie enthalten oft Namen); Zeilenumbrüche werden zu <br>.
const STANDARD = {
  theme: 'light',
  useBootstrap: false,
  boxWidth: 'min(28rem, calc(100vw - 2rem))',
  animation: 'scale',
  closeAnimation: 'scale',
  animationSpeed: 200,
  backgroundDismiss: false,
  draggable: false,
}

function html(text) {
  return String(text).replace(/[&<>"']/g, (z) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[z]).replace(/\n/g, '<br>')
}

// Ja / Abbrechen -> true / false; gefahr: roter Knopf (Löschen, Entfernen)
// extra: { text, fertigText, aktion } – zusätzlicher Knopf in der Mitte, der den Dialog offen lässt (z. B. Link kopieren)
export function bestaetigen(nachricht, { titel = 'Bitte bestätigen', ja = 'Ja', nein = 'Abbrechen', gefahr = false, extra = null } = {}) {
  return new Promise((fertig) => {
    const buttons = { abbrechen: { text: html(nein), action: () => fertig(false) } }
    if (extra) {
      buttons.extra = {
        text: html(extra.text),
        action() {
          extra.aktion()
          if (extra.fertigText) this.buttons.extra.setText(html(extra.fertigText))
          return false
        },
      }
    }
    buttons.ok = { text: html(ja), btnClass: gefahr ? 'btn-red' : 'btn-blue', keys: ['enter'], action: () => fertig(true) }
    $.confirm({
      ...STANDARD,
      ...(extra && { boxWidth: 'min(32rem, calc(100vw - 2rem))' }), // drei Knöpfe in einer Zeile
      title: html(titel),
      content: html(nachricht),
      escapeKey: 'abbrechen',
      buttons,
    })
  })
}

// Auswahl aus mehreren Knöpfen -> wert des gewählten Knopfs, oder null bei Abbrechen.
// optionen: [{ wert, text, gefahr }] – der letzte steht ganz rechts
export function waehlen(nachricht, { titel = 'Bitte wählen', optionen = [], nein = 'Abbrechen' } = {}) {
  return new Promise((fertig) => {
    const buttons = { abbrechen: { text: html(nein), action: () => fertig(null) } }
    optionen.forEach((o, i) => {
      buttons['wahl' + i] = { text: html(o.text), btnClass: o.gefahr ? 'btn-red' : 'btn-blue', action: () => fertig(o.wert) }
    })
    $.confirm({
      ...STANDARD,
      boxWidth: 'min(36rem, calc(100vw - 2rem))',
      title: html(titel),
      content: html(nachricht),
      escapeKey: 'abbrechen',
      buttons,
    })
  })
}

// Hinweis mit OK (z. B. Fehlermeldungen)
export function hinweis(nachricht, titel = 'Hinweis') {
  return new Promise((fertig) => {
    $.alert({
      ...STANDARD,
      title: html(titel),
      content: html(nachricht),
      escapeKey: 'ok',
      buttons: { ok: { text: 'OK', btnClass: 'btn-blue', keys: ['enter'], action: () => fertig() } },
    })
  })
}

// Eingabefeld -> Text, oder null bei Abbrechen
export function eingabe(nachricht, { titel = 'Eingabe', typ = 'text', platzhalter = '', ja = 'Speichern' } = {}) {
  return new Promise((fertig) => {
    $.confirm({
      ...STANDARD,
      title: html(titel),
      content: `<p>${html(nachricht)}</p><input class="input dialog-eingabe" type="${typ === 'password' ? 'password' : 'text'}" placeholder="${html(platzhalter)}" autocomplete="off">`,
      escapeKey: 'abbrechen',
      onContentReady() {
        const feld = this.$content.find('.dialog-eingabe')
        feld.trigger('focus')
        /* Kein Rückgabewert: jQuery wertet «false» als «Taste blockieren» – sonst kommt im Feld kein Zeichen an */
        feld.on('keydown', (e) => {
          if (e.key === 'Enter') this.$$ok.trigger('click')
        })
      },
      buttons: {
        abbrechen: { text: 'Abbrechen', action: () => fertig(null) },
        ok: { text: html(ja), btnClass: 'btn-blue', action() { fertig(this.$content.find('.dialog-eingabe').val()) } },
      },
    })
  })
}
