import { gremienStore } from '../stores/gremien.js'
import { fristText, sitzungenStore } from '../stores/sitzungen.js'
import { abgleichen, sync } from '../stores/sync.js'
import { allePunkte, istEintragPunkt, kindTyp, personenText } from '../utils/traktanden.js'
import { ANTRAG_STATUS, PENDENZ_STATUS, PUNKT_TYP, TYP_BADGE, TYP_LABELS, formatDatum, formatDauer, stimmenText, zugewiesenText } from '../utils/labels.js'
import Anhaenge from '../components/Anhaenge.js'
import SitzungKopfdaten from '../components/SitzungKopfdaten.js'
import Unterpunkte from '../components/Unterpunkte.js'
import Zusatztraktanden from '../components/Zusatztraktanden.js'
import GenehmigungEntscheid from '../components/GenehmigungEntscheid.js'

// Live-Ansicht eines Protokolls über den Verfolger-Link (nur lesen, aktualisiert sich automatisch)
export default {
  name: 'ProtokollAnsicht',
  components: { Anhaenge, GenehmigungEntscheid, SitzungKopfdaten, Unterpunkte, Zusatztraktanden },
  props: {
    verfolgerKey: { type: String, required: true },
  },
  provide() {
    return { anhangGremiumId: () => this.protokoll && this.gremium.id }
  },
  template: `
    <div v-if="protokoll" class="stack-lg">
      <header class="page-header kopf" style="margin-bottom: 0">
        <div>
          <p class="kicker">Protokoll · {{ gremium.name }} · {{ formatDatum(sitzung.datum) }}</p>
          <h1 class="title">{{ sitzung.titel || 'Sitzung' }}</h1>
        </div>
        <p class="live">Live-Ansicht · aktualisiert {{ aktualisiertUm }}</p>
      </header>

      <SitzungKopfdaten :sitzung="sitzung" nur-lesen />

      <section class="card small stack-sm">
        <h2 class="card-title">Anwesenheit</h2>
        <p><span class="muted">Anwesend:</span> {{ namen(protokoll.anwesende) }}</p>
        <p><span class="muted">Abwesend / entschuldigt:</span> {{ namen(protokoll.abwesende) }}</p>
        <p v-if="protokoll.gaeste.length"><span class="muted">Gäste:</span> {{ protokoll.gaeste.map((g) => g.name).join(', ') }}</p>
      </section>

      <Zusatztraktanden v-bind="zusatz" :nach-id="null" />
      <template v-for="(t, i) in traktanden" :key="t.id">
        <section class="card">
          <div class="traktandum-kopf">
            <span class="nr">{{ t._nr || i + 1 }}.</span>
            <h2>{{ t.titel }}</h2>
            <span v-if="t.typ" class="badge" :class="TYP_BADGE[t.typ]">{{ PUNKT_TYP[t.typ] }}</span>
            <span v-if="t.verantwortliche.length" class="muted small">{{ personenText(t.verantwortliche) }}</span>
            <span v-if="t.dauer || protokoll.dauern?.[t.id]" class="leise small nowrap">{{ dauerText(t) }}</span>
          </div>
          <p v-if="t.notiz && !istEintragPunkt(t)" class="notiz pre eingerueckt">{{ t.notiz }}</p>
          <Anhaenge v-if="t.anhaenge" :liste="t.anhaenge" :gremium-id="gremium.id" class="eingerueckt" />
          <div class="eingerueckt mt-2 stack-sm">
            <GenehmigungEntscheid v-if="genehmigungsPunkte[t.id]" :protokoll="protokoll" :vorherige="genehmigungsPunkte[t.id]" :sitzung-id="sitzung.id" />
            <div v-if="uebertragene[t.pendenzId]" class="pendenz-uebertragen">
              <span class="badge gelb" style="margin-right: 0.25rem">Übertragene Pendenz</span>
              <strong>{{ uebertragene[t.pendenzId].titel }}</strong>
              <span class="muted">· {{ PENDENZ_STATUS[uebertragene[t.pendenzId].pendenzStatus] }} · {{ zugewiesenText(uebertragene[t.pendenzId]) || '–' }}</span>
            </div>
            <div v-for="e in eintraegeVon(t.id)" :key="e.id" class="eintrag" :class="t.typ ? '' : 'typ-' + e.typ">
              <div class="eintrag-zeile">
                <span v-if="!t.typ" class="badge" :class="TYP_BADGE[e.typ]">{{ TYP_LABELS[e.typ] }}</span>
                <span class="titel">{{ e.titel }}</span>
                <span class="leise">{{ meta(e) }}</span>
              </div>
              <p v-if="e.inhalt" class="notiz pre">{{ e.inhalt }}</p>
              <p v-if="e.typ === 'antrag' && e.notiz" class="notiz pre"><span class="leise">Notiz:</span> {{ e.notiz }}</p>
              <Anhaenge v-if="e.anhaenge" :liste="e.anhaenge" :gremium-id="gremium.id" />
            </div>
            <Unterpunkte :liste="t.untertraktanden" :nummer="t._nr || String(i + 1)" :eltern-typ="kindTyp(t.typ)" :themenbereiche="gremium.themenbereiche" :themenbereich-oben="t.themenbereichId" im-protokoll>
              <template #default="{ u, typ }">
                <GenehmigungEntscheid v-if="genehmigungsPunkte[u.id]" class="mt-1" :protokoll="protokoll" :vorherige="genehmigungsPunkte[u.id]" :sitzung-id="sitzung.id" />
                <div v-if="uebertragene[u.pendenzId]" class="pendenz-uebertragen mt-1">
                  <span class="badge gelb" style="margin-right: 0.25rem">Übertragene Pendenz</span>
                  <strong>{{ uebertragene[u.pendenzId].titel }}</strong>
                  <span class="muted">· {{ PENDENZ_STATUS[uebertragene[u.pendenzId].pendenzStatus] }} · {{ zugewiesenText(uebertragene[u.pendenzId]) || '–' }}</span>
                </div>
                <div v-for="e in eintraegeVon(u.id)" :key="e.id" class="eintrag" :class="typ ? '' : 'typ-' + e.typ">
                  <div class="eintrag-zeile">
                    <span v-if="!typ" class="badge" :class="TYP_BADGE[e.typ]">{{ TYP_LABELS[e.typ] }}</span>
                    <span class="titel">{{ e.titel }}</span>
                    <span class="leise">{{ meta(e) }}</span>
                  </div>
                  <p v-if="e.inhalt" class="notiz pre">{{ e.inhalt }}</p>
                  <p v-if="e.typ === 'antrag' && e.notiz" class="notiz pre"><span class="leise">Notiz:</span> {{ e.notiz }}</p>
                  <Anhaenge v-if="e.anhaenge" :liste="e.anhaenge" :gremium-id="gremium.id" />
                </div>
              </template>
            </Unterpunkte>
          </div>
        </section>
        <Zusatztraktanden v-bind="zusatz" :nach-id="t.id" />
      </template>

      <section v-if="naechsterTermin" class="card small">
        <h2 class="card-title">Nächster Sitzungstermin</h2>
        {{ formatDatum(naechsterTermin.datum) }}, {{ naechsterTermin.zeit }} · {{ naechsterTermin.ort }}
      </section>
    </div>

    <p v-else class="muted">Zu diesem Link wurde kein Protokoll gefunden.</p>
  `,
  data() {
    return { aktualisiertUm: '', timer: null, TYP_LABELS, PUNKT_TYP, TYP_BADGE, PENDENZ_STATUS }
  },
  computed: {
    protokoll() {
      // Der Server liefert dem Verfolger-Zugang den Key nicht mit – dann über die Protokoll-ID des Zugangs
      return sitzungenStore.protokollByVerfolgerKey(this.verfolgerKey) || sitzungenStore.protokollById(sync.zugriff?.protokollId)
    },
    sitzung() {
      return sitzungenStore.sitzungById(this.protokoll.sitzungId)
    },
    gremium() {
      return gremienStore.byId(this.sitzung.gremiumId)
    },
    traktanden() {
      return sitzungenStore.vorprotokollVonSitzung(this.sitzung.id)?.traktanden || []
    },
    uebertragene() {
      const map = {}
      allePunkte(this.traktanden).filter((t) => t.pendenzId).forEach((t) => {
        const treffer = sitzungenStore.eintragById(t.pendenzId)
        if (treffer) map[t.pendenzId] = treffer.eintrag
      })
      return map
    },
    zusatz() {
      return { protokoll: this.protokoll, traktanden: this.traktanden, gremium: this.gremium, personen: gremienStore.personen(this.gremium.id, this.protokoll.gaeste) }
    },
    genehmigungsPunkte() {
      return sitzungenStore.genehmigungsPunkte(this.sitzung.id)
    },
    naechsterTermin() {
      return sitzungenStore.sitzungById(this.sitzung.naechsterTerminId)
    },
  },
  created() {
    this.aktualisieren()
    this.timer = setInterval(this.aktualisieren, 5000)
  },
  beforeUnmount() {
    clearInterval(this.timer)
  },
  methods: {
    zugewiesenText,
    formatDatum,
    personenText,
    istEintragPunkt,
    kindTyp,
    async aktualisieren() {
      await abgleichen()
      this.aktualisiertUm = new Date().toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    },
    namen(ids) {
      return ids.map((id) => gremienStore.mitgliedName(this.gremium.id, id)).join(', ') || '–'
    },
    dauerText(t) {
      const ist = this.protokoll.dauern?.[t.id]
      if (!t.dauer) return ''
      return ['geplant ' + formatDauer(t.dauer), ist && 'tatsächlich ' + formatDauer(ist)].filter(Boolean).join(' · ')
    },
    eintraegeVon(traktandumId) {
      return this.protokoll.eintraege.filter((e) => e.traktandumId === traktandumId)
    },
    meta(e) {
      if (e.typ === 'antrag') return [ANTRAG_STATUS[e.antragStatus], stimmenText(e), zugewiesenText(e)].filter(Boolean).join(' · ')
      if (e.typ === 'pendenz') return [PENDENZ_STATUS[e.pendenzStatus], zugewiesenText(e), fristText(e)].filter(Boolean).join(' · ')
      return zugewiesenText(e)
    },
  },
}
