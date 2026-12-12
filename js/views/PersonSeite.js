import { gremienStore } from '../stores/gremien.js'
import { fristText, sitzungenStore } from '../stores/sitzungen.js'
import { sync, laden, recht } from '../stores/sync.js'
import { api } from '../api.js'
import { darfSitzungenEintragen, istLeitung, personIdIm, uebersichtsKonto } from '../utils/rechte.js'
import GremiumSuche from '../components/GremiumSuche.js'
import KurzsitzungDialog from '../components/KurzsitzungDialog.js'
import KalenderAbo from '../components/KalenderAbo.js'
import MenuDropdown from '../components/MenuDropdown.js'
import SitzungDialog from '../components/SitzungDialog.js'
import KurzsitzungenListe from '../components/KurzsitzungenListe.js'
import SsoButtons from '../components/SsoButtons.js'
import ThemenbereichLinks from '../components/ThemenbereichLinks.js'
import { istIrgendwoBerechtigt, istZugewiesen } from '../utils/traktanden.js'
import { PENDENZ_STATUS, PENDENZ_STATUS_KLASSE, SITZUNG_STATUS, SITZUNG_STATUS_KLASSE, formatDatum, sitzungStatus } from '../utils/labels.js'
import { bestaetigen } from '../utils/dialog.js'
import InfoKnopf from '../components/InfoKnopf.js'
import Einwilligung from '../components/Einwilligung.js'

const AKTIV_KEY = 'ormeet-aktives-gremium'

// Persönliche Übersicht über den zentralen Link eines Mitglieds oder ein Konto (mit Gremium-Wechsel). Steht als Reiter
// «Übersicht» auf der Gremium-Seite (eingebettet); die Verwaltungsreiter daneben je nach Rechten.
export default {
  name: 'PersonSeite',
  components: { Einwilligung, InfoKnopf, GremiumSuche, KalenderAbo, KurzsitzungDialog, KurzsitzungenListe, MenuDropdown, SitzungDialog, SsoButtons, ThemenbereichLinks },
  props: {
    gremiumId: { type: String, default: '' },
    eingebettet: { type: Boolean, default: false }, // als Reiter auf der Gremium-Seite (deren Kopf zeigt den Gremiumsnamen)
  },
  template: `
    <div v-if="person" class="stack-lg">
      <header class="page-header" style="margin-bottom: 0">
        <div class="row between top">
          <div>
            <p class="kicker">{{ eingebettet ? rolleName : gremium.name + ' · ' + rolleName }}</p>
            <h1 class="title">Hallo {{ person.name }} <InfoKnopf titel="Deine Übersicht" text="Deine Sitzungen, Terminfindungen und Pendenzen. Bearbeiten kannst du, was deine Rolle erlaubt – mit einer Aufgabe (Sitzungsleitung, Protokollführung) das ganze Dokument." /></h1>
          </div>
          <label v-if="konto && konto.gremien.length > 1" class="wechsel">
            <span class="label">Gremium</span>
            <select class="input" :value="gremium.id" @change="wechseln($event.target.value)">
              <option v-for="g in konto.gremien.filter((g) => g.rolle !== 'gast')" :key="g.gremiumId" :value="g.gremiumId">{{ g.name }}</option>
            </select>
          </label>
        </div>
      </header>

      <section v-if="!konto" class="card konto">
        <h2 class="card-title">Eigenes Konto <InfoKnopf titel="Eigenes Konto" :text="sync.zugriff.benutzerId ? 'Dieser Link ist mit einem Konto verknüpft. Mit dem Konto siehst du alle deine Gremien an einem Ort.' : 'Ein Konto braucht es nicht – dein Link genügt. Mit einem Konto kannst du dich aber mit E-Mail und Passwort anmelden und alle Gremien, in denen du mitarbeitest, an einem Ort sehen.'" /></h2>
        <template v-if="sync.zugriff.benutzerId">
          <router-link to="/login" class="btn">Mit Konto anmelden</router-link>
        </template>
        <template v-else>
          <div class="row" style="gap: 0.5rem 1.5rem">
            <label class="check small"><input v-model="kontoModus" type="radio" value="neu" /> Konto erstellen</label>
            <label class="check small"><input v-model="kontoModus" type="radio" value="bestehend" /> Ich habe schon ein Konto</label>
          </div>
          <form class="stack" style="max-width: 24rem" @submit.prevent="kontoSenden">
            <input v-if="kontoModus === 'neu'" v-model.trim="kontoForm.name" class="input" placeholder="Name" required />
            <input v-model.trim="kontoForm.email" class="input" type="email" placeholder="E-Mail" required autocomplete="username" />
            <input v-model="kontoForm.passwort" class="input" type="password" :placeholder="kontoModus === 'neu' ? 'Passwort (mindestens 8 Zeichen)' : 'Passwort'" required :autocomplete="kontoModus === 'neu' ? 'new-password' : 'current-password'" />
            <Einwilligung v-if="kontoModus === 'neu'" v-model="kontoForm.einwilligung" zweck="in den Gremien und Sitzungen, an denen ich teilnehme," />
            <p v-if="kontoFehler" class="small text-err">{{ kontoFehler }}</p>
            <button class="btn btn-primary" :disabled="kontoLaeuft">{{ kontoModus === 'neu' ? 'Konto erstellen und verknüpfen' : 'Anmelden und verknüpfen' }}</button>
            <SsoButtons v-if="kontoModus !== 'neu' || kontoForm.einwilligung" :verknuepfen="api.token" :text="kontoModus === 'neu' ? 'registrieren' : 'anmelden'" />
          </form>
        </template>
      </section>

      <section v-if="terminfindungen.length" class="card">
        <h2 class="card-title">Offene Terminfindungen</h2>
        <div class="liste">
          <div v-for="s in terminfindungen" :key="s.id" class="liste-zeile">
            <div class="grow"><strong>{{ s.titel || 'Sitzung' }}</strong><span v-if="s.ort" class="muted small"> · {{ s.ort }}</span>
              <p class="small" :class="abgestimmt(s) ? 'text-ok' : 'text-warn'">{{ abgestimmt(s) ? 'Du hast abgestimmt' : 'Deine Stimme fehlt noch' }}</p></div>
            <router-link :to="'/sitzung/' + s.id + '/terminfindung'" class="btn" :class="{ 'btn-primary': !abgestimmt(s) }">{{ !abgestimmt(s) ? 'Abstimmen' : s.terminfindung.verdeckt ? 'Meine Stimme ansehen' : 'Ergebnis ansehen' }}</router-link>
          </div>
        </div>
      </section>

      <GremiumSuche :gremium-id="gremium.id" />

      <section class="card">
        <div class="card-head">
          <h2 class="card-title">Sitzungen</h2>
          <div v-if="darfEintragen" class="row">
            <button class="btn" @click="kurzDialog = true">+ Kurzsitzung</button>
            <button class="btn btn-primary" @click="sitzungDialog = true">+ Sitzung</button>
          </div>
        </div>
        <p v-if="!sitzungen.length" class="muted small">Noch keine Sitzungen.</p>
        <div v-else class="zeilen" style="--spalten: auto 2fr auto 1fr">
          <div v-for="s in sitzungen" :key="s.id" class="zeile">
            <span class="nowrap"><strong>{{ formatDatum(s.datum) }}</strong><span class="leise">&nbsp;{{ s.zeit }}</span></span>
            <span>{{ s.titel }}<span v-if="s.ort" class="leise"> · {{ s.ort }}</span>
              <span v-if="istLeitung(s, person.id)" class="badge brand" style="margin-left: 0.4rem">Leitung / Protokoll</span>
              <span v-else-if="anzahlZugewiesen(s)" class="badge grau" style="margin-left: 0.4rem">{{ anzahlZugewiesen(s) }} Traktanden</span></span>
            <span><span class="badge" :class="SITZUNG_STATUS_KLASSE[sitzungStatus(s)]">{{ SITZUNG_STATUS[sitzungStatus(s)] }}</span></span>
            <div class="aktionen">
              <router-link v-if="s.terminfindung?.status === 'offen'" :to="'/sitzung/' + s.id + '/terminfindung'" class="btn btn-ghost">Terminfindung</router-link>
              <router-link v-if="vorprotokollVon(s) || istLeitung(s, person.id) || verwaltet" :to="'/sitzung/' + s.id + '/vorprotokoll'" class="btn btn-ghost">Vorprotokoll</router-link>
              <router-link v-if="s.datum && protokollVon(s)" :to="'/sitzung/' + s.id + '/protokoll'" class="btn btn-ghost">Protokoll</router-link>
              <MenuDropdown v-if="darfLoeschen(s)">
                <button class="menu-item menu-item-danger" @click="sitzungLoeschen(s)">Sitzung löschen</button>
              </MenuDropdown>
            </div>
          </div>
        </div>
      </section>

      <section v-if="kurzsitzungen.length" class="card">
        <h2 class="card-title">Kurzsitzungen</h2>
        <KurzsitzungenListe :sitzungen="kurzsitzungen" :darf-loeschen="darfLoeschen" />
      </section>

      <SitzungDialog v-if="sitzungDialog" :gremium-id="gremium.id" @schliessen="sitzungDialog = false" />
      <KurzsitzungDialog v-if="kurzDialog" :gremium-id="gremium.id" @schliessen="kurzDialog = false" />

      <section class="card">
        <div class="card-head">
          <h2 class="card-title">Meine Pendenzen</h2>
          <span class="schalter">
            <button type="button" :class="{ aktiv: !pendenzenErledigt }" @click="pendenzenErledigt = false">Offen</button>
            <button type="button" :class="{ aktiv: pendenzenErledigt }" @click="pendenzenErledigt = true">Erledigt</button>
          </span>
        </div>
        <p v-if="!pendenzen.length" class="muted small">{{ pendenzenErledigt ? 'Keine erledigten Pendenzen.' : 'Keine offenen Pendenzen.' }}</p>
        <div v-else class="zeilen" style="--spalten: 1fr auto auto auto">
          <div v-for="{ eintrag, sitzung } in pendenzen" :key="eintrag.id" class="zeile">
            <span><strong>{{ eintrag.titel }}</strong><p v-if="eintrag.inhalt" class="muted">{{ eintrag.inhalt }}</p></span>
            <span class="nowrap muted">aus Sitzung {{ formatDatum(sitzung.datum) }}</span>
            <span class="nowrap">{{ fristText(eintrag, sitzung) }}</span>
            <select v-model="eintrag.pendenzStatus" class="input w-sm" :title="'Status: ' + PENDENZ_STATUS[eintrag.pendenzStatus]" @change="geaendert[eintrag.id] = true">
              <option v-for="(label, wert) in PENDENZ_STATUS" :key="wert" :value="wert">{{ label }}</option>
            </select>
          </div>
        </div>
        <p v-if="pendenzen.length" class="muted small mt-2">Den Status kannst du hier direkt ändern; erfüllte Pendenzen verschwinden bei der nächsten Sitzung aus dem Übertrag.</p>
      </section>

      <!-- Zentrales Kalender-Abo; bei mehreren Gremien steht es auf der Gremienliste -->
      <KalenderAbo v-if="kalenderHier" :konto="!!konto" :gremium-id="gremium.id" />

      <ThemenbereichLinks :gremium="gremium" />
    </div>
    <p v-else class="muted">{{ konto ? 'Du bist in keinem Gremium als Mitglied hinterlegt.' : 'Dieser Zugang ist keinem Mitglied zugeordnet.' }}</p>
  `,
  data() {
    const email = sync.zugriff.personEmail || ''
    return {
      sync,
      api,
      kontoModus: 'neu',
      kontoForm: { name: sync.zugriff.personName || '', email, passwort: '', einwilligung: false },
      kontoFehler: '',
      kontoLaeuft: false,
      sitzungDialog: false,
      kurzDialog: false,
      SITZUNG_STATUS,
      SITZUNG_STATUS_KLASSE,
      PENDENZ_STATUS,
      PENDENZ_STATUS_KLASSE,
      pendenzenErledigt: false,
      geaendert: {},
    }
  },
  computed: {
    // Konto: angemeldet oder mit dem Superadmin verknüpft (dann seine persönliche Übersicht)
    konto() {
      return uebersichtsKonto()
    },
    // Konto: gewünschtes, zuletzt gewähltes oder erstes Gremium mit Mitgliedschaft
    aktivesGremiumId() {
      if (!this.konto) return sync.zugriff?.gremiumId
      const mitglied = this.konto.gremien.filter((g) => g.personId && g.rolle !== 'gast').map((g) => g.gremiumId) // auch Eigentümer, die Mitglied sind
      const gewuenscht = this.gremiumId || localStorage.getItem(AKTIV_KEY)
      return mitglied.includes(gewuenscht) ? gewuenscht : mitglied[0]
    },
    // Kalender-Abo hier nur ohne Gremienliste: persönlicher Link oder Konto mit einem einzigen Gremium bzw. einer Kurzsitzung
    kalenderHier() {
      return !this.konto || this.konto.gremien.length <= 1
    },
    // Verwaltet die Sitzungen des Gremiums (Superadmin, Eigentümer): alle Sitzungen öffnen und löschen
    verwaltet() {
      return recht('sitzungen', this.gremium.id) === 'bearbeiten'
    },
    gremium() {
      return gremienStore.byId(this.aktivesGremiumId)
    },
    person() {
      const id = this.konto ? this.konto.gremien.find((g) => g.gremiumId === this.gremium?.id)?.personId : personIdIm(this.gremium?.id)
      return this.gremium?.mitglieder.find((m) => m.id === id)
    },
    // Kurzsitzungen dieses Gremiums, an denen die Person teilnimmt oder die sie leitet
    kurzsitzungen() {
      return sitzungenStore.kurzsitzungen(this.gremium.id).filter((s) => istLeitung(s, this.person.id) || sitzungenStore.teilnehmende(s).includes(this.person.id))
    },
    darfEintragen() {
      return darfSitzungenEintragen(this.gremium.id)
    },
    rolleName() {
      return gremienStore.rolleName(this.gremium.id, this.person.rolleId)
    },
    sitzungen() {
      return sitzungenStore.sitzungenVonGremium(this.gremium.id)
    },
    terminfindungen() {
      return this.sitzungen.filter((s) => s.terminfindung?.status === 'offen')
    },
    /* Pillen-Tabs Offen / Erledigt; eben geänderte bleiben bis zum Tabwechsel stehen, damit sie nicht unter der Hand verschwinden */
    pendenzen() {
      return sitzungenStore
        .eintraegeVonGremium(this.gremium.id)
        .filter(({ eintrag }) => eintrag.typ === 'pendenz' && istZugewiesen(eintrag, this.person) && ((eintrag.pendenzStatus === 'erfuellt') === this.pendenzenErledigt || this.geaendert[eintrag.id]))
        .sort((a, b) => (b.sitzung.datum || '').localeCompare(a.sitzung.datum || ''))
    },
  },
  watch: {
    pendenzenErledigt() {
      this.geaendert = {}
    },
    aktivesGremiumId: {
      immediate: true,
      handler(id) {
        if (this.konto && id) localStorage.setItem(AKTIV_KEY, id)
        this.geaendert = {}
      },
    },
  },
  methods: {
    fristText,
    formatDatum,
    sitzungStatus,
    istLeitung,
    wechseln(gremiumId) {
      this.$router.push('/gremium/' + gremiumId)
    },
    // Konto über den persönlichen Link erstellen bzw. bestehendes Konto anmelden – der Link wird mit dem Konto verknüpft
    async kontoSenden() {
      this.kontoLaeuft = true
      this.kontoFehler = ''
      const gremiumId = this.gremium.id
      try {
        const daten = await api.anfrage(this.kontoModus === 'neu' ? 'registrieren' : 'anmelden', '', this.kontoForm)
        api.setToken(daten.token)
        sync.zugriff = null
        await laden()
        this.$router.push('/gremium/' + gremiumId)
      } catch (fehler) {
        this.kontoFehler = fehler.message
      }
      this.kontoLaeuft = false
    },
    vorprotokollVon(s) {
      return sitzungenStore.vorprotokollVonSitzung(s.id)
    },
    protokollVon(s) {
      return sitzungenStore.protokollVonSitzung(s.id)
    },
    // Löschen: wer die Sitzungen verwaltet, sonst eigene Sitzungen ohne Protokoll mit dem Recht «Sitzungen eintragen»
    darfLoeschen(s) {
      return this.verwaltet || (this.darfEintragen && s.erstelltVon === this.person.id && !this.protokollVon(s))
    },
    async sitzungLoeschen(s) {
      if (await bestaetigen(`Sitzung «${s.titel || 'Sitzung'}» ${s.datum ? 'vom ' + formatDatum(s.datum) + ' ' : ''}löschen?`, { gefahr: true })) sitzungenStore.loescheSitzung(s.id)
    },
    abgestimmt(s) {
      return s.terminfindung.stimmen.some((st) => st.personId === this.person.id)
    },
    anzahlZugewiesen(s) {
      const vp = this.vorprotokollVon(s)
      if (!vp) return 0
      return vp.traktanden.filter((t) => istIrgendwoBerechtigt(t, this.person)).length
    },
  },
}
