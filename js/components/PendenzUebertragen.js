import PersonenInput from './PersonenInput.js'
import FristFeld from './FristFeld.js'
import { PENDENZ_STATUS, formatDatum } from '../utils/labels.js'

// Übertragene Pendenz aus einer früheren Sitzung im Protokoll: Status, Person und Frist werden direkt am Original
// nachgeführt – der Block steht beim Traktandum oder Unterpunkt, der die Pendenz übernommen hat (pendenzId).
export default {
  name: 'PendenzUebertragen',
  components: { FristFeld, PersonenInput },
  props: {
    eintrag: { type: Object, required: true }, // Original-Eintrag (wird direkt bearbeitet)
    sitzung: { type: Object, required: true }, // Herkunfts-Sitzung
    personen: { type: Array, required: true },
    darf: { type: Boolean, default: false },
  },
  template: `
    <div class="pendenz-uebertragen stack-sm">
      <p>
        <span class="badge gelb" style="margin-right: 0.25rem">Übertragene Pendenz</span>
        <strong>{{ eintrag.titel }}</strong>
        <span class="muted">(aus Sitzung vom {{ formatDatum(sitzung.datum) }})</span>
      </p>
      <p v-if="eintrag.inhalt" class="muted">{{ eintrag.inhalt }}</p>
      <div class="row">
        <select v-model="eintrag.pendenzStatus" class="btn-pille" title="Status" :disabled="!darf">
          <option v-for="(label, wert) in PENDENZ_STATUS" :key="wert" :value="wert">{{ label }}</option>
        </select>
        <PersonenInput v-model="eintrag.zugewiesen" :personen="personen" class="w-lg klein" placeholder="Zugewiesen an – Personen, Rollen oder Gruppen" :disabled="!darf" />
        <FristFeld v-model="eintrag.faelligBis" :disabled="!darf" />
      </div>
    </div>
  `,
  data() {
    return { PENDENZ_STATUS }
  },
  methods: { formatDatum },
}
