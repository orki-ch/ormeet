import { gremienStore } from '../stores/gremien.js'
import { bearbeitenMixin } from '../utils/bearbeiten.js'
import { istZugewiesen } from '../utils/traktanden.js'
import { ANTRAG_STATUS, EINTRAG_TYP_WAHL, PENDENZ_STATUS, TYP_BADGE, TYP_LABELS, formatDatum, stimmenText, zugewiesenText } from '../utils/labels.js'
import Anhaenge from './Anhaenge.js'
import ThemenbereichSelect from './ThemenbereichSelect.js'
import PersonenInput from './PersonenInput.js'
import FristFeld from './FristFeld.js'
import { fristText } from '../stores/sitzungen.js'
import MenuDropdown from './MenuDropdown.js'
import { gleichzeitig } from '../stores/sync.js'

// Einträge (Information / Antrag / Pendenz) eines Traktandums oder Unterpunkts.
// Klick öffnet die Bearbeitung im selben Layout; Typ-Badge und Farbe nur, wenn der Typ nicht von oben vorgegeben ist.
// Anträge werden im Vorprotokoll formuliert und beim Start des Protokolls übernommen: hier gibt es für sie nur noch
// Beschluss und Stimmen – kein Hinzufügen, kein Umformulieren, kein Löschen.
// Ausnahme Kurzsitzung (antraegeFrei): Anträge werden direkt hier erfasst, formuliert und entschieden.
export default {
  name: 'EintragListe',
  components: { Anhaenge, FristFeld, MenuDropdown, PersonenInput, ThemenbereichSelect },
  mixins: [bearbeitenMixin],
  inject: { aenderung: { default: null } }, // Protokoll nach Abschluss: Klick auf einen Eintrag beantragt eine Änderung
  props: {
    traktandumId: { type: String, required: true },
    themenbereichId: { type: String, default: '' }, // Vorgabe für neue Einträge
    eintraege: { type: Array, required: true }, // alle Einträge des Protokolls (wird direkt bearbeitet)
    gremium: { type: Object, required: true },
    personen: { type: Array, required: true },
    nurLesen: { type: Boolean, default: false },
    person: { type: Object, default: null }, // eigene Pendenzen (auch über die Rolle zugewiesen) bleiben im Status änderbar
    typ: { type: String, default: '' }, // vom Traktandum vorgegebener Typ: alle Einträge sind dann von diesem Typ (antrag: nur abstimmen)
    antraegeFrei: { type: Boolean, default: false }, // Kurzsitzung: Anträge entstehen direkt hier (kein Vorprotokoll)
    erlaubteTypen: { type: Array, default: null }, // Einzelrechte: nur Einträge dieser Typen bearbeiten / hinzufügen
    darfEintrag: { type: Function, default: null }, // Regeln (individuelle Rechte): darf dieser Eintrag bearbeitet werden
  },
  template: `
    <div>
      <!-- Vorschau und Bearbeitung im selben Layout: Titel und Inhalt werden direkt im Eintrag getippt -->
      <div v-for="e in eigene" :id="e.id" :key="e.id" class="eintrag" :class="[typ ? '' : 'typ-' + e.typ, { editing: aktiv === e.id, klickbar: aktiv !== e.id && bearbeitbar(e) }]" @click.capture="aktiv !== e.id && bearbeitbar(e) && oeffnen(e)" @click="nurLesen && aenderung?.aktiv() && aenderung.oeffnen(e.id, e.titel || TYP_LABELS[e.typ], $event)">
        <p v-if="gleichzeitig[e.id]" class="gleichzeitig-info">Gleichzeitig gespeichert – deine Änderung gilt.</p>
        <div class="eintrag-zeile">
          <template v-if="aktiv === e.id && istFest(e)">
            <span v-if="!typ" class="badge" :class="TYP_BADGE[e.typ]">{{ TYP_LABELS[e.typ] }}</span>
            <span class="titel grow">{{ e.titel }}</span>
            <span v-if="aenderung?.anzahl(e.id)" class="aenderung-marke" title="Offene Änderungsanträge zu diesem Eintrag">✎ {{ aenderung.anzahl(e.id) }}</span>
          </template>
          <template v-else-if="aktiv === e.id">
            <select v-if="!typ" v-model="e.typ" class="btn-pille" title="Typ" @change="typGeaendert(e)">
              <option v-for="(label, wert) in typWahl" :key="wert" :value="wert">{{ label }}</option>
            </select>
            <input v-model.trim="e.titel" class="nahtlos titel grow" placeholder="Titel" />
            <span v-if="aenderung?.anzahl(e.id)" class="aenderung-marke" title="Offene Änderungsanträge zu diesem Eintrag">✎ {{ aenderung.anzahl(e.id) }}</span>
            <span class="werkzeuge">
              <MenuDropdown v-if="e.typ !== 'pendenz'" :text="'Zuständig: ' + (zugewiesenText(e) || '–')" panel>
                <label class="stack-xs"><span class="label">Zuständig</span><PersonenInput v-model="e.zustaendig" :personen="zuweisAuswahl" placeholder="Personen, Rollen oder Gruppen" /></label>
              </MenuDropdown>
              <ThemenbereichSelect v-model="e.themenbereichId" :themenbereiche="gremium.themenbereiche" class="btn-pille" />
              <MenuDropdown>
                <button v-if="gremium.themenbereiche?.length" class="menu-item" @click="neuerThemenbereichOffen = !neuerThemenbereichOffen">Neuen Themenbereich anlegen</button>
                <button class="menu-item menu-item-danger" @click="eintraege.splice(eintraege.indexOf(e), 1); aktiv = null">Eintrag löschen</button>
              </MenuDropdown>
            </span>
          </template>
          <template v-else>
            <span v-if="!typ || e.typ !== typ" class="badge" :class="TYP_BADGE[e.typ]">{{ TYP_LABELS[e.typ] }}</span>
            <span class="titel" :class="{ leer: !e.titel }">{{ e.titel || 'Ohne Titel' }}</span>
            <span class="leise">{{ meta(e) }}</span>
            <span v-if="aenderung?.anzahl(e.id)" class="aenderung-marke" title="Offene Änderungsanträge zu diesem Eintrag">✎ {{ aenderung.anzahl(e.id) }}</span>
            <select v-if="nurLesen && eigenePendenz(e)" v-model="e.pendenzStatus" class="input klein w-sm" title="Status deiner Pendenz" @click.stop>
              <option v-for="(label, wert) in PENDENZ_STATUS" :key="wert" :value="wert">{{ label }}</option>
            </select>
          </template>
        </div>
        <form v-if="aktiv === e.id && neuerThemenbereichOffen" class="row mt-1" @submit.prevent="themenbereichErstellen(e)">
          <input v-model="neuerThemenbereich.farbe" type="color" class="farbe" />
          <input v-model.trim="neuerThemenbereich.name" class="input grow" placeholder="Name des neuen Themenbereichs" required />
          <button class="btn btn-primary">Anlegen</button>
        </form>
        <textarea v-if="aktiv === e.id && !istFest(e)" v-model.trim="e.inhalt" v-wachsen class="nahtlos notiz" rows="1" :placeholder="e.typ === 'antrag' ? 'Antragstext …' : 'Inhalt / Beschreibung …'"></textarea>
        <p v-else-if="e.inhalt" class="notiz pre">{{ e.inhalt }}</p>
        <!-- Antrag: Antragstext bleibt wie im Vorprotokoll, Beratung und Beschluss lassen sich hier notieren -->
        <textarea v-if="aktiv === e.id && e.typ === 'antrag'" v-model.trim="e.notiz" v-wachsen class="nahtlos notiz" rows="1" placeholder="Notiz zu Beratung und Beschluss …"></textarea>
        <p v-else-if="e.typ === 'antrag' && e.notiz" class="notiz pre"><span class="leise">Notiz:</span> {{ e.notiz }}</p>
        <Anhaenge v-if="e.anhaenge" :liste="e.anhaenge" :gremium-id="gremium.id" :darf="aktiv === e.id" />
        <div v-if="aktiv === e.id" class="row mt-1">
          <template v-if="e.typ === 'antrag'">
            <select v-model="e.antragStatus" class="btn-pille" title="Beschluss – Vertagt: kommt als neuer Antrag ins nächste Vorprotokoll">
              <option v-for="(label, wert) in ANTRAG_STATUS" :key="wert" :value="wert">{{ label }}</option>
            </select>
            <span v-if="mitStimmen(e)" class="stimmen">
              <span class="dauer" title="Ja-Stimmen"><input v-model.number="e.stimmen.ja" type="number" min="0" class="input" placeholder="–" /> Ja</span>
              <span class="dauer" title="Nein-Stimmen"><input v-model.number="e.stimmen.nein" type="number" min="0" class="input" placeholder="–" /> Nein</span>
              <span class="dauer" title="Enthaltungen"><input v-model.number="e.stimmen.enthaltung" type="number" min="0" class="input" placeholder="–" /> Enth.</span>
            </span>
          </template>
          <template v-if="e.typ === 'pendenz'">
            <select v-model="e.pendenzStatus" class="btn-pille" title="Status">
              <option v-for="(label, wert) in PENDENZ_STATUS" :key="wert" :value="wert">{{ label }}</option>
            </select>
            <PersonenInput v-model="e.zugewiesen" :personen="zuweisAuswahl" class="w-lg klein" placeholder="Zugewiesen an – Personen, Rollen oder Gruppen" />
            <FristFeld v-model="e.faelligBis" />
          </template>
          <button class="btn ml-auto" @click="schliessen">Fertig</button>
        </div>
      </div>

      <button v-if="!nurLesen && !ohneHinzufuegen && neuerTyp" class="btn btn-ghost" @click="hinzufuegen">+ {{ typ || (erlaubteTypen && Object.keys(typWahl).length === 1) ? TYP_LABELS[neuerTyp] : 'Eintrag' }}</button>
    </div>
  `,
  data() {
    return {
      gleichzeitig,
      neuerThemenbereichOffen: false,
      neuerThemenbereich: { name: '', farbe: '#b4c410' },
      TYP_LABELS,
      TYP_BADGE,
      zugewiesenText,
      ANTRAG_STATUS,
      PENDENZ_STATUS,
    }
  },
  computed: {
    eigene() {
      return this.eintraege.filter((e) => e.traktandumId === this.traktandumId)
    },
    typWahl() {
      const wahl = this.antraegeFrei ? TYP_LABELS : EINTRAG_TYP_WAHL
      return this.erlaubteTypen ? Object.fromEntries(Object.entries(wahl).filter(([typ]) => this.erlaubteTypen.includes(typ))) : wahl
    },
    // Antrag bzw. Pendenz aus dem Vorprotokoll: es gibt genau diesen Eintrag (ältere Pendenz-Punkte ohne ihn nehmen weiter neue auf)
    zuweisAuswahl() {
      return gremienStore.zuweisAuswahl(this.gremium.id, this.personen)
    },
    ohneHinzufuegen() {
      return ['antrag', 'antraege'].includes(this.typ) || (this.typ === 'pendenz' && this.eigene.some((e) => e.ausVorprotokoll))
    },
    // Typ eines neuen Eintrags: vorgegebener Typ oder der erste erlaubte (null: nichts hinzufügen)
    neuerTyp() {
      if (this.typ) return !this.erlaubteTypen || this.erlaubteTypen.includes(this.typ) ? this.typ : null
      return Object.keys(this.typWahl).find((typ) => typ !== 'antrag' || this.antraegeFrei) || null
    },
  },
  methods: {
    // Titel und Inhalt stammen aus dem Vorprotokoll und bleiben hier unverändert (ausser in der Kurzsitzung)
    istFest(e) {
      return !this.antraegeFrei && (e.typ === 'antrag' || !!e.ausVorprotokoll)
    },
    bearbeitbar(e) {
      if (this.darfEintrag) return this.darfEintrag(e) || (!this.nurLesen && !this.erlaubteTypen)
      return !this.nurLesen && (!this.erlaubteTypen || this.erlaubteTypen.includes(e.typ))
    },
    eigenePendenz(e) {
      return e.typ === 'pendenz' && istZugewiesen(e, this.person)
    },
    // Stimmen gibt es nur bei einem Entscheid
    mitStimmen(e) {
      return e.antragStatus === 'angenommen' || e.antragStatus === 'abgelehnt'
    },
    meta(e) {
      if (e.typ === 'antrag') return [ANTRAG_STATUS[e.antragStatus], stimmenText(e), zugewiesenText(e)].filter(Boolean).join(' · ')
      if (e.typ === 'pendenz') {
        return [PENDENZ_STATUS[e.pendenzStatus], zugewiesenText(e), fristText(e)].filter(Boolean).join(' · ')
      }
      return zugewiesenText(e)
    },
    // Vorgegebener Typ gilt auch für ältere Einträge, sobald sie bearbeitet werden – ausser für Anträge
    // (ein vertagter Antrag kann unter einem Punkt mit anderem Typ stehen und bleibt ein Antrag)
    oeffnen(e) {
      if (this.typ && e.typ !== this.typ && e.typ !== 'antrag') {
        e.typ = this.typ
        this.typGeaendert(e)
      }
      e.zustaendig ??= []
      this.aktiv = e.id
      this.$nextTick(() => document.getElementById(e.id)?.querySelector('.nahtlos')?.focus())
    },
    // Fertig / Escape: leere Einträge verschwinden wieder
    schliessen() {
      const e = this.eintraege.find((x) => x.id === this.aktiv)
      if (e && !e.titel && !e.inhalt) this.eintraege.splice(this.eintraege.indexOf(e), 1)
      this.aktiv = null
      this.neuerThemenbereichOffen = false
    },
    escape(event) {
      if (event.key === 'Escape' && this.aktiv) this.schliessen()
    },
    // Neuer Eintrag entsteht direkt im Bearbeitungsmodus
    hinzufuegen() {
      const eintrag = { id: crypto.randomUUID(), traktandumId: this.traktandumId, themenbereichId: this.themenbereichId, typ: this.neuerTyp, titel: '', inhalt: '', anhaenge: [], zustaendig: [] }
      this.typGeaendert(eintrag)
      this.eintraege.push(eintrag)
      this.oeffnen(eintrag)
    },
    // Statusfelder passend zum Typ sicherstellen
    typGeaendert(eintrag) {
      eintrag.zustaendig ??= []
      if (eintrag.typ === 'antrag') {
        eintrag.antragStatus ||= 'offen'
        eintrag.stimmen ||= { ja: null, nein: null, enthaltung: null }
        eintrag.vorherigerAntragId ??= null
        eintrag.notiz ??= ''
      }
      if (eintrag.typ === 'pendenz' && !eintrag.pendenzStatus) {
        Object.assign(eintrag, { pendenzStatus: 'offen', zugewiesen: [], faelligBis: '' })
      }
    },
    themenbereichErstellen(eintrag) {
      const tb = gremienStore.fuegeThemenbereichHinzu(this.gremium.id, this.neuerThemenbereich.name, this.neuerThemenbereich.farbe)
      eintrag.themenbereichId = tb.id
      this.neuerThemenbereich.name = ''
      this.neuerThemenbereichOffen = false
    },
  },
}
