import { api } from '../api.js'
import { bestaetigen, hinweis } from '../utils/dialog.js'

// Links und Dateien an einem Traktandum, Unterpunkt oder Protokolleintrag (liste = dessen anhaenge[], direkt bearbeitet).
// Link: { id, art: 'link', name, url } · Datei: { id, art: 'datei', name, dateiId, groesse } (Datei liegt verschlüsselt auf dem Server).
// Hinzufügen und Entfernen nur mit darf; anschauen dürfen alle, die den Punkt sehen. Links nur mit http(s) – alles andere bleibt Text.
export default {
  name: 'Anhaenge',
  props: {
    liste: { type: Array, required: true },
    gremiumId: { type: String, required: true },
    darf: { type: Boolean, default: false },
  },
  template: `
    <div v-if="liste.length || darf" class="chips mt-1" @click.stop>
      <span v-for="a in liste" :key="a.id" class="chip" :class="{ 'ohne-x': !darf }">
        <a v-if="a.art === 'link' && sicher(a.url)" :href="a.url" target="_blank" rel="noopener noreferrer" :title="a.url">Link: {{ a.name || a.url }}</a>
        <span v-else-if="a.art === 'link'">Link: {{ a.name || a.url }}</span>
        <button v-else type="button" :title="'Herunterladen (' + groesse(a.groesse) + ')'" @click="herunterladen(a)">Datei: {{ a.name }}</button>
        <button v-if="darf" type="button" class="chip-x" title="Entfernen" @click="entfernen(a)">✕</button>
      </span>
      <template v-if="darf">
        <template v-if="linkOffen">
          <input ref="linkFeld" v-model.trim="linkUrl" type="url" class="input klein w-lg" placeholder="https://…" @keydown.enter.prevent="linkHinzufuegen" />
          <button type="button" class="btn-pille" @click="linkHinzufuegen">Hinzufügen</button>
          <button type="button" class="btn-pille" @click="linkOffen = false">Abbrechen</button>
        </template>
        <button v-else type="button" class="btn-pille" @click="linkOeffnen">+ Link</button>
        <button type="button" class="btn-pille" :disabled="laedt" @click="$refs.datei.click()">{{ laedt ? 'Lädt hoch …' : '+ Datei' }}</button>
        <input ref="datei" type="file" hidden accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.odt,.ods,.odp,.txt,.csv,.png,.jpg,.jpeg,.gif,.webp" @change="dateiHinzufuegen" />
      </template>
    </div>
  `,
  data() {
    return { laedt: false, linkOffen: false, linkUrl: '' }
  },
  methods: {
    sicher: (url) => /^https?:\/\//i.test(url || ''),
    groesse: (byte) => (byte >= 1048576 ? (byte / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(byte / 1024)) + ' KB'),
    linkOeffnen() {
      this.linkUrl = ''
      this.linkOffen = true
      this.$nextTick(() => this.$refs.linkFeld?.focus())
    },
    linkHinzufuegen() {
      const url = this.linkUrl
      if (!url) return
      if (!this.sicher(url)) return hinweis('Der Link muss mit https:// oder http:// beginnen.')
      this.liste.push({ id: crypto.randomUUID(), art: 'link', name: url.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, ''), url })
      this.linkOffen = false
    },
    async dateiHinzufuegen(ereignis) {
      const datei = ereignis.target.files[0]
      ereignis.target.value = ''
      if (!datei) return
      this.laedt = true
      try {
        const inhalt = await new Promise((fertig, fehler) => {
          const leser = new FileReader()
          leser.onload = () => fertig(String(leser.result).split(',')[1])
          leser.onerror = () => fehler(new Error('Die Datei konnte nicht gelesen werden'))
          leser.readAsDataURL(datei)
        })
        const { id, name, groesse } = await api.anfrage('anhang_hochladen', this.gremiumId, { name: datei.name, inhalt })
        this.liste.push({ id: crypto.randomUUID(), art: 'datei', name, dateiId: id, groesse })
      } catch (fehler) {
        hinweis(fehler.message)
      } finally {
        this.laedt = false
      }
    },
    async herunterladen(a) {
      try {
        const blob = await api.anhang(this.gremiumId, a.dateiId)
        const link = document.createElement('a')
        link.href = URL.createObjectURL(blob)
        link.download = a.name
        link.click()
        URL.revokeObjectURL(link.href)
      } catch (fehler) {
        hinweis(fehler.message)
      }
    },
    async entfernen(a) {
      if (await bestaetigen(`«${a.name || a.url}» entfernen?`, { ja: 'Entfernen', gefahr: true })) this.liste.splice(this.liste.indexOf(a), 1)
    },
  },
}
