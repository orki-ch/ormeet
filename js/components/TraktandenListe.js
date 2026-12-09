import ThemenbereichSelect from './ThemenbereichSelect.js'
import { gleichzeitig } from '../stores/sync.js'
import PersonenInput from './PersonenInput.js'
import MenuDropdown from './MenuDropdown.js'
import Unterpunkte from './Unterpunkte.js'
import Anhaenge from './Anhaenge.js'
import PendenzFelder from './PendenzFelder.js'
import PendenzUebernommen from './PendenzUebernommen.js'
import { bearbeitenMixin } from '../utils/bearbeiten.js'
import { PUNKT_TYP, TRAKTANDUM_TYP, TYP_BADGE, formatDauer } from '../utils/labels.js'
import { dauerSumme, enthaeltGenehmigung, istEintragPunkt, istBerechtigt, kindTyp, notizPlatzhalter, neuesTraktandum, neuesUntertraktandum, personenText } from '../utils/traktanden.js'

// Traktandenliste mit Unterpunkten (bis drei Ebenen) im Karten-Layout des Protokolls, direkt im übergebenen Array bearbeitet.
// Bearbeitbare Karten / Unterpunkte tragen einen Rahmen in der Ormeet-Farbe; Klick öffnet die Bearbeitung im selben Layout:
// Titel und Notiz werden direkt im Element getippt, die Bedienelemente erscheinen nur am aktiven Element.
// nurPerson (persönlicher Freigabe-Link): bearbeitbar sind Traktanden, bei denen die Person verantwortlich oder
// als Bearbeiter eingetragen ist (direkt, über ihre Rolle oder eine Gruppe); Unterpunkte erben das von oben.
// Typ (Information / Antrag / Anträge / Pendenz) und geplante Dauer werden hier festgelegt; im Protokoll sind sie fix.
// Ein Punkt vom Typ Antrag ist selbst der Antrag (Titel und Notiz werden im Protokoll zum offenen Antrag, keine Unterpunkte);
// bei «Anträge» ist jeder Unterpunkt ein Antrag. Im Protokoll kommen keine Anträge mehr dazu.
export default {
  name: 'TraktandenListe',
  components: { Anhaenge, PendenzFelder, PendenzUebernommen, MenuDropdown, PersonenInput, ThemenbereichSelect, Unterpunkte },
  inject: { anhangGremiumId: { default: () => () => '' } },
  mixins: [bearbeitenMixin],
  props: {
    traktanden: { type: Array, required: true },
    themenbereiche: { type: Array, required: true },
    personen: { type: Array, required: true },
    bearbeiterAuswahl: { type: Array, required: true }, // Personen + Rollen + Gruppen
    nurPerson: { type: Object, default: null }, // Mitglied / Gast hinter einem persönlichen Link
    nurLesen: { type: Boolean, default: false },
    // Einzelrechte: ohneHinzufuegen blendet «Neues Traktandum» aus; darfPunkt(t) ersetzt die Prüfung pro Traktandum;
    // neuVon markiert neue Traktanden als selbst hinzugefügt (bleiben dann bearbeitbar)
    ohneHinzufuegen: { type: Boolean, default: false },
    darfPunkt: { type: Function, default: null },
    darfUnterpunkt: { type: Function, default: null }, // Regeln (individuelle Rechte): Unterpunkt einzeln bearbeitbar
    ohneLoeschen: { type: Boolean, default: false }, // Einzelrecht «Traktanden ändern und verschieben»: Haupttraktanden nicht löschen
    neuVon: { type: String, default: '' },
    platzieren: { type: Boolean, default: false }, /* Platzier-Modus: Stellen zum Einfügen anzeigen */
  },
  emits: ['platziere'],
  template: `
    <div class="stack">
      <!-- Klick öffnet die Bearbeitung (Capture-Phase, damit «Fertig» im Innern die Karte nicht gleich wieder öffnet) -->
      <template v-for="(t, i) in traktanden" :key="t.id">
      <button v-if="platzieren" type="button" class="platz" @click="$emit('platziere', traktanden, i)">Hier platzieren</button>
      <section :id="t.id" class="card" :class="{ editierbar: hauptEditierbar(t) && aktiv !== t.id, editing: aktiv === t.id }" @click.capture="hauptEditierbar(t) && aktiv !== t.id && (aktiv = t.id)">
        <p v-if="gleichzeitig[t.id]" class="gleichzeitig-info">Gleichzeitig gespeichert – deine Änderung gilt.</p>
        <div class="traktandum-kopf">
          <span class="nr">{{ t._nr || i + 1 }}.</span>
          <!-- Bearbeitung: Titel direkt im Element, Bedienelemente daneben -->
          <template v-if="aktiv === t.id">
            <input v-model.trim="t.titel" class="nahtlos h2 grow" placeholder="Traktandum" />
            <span class="werkzeuge">
              <!-- Schlanke Pillen: Themenbereich (direkt als Auswahl), Personen (Verantwortlich, Rechte), Einstellungen (Typ, Dauer) -->
              <ThemenbereichSelect v-model="t.themenbereichId" :themenbereiche="themenbereiche" class="btn-pille" />
              <MenuDropdown :text="'Personen: ' + (personenText(t.verantwortliche) || '–')" panel>
                <label class="stack-xs"><span class="label">Verantwortlich</span><PersonenInput v-model="t.verantwortliche" :personen="bearbeiterAuswahl" placeholder="Personen, Rollen oder Gruppen" :nur-eigene="nurPerson?.id" /></label>
                <label v-if="!nurPerson" class="stack-xs"><span class="label">Dürfen zusätzlich bearbeiten</span><PersonenInput v-model="t.bearbeiter" :personen="bearbeiterAuswahl" placeholder="Personen, Rollen oder Gruppen" nur-liste /></label>
              </MenuDropdown>
              <MenuDropdown :text="'Einstellungen: ' + ([PUNKT_TYP[t.typ], formatDauer(t.dauer)].filter(Boolean).join(' · ') || '–')" panel>
                <label class="stack-xs"><span class="label">Typ der Einträge</span>
                  <select v-model="t.typ" class="input" title="Gilt im Protokoll für alles unter diesem Traktandum – «Antrag»: Titel und Notiz werden dort zum offenen Antrag; «Anträge»: jeder Unterpunkt ist ein Antrag">
                    <option v-for="(label, wert) in TRAKTANDUM_TYP" :key="wert" :value="wert" :disabled="(['antrag', 'pendenz'].includes(wert) && t.untertraktanden.length > 0) || (['antraege', 'pendenzen'].includes(wert) && enthaeltGenehmigung(t))">{{ label }}</option>
                  </select>
                </label>
                <label class="stack-xs"><span class="label">Geplante Dauer</span><span class="dauer"><input v-model.number="t.dauer" type="number" min="0" step="5" class="input" placeholder="–" @change="dauerBereinigen(t)" /> Min.</span></label>
              </MenuDropdown>
              <MenuDropdown v-if="!nurPerson" icon="⋮">
                <button class="menu-item" :disabled="i === 0" @click="verschieben(traktanden, i, -1)">↑ Nach oben</button>
                <button class="menu-item" :disabled="i === traktanden.length - 1" @click="verschieben(traktanden, i, 1)">↓ Nach unten</button>
                <button v-if="!ohneLoeschen" class="menu-item menu-item-danger" @click="traktanden.splice(i, 1); nummerieren(); aktiv = null">Traktandum löschen</button>
              </MenuDropdown>
            </span>
          </template>
          <template v-else>
            <h2 :class="{ leer: !t.titel }">{{ t.titel || 'Ohne Titel' }}</h2>
            <span v-if="t.istAutomatischUebernommen" class="badge gelb">{{ t.antragId ? 'Vertagter Antrag' : 'Pendenz' }}</span>
            <span v-if="t.typ" class="badge" :class="TYP_BADGE[t.typ]">{{ PUNKT_TYP[t.typ] }}</span>
            <span v-if="t.verantwortliche.length" class="muted small">{{ personenText(t.verantwortliche) }}</span>
            <span v-if="themenbereich(t.themenbereichId)" class="badge" :style="themenbereichStil(t.themenbereichId)">{{ themenbereich(t.themenbereichId).name }}</span>
            <span v-if="t.dauer" class="leise small nowrap" title="Geplante Dauer">{{ formatDauer(t.dauer) }}</span>
          </template>
        </div>
        <div v-if="aktiv === t.id" class="eingerueckt"><textarea v-model.trim="t.notiz" v-wachsen class="nahtlos notiz" rows="1" :placeholder="notizPlatzhalter(t)"></textarea></div>
        <p v-else-if="t.notiz" class="notiz pre eingerueckt">{{ t.notiz }}</p>
        <PendenzUebernommen v-if="t.pendenzId" :punkt="t" :auswahl="bearbeiterAuswahl" :darf="aktiv === t.id" class="eingerueckt" />
        <PendenzFelder v-else-if="t.typ === 'pendenz'" :daten="t" :auswahl="bearbeiterAuswahl" :darf="aktiv === t.id" class="eingerueckt" />
        <Anhaenge v-if="anhangGremiumId() && t.anhaenge" :liste="t.anhaenge" :gremium-id="anhangGremiumId()" :darf="aktiv === t.id" class="eingerueckt" />
        <div v-if="t.untertraktanden.length" class="eingerueckt">
          <Unterpunkte :liste="t.untertraktanden" :nummer="t._nr || String(i + 1)" :eltern-typ="kindTyp(t.typ)" :geerbt="hauptEditierbar(t)" :pruefen="pruefen" :aktiv-id="aktiv" klasse="editierbar" :bearbeiten="aktiv === t.id" :personen="personen" :bearbeiter-auswahl="bearbeiterAuswahl" :nur-person="nurPerson" :themenbereiche="themenbereiche" :themenbereich-oben="t.themenbereichId" :platzieren="platzieren" @platziere="(l, i) => $emit('platziere', l, i)" @klick="(u, darf) => subKlick(t, u, darf)" @fertig="aktiv = null" />
        </div>
        <div v-if="aktiv === t.id" class="eingerueckt row mt-2">
          <button v-if="!istEintragPunkt(t)" class="btn btn-ghost" @click="t.untertraktanden.push(neuesUntertraktandum(''))">+ Unterpunkt</button>
          <button class="btn ml-auto" @click="aktiv = null">Fertig</button>
        </div>
        <button v-if="platzieren && !t.untertraktanden.length && !t.genehmigungVon && !istEintragPunkt(t) && !istEintragPunkt(t, kindTyp(t.typ))" type="button" class="platz eingerueckt" @click="$emit('platziere', t.untertraktanden, 0)">Hier als Unterpunkt von {{ t._nr || i + 1 }}</button>
      </section>
      </template>
      <button v-if="platzieren" type="button" class="platz" @click="$emit('platziere', traktanden, traktanden.length)">Hier platzieren</button>

      <p v-if="gesamtDauer" class="muted small">Geplante Dauer insgesamt: {{ formatDauer(gesamtDauer) }}</p>

      <form v-if="!nurLesen && !ohneHinzufuegen" class="row" @submit.prevent="hinzufuegen">
        <input v-model.trim="neu" class="input grow" placeholder="Neues Traktandum …" required />
        <button class="btn">Hinzufügen</button>
      </form>
    </div>
  `,
  data() {
    return { neu: '', TRAKTANDUM_TYP, TYP_BADGE, PUNKT_TYP, gleichzeitig }
  },
  computed: {
    gesamtDauer() {
      return dauerSumme(this.traktanden)
    },
  },
  methods: {
    neuesUntertraktandum,
    enthaeltGenehmigung,
    personenText,
    formatDauer,
    istEintragPunkt,
    notizPlatzhalter,
    kindTyp,
    hauptEditierbar(t) {
      if (this.nurLesen || t.genehmigungVon) return false /* Genehmigungs-Punkt: nur verschiebbar */
      if (this.darfPunkt) return this.darfPunkt(t)
      return !this.nurPerson || istBerechtigt(t, this.nurPerson)
    },
    // Unterpunkt allein bearbeitbar (Person mit Rechten darauf), wenn das Element darüber gesperrt ist
    pruefen(u) {
      if (this.darfUnterpunkt) return !this.nurLesen && this.darfUnterpunkt(u)
      return !this.nurLesen && !!this.nurPerson && istBerechtigt(u, this.nurPerson)
    },
    subKlick(t, u, darf) {
      if (this.hauptEditierbar(t)) this.aktiv = t.id
      else if (darf) this.aktiv = u.id
    },
    themenbereich(id) {
      return this.themenbereiche.find((tb) => tb.id === id)
    },
    themenbereichStil(id) {
      const tb = this.themenbereich(id)
      return { backgroundColor: tb.farbe + '1f', color: tb.farbe }
    },
    // Leeres oder ungültiges Feld -> keine Dauer
    dauerBereinigen(t) {
      t.dauer = Number.isFinite(t.dauer) && t.dauer > 0 ? Math.round(t.dauer) : null
    },
    hinzufuegen() {
      const person = this.nurPerson
      const traktandum = neuesTraktandum({
        titel: this.neu,
        reihenfolge: this.traktanden.length + 1,
        verantwortliche: person ? [{ id: person.id, name: person.name }] : [],
      })
      if (this.neuVon) traktandum.hinzugefuegtVon = this.neuVon
      this.traktanden.push(traktandum)
      this.neu = ''
      this.aktiv = traktandum.id
    },
    verschieben(liste, i, richtung) {
      const j = i + richtung
      ;[liste[i], liste[j]] = [liste[j], liste[i]]
      this.nummerieren()
    },
    nummerieren() {
      this.traktanden.forEach((t, i) => (t.reihenfolge = i + 1))
    },
  },
}
