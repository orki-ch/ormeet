import { ANTRAG_STATUS, PENDENZ_STATUS, PUNKT_TYP, TYP_LABELS, formatDatum, formatDauer, stimmenText, zugewiesenText } from '../utils/labels.js'
import { fristText, genehmigungText } from '../stores/sitzungen.js'
import { allePunkte, dauerSumme, istEintragPunkt, kindTyp, personenText } from '../utils/traktanden.js'

const STYLES = {
  titel: { fontSize: 18, bold: true, margin: [0, 0, 0, 2] },
  untertitel: { fontSize: 12, color: '#555555', margin: [0, 0, 0, 12] },
  h2: { fontSize: 13, bold: true, margin: [0, 14, 0, 6] },
  h3: { fontSize: 11, bold: true, margin: [0, 10, 0, 2] },
  h4: { fontSize: 10, bold: true, margin: [10, 6, 0, 2] },
  klein: { fontSize: 9, color: '#555555' },
  notiz: { fontSize: 9, color: '#555555', italics: true, margin: [10, 0, 0, 2] },
  winzig: { fontSize: 7, color: '#777777' },
  tabellenKopf: { bold: true, fillColor: '#eeeeee' },
}

function terminText(sitzung) {
  return `${formatDatum(sitzung.datum)}, ${sitzung.zeit || ''} · ${sitzung.ort || ''}`
}

function tabelle(kopf, zeilen, breiten) {
  return {
    table: { headerRows: 1, widths: breiten, body: [kopf.map((text) => ({ text, style: 'tabellenKopf' })), ...zeilen] },
    layout: 'lightHorizontalLines',
    margin: [0, 0, 0, 8],
  }
}

function kopfdaten(art, gremium, sitzung) {
  const zeilen = [
    ['Datum', formatDatum(sitzung.datum)],
    ['Zeit', sitzung.zeit || '–'],
    ['Ort', sitzung.ort || '–'],
    ['Sitzungsleitung', personenText(sitzung.sitzungsleitung) || '–'],
    ['Protokollführung', personenText(sitzung.protokollfuehrung) || '–'],
  ]
  if (sitzung.bemerkungen) zeilen.push(['Spezielles', sitzung.bemerkungen])
  if (art === 'Protokoll' && sitzung.genehmigt) zeilen.push(['Genehmigt', `an der Sitzung vom ${formatDatum(sitzung.genehmigt.datum)}`])
  return [
    { text: gremium.kurz ? art : `${art} – ${gremium.name}`, style: 'titel' }, // Kurzsitzung ohne Gremium: kein Gremiumsname
    { text: sitzung.titel || ' ', style: 'untertitel' },
    { table: { widths: ['auto', '*'], body: zeilen.map(([k, v]) => [{ text: k, bold: true }, v]) }, layout: 'noBorders' },
  ]
}

// kurz: Kurzsitzung – es gibt nur Teilnehmende, niemand gilt als entschuldigt
function anwesenheiten(anwesend, abwesend, gaeste, rolleName, kurz = false) {
  const bloecke = [
    { text: kurz ? 'Teilnehmende' : 'Anwesend', style: 'h2' },
    tabelle(
      ['Name', 'Rolle', 'Stimmrecht'],
      anwesend.map((m) => [m.name, rolleName(m.rolleId), m.hatStimmrecht ? 'stimmberechtigt' : 'ohne Stimmrecht']),
      ['*', '*', 'auto'],
    ),
    ...(kurz ? [] : [{ text: `Entschuldigt / abwesend: ${abwesend.map((m) => m.name).join(', ') || '–'}` }]),
  ]
  if (gaeste.length) {
    bloecke.push({ text: `Gäste: ${gaeste.map((g) => (g.organisation ? `${g.name} (${g.organisation})` : g.name)).join(', ')}`, margin: [0, 2, 0, 0] })
  }
  return bloecke
}

// Links (mit Adresse) und Dateien (nur der Name) eines Punkts oder Eintrags
function anhangBlock(punkt, rand = [0, 0, 0, 2]) {
  const namen = (punkt.anhaenge || []).map((a) => (a.art === 'link' ? `${a.name} (${a.url})` : a.name))
  return namen.length ? [{ text: `Anhänge: ${namen.join('; ')}`, style: 'klein', margin: rand }] : []
}

function pendenzenTabelle(pendenzen) {
  return tabelle(
    ['Pendenz', 'Wer', 'Bis wann', 'Status', 'Aus Sitzung'],
    pendenzen.map(({ eintrag, sitzung }) => [
      { stack: [eintrag.titel, ...(eintrag.inhalt ? [{ text: eintrag.inhalt, style: 'klein' }] : [])] },
      zugewiesenText(eintrag) || '–',
      fristText(eintrag, sitzung).replace(/^bis /, '') || '–',
      PENDENZ_STATUS[eintrag.pendenzStatus],
      formatDatum(sitzung.datum),
    ]),
    ['*', 'auto', 'auto', 'auto', 'auto'],
  )
}

function naechsterTerminBlock(termin) {
  if (!termin) return []
  return [{ text: 'Nächster Sitzungstermin', style: 'h2' }, { text: terminText(termin) }]
}

function fusstextBlock(gremium) {
  return gremium.fusstext ? [{ text: gremium.fusstext, style: 'klein', margin: [0, 24, 0, 0] }] : []
}

function traktandumTitel(nummer, traktandum, themenbereichName, dauerIst = null) {
  const teile = [`${nummer} ${traktandum.titel}`]
  const dauer = traktandum.dauer ? [`geplant ${formatDauer(traktandum.dauer)}`, dauerIst && `tatsächlich ${formatDauer(dauerIst)}`].filter(Boolean).join(', ') : ''
  const zusatz = [PUNKT_TYP[traktandum.typ], themenbereichName(traktandum.themenbereichId), personenText(traktandum.verantwortliche), dauer].filter(Boolean).join(' · ')
  if (zusatz) teile.push({ text: `   ${zusatz}`, style: 'klein', bold: false })
  return teile
}

// Unterpunkt-Zeile: Nummer, Titel, optional Typ, eigener Themenbereich (wenn anders als darüber) und Verantwortliche
function unterpunktText(nummer, elternTyp, u, tbOben = '', tbName = () => '') {
  const eigenerTb = u.themenbereichId && u.themenbereichId !== tbOben ? tbName(u.themenbereichId) : ''
  const zusatz = [!elternTyp && PUNKT_TYP[u.typ], eigenerTb, personenText(u.verantwortliche)].filter(Boolean).join(' · ')
  return [`${nummer} ${u.titel}`, ...(zusatz ? [{ text: `   ${zusatz}`, style: 'klein', bold: false }] : [])]
}

// Unterpunkte über alle Ebenen: pro Unterpunkt Titelzeile, Notiz und (Protokoll) Einträge, je Ebene weiter eingerückt.
// Im Protokoll entfällt die Notiz eines Antrag-Punkts – sie ist beim Start zum Antrag geworden.
// uebertragen(punkt): Block einer übernommenen Pendenz (Protokoll), sonst null.
// tb: { oben: wirksamer Themenbereich darüber, name: Name zu einer ID }
function unterpunktBloecke(liste, nummer, elternTyp, tiefe, eintraege = null, uebertragen = () => null, tb = { oben: '', name: () => '' }) {
  return liste.flatMap((u, j) => {
    const nr = u._nr || `${nummer}.${j + 1}` // _nr: Originalnummer, wenn Punkte ausgeblendet sind (individuelle Rechte)
    const einzug = 10 * tiefe
    const typ = elternTyp || u.typ
    const notiz = u.notiz && !(eintraege && istEintragPunkt(u, elternTyp))
    const pendenz = uebertragen(u)
    return [
      eintraege ? { text: unterpunktText(nr, elternTyp, u, tb.oben, tb.name), style: 'h4', margin: [einzug, 6, 0, 2] } : { text: unterpunktText(nr, elternTyp, u, tb.oben, tb.name), margin: [einzug, 2, 0, 0] },
      ...(notiz ? [{ text: u.notiz, style: eintraege ? 'notiz' : 'klein', margin: [einzug + (eintraege ? 10 : 0), 0, 0, 2] }] : []),
      ...anhangBlock(u, [einzug + (eintraege ? 10 : 0), 0, 0, 2]),
      ...(pendenz ? [{ ...pendenz, margin: [einzug + 10, 0, 0, 6] }] : []),
      ...(eintraege ? eintraege(u.id).map((b) => ({ ...b, margin: [einzug + 10, 0, 0, 6] })) : []),
      ...unterpunktBloecke(u.untertraktanden || [], nr, kindTyp(typ), tiefe + 1, eintraege, uebertragen, { ...tb, oben: u.themenbereichId || tb.oben }),
    ]
  })
}

function eintragBlock(eintrag, label = TYP_LABELS[eintrag.typ]) {
  let status = ''
  if (eintrag.typ === 'pendenz') {
    status = [PENDENZ_STATUS[eintrag.pendenzStatus], zugewiesenText(eintrag), fristText(eintrag)]
      .filter(Boolean)
      .join(' · ')
  } else if (eintrag.zustaendig?.length) {
    status = `Zuständig: ${zugewiesenText(eintrag)}`
  }
  return {
    margin: [10, 0, 0, 6],
    stack: [
      { text: [{ text: `${label}: `, bold: true }, eintrag.titel] },
      ...(eintrag.inhalt ? [{ text: eintrag.inhalt }] : []),
      ...(eintrag.typ === 'antrag' ? beschlussBloecke(eintrag) : []),
      ...anhangBlock(eintrag),
      ...(status ? [{ text: status, style: 'klein' }] : []),
    ],
  }
}

// Beschluss, Abstimmung und Notiz eines Antrags – wie in der Ansicht
function beschlussBloecke(eintrag) {
  const stimmen = stimmenText(eintrag)
  return [
    { text: [{ text: 'Beschluss: ', bold: true }, ANTRAG_STATUS[eintrag.antragStatus]], margin: [0, 2, 0, 0] },
    ...(stimmen ? [{ text: [{ text: 'Abstimmung: ', bold: true }, stimmen] }] : []),
    ...(eintrag.notiz ? [{ text: [{ text: 'Notiz: ', bold: true }, eintrag.notiz] }] : []),
  ]
}

function dokument(fusszeile, content) {
  return {
    pageMargins: [40, 40, 40, 50],
    defaultStyle: { fontSize: 10 },
    styles: STYLES,
    footer: (seite, total) => ({ text: `${fusszeile} · Seite ${seite}/${total}`, style: 'klein', alignment: 'center' }),
    content,
  }
}

export function vorprotokollDokument({ gremium, sitzung, vorprotokoll, erwartete, uebertragenePendenzen, naechsterTermin, themenbereichName, rolleName }) {
  const anwesend = gremium.mitglieder.filter((m) => vorprotokoll.anwesendeMitgliederIds.includes(m.id))
  const abwesend = erwartete.filter((m) => !vorprotokoll.anwesendeMitgliederIds.includes(m.id))

  const mitDauer = vorprotokoll.traktanden.some((t) => t.dauer)
  const mitTb = !!gremium.themenbereiche?.length /* ohne Themenbereiche keine Spalte */
  const inhaltVon = (punkt) => {
    const treffer = uebertragenePendenzen.find((p) => p.eintrag.id === punkt.pendenzId)
    return treffer ? [treffer.eintrag.inhalt, fristText(treffer.eintrag, treffer.sitzung).replace(/^bis /, 'Frist: ')].filter(Boolean).join('\n') : ''
  }
  const traktandenZeilen = vorprotokoll.traktanden.map((t, i) => [
    `${t._nr || i + 1}`,
    {
      stack: [
        { text: [{ text: t.titel, bold: true }, ...(t.typ ? [{ text: `   ${PUNKT_TYP[t.typ]}`, style: 'klein' }] : [])] },
        ...(t.notiz ? [{ text: t.notiz, style: 'klein' }] : []),
        ...(inhaltVon(t) ? [{ text: inhaltVon(t), style: 'klein' }] : []),
        ...anhangBlock(t),
        ...unterpunktBloecke(t.untertraktanden, `${t._nr || i + 1}`, kindTyp(t.typ), 1, null, (u) => (inhaltVon(u) ? { text: inhaltVon(u), style: 'klein' } : null), { oben: t.themenbereichId, name: themenbereichName }),
      ],
    },
    ...(mitTb ? [themenbereichName(t.themenbereichId)] : []),
    personenText(t.verantwortliche),
    ...(mitDauer ? [formatDauer(t.dauer) || '–'] : []),
  ])

  return dokument(`Vorprotokoll ${gremium.name}`, [
    ...kopfdaten('Vorprotokoll', gremium, sitzung),
    ...anwesenheiten(anwesend, abwesend, vorprotokoll.gaeste, rolleName),
    { text: 'Traktanden', style: 'h2' },
    tabelle(['Nr', 'Traktandum', ...(mitTb ? ['Themenbereich'] : []), 'Person', ...(mitDauer ? ['Dauer'] : [])], traktandenZeilen, ['auto', '*', ...(mitTb ? ['auto'] : []), 'auto', ...(mitDauer ? ['auto'] : [])]),
    ...(mitDauer ? [{ text: `Geplante Dauer insgesamt: ${formatDauer(dauerSumme(vorprotokoll.traktanden))}`, style: 'klein', margin: [0, 0, 0, 8] }] : []),
    ...(uebertragenePendenzen.length
      ? [{ text: 'Offene Pendenzen aus früheren Sitzungen', style: 'h2' }, pendenzenTabelle(uebertragenePendenzen)]
      : []),
    ...naechsterTerminBlock(naechsterTermin),
    ...fusstextBlock(gremium),
  ])
}

export function protokollDokument({ gremium, sitzung, vorprotokoll, protokoll, uebertragenePendenzen, naechsterTermin, themenbereichName, rolleName, vorherige, herkunft, genehmigungsPunkte }) {
  const mitglieder = (ids) => gremium.mitglieder.filter((m) => ids.includes(m.id))
  // An einem Genehmigungs-Punkt steht der Entscheid zum früheren Protokoll (wie im Protokoll)
  const genehmigungBlock = (traktandumId) => {
    const fruehere = genehmigungsPunkte[traktandumId]
    return fruehere ? [{ text: [{ text: 'Entscheid: ', bold: true }, genehmigungText(protokoll, sitzung, fruehere) || 'Noch kein Entscheid'], margin: [10, 0, 0, 6] }] : []
  }
  const eintraegeVon = (traktandumId) => [...genehmigungBlock(traktandumId), ...protokoll.eintraege.filter((e) => e.traktandumId === traktandumId).map((e) => eintragBlock(e))]

  // Zusatztraktanden (an der Sitzung hinzugekommen) nach dem Traktandum nachId; Begründung sehr klein
  const zusatzBloecke = (nachId) =>
    (protokoll.zusatztraktanden || [])
      .filter((z) => z.nachId === nachId)
      .flatMap((z) => [
        { text: [{ text: 'Zusatztraktandum: ', bold: true }, z.titel || 'Ohne Titel'], style: 'h3' },
        { text: `Hinzugefügt an der Sitzung${z.begruendung ? ': ' + z.begruendung : ' (ohne Begründung)'}`, style: 'winzig', margin: [10, 0, 0, 4] },
        ...eintraegeVon(z.id),
      ])

  const dauern = protokoll.dauern || {}
  const traktandenBloecke = vorprotokoll.traktanden.flatMap((t, i) => {
    const bloecke = [{ text: traktandumTitel(`${t._nr || i + 1}.`, t, themenbereichName, dauern[t.id]), style: 'h3' }]
    if (t.notiz && !istEintragPunkt(t)) bloecke.push({ text: t.notiz, style: 'notiz' })
    bloecke.push(...anhangBlock(t, [10, 0, 0, 2]))
    // Übernommene Pendenz bzw. vertagter Antrag aus einer früheren Sitzung
    const uebertragen = (punkt) => {
      const treffer = punkt.pendenzId && uebertragenePendenzen.find((p) => p.eintrag.id === punkt.pendenzId)
      if (treffer) return eintragBlock(treffer.eintrag, 'Übertragene Pendenz')
      const antrag = punkt.antragId && herkunft(punkt.antragId)
      return antrag ? { text: `Vertagt an der Sitzung vom ${formatDatum(antrag.sitzung.datum)} – hier als neuer Antrag entschieden.`, style: 'klein' } : null
    }
    const pendenz = uebertragen(t)
    if (pendenz) bloecke.push(pendenz)
    bloecke.push(...eintraegeVon(t.id))
    bloecke.push(...unterpunktBloecke(t.untertraktanden, `${t._nr || i + 1}`, kindTyp(t.typ), 1, eintraegeVon, uebertragen, { oben: t.themenbereichId, name: themenbereichName }))
    bloecke.push(...zusatzBloecke(t.id))
    return bloecke
  })

  const geplant = dauerSumme(vorprotokoll.traktanden)
  const tatsaechlich = vorprotokoll.traktanden.reduce((summe, t) => summe + (Number(dauern[t.id]) || 0), 0)
  const dauerBlock = geplant ? [{ text: `Dauer insgesamt: geplant ${formatDauer(geplant) || '–'} · tatsächlich ${formatDauer(tatsaechlich) || '–'}`, style: 'klein', margin: [0, 6, 0, 0] }] : []

  const allePendenzen = [
    ...uebertragenePendenzen,
    ...protokoll.eintraege.filter((e) => e.typ === 'pendenz').map((eintrag) => ({ eintrag, sitzung })),
  ]

  return dokument(sitzung.kurz ? `Kurzsitzung ${sitzung.titel}` : `Protokoll ${gremium.name}`, [
    ...kopfdaten(sitzung.kurz ? 'Kurzsitzung' : 'Protokoll', gremium, sitzung),
    ...anwesenheiten(mitglieder(protokoll.anwesende), mitglieder(protokoll.abwesende), protokoll.gaeste, rolleName, sitzung.kurz),
    ...(vorherige
      ? [
          { text: 'Letztes Protokoll', style: 'h2' },
          { text: `${vorherige.titel || 'Sitzung'} vom ${formatDatum(vorherige.datum)}: ${vorherige.genehmigt ? `genehmigt an der Sitzung vom ${formatDatum(vorherige.genehmigt.datum)}` : genehmigungText(protokoll, sitzung, vorherige) || 'noch nicht genehmigt'}` },
        ]
      : []),
    { text: 'Traktanden', style: 'h2' },
    ...zusatzBloecke(null),
    ...traktandenBloecke,
    ...dauerBlock,
    ...(allePendenzen.length ? [{ text: 'Pendenzenliste', style: 'h2' }, pendenzenTabelle(allePendenzen)] : []),
    ...naechsterTerminBlock(naechsterTermin),
    ...fusstextBlock(gremium),
  ])
}
