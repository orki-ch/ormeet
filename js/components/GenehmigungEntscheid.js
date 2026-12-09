import FristFeld from './FristFeld.js'
import { genehmigungText, sitzungenStore } from '../stores/sitzungen.js'
import { speichern } from '../stores/sync.js'
import { bestaetigen } from '../utils/dialog.js'
import { formatDatum } from '../utils/labels.js'

// Entscheid zur Genehmigung eines früheren Protokolls an seinem Punkt im Ablauf: genehmigt (mit Stimmen wie bei Anträgen;
// das letzte Protokoll ist danach eingefroren) oder zur Überarbeitung zurückgestellt (bis Datum / nächste Sitzung).
// Gespeichert im Protokoll der genehmigenden Sitzung unter `genehmigungen[sitzungId der früheren Sitzung]`. Ohne Recht (darf) nur der Entscheid als Text
// (gleicher Text wie im PDF).
export default {
  name: 'GenehmigungEntscheid',
  components: { FristFeld },
  props: {
    protokoll: { type: Object, required: true },
    vorherige: { type: Object, required: true }, // Sitzung des letzten Protokolls
    sitzungId: { type: String, required: true }, // genehmigende Sitzung
    darf: { type: Boolean, default: false },
  },
  template: `
    <div class="pendenz-uebertragen row">
      <span class="badge gelb">Genehmigung</span>
      <span>Protokoll vom {{ formatDatum(vorherige.datum) }}</span>
      <span v-if="!darf" class="muted">· {{ text || 'noch kein Entscheid' }}</span>
      <template v-else>
        <select :value="status" class="btn-pille" title="Entscheid" :disabled="fest" @change="waehlen($event)">
          <option value="">Entscheid …</option>
          <option value="genehmigt">Genehmigt</option>
          <option value="zurueckgestellt">Zur Überarbeitung zurückgestellt</option>
        </select>
        <span v-if="status === 'genehmigt'" class="stimmen">
          <span class="dauer" title="Ja-Stimmen"><input :value="g?.stimmen.ja" type="number" min="0" class="input" placeholder="–" @change="stimme('ja', $event)" /> Ja</span>
          <span class="dauer" title="Nein-Stimmen"><input :value="g?.stimmen.nein" type="number" min="0" class="input" placeholder="–" @change="stimme('nein', $event)" /> Nein</span>
          <span class="dauer" title="Enthaltungen"><input :value="g?.stimmen.enthaltung" type="number" min="0" class="input" placeholder="–" @change="stimme('enthaltung', $event)" /> Enth.</span>
        </span>
        <FristFeld v-if="status === 'zurueckgestellt'" :model-value="g.bis" @update:model-value="daten().bis = $event" />
      </template>
    </div>
  `,
  computed: {
    g() {
      return this.protokoll.genehmigungen?.[this.vorherige.id]
    },
    /* An dieser Sitzung genehmigt (auch vor 1.5.28 über den Knopf, dann ohne gespeicherten Entscheid) */
    fest() {
      return this.vorherige.genehmigt?.sitzungId === this.sitzungId
    },
    status() {
      return this.g?.status || (this.fest ? 'genehmigt' : '')
    },
    text() {
      return genehmigungText(this.protokoll, sitzungenStore.sitzungById(this.sitzungId), this.vorherige)
    },
  },
  methods: {
    formatDatum,
    /* Entscheid im aktuellen Protokoll anlegen, falls es ihn noch nicht gibt */
    daten() {
      this.protokoll.genehmigungen ??= {}
      this.protokoll.genehmigungen[this.vorherige.id] ??= { status: this.status, stimmen: { ja: null, nein: null, enthaltung: null }, bis: 'naechste' }
      return this.protokoll.genehmigungen[this.vorherige.id]
    },
    stimme(feld, ereignis) {
      this.daten().stimmen[feld] = ereignis.target.value === '' ? null : Number(ereignis.target.value)
    },
    async waehlen(ereignis) {
      const status = ereignis.target.value
      if (status === 'genehmigt') {
        if (!(await bestaetigen('Protokoll vom ' + formatDatum(this.vorherige.datum) + ' genehmigen? Es kann danach von niemandem mehr geändert werden.'))) {
          ereignis.target.value = this.status
          return
        }
        sitzungenStore.genehmigen(this.vorherige.id, this.sitzungId)
      }
      this.daten().status = status
      speichern()
    },
  },
}
