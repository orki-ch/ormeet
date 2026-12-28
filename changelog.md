# Änderungsverlauf

## 1.5.35
- Kleine Korrektur im Änderungsverlauf.

## 1.5.34
- Sicherheit: Links und Absender in E-Mails (Passwort vergessen, E-Mail bestätigen, persönlicher Link, Einladungen) kommen nicht mehr aus der Adresse, die eine Anfrage mitschickt, sondern aus der Adresse, über die der Superadmin Ormeet aufruft. Nach dem Update bitte einmal als Superadmin Ormeet öffnen.
- Sicherheit: Absender- und Empfänger-Adressen werden vor dem Versand streng geprüft. Eine ungültige Absender-Adresse lässt sich in den Einstellungen nicht mehr speichern.

## 1.5.33
- «Meine Gremien»: «Nächste Sitzungen» und «Meine offenen Pendenzen» stehen jetzt unter der Gremienliste und sehen aus wie die Sitzungs- und Pendenzenlisten in einem Gremium.

## 1.5.32
- In der Übersicht eines Gremiums zeigt «Meine Pendenzen» zuerst nur die offenen. Die erledigten stehen unter der Pille «Erledigt».

## 1.5.31
- Behoben: In Eingabefenstern wie «Passwort setzen» (Benutzer & Links) liess sich nichts eintippen.
- «Meine Gremien» zeigt oben ein Suchfeld über alle deine Gremien, je Gremium die nächste Sitzung und deine offenen Pendenzen aus allen Gremien. Den Status einer Pendenz änderst du direkt dort.

## 1.5.30
- Im laufenden Protokoll lassen sich Anträge und Pendenzen wieder bearbeiten und hinzufügen: Titel und Text sind änderbar, und mit «+ Antrag» bzw. «+ Pendenz» kommen neue dazu – auch bei Punkten vom Typ «Anträge» und «Pendenzen».
- Anträge und Pendenzen ohne Inhalt (im Vorprotokoll nur ein Titel) erscheinen im Protokoll nicht mehr als leerer Eintrag mit «Offen»; dort steht stattdessen der Knopf zum Hinzufügen. Solche leeren Einträge in laufenden Protokollen verschwinden beim nächsten Öffnen.

## 1.5.28
- Sicherheit: Neue Konten bestätigen ihre E-Mail-Adresse über einen Link, bevor Ormeet sie über die E-Mail einer Kurzsitzung zuordnet. Den Link öffnest du, während du mit dem Konto angemeldet bist; unter «Mein Konto» kannst du ihn erneut anfordern. Bestehende Konten sind nicht betroffen.
- Der Genehmigungs-Punkt im Vorprotokoll lässt sich nur noch verschieben, nicht mehr bearbeiten. Im Protokoll wählst du dort den Entscheid: genehmigt (mit Ja-, Nein- und Enthaltungsstimmen) oder zur Überarbeitung zurückgestellt bis zu einem Datum oder zur nächsten Sitzung.
- Der Entscheid zur Genehmigung erscheint gleich im Protokoll, in der Live-Ansicht und im PDF.
- Ein zurückgestelltes Protokoll wird an den folgenden Sitzungen wieder zur Genehmigung angeboten, bis es genehmigt ist – auch zusammen mit dem letzten Protokoll.
- Bei Traktanden und Unterpunkten können jetzt auch Rollen und Gruppen verantwortlich sein, wie bei Pendenzen. Wer die Rolle hat, darf den Punkt bearbeiten und wird benachrichtigt.
- Im Protokoll lassen sich Titel, Notiz, Verantwortliche und Themenbereich der Traktanden und Unterpunkte aus dem Vorprotokoll per Klick auf den Kopf bearbeiten; das Vorprotokoll wird automatisch nachgeführt. Einträge und Zusatztraktanden bleiben nur im Protokoll.
- Allgemeiner Link: Wer mit einem Konto angemeldet ist, tritt direkt bei und bleibt angemeldet – ohne Namensabfrage. Im Abfragefenster gibt es «Mit Konto anmelden» und «Persönlichen Link per E-Mail».
- Allgemeiner Link: Wird eine so eingetragene Person wieder entfernt, gilt ihr Link nicht mehr; sie wird beim nächsten Öffnen wieder nach dem Namen gefragt (vorher blieb sie namenlos mit Zugriff).
- Gleichzeitiges Bearbeiten: statt eines Fensters erscheint ein kleiner Hinweis im betroffenen Element, der nach einigen Sekunden verschwindet. Leere Felder zählen nicht mehr als gleichzeitige Änderung (weniger Fehlalarme).
- Einstellungen: Chrome meldet bei der Anmeldung über Anbieter keinen Formular-Hinweis mehr.
- Hat ein Gremium keine Themenbereiche, fehlen sie auch im PDF des Vorprotokolls und bei den Regeln für individuelle Rechte.

## 1.5.27
- Behoben: «Hier platzieren» für die Genehmigung funktionierte nicht, wenn die Genehmigung schon in einer früheren Version festgelegt wurde.

## 1.5.26
- Behoben: Beim Bearbeiten eines Eintrags konnte die Seite mit einem Fehler leer bleiben, bis man neu lud.
- Die Genehmigung des letzten Protokolls hat keine eigene Karte mehr: Ein Häkchen bei den Kopfdaten im Vorprotokoll reicht. Die Genehmigung wird zu einem Punkt im Ablauf, den du mit dem Knopf ⌖ per Klick an die gewünschte Stelle setzt (als Traktandum oder Unterpunkt).

## 1.5.25
- Behoben: Das Protokoll öffnete sich nicht, wenn im Vorprotokoll keine Genehmigung festgelegt und kein früheres Protokoll vorhanden war.

## 1.5.24
- Die Zuständigkeit bei Einträgen steht jetzt oben rechts in einer Auswahl, wie bei Traktanden und Unterpunkten.

## 1.5.23
- Zu jedem Eintrag kannst du jetzt eintragen, wer zuständig ist – Personen, Rollen oder Gruppen, wie bei Traktanden und Pendenzen. Die Zuständigkeit erscheint im Protokoll und im PDF.
- Hat ein Gremium keine Themenbereiche, wird die Auswahl im Vorprotokoll und im Protokoll nicht mehr angezeigt.
- Im Vorprotokoll legst du fest, ob das Protokoll der letzten Sitzung noch genehmigt werden muss und bei welchem Traktandum oder Unterpunkt. Im Protokoll erscheint die Genehmigung dort. Mit der Genehmigung sind keine Änderungsanträge zum letzten Protokoll mehr möglich.

## 1.5.22
- Eine abgeschlossene Sitzung kann von niemandem mehr bearbeitet werden – auch nicht mit Vollzugriff. Wer sie ändern will, öffnet sie zuerst wieder (⋯ → Sitzung wieder öffnen). Pendenzen lassen sich weiterhin nachführen, Änderungsanträge bleiben möglich. Auch löschen lässt sie sich erst nach dem Wiederöffnen.

## 1.5.21
- Das Symbol im Browser-Tab ist jetzt das «o» mit dem Haken aus dem Ormeet-Logo.

## 1.5.20
- Ormeet läuft unter PHP 8.4 und 8.5 ohne Warnmeldungen. Auf Servern, die PHP-Warnungen anzeigen, lädt Ormeet wieder normal.
- «Meine Gremien» zeigt bei jedem Gremium deine Rolle (zum Beispiel Präsidium) statt immer «Mitglied».
- Ormeet hat ein eigenes Symbol im Browser-Tab.

## 1.5.19
- Pendenzen im Vorprotokoll: Status, Zuweisung und Frist lassen sich schon dort eintragen, auch bei übernommenen Pendenzen.
- Pendenzen können mehreren Personen, Rollen oder Gruppen zugewiesen werden.

## 1.5.18
- Pendenzen lassen sich im Vorprotokoll wie Anträge erfassen: Der Punkt ist selbst die Pendenz, oder jeder Unterpunkt ist eine Pendenz. Im Protokoll werden Status, Person und Frist nachgeführt.

## 1.5.17
- Übernommene Pendenzen lassen sich im Vorprotokoll mit einer Frist versehen, wie später im Protokoll.
- Links werden direkt im Feld unter dem Traktandum eingetragen.

## 1.5.16
- An Traktanden, Unterpunkte und Einträge im Protokoll lassen sich Links und Dateien anhängen. Sie erscheinen auch in der Protokoll-Ansicht und im PDF.
- Offene Pendenzen zeigen im Vorprotokoll ihre Beschreibung.

## 1.5.15
- Unterpunkte können im Vorprotokoll einen eigenen Themenbereich bekommen – oder wie bisher den des Punkts darüber übernehmen («wie darüber»). Ein abweichender Themenbereich erscheint als Badge, gilt für die Rechte nach Themenbereich und ist im Protokoll die Vorgabe für neue Einträge.
- Hast du in einer Terminfindung schon abgestimmt, heisst der Knopf in der Übersicht «Ergebnis ansehen» statt «Abstimmen».

## 1.5.14
- Allgemeine Darstellungs-Anpassungen.

## 1.5.13
- Entfernen aus einer Sitzung: «Entschuldigt» gibt es nur noch für Mitglieder, die an der Sitzung erwartet werden – bei ihnen fragt das ✕, ob entschuldigen oder ganz entfernen. Alle anderen entfernt das ✕ ganz: Stimmen, Kommentare, Einladung, selbst hinzugefügte Traktanden und Zuweisungen werden gelöscht, bei Gästen auch Name, E-Mail und Link. Mitglieder sind danach für die Sitzung gesperrt; beim Entsperren unter «Zugriffe» öffnet sich gleich die Einladung an sie.
- Wer sich über einen allgemeinen Link einträgt oder ein Konto erstellt, bestätigt mit einem Häkchen, wofür die Angaben verwendet werden (mit Link zur Datenschutzerklärung). Die E-Mail ist beim Eintragen neu freiwillig – mit E-Mail kommen Einladungen und Aktualisierungen automatisch.
- Unter «Mein Konto › Mitteilungen» wählst du, wie oft die Sammelmail kommt (sofort, täglich oder wöchentlich an einem Wochentag) und welche Arten per E-Mail kommen. Mit dem Glocken-Knopf blendest du eine Art auch in der Glocke aus.
- Allgemeine Darstellungs-Anpassungen.

## 1.5.12
- Ein Klick auf ein Gremium in «Meine Gremien» öffnet direkt die Gremium-Seite. Mitglieder sehen dort zuerst die «Übersicht» mit Terminfindungen, Sitzungen und Pendenzen, daneben die Reiter, die ihre Rolle erlaubt (Kurzsitzungen, Mitglieder & Rollen, Protokoll-Einstellungen, Teilen, Zugriffe). Den Knopf «Gremium verwalten» gibt es nicht mehr.
- Wer Sitzungen eintragen darf, legst du nur noch in den Rechten der Rolle fest. Die Karte «Sitzungen eintragen dürfen» und das Häkchen im Mitglieder-Dialog sind weg; bisher gesetzte Häkchen gelten nicht mehr.
- Neu: ein zentrales Kalender-Abo für dein Konto mit allen Gremien und Kurzsitzungen, in denen du dabei bist. Bei mehreren Gremien steht es auf «Meine Gremien», sonst in der Übersicht. Bisherige Abos funktionieren weiter.

## 1.5.11
- Rollen können neu auch die Gremium-Seite bekommen: Unter den Einzelrechten gibt es die Gruppe «Gremium» mit den Reitern Kurzsitzungen, Mitglieder & Rollen, Protokoll-Einstellungen und Teilen. «Alles» enthält sie; «Zugriffe verwalten» öffnet den Reiter Zugriffe. Wer solche Rechte hat, findet in der eigenen Übersicht «Gremium verwalten».
- Ist ein Gast mit demselben Konto verknüpft wie ein Mitglied, führt Ormeet beide automatisch zusammen. Niemand steht mehr doppelt in Terminfindung oder Anwesenheit.

## 1.5.10
- Neu im Menü oben rechts: der Schalter «Superadmin-Ansicht». Er erscheint, wenn du mit dem Konto angemeldet bist, das mit dem Superadmin verknüpft ist. Ausgeschaltet arbeitest du wie ein gewöhnliches Konto; die Wahl gilt auf diesem Gerät.

## 1.5.09
- Ist der Superadmin mit einem Konto verknüpft, gilt die Anmeldung mit diesem Konto – mit E-Mail und Passwort oder über Orki – gleichzeitig als Superadmin-Anmeldung. Du siehst dann alles wie als Superadmin. Das Konto braucht deshalb ein ebenso sicheres Passwort.

## 1.5.08
- Ist der Superadmin mit einem eigenen Konto verknüpft, findet er im Menü jetzt «Mein Konto». Dort verknüpft er zum Beispiel Orki mit diesem Konto und bleibt dabei als Superadmin angemeldet.
- Nach dem Verknüpfen eines Anbieters geht es direkt zurück zu «Mein Konto».

## 1.5.07
- Die Anmeldung über Orki oder Sublevia läuft in einem eigenen Fenster. Danach schliesst es sich, und Ormeet öffnet die Seite, die du aufrufen wolltest.
- Orki übernimmt nur noch die Anmeldung, ohne Daten von Orki. Unter «Mein Konto» verknüpfst du Orki mit deinem Konto. Oder du registrierst dich über deinen persönlichen Link mit Orki – dann gibt es kein eigenes Passwort, und Name und E-Mail kommen aus Ormeet.
- Beim Verknüpfen eines Kontos mit einem persönlichen Link wird keine bestehende Mitgliedschaft mehr verschoben.

## 1.5.06
- Ist ein Mitglied oder ein Gast mit einem Konto verknüpft, kommen Name und E-Mail immer vom Konto. Solche Personen erhalten damit auch Einladungen, und im Mitglieder-Dialog lassen sich Name und E-Mail nicht mehr separat ändern.

## 1.5.05
- Sitzungsleitung und Protokollführung sind neu Aufgaben statt Rollen. Du hinterlegst sie zentral unter «Mitglieder & Rollen › Aufgaben». Wer eine Aufgabe hat, übernimmt sie in jeder neuen Sitzung und darf dort alles bis zur Genehmigung.
- Fehlt an einer Sitzung jemand mit einer Aufgabe, zeigt das Vorprotokoll einen Hinweis. Beim Start der Sitzung wählst du eine Vertretung aus den Anwesenden.
- Die Rechte einer Rolle stellst du mit einem Hauptschalter ein: Lesen, Eigene, Individuell oder Alles. Bei «Individuell» gibt es neue Einzelrechte: Sitzung starten und abschliessen, Änderungsanträge entscheiden, Einladungen senden.
- Neue Gremien haben die Rollen Sitzungsleitung, Aktuariat und Mitglied. Bestehende Gremien behalten ihre Rollen; die Aufgaben werden aus Präsidium und Aktuariat übernommen.
- Erklärungen stehen jetzt in (i)-Knöpfen neben der Überschrift oder dem Feld.
- Die Hilfe zeigt die wichtigsten Abläufe als Grafiken. Der (?)-Knopf in der Zugriffsübersicht führt direkt dorthin.

## 1.5.04
- Neu: «Einladung senden» im Vorprotokoll. Jede Person erhält per E-Mail ihren Link, einen Kalendereintrag und kann zu- oder absagen. Wer absagt, gibt einen Grund an und wird aus der Anwesenheit ausgetragen; den Grund sehen nur Sitzungsleitung und Protokollführung.
- Das Protokoll entsteht erst mit «Sitzung starten», nicht mehr schon beim Öffnen. Bis dahin zeigt die Seite eine Vorschau.
- Rechte lassen sich pro Rolle festlegen: was sie im Vorprotokoll und Protokoll darf, ob sie Sitzungen führt, eintragen darf und Zugriffe verwaltet. Präsidium und Aktuariat bleiben die Vorlagen.
- Links und Rechte verwaltest du an einem Ort: in der Zugriffsübersicht mit Schaltern «Lesen, Eigene, Alles». In der Anwesenheit gibt es bei jeder Person einen Knopf zum Kopieren des Links und einen für ihre Rechte.
- Individuelle Rechte können genauer sein: nur lesen oder bearbeiten für einen Themenbereich, wo eine bestimmte Person hinterlegt ist, oder für einzelne Traktanden und Unterpunkte. Ein Knopf setzt alles auf den Standard der Rolle zurück.
- Der allgemeine Freigabe-Link erlaubt neu standardmässig, Traktanden zu ändern und zu verschieben sowie Unterpunkte hinzuzufügen und zu löschen. Seine Rechte stellst du ein wie bei anderen Links.
- «Ansehen als …» zeigt die App so, wie eine Person sie sieht – nur lesen, in einem neuen Tab.
- Personen lassen sich für eine Sitzung auf «nur lesen» setzen oder ganz sperren.
- Eine weitere Person kann als Mitglied ins Gremium aufgenommen werden; Konto, Stimmen und Link gehen mit.
- Ist eine E-Mail schon erfasst, entsteht über einen allgemeinen Link keine doppelte Person – Ormeet schickt stattdessen den bestehenden Link.
- Ein persönlicher Link, der mit einem Konto verknüpft ist, öffnet nur noch nach der Anmeldung. Das Kalender-Abo funktioniert weiter.
- Anwesende Gäste können nach der Sitzung ebenfalls Änderungen am Protokoll beantragen.
- Arbeiten zwei Personen gleichzeitig, bleiben die Änderungen beider erhalten. Nur wenn beide dieselbe Stelle ändern, gilt die neuere, und ein Hinweis zeigt sie.
- E-Mail-Adressen von Gästen sehen nur noch, wer die Sitzung verwaltet.
- Eigentümer können Konten mit Mitgliedern verknüpfen oder lösen. Beim Abmelden auf einem Link bietet Ormeet an, den Link zu kopieren.
- Die erste Sammelmail enthält gleich das Wichtige.

## 1.5.03
- Wer einen allgemeinen Link öffnet, gibt zuerst Vor- und Nachnamen und E-Mail an und erhält einen eigenen Link. Er öffnet die Sitzung auch auf einem anderen Gerät mit diesen Angaben, und danach genügt ein Klick zum eigenen Konto.
- Trägt sich jemand mit gleichem Namen oder gleicher E-Mail ein wie eine bereits erfasste Person, schlägt Ormeet vor, die beiden zusammenzuführen.
- Neu zeigt eine Zugriffsübersicht, wer Zugriff hat, worüber und wann zuletzt. Personen lassen sich für eine Sitzung oder fürs ganze Gremium sperren, Links erneuern, mit Passwort schützen oder ablaufen lassen.
- Pro Dokument lassen sich weitere allgemeine Links mit eigenen Rechten anlegen; einzelne Rechte gibt es auch für Personen.
- Präsidium, Aktuariat und Konten mit diesem Recht tragen selbst Sitzungen ein. Die Terminfindung bearbeitet, wer sie angelegt hat, und wem sie freigegeben ist; Personen lassen sich daraus entfernen und sind dann entschuldigt.
- Pendenzen können «bis zur nächsten Sitzung» fällig sein.
- Passwort vergessen? Ormeet schickt einen Link per E-Mail.
- Mit einem Cronjob verschickt Ormeet einmal am Tag eine Sammelmail mit allem Neuen – nur wenn es etwas gibt. Wie viele Tage vorher an eine Sitzung erinnert wird, stellt jedes Gremium selbst ein.
- Texte von Beschlüssen, Informationen und Pendenzen sind grösser und besser lesbar.
- Rückfragen und Dialoge haben ein neues, einheitliches Aussehen.

## 1.5.02
- Nach einer abgeschlossenen Sitzung können Beteiligte mit Konto zu jedem Punkt im Protokoll eine Änderung beantragen. Die Protokollführung wird benachrichtigt, nimmt die Änderung vor und meldet zurück, ob sie übernommen wurde. Ist das Protokoll genehmigt, sind keine Änderungen mehr möglich.
- Beim Einladen in eine Kurzsitzung werden passende Konten vorgeschlagen; ein Klick genügt.
- Das Menü oben rechts ist aufgeräumt: Seltene Punkte, die Anmeldung und der Speicherstand liegen jetzt in einem Menü.
- Auswahlknöpfe und Kontrollkästchen sehen überall gleich aus.
- Diverse Anpassungen an der Darstellung.

## 1.5.01
- Neu gibt es Kurzsitzungen: kurze, spontane Besprechungen, die sofort protokolliert werden – ohne Vorprotokoll und ohne weitere Sitzungen danach. Sie lassen sich mit oder ohne Gremium anlegen; Teilnehmende werden eingeladen und erhalten einen eigenen Link.
- Der Superadmin kann sich mit seinem eigenen Konto verbinden und sieht dann seine persönliche Übersicht.
- Zusatztraktanden fügst du neu direkt zwischen den Traktanden hinzu.
- Hinweise erscheinen erst, wenn du sie brauchst.
- Diverse Anpassungen an der Bedienung.

## 1.4.13
- Schaltflächen und Reiter haben ein neues, ruhigeres Erscheinungsbild und reagieren sanft beim Zeigen und Klicken.
- Die Protokollführung kann eine Sitzung jetzt selbst starten, abschliessen, wieder öffnen und das Protokoll entfernen – genau wie die Sitzungsleitung.
- Zu einem Antrag lässt sich im Protokoll jetzt eine Notiz festhalten.
- Im Protokoll lassen sich Zusatztraktanden ergänzen: Geschäfte, die erst an der Sitzung dazukommen. Sie sind als Zusatztraktandum gekennzeichnet und können begründet werden.
- Das PDF des Protokolls enthält jetzt alle Angaben aus der Ansicht, auch Abstimmungen, Notizen und Zusatztraktanden.
- In den Einstellungen gibt es neu diesen Änderungsverlauf.
