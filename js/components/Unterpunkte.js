import MenuDropdown from './MenuDropdown.js'
import { gleichzeitig } from '../stores/sync.js'
import PersonenInput from './PersonenInput.js'
import Anhaenge from './Anhaenge.js'
import PendenzFelder from './PendenzFelder.js'
import PendenzUebernommen from './PendenzUebernommen.js'
import { PUNKT_TYP, TRAKTANDUM_TYP, TYP_BADGE } from '../utils/labels.js'
import { MAX_TIEFE, enthaeltGenehmigung, istEintragPunkt, kindTyp, notizPlatzhalter, neuesUntertraktandum, personenText } from '../utils/traktanden.js'

// Unterpunkte eines Traktandums als Baum über alle Ebenen (1.1, 1.1.1). Anzeige und Bearbeitung im selben Layout:
// im Bearbeitungsmodus (bearbeiten = ganzer Baum, aktivId = ein einzelner Unterpunkt) werden Titel und Notiz
// direkt im Element getippt; Person, Typ und Rechte liegen in einem Pillen-Menü, Verschieben / Löschen im ⋯-Menü,
// «+ Unterpunkt zu 2.1» als Knopf unter dem Unterpunkt.
// pruefen(u): darf die Person diesen Unterpunkt selbst bearbeiten; geerbt: das Element darüber ist schon bearbeitbar.
// Selbst bearbeitbare Unterpunkte unter einem gesperrten Element erhalten die Rahmen-Klasse `klasse`.
// Slot default { u, nr, typ, darf }: Inhalte unter dem Unterpunkt (Einträge im Protokoll).
// imProtokoll: die Notiz eines Antrag-Punkts entfällt dort – sie ist beim Start zum Antrag geworden.
// Ein Antrag-Punkt (eigener Typ oder Unterpunkt einer Antragsliste) bekommt keine Unterpunkte.
export default {
  name: 'Unterpunkte',
  components: { Anhaenge, PendenzFelder, PendenzUebernommen, MenuDropdown, PersonenInput },
  props: {
    liste: { type: Array, required: true },
    nummer: { type: String, required: true }, // Nummer des Elements darüber, z. B. «2» oder «2.1»
    tiefe: { type: Number, default: 2 }, // Ebene der Einträge in `liste` (Traktandum = 1)
    elternTyp: { type: String, default: '' }, // von oben vorgegebener Typ der Einträge in `liste` (siehe kindTyp)
    geerbt: { type: Boolean, default: false },
    pruefen: { type: Function, default: null },
    aktivId: { type: String, default: null },
    klasse: { type: String, default: 'bearbeitbar' },
    bearbeiten: { type: Boolean, default: false },
    personen: { type: Array, default: () => [] },
    bearbeiterAuswahl: { type: Array, default: () => [] },
    nurPerson: { type: Object, default: null },
    imProtokoll: { type: Boolean, default: false },
    themenbereiche: { type: Array, default: () => [] },
    platzieren: { type: Boolean, default: false }, /* Platzier-Modus: Stellen zum Einfügen anzeigen */
    themenbereichOben: { type: String, default: '' }, // wirksamer Themenbereich des Elements darüber («wie darüber»)
  },
  emits: ['klick', 'fertig', 'platziere'],
  inject: { aenderung: { default: null }, anhangGremiumId: { default: () => () => '' } }, // Protokoll nach Abschluss: Klick auf den Kopf beantragt eine Änderung
  template: `
    <template v-for="(u, j) in liste" :key="u.id">
    <button v-if="platzieren && !istEintragPunkt({}, elternTyp)" type="button" class="platz" @click.stop="$emit('platziere', liste, j)">Hier platzieren</button>
    <div :id="u.id" class="sub" :class="[typKlasse(u), { [klasse]: !geerbt && darf(u) && !imEdit(u), editing: einzeln(u) }]" @click.stop="!imEdit(u) && !imProtokoll && $emit('klick', u, darf(u))">
      <p v-if="gleichzeitig[u.id]" class="gleichzeitig-info">Gleichzeitig gespeichert – deine Änderung gilt.</p>
      <div class="sub-kopf" @click="kopfKlick(u, j, $event)">
        <span class="nr">{{ nr(j) }}</span>
        <template v-if="imEdit(u)">
          <input v-model.trim="u.titel" class="nahtlos h3 grow" placeholder="Unterpunkt" />
          <span v-if="aenderung?.anzahl(u.id)" class="aenderung-marke" title="Offene Änderungsanträge zu diesem Punkt">✎ {{ aenderung.anzahl(u.id) }}</span>
          <span class="werkzeuge">
            <MenuDropdown :text="'Personen: ' + (personenText(u.verantwortliche) || 'wie darüber')" panel>
              <label class="stack-xs"><span class="label">Verantwortlich</span><PersonenInput v-model="u.verantwortliche" :personen="bearbeiterAuswahl" placeholder="Personen, Rollen oder Gruppen – sonst wie darüber" :nur-eigene="nurPerson?.id" /></label>
              <label v-if="!nurPerson && !imProtokoll" class="stack-xs"><span class="label">Dürfen zusätzlich bearbeiten</span><PersonenInput v-model="u.bearbeiter" :personen="bearbeiterAuswahl" placeholder="Personen, Rollen oder Gruppen" nur-liste /></label>
            </MenuDropdown>
            <select v-if="themenbereiche.length" v-model="u.themenbereichId" class="btn-pille" title="Themenbereich dieses Unterpunkts – ohne Auswahl wie darüber">
              <option value="">Themenbereich: wie darüber{{ tbName(themenbereichOben) ? ' (' + tbName(themenbereichOben) + ')' : '' }}</option>
              <option v-for="tb in themenbereiche" :key="tb.id" :value="tb.id">{{ tb.name }}</option>
            </select>
            <!-- Nur ein Feld: direkt als Auswahl im Pillen-Look -->
            <select v-if="!elternTyp && !imProtokoll" v-model="u.typ" class="btn-pille" title="Typ der Einträge – gilt im Protokoll für alles unter diesem Unterpunkt">
              <option v-for="(label, wert) in TRAKTANDUM_TYP" :key="wert" :value="wert" :disabled="(['antrag', 'pendenz'].includes(wert) && u.untertraktanden.length > 0) || (['antraege', 'pendenzen'].includes(wert) && enthaeltGenehmigung(u))">{{ label }}</option>
            </select>
            <MenuDropdown v-if="!imProtokoll">
              <button v-if="!einzeln(u)" class="menu-item" :disabled="j === 0" @click="verschieben(j, -1)">↑ Nach oben</button>
              <button v-if="!einzeln(u)" class="menu-item" :disabled="j === liste.length - 1" @click="verschieben(j, 1)">↓ Nach unten</button>
              <button v-if="!einzeln(u)" class="menu-item menu-item-danger" @click="liste.splice(j, 1)">Unterpunkt löschen</button>
            </MenuDropdown>
          </span>
        </template>
        <template v-else>
          <h3>{{ u.titel }}</h3>
          <span v-if="u.istAutomatischUebernommen" class="badge gelb">{{ u.antragId ? 'Vertagter Antrag' : 'Pendenz' }}</span>
          <span v-if="!elternTyp && u.typ" class="badge" :class="TYP_BADGE[u.typ]">{{ PUNKT_TYP[u.typ] }}</span>
          <span v-if="eigenerTb(u)" class="badge" :style="tbStil(u.themenbereichId)">{{ tbName(u.themenbereichId) }}</span>
          <span v-if="aenderung?.anzahl(u.id)" class="aenderung-marke" title="Offene Änderungsanträge zu diesem Punkt">✎ {{ aenderung.anzahl(u.id) }}</span>
          <span v-if="u.verantwortliche.length" class="ml-auto leise small">{{ personenText(u.verantwortliche) }}</span>
        </template>
      </div>
      <textarea v-if="imEdit(u) && !(imProtokoll && istEintragPunkt(u, elternTyp))" v-model.trim="u.notiz" v-wachsen class="nahtlos notiz" rows="1" :placeholder="notizPlatzhalter(u, elternTyp)"></textarea>
      <p v-else-if="u.notiz && !(imProtokoll && istEintragPunkt(u, elternTyp))" class="notiz pre">{{ u.notiz }}</p>
      <PendenzUebernommen v-if="!imProtokoll && u.pendenzId" :punkt="u" :auswahl="bearbeiterAuswahl" :darf="imEdit(u)" />
      <PendenzFelder v-else-if="!imProtokoll && (elternTyp || u.typ) === 'pendenz'" :daten="u" :auswahl="bearbeiterAuswahl" :darf="imEdit(u)" />
      <Anhaenge v-if="anhangGremiumId() && u.anhaenge" :liste="u.anhaenge" :gremium-id="anhangGremiumId()" :darf="imEdit(u)" />
      <slot :u="u" :nr="nr(j)" :typ="elternTyp || u.typ" :darf="darf(u)" :tb="wirksam(u)"></slot>
      <Unterpunkte v-if="u.untertraktanden?.length" :liste="u.untertraktanden" :nummer="nr(j)" :tiefe="tiefe + 1" :eltern-typ="kindTyp(elternTyp || u.typ)" :geerbt="darf(u)" :pruefen="pruefen" :aktiv-id="aktivId" :klasse="klasse" :bearbeiten="imEdit(u) && !imProtokoll" :personen="personen" :bearbeiter-auswahl="bearbeiterAuswahl" :nur-person="nurPerson" :im-protokoll="imProtokoll" :themenbereiche="themenbereiche" :themenbereich-oben="wirksam(u)" :platzieren="platzieren" @platziere="(l, i) => $emit('platziere', l, i)" @klick="(k, d) => $emit('klick', k, d)" @fertig="$emit('fertig')">
        <template v-for="(_, name) in $slots" #[name]="scope"><slot :name="name" v-bind="scope"></slot></template>
      </Unterpunkte>
      <!-- Weiterer Unterpunkt (1.1.1) direkt als Knopf, wie «+ Unterpunkt» beim Traktandum -->
      <div v-if="imEdit(u) && (tiefe < MAX_TIEFE && !istEintragPunkt(u, elternTyp) || einzeln(u))" class="row mt-1">
        <button v-if="tiefe < MAX_TIEFE && !istEintragPunkt(u, elternTyp) && !imProtokoll" class="btn btn-ghost" @click.stop="u.untertraktanden.push(neuesUntertraktandum(''))">+ Unterpunkt zu {{ nr(j) }}</button>
        <button v-if="einzeln(u)" class="btn ml-auto" @click.stop="$emit('fertig')">Fertig</button>
      </div>
      <button v-if="platzieren && !u.untertraktanden?.length && !u.genehmigungVon && tiefe < MAX_TIEFE && !istEintragPunkt(u, elternTyp) && !istEintragPunkt({}, kindTyp(elternTyp || u.typ))" type="button" class="platz" @click.stop="$emit('platziere', u.untertraktanden, 0)">Hier als Unterpunkt von {{ nr(j) }}</button>
    </div>
    </template>
    <button v-if="platzieren && !istEintragPunkt({}, elternTyp)" type="button" class="platz" @click.stop="$emit('platziere', liste, liste.length)">Hier platzieren</button>
  `,
  data() {
    return { TRAKTANDUM_TYP, TYP_BADGE, PUNKT_TYP, MAX_TIEFE, gleichzeitig }
  },
  methods: {
    // Themenbereich: eigener oder wie darüber; das Badge nur, wenn er von dem darüber abweicht
    wirksam(u) {
      return u.themenbereichId || this.themenbereichOben
    },
    eigenerTb(u) {
      return !!u.themenbereichId && u.themenbereichId !== this.themenbereichOben && !!this.tbName(u.themenbereichId)
    },
    tbName(id) {
      return this.themenbereiche.find((tb) => tb.id === id)?.name || ''
    },
    tbStil(id) {
      const tb = this.themenbereiche.find((t) => t.id === id)
      return tb ? { backgroundColor: tb.farbe + '1f', color: tb.farbe } : {}
    },
    personenText,
    enthaeltGenehmigung,
    neuesUntertraktandum,
    istEintragPunkt,
    notizPlatzhalter,
    kindTyp,
    // Ausgeblendete Punkte (individuelle Rechte): der Server liefert die Originalnummer in _nr
    nr(j) {
      return this.liste[j]?._nr || `${this.nummer}.${j + 1}`
    },
    darf(u) {
      if (u.genehmigungVon) return false
      return this.geerbt || (this.pruefen ? this.pruefen(u) : false)
    },
    /* Klick auf den Kopf: im Protokoll bearbeiten (Kopf des Unterpunkts), sonst – nach Abschluss – Änderungsantrag */
    kopfKlick(u, j, ereignis) {
      if (this.imEdit(u)) return
      if (this.imProtokoll) this.$emit('klick', u, this.darf(u))
      if (!this.darf(u) && this.aenderung?.aktiv()) this.aenderung.oeffnen(u.id, this.nr(j) + ' ' + u.titel, ereignis)
    },
    imEdit(u) {
      return !u.genehmigungVon && (this.bearbeiten || this.aktivId === u.id)
    },
    // Einzeln bearbeiteter Unterpunkt (Person mit Rechten nur darauf): kein Verschieben, kein Löschen, eigener «Fertig»
    einzeln(u) {
      return !this.bearbeiten && this.aktivId === u.id
    },
    typKlasse(u) {
      const typ = this.elternTyp || u.typ
      return typ ? 'typ-' + typ : ''
    },
    verschieben(j, richtung) {
      const k = j + richtung
      ;[this.liste[j], this.liste[k]] = [this.liste[k], this.liste[j]]
    },
  },
}
