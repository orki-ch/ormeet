// Gemeinsame Struktur für Traktanden in Vorlagen und Vorprotokollen.
// verantwortliche / bearbeiter: [{ id, name }] – id ist null bei frei eingegebenen Namen.
export function neuesTraktandum(daten) {
  return {
    id: crypto.randomUUID(),
    titel: '',
    themenbereichId: '',
    verantwortliche: [],
    bearbeiter: [], // dürfen zusätzlich bearbeiten (persönlicher Freigabe-Link)
    notiz: '',
    typ: '', // '' (frei) | information | antrag (Punkt ist selbst der Antrag) | antraege (jeder Unterpunkt ist ein Antrag) | pendenz
    dauer: null, // geplante Dauer in Minuten
    reihenfolge: 0,
    istAutomatischUebernommen: false,
    pendenzId: null, // übertragene Pendenz (wird am Original nachgeführt)
    antragId: null, // vertagter Antrag (wird im neuen Protokoll als neuer Antrag entschieden)
    anhaenge: [], // Links und Dateien
    pendenzStatus: 'offen', // nur bei Typ Pendenz: wird beim Start des Protokolls zur Pendenz
    zugewiesen: [], // Personen, Rollen oder Gruppen (wie bearbeiter)
    faelligBis: '',
    untertraktanden: [], // erben Bearbeitungsrechte und – ohne eigenen – den Themenbereich des Elements darüber
    ...daten,
  }
}

// Unterpunkte können selbst Unterpunkte haben (1.1.1); tiefer als drei Ebenen geht es nicht
export const MAX_TIEFE = 3

export function neuesUntertraktandum(titel, daten = {}) {
  return { id: crypto.randomUUID(), titel, notiz: '', typ: '', themenbereichId: '', verantwortliche: [], bearbeiter: [], istAutomatischUebernommen: false, pendenzId: null, antragId: null, anhaenge: [], pendenzStatus: 'offen', zugewiesen: [], faelligBis: '', untertraktanden: [], ...daten }
}

// Wirksamer Themenbereich eines Punkts: sein eigener, sonst der des nächsten Elements darüber ('' = keiner)
export function wirksamerThemenbereich(traktandum, punktId) {
  const suche = (k, oben) => {
    const tb = k.themenbereichId || oben
    if (k.id === punktId) return tb
    for (const u of k.untertraktanden || []) {
      const treffer = suche(u, tb)
      if (treffer !== null) return treffer
    }
    return null
  }
  return suche(traktandum, '') ?? traktandum.themenbereichId ?? ''
}

// Alle Unterpunkte eines Traktandums über alle Ebenen (ohne das Traktandum selbst)
export function alleUnterpunkte(eintrag) {
  return (eintrag.untertraktanden || []).flatMap((u) => [u, ...alleUnterpunkte(u)])
}

// Alle Punkte einer Traktandenliste (Traktanden und Unterpunkte aller Ebenen)
export function allePunkte(traktanden) {
  return traktanden.flatMap((t) => [t, ...alleUnterpunkte(t)])
}

/* Enthält der Punkt einen Genehmigungs-Punkt? Dann darf er keine Antrags- oder Pendenzliste werden */
export function enthaeltGenehmigung(punkt) {
  return alleUnterpunkte(punkt).some((u) => u.genehmigungVon)
}

/* Punkt aus seiner Liste nehmen und in `ziel` an Stelle `index` einfügen (Index bezieht sich auf die Liste vor dem Entfernen) */
export function punktVerschieben(traktanden, punktId, ziel, index) {
  const finde = (liste) => {
    const i = liste.findIndex((p) => p.id === punktId)
    if (i >= 0) return [liste, i]
    for (const p of liste) {
      const treffer = finde(p.untertraktanden || [])
      if (treffer) return treffer
    }
    return null
  }
  const [liste, i] = finde(traktanden)
  const [punkt] = liste.splice(i, 1)
  ziel.splice(liste === ziel && i < index ? index - 1 : index, 0, punkt)
}

/* Punkt (samt Unterpunkten) aus der Traktandenliste entfernen */
export function punktEntfernen(traktanden, punktId) {
  const i = traktanden.findIndex((p) => p.id === punktId)
  if (i >= 0) traktanden.splice(i, 1)
  else traktanden.forEach((p) => punktEntfernen(p.untertraktanden || [], punktId))
}

// Titel von der Wurzel bis zum Punkt mit dieser ID, z. B. ['Jugendarbeit', 'Lager'] – null, wenn es ihn nicht gibt
export function titelPfad(traktanden, punktId) {
  const suche = (liste, pfad) => {
    for (const p of liste) {
      const eigener = [...pfad, p.titel.trim()]
      if (p.id === punktId) return eigener
      const treffer = suche(p.untertraktanden || [], eigener)
      if (treffer) return treffer
    }
    return null
  }
  return suche(traktanden, [])
}

// Punkt mit demselben Titelpfad in einer anderen Traktandenliste (gleiche Struktur, z. B. aus derselben Vorlage).
// Automatisch übernommene Punkte zählen nicht als Ziel. Liefert { punkt, liste, index, tiefe } oder null.
export function punktMitPfad(traktanden, pfad) {
  let liste = traktanden
  let treffer = null
  for (const [tiefe, titel] of pfad.entries()) {
    const index = liste.findIndex((p) => p.titel.trim() === titel && !p.istAutomatischUebernommen)
    if (index < 0) return null
    treffer = { punkt: liste[index], liste, index, tiefe: tiefe + 1 }
    liste = treffer.punkt.untertraktanden || []
  }
  return treffer
}

// Übernommenen Punkt (Pendenz, vertagter Antrag) dort einfügen, wo er zuletzt stand: als Unterpunkt des Zielpunkts,
// auf der untersten Ebene als Nachbar dahinter
export function unterPunktEinfuegen(ziel, punkt) {
  if (ziel.tiefe < MAX_TIEFE) (ziel.punkt.untertraktanden ??= []).push(punkt)
  else ziel.liste.splice(ziel.index + 1, 0, punkt)
}

// Darf die Person das Traktandum oder einen seiner Unterpunkte bearbeiten?
export function istIrgendwoBerechtigt(traktandum, person) {
  return istBerechtigt(traktandum, person) || alleUnterpunkte(traktandum).some((u) => istBerechtigt(u, person))
}

// Wirksamer Typ: der erste gesetzte Typ von oben nach unten (Traktandum vor Unterpunkt)
export function wirksamerTyp(traktandum, untertraktandum = null) {
  return traktandum.typ || untertraktandum?.typ || ''
}

// Typ, den die Unterpunkte eines Punkts von ihm erben: unter «Anträge» ist jeder Unterpunkt ein Antrag, unter «Pendenzen» eine Pendenz
export function kindTyp(typ) {
  return { antraege: 'antrag', pendenzen: 'pendenz' }[typ] || typ
}

// Ein Punkt vom Typ Antrag oder Pendenz ist selbst der Antrag bzw. die Pendenz: Titel und Notiz aus dem Vorprotokoll werden
// beim Start des Protokolls zum Eintrag (die Notiz erscheint dort nicht mehr separat). Solche Punkte haben keine Unterpunkte.
export function istEintragPunkt(punkt, elternTyp = '') {
  return ['antrag', 'pendenz'].includes(elternTyp || punkt.typ)
}

/* Antrags- oder Pendenz-Punkt ohne Inhalt (nur Titel): wird beim Start kein Eintrag – im Protokoll steht stattdessen
   «+ Antrag» bzw. «+ Pendenz», statt eines leeren Eintrags mit «Offen» */
export function istLeererEintragPunkt(punkt) {
  return !punkt.notiz?.trim() && !punkt.anhaenge?.length && !punkt.zugewiesen?.length && !punkt.faelligBis
}

/* Unberührter Eintrag aus einem leeren Antrags- oder Pendenz-Punkt (Protokolle bis 1.5.28): ohne Inhalt, Zuweisung,
   Frist, Notiz und Beschluss */
export function istLeererEintrag(e) {
  if (!['antrag', 'pendenz'].includes(e.typ) || e.vorherigerAntragId) return false
  const stimmen = Object.values(e.stimmen || {}).some((w) => w !== null && w !== '')
  return !e.inhalt?.trim() && !e.notiz?.trim() && !e.anhaenge?.length && !e.zugewiesen?.length && !e.zustaendig?.length && !e.faelligBis && !stimmen &&
    (e.antragStatus || 'offen') === 'offen' && (e.pendenzStatus || 'offen') === 'offen'
}

export function notizPlatzhalter(punkt, elternTyp = '') {
  if (!istEintragPunkt(punkt, elternTyp)) return 'Notiz …'
  return (elternTyp || punkt.typ) === 'antrag' ? 'Antragstext …' : 'Beschreibung der Pendenz …'
}

// Alle Punkte eines Traktandums (es selbst und alle Unterpunkte) mit dem von oben geerbten Typ
export function punkteMitElternTyp(punkt, elternTyp = '') {
  const typ = kindTyp(elternTyp || punkt.typ)
  return [{ punkt, elternTyp }, ...(punkt.untertraktanden || []).flatMap((u) => punkteMitElternTyp(u, typ))]
}

// Summe der geplanten Dauern in Minuten
export function dauerSumme(traktanden) {
  return traktanden.reduce((summe, t) => summe + (Number(t.dauer) || 0), 0)
}

// Kopie mit neuen IDs (Vorlage -> Vorprotokoll)
export function kopiereTraktandum(traktandum, index) {
  return {
    ...traktandum,
    id: crypto.randomUUID(),
    reihenfolge: index + 1,
    istAutomatischUebernommen: false,
    pendenzId: null,
    antragId: null,
    verantwortliche: traktandum.verantwortliche.map((p) => ({ ...p })),
    bearbeiter: traktandum.bearbeiter.map((p) => ({ ...p })),
    zugewiesen: (traktandum.zugewiesen || []).map((p) => ({ ...p })),
    anhaenge: [],
    untertraktanden: traktandum.untertraktanden.map(kopiereUnterpunkt),
  }
}

function kopiereUnterpunkt(u) {
  return {
    ...u,
    id: crypto.randomUUID(),
    istAutomatischUebernommen: false,
    pendenzId: null,
    antragId: null,
    verantwortliche: u.verantwortliche.map((p) => ({ ...p })),
    bearbeiter: u.bearbeiter.map((p) => ({ ...p })),
    zugewiesen: (u.zugewiesen || []).map((p) => ({ ...p })),
    anhaenge: [],
    untertraktanden: (u.untertraktanden || []).map(kopiereUnterpunkt),
  }
}

export function personenText(liste) {
  return liste.map((p) => p.name).join(', ')
}

// Auswahl für «Dürfen zusätzlich bearbeiten»: Personen, Rollen und Gruppen (IDs mit Präfix rolle: / gruppe:)
export const GRUPPEN = [
  { id: 'gruppe:alle', name: 'Alle' },
  { id: 'gruppe:stimmberechtigt', name: 'Stimmberechtigte' },
  { id: 'gruppe:ohne_stimmrecht', name: 'Ohne Stimmrecht' },
]

// Darf die Person (Mitglied oder Gast: { id, rolleId?, hatStimmrecht? }) diesen Eintrag bearbeiten?
export function istBerechtigt(eintrag, person) {
  if (!person) return false
  return trifftPerson([...(eintrag.verantwortliche || []), ...(eintrag.bearbeiter || [])], person) /* Zusatztraktanden haben keine */
}

// Steht die Person in der Liste: direkt, über ihre Rolle (rolle:<id>) oder eine Gruppe (gruppe:…)?
function trifftPerson(liste, person) {
  return liste.some(
    ({ id }) =>
      id === person.id ||
      id === 'gruppe:alle' ||
      id === `rolle:${person.rolleId}` ||
      (id === 'gruppe:stimmberechtigt' && person.hatStimmrecht === true) ||
      (id === 'gruppe:ohne_stimmrecht' && person.hatStimmrecht === false),
  )
}

// Ist die Pendenz dieser Person zugewiesen (direkt, über ihre Rolle oder eine Gruppe)?
export function istZugewiesen(eintrag, person) {
  return !!person && trifftPerson(eintrag.zugewiesen || [], person)
}
