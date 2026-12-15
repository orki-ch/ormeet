import { gremienStore } from '../stores/gremien.js'
import { fristText, sitzungenStore } from '../stores/sitzungen.js'
import { sync } from '../stores/sync.js'
import { rolleIm } from '../utils/rechte.js'
import { PENDENZ_STATUS, SITZUNG_STATUS, SITZUNG_STATUS_KLASSE, formatDatum, sitzungStatus } from '../utils/labels.js'
import { istZugewiesen } from '../utils/traktanden.js'
import GremiumSuche from '../components/GremiumSuche.js'
import { gastPfad } from '../router.js'
import KalenderAbo from '../components/KalenderAbo.js'
import KurzsitzungDialog from '../components/KurzsitzungDialog.js'
import KurzsitzungenListe from '../components/KurzsitzungenListe.js'

// Übersicht: Gremien und darunter die Kurzsitzungen ohne Gremium. persoenlich: Übersicht des Superadmins über das mit
// ihm verknüpfte Konto – genau wie ein Konto sie sieht (sein Superadmin-Zugriff spielt dort keine Rolle).
export default {
  name: 'GremiumListe',
  components: { GremiumSuche, KalenderAbo, KurzsitzungDialog, KurzsitzungenListe },
  props: {
    persoenlich: { type: Boolean, default: false },
  },
  template: `
    <div class="stack-lg">
      <header class="page-header" style="margin-bottom: 0">
        <h1 class="title">{{ konto ? 'Meine Gremien' : 'Gremien' }}</h1>
        <p v-if="konto" class="muted small mt-1">Ein Gremium öffnet deine Übersicht; was du verwalten darfst, findest du dort in den Reitern daneben.</p>
      </header>

      <!-- Konto: Suche über alle Gremien; je Gremium die nächste Sitzung und die eigenen offenen Pendenzen stehen unter der Gremienliste -->
      <GremiumSuche v-if="konto && konto.gremien.length" :gremium-ids="suchGremien" />

      <form v-if="darfAnlegen" class="card row" @submit.prevent="erstellen">
        <input v-model.trim="name" class="input grow" placeholder="Name (z. B. OK Camp)" required />
        <input v-model.trim="beschreibung" class="input grow" placeholder="Beschreibung" />
        <button class="btn btn-primary">Gremium anlegen</button>
      </form>

      <p v-if="!gremien.length && !(konto && kurzsitzungen.length)" class="muted">{{ konto ? 'Du bist noch in keinem Gremium hinterlegt. Öffne den persönlichen Link, den du erhalten hast, um ihn mit deinem Konto zu verknüpfen.' : 'Noch keine Gremien vorhanden.' }}</p>

      <div class="grid-karten">
        <router-link v-for="g in gremien" :key="g.id" :to="ziel(g)" class="card karte-link">
          <h2>{{ g.name }}</h2>
          <p class="muted small mt-1">{{ g.beschreibung }}</p>
          <p class="leise small mt-2">{{ g.mitglieder.length }} Mitglieder · {{ anzahlSitzungen(g.id) }} Sitzungen<span v-if="konto"> · {{ rolleText(g) }}</span></p>
        </router-link>
      </div>

      <template v-if="konto && konto.gremien.length">
        <section class="card">
          <h2 class="card-title">Nächste Sitzungen</h2>
          <p v-if="!naechsteSitzungen.length" class="muted small">Keine geplanten Sitzungen.</p>
          <div v-else class="zeilen" style="--spalten: auto 2fr auto 1fr auto">
            <div v-for="s in naechsteSitzungen" :key="s.id" class="zeile">
              <span class="nowrap"><strong>{{ formatDatum(s.datum) }}</strong><span class="leise">&nbsp;{{ s.zeit }}</span></span>
              <span>{{ s.titel || 'Sitzung' }}<span v-if="s.ort" class="leise"> · {{ s.ort }}</span></span>
              <span><span class="badge" :class="SITZUNG_STATUS_KLASSE[sitzungStatus(s)]">{{ SITZUNG_STATUS[sitzungStatus(s)] }}</span></span>
              <span class="leise">{{ gremiumName(s) }}</span>
              <div class="aktionen">
                <router-link :to="gastPfad({ sitzungId: s.id })" class="btn btn-ghost">{{ s.terminfindung?.status === 'offen' ? 'Terminfindung' : 'Vorprotokoll' }}</router-link>
              </div>
            </div>
          </div>
        </section>

        <section class="card">
          <h2 class="card-title">Meine offenen Pendenzen</h2>
          <p v-if="!pendenzen.length" class="muted small">Keine offenen Pendenzen.</p>
          <div v-else class="zeilen" style="--spalten: 1fr auto auto auto">
            <div v-for="{ eintrag, sitzung } in pendenzen" :key="eintrag.id" class="zeile">
              <span><strong>{{ eintrag.titel }}</strong><p v-if="eintrag.inhalt" class="muted">{{ eintrag.inhalt }}</p></span>
              <router-link :to="{ path: '/sitzung/' + sitzung.id + '/protokoll', query: { zu: eintrag.id } }" class="nowrap muted">{{ gremiumName(sitzung) }} · Sitzung {{ formatDatum(sitzung.datum) }}</router-link>
              <span class="nowrap">{{ fristText(eintrag, sitzung) }}</span>
              <select v-model="eintrag.pendenzStatus" class="input w-sm" aria-label="Status der Pendenz" @change="geaendert[eintrag.id] = true">
                <option v-for="(label, wert) in PENDENZ_STATUS" :key="wert" :value="wert">{{ label }}</option>
              </select>
            </div>
          </div>
        </section>
      </template>

      <!-- Als weitere Person (über einen allgemeinen Link mit Konto) bei einzelnen Sitzungen dabei -->
      <section v-if="gastSitzungen.length" class="card">
        <h2 class="card-title">Sitzungen als Gast</h2>
        <div class="liste">
          <router-link v-for="g in gastSitzungen" :key="g.sitzungId" :to="gastPfad(g)" class="liste-zeile">
            <strong class="grow">{{ titel(g) }}</strong><span class="leise small">{{ g.name }}</span>
          </router-link>
        </div>
      </section>

      <template v-if="kurzsitzungen.length || darfKurzAnlegen">
        <header class="page-header row between" style="margin: 1rem 0 0">
          <h1 class="title">Kurzsitzungen</h1>
          <button v-if="darfKurzAnlegen" class="btn btn-primary" @click="dialog = true">+ Kurzsitzung</button>
        </header>
        <section class="card">
          <KurzsitzungenListe :sitzungen="kurzsitzungen" :darf-loeschen="darfLoeschen" />
        </section>
      </template>

      <!-- Zentrales Kalender-Abo des Kontos für alle Gremien und Kurzsitzungen (mit nur einem steht es in der Übersicht) -->
      <KalenderAbo v-if="konto && konto.gremien.length > 1" konto />

      <KurzsitzungDialog v-if="dialog" @schliessen="dialog = false" />
    </div>
  `,
  data() {
    return { name: '', beschreibung: '', dialog: false, PENDENZ_STATUS, SITZUNG_STATUS, SITZUNG_STATUS_KLASSE, geaendert: {} }
  },
  computed: {
    // Konto, dessen Übersicht gezeigt wird (eigenes Konto bzw. das mit dem Superadmin verknüpfte)
    konto() {
      return this.persoenlich ? sync.zugriff?.konto : sync.zugriff?.rolle === 'benutzer' ? sync.zugriff : null
    },
    gremien() {
      const ids = this.konto && new Set(this.konto.gremien.filter((g) => g.rolle !== 'gast').map((g) => g.gremiumId))
      return gremienStore.state.gremien.filter((g) => !g.kurz && (!ids || ids.has(g.id)))
    },
    // Kurzsitzungen ohne Gremium (ihr Behälter ist ein verstecktes Gremium)
    kurzsitzungen() {
      const ids = this.konto && new Set(this.konto.gremien.map((g) => g.gremiumId))
      return sitzungenStore.kurzsitzungen().filter((s) => gremienStore.byId(s.gremiumId)?.kurz && (!ids || ids.has(s.gremiumId)))
    },
    /* Alle Gremien des Kontos (auch Kurzsitzungen und Sitzungen als Gast) für die Suche */
    suchGremien() {
      return [...new Set(this.konto.gremien.map((g) => g.gremiumId))]
    },
    /* Je Gremium die nächste Sitzung ab heute, die früheste zuerst */
    naechsteSitzungen() {
      const heute = new Date().toLocaleDateString('sv')
      return this.gremien
        .map((g) => sitzungenStore.sitzungenVonGremium(g.id).find((s) => s.datum && s.datum >= heute))
        .filter(Boolean)
        .sort((a, b) => a.datum.localeCompare(b.datum) || (a.zeit || '').localeCompare(b.zeit || ''))
    },
    /* Offene Pendenzen, die der eigenen Person zugewiesen sind (direkt, über Rolle oder Gruppe), über alle Gremien.
       Hier eben auf «Erfüllt» gesetzte bleiben stehen, bis die Seite verlassen wird (Fehlklick zurücknehmen). */
    pendenzen() {
      return this.konto.gremien
        .filter((g) => g.personId && g.rolle !== 'gast')
        .flatMap((g) => {
          const person = gremienStore.byId(g.gremiumId)?.mitglieder.find((m) => m.id === g.personId)
          if (!person) return []
          return sitzungenStore.eintraegeVonGremium(g.gremiumId).filter(({ eintrag }) => eintrag.typ === 'pendenz' && (eintrag.pendenzStatus !== 'erfuellt' || this.geaendert[eintrag.id]) && istZugewiesen(eintrag, person))
        })
        .sort((a, b) => (b.sitzung.datum || '').localeCompare(a.sitzung.datum || ''))
    },
    gastSitzungen() {
      return (this.konto?.gremien || []).filter((g) => g.rolle === 'gast')
    },
    darfAnlegen() {
      return !this.persoenlich && (sync.zugriff?.rolle === 'admin' || !!this.konto?.darfGremienAnlegen)
    },
    darfKurzAnlegen() {
      return sync.zugriff?.rolle === 'admin' || !!this.konto?.darfKurzsitzungenAnlegen
    },
  },
  methods: {
    gastPfad,
    fristText,
    formatDatum,
    sitzungStatus,
    gremiumName(sitzung) {
      return gremienStore.byId(sitzung.gremiumId)?.name || ''
    },
    titel(gast) {
      const sitzung = sitzungenStore.sitzungById(gast.sitzungId)
      return (sitzung?.titel || 'Sitzung') + (sitzung?.datum ? ' · ' + formatDatum(sitzung.datum) : ' · Termin wird gesucht')
    },
    anzahlSitzungen(gremiumId) {
      return sitzungenStore.sitzungenVonGremium(gremiumId).length
    },
    eintrag(gremiumId) {
      return this.konto?.gremien.find((g) => g.gremiumId === gremiumId)
    },
    // Was das Konto im Gremium ist: «verwalten» als Eigentümer, sonst der Name seiner Rolle (z. B. Präsidium)
    rolleText(gremium) {
      const eintrag = this.eintrag(gremium.id)
      if (eintrag?.rolle === 'eigentuemer') return 'verwalten'
      const mitglied = gremium.mitglieder.find((m) => m.id === eintrag?.personId)
      return gremienStore.rolleName(gremium.id, mitglied?.rolleId) || 'Mitglied'
    },
    ziel(gremium) {
      return '/gremium/' + gremium.id // eine Gremium-Seite für alle: Übersicht (wer Mitglied ist) und Reiter je nach Rechten
    },
    // Löschen darf, wer die Kurzsitzung verwaltet (Superadmin, Eigentümer); in der persönlichen Übersicht nur das Konto
    darfLoeschen(s) {
      return this.persoenlich ? this.eintrag(s.gremiumId)?.rolle === 'eigentuemer' : rolleIm(s.gremiumId) === 'admin'
    },
    erstellen() {
      const gremium = gremienStore.erstelle(this.name, this.beschreibung)
      if (this.konto) {
        // Bis zum nächsten Abgleich gilt das Konto lokal als Eigentümer
        gremium.eigentuemerId = this.konto.benutzerId
        this.konto.gremien.push({ gremiumId: gremium.id, name: gremium.name, rolle: 'eigentuemer' })
      }
      this.$router.push('/gremium/' + gremium.id)
    },
  },
}
