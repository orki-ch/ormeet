import { gremienStore } from '../stores/gremien.js'
import { fristText, sitzungenStore } from '../stores/sitzungen.js'
import { sync, recht } from '../stores/sync.js'
import { neuerKey } from '../utils/keys.js'
import { rolleIm, zurueckZu } from '../utils/rechte.js'
import MenuDropdown from '../components/MenuDropdown.js'
import { ANTRAG_STATUS, PENDENZ_STATUS, PENDENZ_STATUS_KLASSE, formatDatum, stimmenText, zugewiesenText } from '../utils/labels.js'
import { bestaetigen } from '../utils/dialog.js'

export default {
  name: 'ThemenbereichSummary',
  components: { MenuDropdown },
  props: {
    gremiumId: { type: String, default: '' },
    themenbereichId: { type: String, default: '' },
    freigabeKey: { type: String, default: '' }, // Übersichts-Link
  },
  template: `
    <div v-if="themenbereich" class="stack-lg">
      <header class="page-header" style="margin-bottom: 0">
        <router-link v-if="zurueck" :to="zurueck" class="rueck">← {{ zurueckText }}</router-link>
        <div class="kopf">
          <div>
            <p class="kicker">Themenbereich · {{ gremium.name }} · Historische Übersicht aus {{ anzahlSitzungen }} Sitzungen</p>
            <h1 class="title row"><span class="farbpunkt gross" :style="{ backgroundColor: themenbereich.farbe }"></span>{{ themenbereich.name }}</h1>
            <p v-if="kopiert" class="small text-ok mt-1">Übersichts-Link kopiert – wer ihn öffnet, sieht diese Übersicht (nur lesen).</p>
          </div>
          <MenuDropdown v-if="darfTeilen">
            <button class="menu-item" @click="linkKopieren">Übersichts-Link kopieren</button>
            <button class="menu-item" @click="linkErneuern">Übersichts-Link erneuern</button>
          </MenuDropdown>
        </div>
      </header>

      <section class="card">
        <div class="card-head">
          <h2 class="card-title">Pendenzen</h2>
          <div class="row">
            <button v-for="(label, status) in filterOptionen" :key="status" class="btn" :class="{ 'btn-primary': statusFilter === status }" @click="statusFilter = status">
              {{ label }} <span style="opacity: 0.6">{{ anzahl(status) }}</span>
            </button>
          </div>
        </div>
        <div v-if="pendenzen.length" class="zeilen" style="--spalten: auto 1fr 1.5fr auto auto auto">
          <div class="zeile kopf"><span>Sitzung</span><span>Titel</span><span>Inhalt</span><span>Zugewiesen an</span><span>Bis wann</span><span>Status</span></div>
          <div v-for="{ eintrag, sitzung } in pendenzen" :key="eintrag.id" class="zeile oben">
            <span class="nowrap">{{ formatDatum(sitzung.datum) }}</span>
            <strong>{{ eintrag.titel }}</strong>
            <span class="muted">{{ eintrag.inhalt }}</span>
            <span>{{ zugewiesenText(eintrag) || '–' }}</span>
            <span class="nowrap">{{ fristText(eintrag, sitzung).replace(/^bis /, '') || '–' }}</span>
            <span><span class="badge" :class="PENDENZ_STATUS_KLASSE[eintrag.pendenzStatus]">{{ PENDENZ_STATUS[eintrag.pendenzStatus] }}</span></span>
          </div>
        </div>
        <p v-else class="muted small">Keine Pendenzen.</p>
      </section>

      <section class="card">
        <h2 class="card-title">Anträge</h2>
        <div v-if="antraege.length" class="zeilen" style="--spalten: auto 1fr 1.5fr auto">
          <div class="zeile kopf"><span>Sitzung</span><span>Titel</span><span>Inhalt</span><span>Beschluss</span></div>
          <div v-for="{ eintrag, sitzung } in antraege" :key="eintrag.id" class="zeile oben">
            <span class="nowrap">{{ formatDatum(sitzung.datum) }}</span>
            <strong>{{ eintrag.titel }}</strong>
            <span class="muted">{{ eintrag.inhalt }}</span>
            <span>{{ ANTRAG_STATUS[eintrag.antragStatus] }}<span v-if="stimmenText(eintrag)" class="leise small"> · {{ stimmenText(eintrag) }}</span></span>
          </div>
        </div>
        <p v-else class="muted small">Keine Anträge.</p>
      </section>

      <section class="card">
        <h2 class="card-title">Informationen</h2>
        <div v-if="informationen.length" class="zeilen" style="--spalten: auto 1fr 1.5fr">
          <div class="zeile kopf"><span>Sitzung</span><span>Titel</span><span>Inhalt</span></div>
          <div v-for="{ eintrag, sitzung } in informationen" :key="eintrag.id" class="zeile oben">
            <span class="nowrap">{{ formatDatum(sitzung.datum) }}</span>
            <strong>{{ eintrag.titel }}</strong>
            <span class="muted">{{ eintrag.inhalt }}</span>
          </div>
        </div>
        <p v-else class="muted small">Keine Informationen.</p>
      </section>
    </div>
  `,
  data() {
    return {
      statusFilter: 'alle',
      kopiert: false,
      filterOptionen: { alle: 'Alle', ...PENDENZ_STATUS },
      ANTRAG_STATUS,
      PENDENZ_STATUS,
      PENDENZ_STATUS_KLASSE,
    }
  },
  computed: {
    // Über den Übersichts-Link kommen Gremium und Themenbereich aus dem Zugang
    ids() {
      if (this.freigabeKey) return { gremiumId: sync.zugriff?.gremiumId, themenbereichId: sync.zugriff?.themenbereichId }
      return { gremiumId: this.gremiumId, themenbereichId: this.themenbereichId }
    },
    gremium() {
      return gremienStore.byId(this.ids.gremiumId)
    },
    // «ohne»: alles, was keinem (bestehenden) Themenbereich zugeordnet ist
    ohne() {
      return this.ids.themenbereichId === 'ohne'
    },
    themenbereich() {
      if (this.ohne) return { id: 'ohne', name: 'Ohne Themenbereich', farbe: '#8c968f' }
      return this.gremium?.themenbereiche.find((tb) => tb.id === this.ids.themenbereichId)
    },
    darfTeilen() {
      if (this.ohne) return false
      const rolle = rolleIm(this.gremium.id)
      return rolle === 'admin' || (rolle === 'gremium' && recht('einstellungen', this.gremium.id) === 'bearbeiten')
    },
    zurueck() {
      return zurueckZu(this.gremium.id).pfad
    },
    zurueckText() {
      return zurueckZu(this.gremium.id).text
    },
    // Alle Einträge dieses Themenbereichs über sämtliche Protokolle, neueste Sitzung zuerst
    eintraege() {
      const bekannt = new Set(this.gremium.themenbereiche.map((tb) => tb.id))
      return sitzungenStore
        .eintraegeVonGremium(this.ids.gremiumId)
        .filter(({ eintrag }) => (this.ohne ? !bekannt.has(eintrag.themenbereichId) : eintrag.themenbereichId === this.ids.themenbereichId))
        .sort((a, b) => (b.sitzung.datum || '').localeCompare(a.sitzung.datum || ''))
    },
    allePendenzen() {
      return this.eintraege.filter(({ eintrag }) => eintrag.typ === 'pendenz')
    },
    pendenzen() {
      if (this.statusFilter === 'alle') return this.allePendenzen
      return this.allePendenzen.filter(({ eintrag }) => eintrag.pendenzStatus === this.statusFilter)
    },
    antraege() {
      return this.eintraege.filter(({ eintrag }) => eintrag.typ === 'antrag')
    },
    informationen() {
      return this.eintraege.filter(({ eintrag }) => eintrag.typ === 'information')
    },
    anzahlSitzungen() {
      return new Set(this.eintraege.map(({ sitzung }) => sitzung.id)).size
    },
  },
  methods: {
    zugewiesenText,
    fristText,
    formatDatum,
    stimmenText,
    linkKopieren() {
      navigator.clipboard.writeText(location.href.split('#')[0] + '#/themenbereich/' + this.themenbereich.freigabeKey)
      this.kopiert = true
      setTimeout(() => (this.kopiert = false), 3000)
    },
    async linkErneuern() {
      if (await bestaetigen('Übersichts-Link erneuern? Der bisherige Link wird sofort ungültig.')) this.themenbereich.freigabeKey = neuerKey()
    },
    anzahl(status) {
      if (status === 'alle') return this.allePendenzen.length
      return this.allePendenzen.filter(({ eintrag }) => eintrag.pendenzStatus === status).length
    },
  },
}
