import FristFeld from './FristFeld.js'
import PersonenInput from './PersonenInput.js'
import { PENDENZ_STATUS, zugewiesenText } from '../utils/labels.js'
import { fristText } from '../stores/sitzungen.js'

// Status, Zuweisung (Personen, Rollen oder Gruppen) und Frist einer Pendenz im Vorprotokoll – am Punkt vom Typ Pendenz
// bzw. an der übernommenen Pendenz (daten = Punkt oder Original-Eintrag, wird direkt bearbeitet). Ohne darf: eine Textzeile.
export default {
  name: 'PendenzFelder',
  components: { FristFeld, PersonenInput },
  props: {
    daten: { type: Object, required: true },
    auswahl: { type: Array, default: () => [] }, // Personen, Rollen und Gruppen
    sitzung: { type: Object, default: null }, // für «bis zur nächsten Sitzung»
    darf: { type: Boolean, default: false },
  },
  template: `
    <div v-if="darf" class="row mt-1" @click.stop>
      <select v-model="daten.pendenzStatus" class="btn-pille" title="Status">
        <option v-for="(label, wert) in PENDENZ_STATUS" :key="wert" :value="wert">{{ label }}</option>
      </select>
      <PersonenInput v-model="daten.zugewiesen" :personen="auswahl" class="w-lg klein" placeholder="Zugewiesen an – Personen, Rollen oder Gruppen" />
      <FristFeld v-model="daten.faelligBis" />
    </div>
    <p v-else-if="text" class="notiz">{{ text }}</p>
  `,
  data() {
    return { PENDENZ_STATUS }
  },
  computed: {
    text() {
      return [PENDENZ_STATUS[this.daten.pendenzStatus], zugewiesenText(this.daten), fristText(this.daten, this.sitzung)].filter(Boolean).join(' · ')
    },
  },
}
