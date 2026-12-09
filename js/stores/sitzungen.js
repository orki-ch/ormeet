import { gremienStore } from './gremien.js'
import { neuerKey } from '../utils/keys.js'
import { formatDatum, stimmenZahlen } from '../utils/labels.js'
import { allePunkte, istEintragPunkt, istLeererEintrag, istLeererEintragPunkt, punktEntfernen, kopiereTraktandum, neuesTraktandum, neuesUntertraktandum, punkteMitElternTyp, punktMitPfad, titelPfad, unterPunktEinfuegen, wirksamerThemenbereich } from '../utils/traktanden.js'

const state = Vue.reactive({ sitzungen: [], vorprotokolle: [], protokolle: [] })

// Terminfindung (Nuudel-artig) für eine Sitzung, deren Termin noch offen ist
export function neueTerminfindung() {
  return {
    status: 'offen', // offen | abgeschlossen
    optionen: [], // [{ id, datum, von, bis }]
    stimmen: [], // [{ personId, name, wahl: [{ optionId, wert: 'ja' | 'nein' | 'vielleicht' }] }]
    kommentare: [], // [{ id, personId, name, text, zeit }]
    einzelwahl: false, // nur eine Option mit «Ja»
    verdeckt: false, // Ergebnisse nur für Bearbeiter sichtbar
    bearbeitbar: true, // Teilnehmende dürfen ihre Stimme später ändern
    gewaehlteOptionId: null,
    freigabe: [], // Rollen (rolle:<id>) und Personen, die die Terminfindung zusätzlich bearbeiten dürfen
    entfernt: [], // entfernte Personen: für diese Sitzung entschuldigt
  }
}

// Frist einer Pendenz als Datum: «bis zur nächsten Sitzung» (faelligBis = 'naechste') wird zum Termin der nächsten
// Sitzung nach der Sitzung der Pendenz – leer, solange es noch keinen gibt
export function fristDatum(eintrag, sitzung = null) {
  if (eintrag.faelligBis !== 'naechste') return eintrag.faelligBis || ''
  const herkunft = sitzung || sitzungenStore.sitzungById(state.protokolle.find((p) => p.eintraege.some((e) => e.id === eintrag.id))?.sitzungId)
  return (herkunft && sitzungenStore.naechsteSitzung(herkunft.id)?.datum) || ''
}

// Frist als Text: «bis 12.12.2026» oder «bis zur nächsten Sitzung (12.12.2026)»
export function fristText(eintrag, sitzung = null) {
  if (eintrag.faelligBis !== 'naechste') return eintrag.faelligBis ? 'bis ' + formatDatum(eintrag.faelligBis) : ''
  const datum = fristDatum(eintrag, sitzung)
  return 'bis zur nächsten Sitzung' + (datum ? ` (${formatDatum(datum)})` : '')
}

// Entscheid zur Genehmigung eines früheren Protokolls (im Protokoll der genehmigenden Sitzung unter
// genehmigungen[sitzungId der früheren Sitzung]) als Text
// (vor 1.5.28 ohne gespeicherten Entscheid: genehmigt, wenn die frühere Sitzung an dieser Sitzung genehmigt wurde)
export function genehmigungText(protokoll, sitzung, vorherige) {
  const g = protokoll?.genehmigungen?.[vorherige?.id]
  const status = g?.status || (vorherige?.genehmigt?.sitzungId === sitzung?.id ? 'genehmigt' : '')
  if (status === 'genehmigt') return ['Genehmigt', stimmenZahlen(g?.stimmen)].filter(Boolean).join(' · ')
  if (status === 'zurueckgestellt') return ['Zur Überarbeitung zurückgestellt', fristText({ faelligBis: g.bis }, sitzung)].filter(Boolean).join(' ')
  return ''
}

export const sitzungenStore = {
  state,

  // Nächste Sitzung nach dieser: der im Protokoll festgelegte nächste Termin, sonst die nächste mit späterem Datum
  naechsteSitzung(sitzungId) {
    const sitzung = sitzungenStore.sitzungById(sitzungId)
    if (!sitzung?.datum) return null
    const festgelegt = sitzungenStore.sitzungById(sitzung.naechsterTerminId)
    if (festgelegt?.datum) return festgelegt
    return sitzungenStore.sitzungenVonGremium(sitzung.gremiumId).find((s) => s.datum > sitzung.datum) || null
  },

  sitzungById(id) {
    return state.sitzungen.find((s) => s.id === id)
  },

  // Sitzungen im üblichen Ablauf (ohne Kurzsitzungen); Sitzungen ohne festen Termin (Terminfindung) zuletzt
  sitzungenVonGremium(gremiumId) {
    return state.sitzungen.filter((s) => s.gremiumId === gremiumId && !s.kurz).sort((a, b) => (a.datum || '9999').localeCompare(b.datum || '9999'))
  },

  // Kurzsitzungen: Einmalsitzungen ohne Vorprotokoll und ohne Ablauf, die neusten zuerst (ohne Termin zuoberst)
  kurzsitzungen(gremiumId = null) {
    return state.sitzungen
      .filter((s) => s.kurz && (!gremiumId || s.gremiumId === gremiumId))
      .sort((a, b) => (b.datum || '9999').localeCompare(a.datum || '9999') || (b.zeit || '').localeCompare(a.zeit || ''))
  },

  // Personen-IDs der Teilnehmenden einer Kurzsitzung (Mitglieder; vor dem Protokoll im versteckten Vorprotokoll)
  teilnehmende(sitzung) {
    return sitzungenStore.protokollVonSitzung(sitzung.id)?.anwesende || sitzungenStore.vorprotokollVonSitzung(sitzung.id)?.anwesendeMitgliederIds || []
  },

  vorprotokollById(id) {
    return state.vorprotokolle.find((v) => v.id === id)
  },

  vorprotokollVonSitzung(sitzungId) {
    return state.vorprotokolle.find((v) => v.sitzungId === sitzungId)
  },

  vorprotokollByKey(key) {
    return state.vorprotokolle.find((v) => v.freigabeLinkKey === key)
  },

  vorprotokollByPersonKey(key) {
    return state.vorprotokolle.find((v) => Object.values(v.personenKeys).includes(key))
  },

  protokollById(id) {
    return state.protokolle.find((p) => p.id === id)
  },

  protokollVonSitzung(sitzungId) {
    return state.protokolle.find((p) => p.sitzungId === sitzungId)
  },

  protokollByVerfolgerKey(key) {
    return state.protokolle.find((p) => p.verfolgerKey === key)
  },

  // Alle Protokoll-Einträge eines Gremiums, jeweils mit der zugehörigen Sitzung
  eintraegeVonGremium(gremiumId) {
    return state.protokolle.flatMap((protokoll) => {
      const sitzung = sitzungenStore.sitzungById(protokoll.sitzungId)
      if (sitzung?.gremiumId !== gremiumId) return []
      return protokoll.eintraege.map((eintrag) => ({ eintrag, sitzung }))
    })
  },

  // Einzelner Eintrag (z. B. eine übertragene Pendenz) inkl. Herkunfts-Sitzung
  eintragById(id) {
    for (const protokoll of state.protokolle) {
      const eintrag = protokoll.eintraege.find((e) => e.id === id)
      if (eintrag) return { eintrag, sitzung: sitzungenStore.sitzungById(protokoll.sitzungId) }
    }
  },

  // Offene / in Bearbeitung befindliche Pendenzen aus Sitzungen vor dem angegebenen Datum
  offenePendenzen(gremiumId, vorDatum) {
    return sitzungenStore
      .eintraegeVonGremium(gremiumId)
      .filter(({ eintrag, sitzung }) => eintrag.typ === 'pendenz' && eintrag.pendenzStatus !== 'erfuellt' && !sitzung.kurz && sitzung.datum && sitzung.datum < vorDatum)
  },

  // Vertagte Anträge aus Sitzungen vor dem Datum, die noch an keiner späteren Sitzung neu behandelt wurden
  vertagteAntraege(gremiumId, vorDatum) {
    const behandelt = new Set(state.protokolle.flatMap((p) => p.eintraege.map((e) => e.vorherigerAntragId).filter(Boolean)))
    return sitzungenStore
      .eintraegeVonGremium(gremiumId)
      .filter(({ eintrag, sitzung }) => eintrag.typ === 'antrag' && eintrag.antragStatus === 'vertagt' && !behandelt.has(eintrag.id) && !sitzung.kurz && sitzung.datum && sitzung.datum < vorDatum)
  },

  erstelleSitzung(gremiumId, { datum, zeit, ort, vorlageId, terminfindung = false, erstelltVon = null }) {
    const vorlage = gremienStore.byId(gremiumId).vorlagen.find((v) => v.id === vorlageId)
    const kopie = (liste) => (liste || []).map((p) => ({ ...p }))
    const sitzung = {
      id: crypto.randomUUID(),
      gremiumId,
      datum: terminfindung ? '' : datum,
      zeit: terminfindung ? '' : zeit,
      ort,
      vorlageId: vorlage?.id || null,
      titel: vorlage?.titel || '',
      // Vorgabe: Mitglieder mit der zentral hinterlegten Aufgabe, sofern die Vorlage nichts vorgibt
      sitzungsleitung: vorlage?.sitzungsleitung?.length ? kopie(vorlage.sitzungsleitung) : gremienStore.aufgabenPersonen(gremiumId, 'sitzungsleitung'),
      protokollfuehrung: vorlage?.protokollfuehrung?.length ? kopie(vorlage.protokollfuehrung) : gremienStore.aufgabenPersonen(gremiumId, 'protokollfuehrung'),
      bemerkungen: vorlage?.bemerkungen || '',
      naechsterTerminId: null,
      genehmigt: null, // { sitzungId, datum }: an dieser späteren Sitzung genehmigt -> Vorprotokoll und Protokoll eingefroren
      freigaben: { vorprotokoll: {}, protokoll: {} }, // gesetzte Freigabestufen pro Person, überschreiben den Standard
      terminfindung: terminfindung ? neueTerminfindung() : null,
      status: terminfindung ? 'terminfindung' : 'geplant',
      kurz: false, // Kurzsitzung (siehe erstelleKurzsitzung)
      erstelltVon, // Person, die die Sitzung eingetragen hat (bearbeitet die Terminfindung); leer: Sitzungsleitung
      links: [], // zusätzliche allgemeine Links pro Dokument: [{ id, key, name, dokument, stufe, rechte, ablauf }]
      gesperrt: [], // für diese Sitzung gesperrte Personen
      nurLesen: [], // für diese Sitzung auf «nur lesen» gesetzte Personen
    }
    state.sitzungen.push(sitzung)
    return sitzung
  },

  // Kurzsitzung: sofort oder per Terminfindung; ohne Vorlage, Leitung und Protokollführung ist die anlegende Person.
  // Das versteckte Vorprotokoll hält Teilnehmende (Mitglieder), Gäste mit Links und die im Protokoll erfassten Traktanden.
  erstelleKurzsitzung(gremiumId, { titel, datum, zeit, ort, terminfindung = false, teilnehmende = [], leitung = [] }) {
    const sitzung = sitzungenStore.erstelleSitzung(gremiumId, { datum, zeit, ort, terminfindung, erstelltVon: leitung[0]?.id || null })
    Object.assign(sitzung, { kurz: true, titel, vorlageId: null, sitzungsleitung: leitung.map((p) => ({ ...p })), protokollfuehrung: leitung.map((p) => ({ ...p })), bemerkungen: '' })
    const vorprotokoll = sitzungenStore.erstelleVorprotokoll(sitzung.id)
    vorprotokoll.anwesendeMitgliederIds = [...teilnehmende]
    return sitzung
  },

  // Terminfindung abschliessen: gewählte Option wird zum Sitzungstermin
  terminFestlegen(sitzungId, optionId) {
    const sitzung = sitzungenStore.sitzungById(sitzungId)
    const option = sitzung.terminfindung.optionen.find((o) => o.id === optionId)
    sitzung.datum = option.datum
    sitzung.zeit = option.von
    sitzung.terminfindung.status = 'abgeschlossen'
    sitzung.terminfindung.gewaehlteOptionId = optionId
    sitzung.status = sitzungenStore.protokollVonSitzung(sitzungId) ? 'laufend' : sitzungenStore.vorprotokollVonSitzung(sitzungId) && !sitzung.kurz ? 'vorprotokoll' : 'geplant'
  },

  // Die zuletzt protokollierte Sitzung vor dieser Sitzung (zum Genehmigen des letzten Protokolls)
  vorherigeSitzung(sitzungId) {
    const sitzung = sitzungenStore.sitzungById(sitzungId)
    if (!sitzung?.datum || sitzung.kurz) return null // Kurzsitzungen stehen für sich: keine Genehmigung
    return sitzungenStore
      .sitzungenVonGremium(sitzung.gremiumId)
      .filter((s) => s.datum && (s.datum < sitzung.datum || (s.datum === sitzung.datum && s.id < sitzungId)) && sitzungenStore.protokollVonSitzung(s.id))
      .sort((a, b) => b.datum.localeCompare(a.datum))[0]
  },

  // Protokolle, die an dieser Sitzung zur Genehmigung anstehen: das letzte, falls offen, und früher zur Überarbeitung
  // zurückgestellte, die noch nicht genehmigt sind (älteste zuerst)
  offeneProtokolle(sitzungId) {
    const vorherige = sitzungenStore.vorherigeSitzung(sitzungId)
    if (!vorherige) return []
    const sitzung = sitzungenStore.sitzungById(sitzungId)
    const zurueckgestellt = (s) => state.protokolle.some((p) => p.genehmigungen?.[s.id]?.status === 'zurueckgestellt')
    return sitzungenStore
      .sitzungenVonGremium(sitzung.gremiumId)
      .filter((s) => s.datum && s.datum <= vorherige.datum && !s.genehmigt && sitzungenStore.protokollVonSitzung(s.id) && (s.id === vorherige.id || zurueckgestellt(s)))
  },

  // Genehmigungs-Punkte im Ablauf dieser Sitzung: { [punktId]: frühere Sitzung } – ohne die, die an einer anderen
  // Sitzung genehmigt wurden. Vorprotokolle aus 1.5.23–1.5.25: genehmigung = { sitzungId, punktId }.
  genehmigungsPunkte(sitzungId) {
    const vorprotokoll = sitzungenStore.vorprotokollVonSitzung(sitzungId)
    if (!vorprotokoll) return {}
    const punkte = allePunkte(vorprotokoll.traktanden)
    const alt = vorprotokoll.genehmigung
    const paare = punkte.filter((p) => p.genehmigungVon).map((p) => [p.id, p.genehmigungVon])
    if (alt?.punktId && punkte.some((p) => p.id === alt.punktId) && !paare.some(([, id]) => id === alt.sitzungId)) paare.push([alt.punktId, alt.sitzungId])
    const ergebnis = {}
    paare.forEach(([punktId, id]) => {
      const fruehere = sitzungenStore.sitzungById(id)
      if (fruehere && (!fruehere.genehmigt || fruehere.genehmigt.sitzungId === sitzungId)) ergebnis[punktId] = fruehere
    })
    return ergebnis
  },

  // Protokoll einer früheren Sitzung an der angegebenen Sitzung genehmigen: danach ist es eingefroren
  genehmigen(vorherigeId, sitzungId) {
    const sitzung = sitzungenStore.sitzungById(sitzungId)
    sitzungenStore.sitzungById(vorherigeId).genehmigt = { sitzungId, datum: sitzung.datum }
  },

  loescheSitzung(id) {
    state.sitzungen = state.sitzungen.filter((s) => s.id !== id)
    state.vorprotokolle = state.vorprotokolle.filter((v) => v.sitzungId !== id)
    state.protokolle = state.protokolle.filter((p) => p.sitzungId !== id)
    state.sitzungen.forEach((s) => {
      if (s.naechsterTerminId === id) s.naechsterTerminId = null
      if (s.genehmigt?.sitzungId === id) s.genehmigt = null // Genehmigung fällt mit der genehmigenden Sitzung
    })
    // Genehmigungs-Punkte zur gelöschten Sitzung entfallen
    state.vorprotokolle.forEach((v) => {
      allePunkte(v.traktanden).filter((p) => p.genehmigungVon === id).forEach((p) => punktEntfernen(v.traktanden, p.id))
      if (v.genehmigung?.sitzungId === id) v.genehmigung = null
    })
  },

  loescheSitzungenVonGremium(gremiumId) {
    state.sitzungen.filter((s) => s.gremiumId === gremiumId).forEach((s) => sitzungenStore.loescheSitzung(s.id))
  },

  erstelleVorprotokoll(sitzungId) {
    const sitzung = sitzungenStore.sitzungById(sitzungId)
    const gremium = gremienStore.byId(sitzung.gremiumId)
    const vorlage = gremium.vorlagen.find((v) => v.id === sitzung.vorlageId)
    const kurz = !!sitzung.kurz // Kurzsitzung: Teilnehmende werden gewählt, nichts wird übernommen
    const vorprotokoll = {
      id: crypto.randomUUID(),
      sitzungId,
      freigabeLinkKey: neuerKey(),
      freigabeLinkAblauf: '',
      freigabeLinkStufe: 'eigene', // alle Traktanden ändern und verschieben, Unterpunkte hinzufügen und löschen
      freigabeLinkRechte: [],
      freigabeLinkZuschnitt: null,
      personenKeys: {}, // persönliche Freigabe-Links für Gäste: { [gastId]: key }
      aliasKeys: {}, // frühere Links zusammengeführter Personen: { [key]: personId }
      gaeste: [],
      genehmigung: null, // { sitzungId, punktId }: Protokoll einer früheren Sitzung, das an dieser Sitzung genehmigt wird, und der Punkt, bei dem es behandelt wird
      // Aus der Terminfindung entfernte Personen sind entschuldigt
      anwesendeMitgliederIds: kurz ? [] : gremienStore.erwarteteMitglieder(gremium.id).map((m) => m.id).filter((id) => !sitzung.terminfindung?.entfernt?.includes(id)),
      traktanden: (vorlage?.traktanden || []).map(kopiereTraktandum),
    }
    state.vorprotokolle.push(vorprotokoll)
    if (kurz) return vorprotokoll
    if (sitzung.status === 'geplant') sitzung.status = 'vorprotokoll'
    sitzungenStore.uebernimmPendenzen(vorprotokoll.id)
    return vorprotokoll
  },

  // Sitzungen ohne Protokoll: dort kann das Vorprotokoll noch aus einer Vorlage neu aufgebaut werden
  sitzungenOhneProtokoll(gremiumId) {
    return sitzungenStore.sitzungenVonGremium(gremiumId).filter((s) => !sitzungenStore.protokollVonSitzung(s.id))
  },

  // Vorlage (nachträglich) auf eine Sitzung anwenden: Kopfdaten aus der Vorlage, Traktanden werden ersetzt –
  // automatisch übernommene Pendenzen / vertagte Anträge bleiben am Ende erhalten
  // Vorprotokoll zurücksetzen: das bestehende wird gelöscht und wie beim Anlegen der Sitzung neu aufgesetzt (Traktanden
  // der Vorlage, erwartete Anwesenheit, keine Gäste); offene Pendenzen und vertagte Anträge kommen dabei wie üblich an
  // ihren Ort. Der allgemeine Freigabe-Link bleibt gültig, persönliche Gast-Links entfallen mit den Gästen.
  setzeVorprotokollZurueck(sitzungId) {
    const altes = sitzungenStore.vorprotokollVonSitzung(sitzungId)
    if (!altes || sitzungenStore.protokollVonSitzung(sitzungId)) return false
    state.vorprotokolle = state.vorprotokolle.filter((v) => v.id !== altes.id)
    const neues = sitzungenStore.erstelleVorprotokoll(sitzungId)
    neues.freigabeLinkKey = altes.freigabeLinkKey
    return true
  },

  wendeVorlageAn(sitzungId, vorlageId) {
    const sitzung = sitzungenStore.sitzungById(sitzungId)
    const vorlage = gremienStore.byId(sitzung.gremiumId).vorlagen.find((v) => v.id === vorlageId)
    if (!vorlage) return
    const kopie = (liste) => (liste || []).map((p) => ({ ...p }))
    sitzung.vorlageId = vorlage.id
    if (vorlage.titel) sitzung.titel = vorlage.titel
    if (vorlage.sitzungsleitung?.length) sitzung.sitzungsleitung = kopie(vorlage.sitzungsleitung)
    if (vorlage.protokollfuehrung?.length) sitzung.protokollfuehrung = kopie(vorlage.protokollfuehrung)
    if (vorlage.bemerkungen) sitzung.bemerkungen = vorlage.bemerkungen
    const vorprotokoll = sitzungenStore.vorprotokollVonSitzung(sitzungId)
    if (!vorprotokoll) {
      sitzungenStore.erstelleVorprotokoll(sitzungId) // übernimmt die Traktanden der (nun gesetzten) Vorlage
      return
    }
    const uebernommene = vorprotokoll.traktanden.filter((t) => t.istAutomatischUebernommen)
    vorprotokoll.traktanden = [...vorlage.traktanden.map(kopiereTraktandum), ...uebernommene].map((t, i) => ({ ...t, reihenfolge: i + 1 }))
  },

  // Übernimmt noch nicht enthaltene offene Pendenzen und vertagte Anträge früherer Sitzungen (idempotent).
  // Gibt es im neuen Vorprotokoll den Punkt, unter dem der Eintrag damals stand (gleicher Titelpfad, z. B. aus derselben
  // Vorlage), kommt er dort als Unterpunkt hinein – sonst als eigenes Traktandum ans Ende.
  uebernimmPendenzen(vorprotokollId) {
    const vorprotokoll = sitzungenStore.vorprotokollById(vorprotokollId)
    const sitzung = sitzungenStore.sitzungById(vorprotokoll.sitzungId)
    if (!sitzung.datum) return // Termin noch offen: erst nach der Terminfindung
    if (sitzungenStore.protokollVonSitzung(sitzung.id)) return // Protokoll läuft: die Traktandenliste steht fest
    // Wo stand der Eintrag zuletzt? Punkt mit demselben Titelpfad im neuen Vorprotokoll (oder null)
    const zielFuer = (eintrag, herkunft) => {
      const damals = sitzungenStore.vorprotokollVonSitzung(herkunft.id)
      const pfad = damals && titelPfad(damals.traktanden, eintrag.traktandumId)
      return pfad ? punktMitPfad(vorprotokoll.traktanden, pfad) : null
    }

    // Früher (bis 1.4.08) angehängte Haupttraktanden nachträglich an ihren Ort verschieben, sobald es ihn gibt
    vorprotokoll.traktanden
      .filter((t) => t.istAutomatischUebernommen && (t.pendenzId || t.antragId))
      .forEach((t) => {
        const treffer = sitzungenStore.eintragById(t.pendenzId || t.antragId)
        const ziel = treffer && zielFuer(treffer.eintrag, treffer.sitzung)
        if (!ziel) return
        vorprotokoll.traktanden.splice(vorprotokoll.traktanden.indexOf(t), 1)
        const { id, titel, notiz, typ, themenbereichId, verantwortliche, bearbeiter, untertraktanden, istAutomatischUebernommen, pendenzId, antragId } = t
        unterPunktEinfuegen(ziel, { id, titel, notiz, typ, themenbereichId, verantwortliche, bearbeiter, untertraktanden, istAutomatischUebernommen, pendenzId, antragId })
      })
    vorprotokoll.traktanden.forEach((t, i) => (t.reihenfolge = i + 1))

    const vorhandene = new Set(allePunkte(vorprotokoll.traktanden).flatMap((p) => [p.pendenzId, p.antragId]))

    const einfuegen = ({ eintrag, sitzung: herkunft }, daten) => {
      if (vorhandene.has(eintrag.id)) return
      const ziel = zielFuer(eintrag, herkunft)
      if (ziel) unterPunktEinfuegen(ziel, neuesUntertraktandum(daten.titel, { ...daten, istAutomatischUebernommen: true }))
      else vorprotokoll.traktanden.push(neuesTraktandum({ ...daten, themenbereichId: eintrag.themenbereichId, reihenfolge: vorprotokoll.traktanden.length + 1, istAutomatischUebernommen: true }))
    }

    sitzungenStore.vertagteAntraege(sitzung.gremiumId, sitzung.datum).forEach((treffer) =>
      einfuegen(treffer, { titel: `Antrag: ${treffer.eintrag.titel}`, typ: 'antrag', notiz: treffer.eintrag.inhalt, antragId: treffer.eintrag.id }),
    )

    sitzungenStore.offenePendenzen(sitzung.gremiumId, sitzung.datum).forEach((treffer) => {
      const { eintrag } = treffer
      einfuegen(treffer, {
        titel: `Pendenz: ${eintrag.titel}`,
        // Wem die Pendenz zugewiesen ist (Personen, Rollen, Gruppen), ist für den Punkt verantwortlich
        verantwortliche: eintrag.zugewiesen.map((p) => ({ ...p })),
        pendenzId: eintrag.id,
      })
    })
  },

  starteProtokoll(sitzungId) {
    const sitzung = sitzungenStore.sitzungById(sitzungId)
    const vorprotokoll = sitzungenStore.vorprotokollVonSitzung(sitzungId)
    const erwarteteIds = gremienStore.erwarteteMitglieder(sitzung.gremiumId).map((m) => m.id)
    const protokoll = {
      id: crypto.randomUUID(),
      sitzungId,
      datum: sitzung.datum,
      ort: sitzung.ort,
      anwesende: [...vorprotokoll.anwesendeMitgliederIds],
      abwesende: sitzung.kurz ? [] : erwarteteIds.filter((id) => !vorprotokoll.anwesendeMitgliederIds.includes(id)),
      gaeste: vorprotokoll.gaeste.map((g) => ({ ...g })),
      eintraege: [],
      aenderungsantraege: [], // nach Abschluss: { id, zielId, zielText, personId, name, text, zeit, status: offen | uebernommen | abgelehnt, antwort, entschiedenVon }
      zusatztraktanden: [], // im Protokoll hinzugekommene Haupttraktanden: { id, titel, begruendung, nachId } (nachId: Traktandum davor, null = am Anfang)
      dauern: {}, // tatsächliche Dauer pro Traktandum in Minuten (geplante Dauer steht im Vorprotokoll)
      verfolgerKey: neuerKey(), // Live-Ansicht (nur lesen)
    }
    state.protokolle.push(protokoll)
    sitzung.status = 'laufend'
    sitzungenStore.uebernimmEintraege(protokoll, vorprotokoll)
    sitzungenStore.ergaenzeAntraege(protokoll.id)
    return protokoll
  },

  // Protokoll entfernen: die Sitzung fällt ins Vorprotokoll zurück, das damit wieder bearbeitbar ist
  loescheProtokoll(sitzungId) {
    state.protokolle = state.protokolle.filter((p) => p.sitzungId !== sitzungId)
    sitzungenStore.sitzungById(sitzungId).status = 'vorprotokoll'
  },

  // Ein Protokoll braucht einen Termin. Wurde die Terminfindung nach dem Sitzungsstart wieder geöffnet (ältere Stände),
  // blieb ein leeres Protokoll zurück, das das Vorprotokoll sperrt – es wird beim nächsten Öffnen entfernt.
  bereinigeProtokollOhneTermin(sitzungId) {
    const sitzung = sitzungenStore.sitzungById(sitzungId)
    const protokoll = sitzungenStore.protokollVonSitzung(sitzungId)
    if (!sitzung || sitzung.datum || !protokoll || protokoll.eintraege.length) return
    sitzungenStore.loescheProtokoll(sitzungId)
    if (sitzung.terminfindung?.status === 'offen') sitzung.status = 'terminfindung'
  },

  // Im Vorprotokoll erfasste Anträge und Pendenzen (Traktandum / Unterpunkt vom Typ Antrag bzw. Pendenz ohne Unterpunkte)
  // werden beim Start des Protokolls zu offenen Einträgen – Titel und Notiz sind der Antrag bzw. die Pendenz (Status,
  // Zuweisung und Frist der Pendenz stehen schon im Vorprotokoll). Vertagte Anträge: siehe ergaenzeAntraege.
  // Punkte ohne Inhalt (nur Titel) werden kein Eintrag: im Protokoll steht dort «+ Antrag» bzw. «+ Pendenz».
  uebernimmEintraege(protokoll, vorprotokoll) {
    vorprotokoll.traktanden.forEach((t) =>
      punkteMitElternTyp(t)
        .filter(({ punkt, elternTyp }) => !punkt.antragId && !punkt.pendenzId && !punkt.genehmigungVon && istEintragPunkt(punkt, elternTyp) && !istLeererEintragPunkt(punkt))
        .forEach(({ punkt, elternTyp }) => {
          const typ = elternTyp || punkt.typ
          const gemeinsam = { id: crypto.randomUUID(), traktandumId: punkt.id, themenbereichId: wirksamerThemenbereich(t, punkt.id), typ, titel: punkt.titel, inhalt: punkt.notiz, anhaenge: [] }
          if (typ === 'pendenz') {
            protokoll.eintraege.push({ ...gemeinsam, pendenzStatus: punkt.pendenzStatus || 'offen', zugewiesen: (punkt.zugewiesen || []).map((p) => ({ ...p })), faelligBis: punkt.faelligBis || '', ausVorprotokoll: true })
          } else {
            protokoll.eintraege.push({
              ...gemeinsam,
              antragStatus: 'offen',
              stimmen: { ja: null, nein: null, enthaltung: null },
              notiz: '', // Notiz zu Beratung und Beschluss (im Protokoll)
              vorherigerAntragId: null,
            })
          }
        }),
    )
  },

  /* Protokolle bis 1.5.28: unberührte, leere Einträge aus leeren Antrags- und Pendenz-Punkten entfernen (sie zeigten nur
     «Offen»); im Protokoll steht dort jetzt «+ Antrag» bzw. «+ Pendenz». Gibt zurück, ob etwas entfernt wurde. */
  entferneLeereEintraege(protokoll) {
    const vorprotokoll = sitzungenStore.vorprotokollVonSitzung(protokoll.sitzungId)
    if (!vorprotokoll) return false
    const punkte = new Map()
    vorprotokoll.traktanden.forEach((t) =>
      punkteMitElternTyp(t).forEach(({ punkt, elternTyp }) => {
        if (istEintragPunkt(punkt, elternTyp) && !punkt.antragId && !punkt.pendenzId && istLeererEintragPunkt(punkt)) punkte.set(punkt.id, punkt)
      }),
    )
    const vorher = protokoll.eintraege.length
    protokoll.eintraege = protokoll.eintraege.filter((e) => !(punkte.has(e.traktandumId) && e.titel === punkte.get(e.traktandumId).titel && istLeererEintrag(e)))
    return protokoll.eintraege.length !== vorher
  },

  // Für jeden vertagten Antrag im Vorprotokoll einen neuen, offenen Antrag im Protokoll anlegen (idempotent)
  ergaenzeAntraege(protokollId) {
    const protokoll = sitzungenStore.protokollById(protokollId)
    const vorprotokoll = sitzungenStore.vorprotokollVonSitzung(protokoll.sitzungId)
    if (!vorprotokoll) return
    const vorhandene = new Set(protokoll.eintraege.map((e) => e.vorherigerAntragId).filter(Boolean))
    allePunkte(vorprotokoll.traktanden)
      .filter((t) => t.antragId && !vorhandene.has(t.antragId))
      .forEach((t) => {
        const original = sitzungenStore.eintragById(t.antragId)?.eintrag
        if (!original) return
        protokoll.eintraege.push({
          id: crypto.randomUUID(),
          traktandumId: t.id,
          themenbereichId: original.themenbereichId,
          typ: 'antrag',
          titel: original.titel,
          inhalt: original.inhalt,
          antragStatus: 'offen',
          stimmen: { ja: null, nein: null, enthaltung: null },
          notiz: '', // Notiz zu Beratung und Beschluss (im Protokoll)
          vorherigerAntragId: original.id,
        })
      })
  },

  speichereProtokoll(protokoll) {
    const index = state.protokolle.findIndex((p) => p.id === protokoll.id)
    state.protokolle[index] = JSON.parse(JSON.stringify(protokoll))
  },
}
