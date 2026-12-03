import FristFeld from './FristFeld.js'
import { fristText, sitzungenStore } from '../stores/sitzungen.js'

// Übernommene Pendenz im Vorprotokoll: Beschreibung und Frist stammen live vom Original (aus dem früheren Protokoll).
// Die Frist lässt sich hier terminieren, solange der Punkt bearbeitet wird (darf) – wie später im Protokoll.
export default {
  name: 'PendenzUebernommen',
  components: { FristFeld },
  props: {
    punkt: { type: Object, required: true },
    darf: { type: Boolean, default: false },
  },
  template: `
    <template v-if="treffer">
      <p v-if="treffer.eintrag.inhalt" class="notiz pre">{{ treffer.eintrag.inhalt }}</p>
      <div v-if="darf" class="row mt-1"><span class="leise small">Frist</span><FristFeld v-model="treffer.eintrag.faelligBis" /></div>
      <p v-else-if="frist" class="notiz">Frist: {{ frist.replace(/^bis /, '') }}</p>
    </template>
  `,
  computed: {
    treffer() {
      return this.punkt.pendenzId ? sitzungenStore.eintragById(this.punkt.pendenzId) : null
    },
    frist() {
      return fristText(this.treffer.eintrag, this.treffer.sitzung)
    },
  },
}
