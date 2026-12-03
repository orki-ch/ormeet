import PendenzFelder from './PendenzFelder.js'
import { sitzungenStore } from '../stores/sitzungen.js'

// Übernommene Pendenz im Vorprotokoll: Beschreibung, Status, Zuweisung und Frist stammen live vom Original (aus dem früheren
// Protokoll) und lassen sich hier nachführen, solange der Punkt bearbeitet wird (darf) – wie später im Protokoll.
export default {
  name: 'PendenzUebernommen',
  components: { PendenzFelder },
  props: {
    punkt: { type: Object, required: true },
    auswahl: { type: Array, default: () => [] },
    darf: { type: Boolean, default: false },
  },
  template: `
    <template v-if="treffer">
      <p v-if="treffer.eintrag.inhalt" class="notiz pre">{{ treffer.eintrag.inhalt }}</p>
      <PendenzFelder :daten="treffer.eintrag" :auswahl="auswahl" :sitzung="treffer.sitzung" :darf="darf" />
    </template>
  `,
  computed: {
    treffer() {
      return this.punkt.pendenzId ? sitzungenStore.eintragById(this.punkt.pendenzId) : null
    },
  },
}
