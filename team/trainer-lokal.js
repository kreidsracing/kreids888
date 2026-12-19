/* ===========================================================
   TEAM-TRAINER OHNE HELFER – NEU (18.12.2026)
   Streckenvergleich und Setup-Hilfe laufen direkt im Dashboard, auch wenn
   der Team-Trainer auf dem PC nicht läuft. Gerechnet wird genau wie im
   Helfer (kreids-trainer v2.7: reference.py, vergleich.py, linie.py,
   setup_rules.py, setup_diag.py, freitext.py) – nur hier im Browser.
   Die Datei antwortet auf dieselben Adressen wie der Helfer, so bleibt die
   Oberfläche in trainer.js gleich.
   Nur mit Helfer gehen weiter: Live-Coach, eigene Mitschnitte und
   „Setup live lesen“ (die brauchen iRacing auf dem PC).
   Tabellen und Texte unten (DATEN) sind aus dem Helfer übernommen.
   =========================================================== */
(function () {
  "use strict";
  const DATEN = {"GOALS":[["lockup","Räder blockieren beim Bremsen","Bremsen"],["brake_stab","Auto unruhig beim harten Bremsen","Bremsen"],["brake_soft","Bremspedal weich / langer Weg","Bremsen"],["brake_sharp","Bremspedal zu bissig, schlecht dosierbar","Bremsen"],["us_entry","Untersteuern – Auto dreht nicht ein","Eingang"],["os_entry","Übersteuern – Heck kommt beim Einlenken","Eingang"],["steer","Träge Lenkung – reagiert zu spät","Eingang"],["nervous","Zu nervös – reagiert zu zuckig","Eingang"],["us_mid_slow","Untersteuern – langsame Kurven","Kurvenmitte"],["us_mid_fast","Untersteuern – schnelle Kurven","Kurvenmitte"],["os_mid_slow","Übersteuern – langsame Kurven","Kurvenmitte"],["os_mid_fast","Übersteuern – schnelle Kurven","Kurvenmitte"],["us_lift","Untersteuern beim Gas-Wegnehmen","Kurvenmitte"],["os_lift","Übersteuern beim Gas-Wegnehmen","Kurvenmitte"],["us_exit","Untersteuern beim Rausbeschleunigen","Ausgang"],["os_exit","Übersteuern beim Rausbeschleunigen","Ausgang"],["traction","Räder drehen durch – zu wenig Traktion","Ausgang"],["fast_stab","Unsicher in schnellen Kurven","Stabilität"],["straight","Unruhig auf der Geraden","Stabilität"],["kerbs","Springt über Kerbs und Bodenwellen","Stabilität"],["hop","Hoppelt oder setzt auf","Stabilität"],["tyre_out_f","Vorderreifen außen zu heiß","Reifen"],["tyre_in_f","Vorderreifen innen zu heiß","Reifen"],["tyre_out_r","Hinterreifen außen zu heiß","Reifen"],["tyre_in_r","Hinterreifen innen zu heiß","Reifen"],["tyres","Reifen bauen über den Stint ab","Reifen"],["press_high","Warmdruck steigt über das Ziel","Reifen"],["press_low","Reifen werden nicht warm genug","Reifen"],["topspeed","Zu langsam auf der Geraden","Allgemein"],["grip","Insgesamt zu wenig Grip","Allgemein"],["direction","Träge in schnellen Richtungswechseln","Allgemein"]],"GROUPS":["Bremsen","Eingang","Kurvenmitte","Ausgang","Stabilität","Reifen","Allgemein"],"SEVERITY":[[0,"keins"],[1,"leicht"],[2,"mittel"],[3,"stark"]],"BASICS":"Untersteuern: Die Front schiebt – das Auto fährt weniger stark um die Kurve, als du lenkst.   Übersteuern: Das Heck drängt nach außen – das Auto dreht mehr, als du lenkst.","GOAL_HELP":{"us_entry":"Beim Einlenken, oft noch auf der Bremse, schiebt das Auto über die Vorderräder geradeaus. Du lenkst ein, aber die Front will nicht in die Kurve.","us_mid_slow":"In langsamen Kurven schiebt die Front am Scheitelpunkt nach außen. Du brauchst immer mehr Lenkeinschlag und kommst nicht an den Scheitel.","us_mid_fast":"Dasselbe in schnellen Kurven: Bei hohem Tempo schiebt die Front nach außen. Hier wirkt vor allem die Aerodynamik.","us_exit":"Beim Gasgeben am Ausgang drängt das Auto nach außen. Du musst Gas zurücknehmen oder weiter lenken, um auf der Strecke zu bleiben.","os_entry":"Beim Bremsen oder Einlenken wird das Heck leicht und will überholen. Du musst gegenlenken.","os_mid_slow":"In langsamen Kurven dreht das Heck am Scheitelpunkt weg – das Auto rotiert mehr als gewollt.","os_mid_fast":"In schnellen Kurven wird das Heck nervös oder rutscht. Unangenehm, weil es bei hohem Tempo passiert.","os_exit":"Beim Gasgeben drehen die Hinterräder durch und das Heck bricht aus. Du musst gegenlenken oder das Gas sehr vorsichtig dosieren.","topspeed":"Du bist auf den Geraden langsamer als andere mit demselben Auto.","fast_stab":"Das Auto fühlt sich in schnellen Kurven unsicher an – du traust dich nicht voll durch.","brake_stab":"Beim harten Bremsen wird das Auto unruhig, zieht zur Seite oder Räder blockieren.","kerbs":"Über Kerbs und Bodenwellen springt das Auto, verliert kurz Grip oder setzt auf.","tyres":"Die Reifen bauen über einen Stint stark ab – nach einigen Runden werden die Zeiten deutlich langsamer.","grip":"Dem Auto fehlt insgesamt Haftung – es rutscht in langsamen wie schnellen Kurven, vorne wie hinten.","steer":"Das Auto reagiert träge auf die Lenkung – du willst, dass es direkter einlenkt.","direction":"In Schikanen und schnellen Richtungswechseln kommt das Auto träge von links nach rechts, es wankt und braucht zu lange.","lockup":"Beim harten Anbremsen blockieren Räder oder das ABS regelt dauernd.","traction":"Beim Gasgeben am Ausgang drehen die Hinterräder durch, du kommst nicht sauber weg.","straight":"Auf der Geraden wandert das Auto, zieht zur Seite oder fühlt sich nervös an.","hop":"Das Auto springt oder schwingt nach: über Kerbs, beim Bremsen, bei Topspeed oder in schnellen Kurven. Auch Aufsetzen gehört hierher.","us_lift":"Nimmst du mitten in der Kurve das Gas weg, dreht das Auto nicht mehr ein, sondern schiebt weiter geradeaus.","os_lift":"Nimmst du mitten in der Kurve das Gas weg, dreht das Heck weg."},"GOAL_NOTES":{"lockup":"Ob die Bremsbalance nach vorne oder hinten muss, haengt davon ab, WELCHE Räder blockieren: blockieren die vorderen, Balance nach hinten – blockieren die hinteren, nach vorne. Das siehst nur du im Auto, deshalb schlage ich es nicht von allein vor.","grip":"Mehr Grip heisst weicher – das Auto wird dabei träger und wankt mehr. Willst du das nicht, hake zusätzlich „Schnelle Richtungswechsel“ an."},"PAIR_BLOCKS":[[["grip","topspeed"],[["wing",-1]]],[["fast_stab","topspeed"],[["wing",-1]]],[["grip","steer"],[["arb_rear",1]]],[["steer","traction"],[["arb_rear",1]]],[["direction","grip"],[["spring_front",1],["spring_rear",1]]]],"GOAL_BLOCKS":{"hop":[["bump_front",-1],["bump_rear",-1],["rh_front",-1],["rh_rear",-1]],"kerbs":[["rh_front",-1],["rh_rear",-1]]},"RULES":{"us_entry":[["bias",-1,3,"Bremsbalance weiter nach hinten entlastet die Vorderreifen beim Anbremsen – das Auto lenkt williger ein."],["arb_front",-1,2,"Weicherer Stabi vorne gibt der Vorderachse beim Einlenken mehr Grip."],["lsc_front",-1,2,"Weichere Druckstufe vorne lässt die Front beim Bremsen sauberer eintauchen – mehr Grip vorne."],["lsr_rear",1,1,"Straffere Zugstufe hinten nimmt dem Heck beim Einlenken etwas Grip – das Auto dreht leichter ein."],["toe_front",-1,1,"Etwas mehr Vorspur-Öffnung (Toe-out) vorne verbessert das Ansprechen beim Einlenken."]],"us_mid_slow":[["arb_front",-1,3,"Weicherer Stabi vorne = mehr mechanischer Grip an der Vorderachse in langsamen Kurven."],["arb_rear",1,2,"Straffer Stabi hinten verschiebt die Balance Richtung Heck – das Auto dreht besser."],["spring_front",-1,1,"Weichere Federn vorne geben mehr mechanischen Grip vorne."],["camber_front",1,1,"Mehr negativer Sturz vorne vergrößert die Aufstandsfläche in der Kurve."]],"us_mid_fast":[["rh_rear",1,3,"Heck etwas höher = mehr Anstellwinkel, der Aero-Druck wandert nach vorne."],["rh_front",-1,2,"Front etwas tiefer = mehr Abtrieb an der Vorderachse bei hohem Tempo."],["wing",-1,2,"Weniger Heckflügel verschiebt die Aero-Balance nach vorne."],["arb_front",-1,1,"Weicherer Stabi vorne hilft auch in schnellen Kurven etwas."]],"us_exit":[["arb_rear",1,2,"Straffer Stabi hinten lässt das Auto am Ausgang besser rotieren."],["hsc_rear",1,0,""],["lsc_rear",1,2,"Straffere Druckstufe hinten beim Beschleunigen nimmt dem Heck etwas Grip – weniger Schieben."],["lsr_front",-1,1,"Weichere Zugstufe vorne hält die Front beim Beschleunigen länger am Boden."],["tc",-1,1,"Etwas weniger Traktionskontrolle lässt das Heck am Ausgang freier mitlenken."],["diff_preload",-1,2,"Weniger Diff-Vorspannung – das Sperrdifferenzial schiebt am Ausgang weniger geradeaus."]],"os_entry":[["bias",1,3,"Bremsbalance weiter nach vorne beruhigt das Heck beim Anbremsen."],["lsr_rear",-1,2,"Weichere Zugstufe hinten hält das Heck beim Bremsen länger am Boden."],["lsc_front",1,1,"Straffere Druckstufe vorne bremst den Gewichtstransfer nach vorne – das Heck bleibt ruhiger."],["toe_rear",1,2,"Mehr Vorspur hinten stabilisiert das Heck beim Einlenken."],["abs",1,1,"Etwas mehr ABS verhindert, dass die Hinterräder beim Einlenken blockieren."]],"os_mid_slow":[["arb_rear",-1,3,"Weicherer Stabi hinten gibt dem Heck mehr mechanischen Grip."],["arb_front",1,2,"Straffer Stabi vorne verschiebt die Balance Richtung Front."],["spring_rear",-1,1,"Weichere Federn hinten geben mehr mechanischen Grip hinten."]],"os_mid_fast":[["wing",1,3,"Mehr Heckflügel = mehr Abtrieb hinten, das Heck wird in schnellen Kurven ruhiger."],["rh_rear",-1,2,"Heck etwas tiefer = weniger Anstellwinkel, Aero-Balance wandert nach hinten."],["rh_front",1,1,"Front etwas höher nimmt vorne Aero-Grip weg – das Heck wird relativ stabiler."]],"os_exit":[["tc",1,3,"Etwas mehr Traktionskontrolle fängt durchdrehende Hinterräder früher ab."],["arb_rear",-1,2,"Weicherer Stabi hinten gibt dem Heck beim Beschleunigen mehr Grip."],["lsc_rear",-1,2,"Weichere Druckstufe hinten lässt das Heck beim Beschleunigen besser einfedern – mehr Traktion."],["lsr_front",1,1,"Straffere Zugstufe vorne hält mehr Last auf der Hinterachse beim Beschleunigen."]],"topspeed":[["wing",-1,3,"Weniger Heckflügel = weniger Luftwiderstand, mehr Endgeschwindigkeit."],["rh_rear",-1,1,"Heck etwas tiefer = weniger Anstellwinkel und etwas weniger Luftwiderstand."]],"fast_stab":[["wing",1,3,"Mehr Heckflügel gibt dem Heck in schnellen Kurven mehr Abtrieb."],["rh_rear",-1,2,"Heck etwas tiefer beruhigt das Auto bei hohem Tempo."],["toe_rear",1,1,"Etwas mehr Vorspur hinten macht das Heck bei hohem Tempo stabiler."]],"brake_stab":[["bias",1,3,"Bremsbalance weiter nach vorne – das Heck bleibt beim harten Bremsen ruhiger."],["abs",1,2,"Etwas mehr ABS verhindert Blockieren."],["lsr_rear",-1,1,"Weichere Zugstufe hinten hält das Heck beim Bremsen am Boden."],["toe_rear",1,1,"Mehr Vorspur hinten stabilisiert beim Bremsen."]],"kerbs":[["hsc_front",-1,3,"Weichere schnelle Druckstufe vorne schluckt Kerbs und Schläge besser."],["hsc_rear",-1,3,"Weichere schnelle Druckstufe hinten schluckt Kerbs und Schläge besser."],["rh_front",1,1,"Etwas mehr Bodenfreiheit vorne verhindert Aufsetzen auf Kerbs."],["rh_rear",1,1,"Etwas mehr Bodenfreiheit hinten verhindert Aufsetzen auf Kerbs."]],"tyres":[["camber_front",-1,2,"Weniger negativer Sturz vorne belastet die Reifen-Innenkante weniger."],["camber_rear",-1,1,"Weniger negativer Sturz hinten schont die Hinterreifen."],["tc",1,2,"Etwas mehr Traktionskontrolle verhindert Durchdrehen und schont die Hinterreifen."],["arb_rear",-1,1,"Weicherer Stabi hinten nimmt Last von den Hinterreifen."]],"us_lift":[["arb_rear",1,3,"Straffer Stabi hinten: beim Lupfen wandert Last nach vorne, das Heck wird leichter und dreht williger mit."],["diff_preload",-1,2,"Weniger Diff-Vorspannung: im Schubbetrieb sperrt das Differenzial weniger und schiebt das Auto nicht geradeaus."],["lsr_rear",1,1,"Straffere Zugstufe hinten hält beim Lastwechsel mehr Last vorne."],["toe_rear",0,1,"Weniger Spur hinten nimmt dem Heck etwas Geradeauslauf – es dreht beim Lupfen besser ein."]],"os_lift":[["arb_rear",-1,3,"Weicherer Stabi hinten: das Heck behält beim Lastwechsel mehr Grip."],["diff_preload",1,2,"Mehr Diff-Vorspannung: das Differenzial hält die Hinterräder im Schub zusammen, das Heck bleibt ruhiger."],["toe_rear",1,2,"Mehr Spur hinten stabilisiert das Heck beim Gas-Wegnehmen."],["lsr_rear",-1,1,"Weichere Zugstufe hinten hält das Heck beim Lastwechsel am Boden."]],"grip":[["arb_front",-1,3,"Weicherer Stabi vorne: die Vorderachse darf mehr rollen und bekommt dadurch mehr mechanischen Grip."],["arb_rear",-1,3,"Weicherer Stabi hinten: dasselbe an der Hinterachse."],["spring_front",-1,2,"Weichere Federn vorne: der Reifen folgt der Fahrbahn besser."],["spring_rear",-1,2,"Weichere Federn hinten: dasselbe hinten."],["hsc_front",-1,1,"Weichere schnelle Druckstufe vorne: über Unebenheiten bleibt mehr Last auf dem Reifen."],["hsc_rear",-1,1,"Weichere schnelle Druckstufe hinten: dasselbe hinten."]],"direction":[["arb_front",1,3,"Straffer Stabi vorne: das Auto wankt weniger und folgt schnellen Lenkbewegungen direkter."],["arb_rear",1,2,"Straffer Stabi hinten: das Heck kommt beim Umlegen schneller mit."],["spring_front",1,1,"Straffere Federn vorne: weniger Aufbaubewegung beim Umlegen."],["steer_ratio",-1,2,"Direktere Lenkübersetzung: weniger Lenkweg von links nach rechts."]],"lockup":[["abs",1,3,"Etwas mehr ABS greift früher ein und verhindert das Blockieren."],["lsc_front",-1,2,"Weichere Druckstufe vorne: die Front taucht sauberer ein, die Vorderreifen bekommen beim Anbremsen mehr Last und blockieren später."],["pressure_front",-1,1,"Etwas weniger Luftdruck vorne vergrößert die Aufstandsfläche beim Bremsen."]],"traction":[["tc",1,3,"Etwas mehr Traktionskontrolle fängt durchdrehende Hinterräder früher ab."],["arb_rear",-1,3,"Weicherer Stabi hinten: mehr Grip an der angetriebenen Achse."],["lsc_rear",-1,2,"Weichere Druckstufe hinten: das Heck federt beim Beschleunigen ein und drückt die Reifen auf die Straße."],["spring_rear",-1,1,"Weichere Federn hinten geben mehr Traktion."],["lsr_front",1,1,"Straffere Zugstufe vorne hält mehr Last auf der Hinterachse."]],"straight":[["toe_rear",1,3,"Mehr Spur hinten: das Auto läuft auf der Geraden ruhiger geradeaus."],["toe_front",0,2,"Weniger Spur vorne: die Vorderräder ziehen nicht mehr gegeneinander, das Auto wandert weniger."],["rh_front",1,1,"Etwas mehr Höhe vorne, falls das Auto bei Topspeed aufsetzt und dadurch unruhig wird."],["wing",1,1,"Etwas mehr Flügel beruhigt das Heck bei hohem Tempo."]],"hop":[["hsc_front",-1,3,"Weichere schnelle Druckstufe vorne: der Schlag wird geschluckt, statt das Auto hochzuwerfen."],["hsc_rear",-1,3,"Weichere schnelle Druckstufe hinten: dasselbe hinten."],["hsr_front",1,2,"Straffere schnelle Zugstufe vorne: die Front schwingt nach dem Schlag nicht mehrmals nach."],["hsr_rear",1,2,"Straffere schnelle Zugstufe hinten: stoppt das Nachwippen am Heck."],["bump_front",1,2,"Mehr Abstand zum Anschlaggummi vorne: das Auto läuft nicht mehr auf den Gummi und springt davon ab."],["bump_rear",1,1,"Mehr Abstand zum Anschlaggummi hinten."],["rh_front",1,2,"Mehr Höhe vorne, damit der Unterboden nicht aufsetzt."],["rh_rear",1,1,"Mehr Höhe hinten, damit die Balance zur höheren Front passt."],["pressure_front",-1,1,"Etwas weniger Luftdruck vorne: der Reifen federt selbst mit."],["pressure_rear",-1,1,"Etwas weniger Luftdruck hinten: dasselbe hinten."]],"steer":[["steer_ratio",-1,3,"Direktere Lenkübersetzung: das Auto reagiert auf weniger Lenkeinschlag. Ändert nur das Gefühl in den Händen, nicht den Grip."],["caster_front",1,2,"Mehr Nachlauf vorne: mehr Rückmeldung im Lenkrad, und beim Einlenken kippen die Vorderräder in die Kurve – das gibt Grip, statt ihn zu nehmen."],["toe_front",-1,2,"Etwas mehr Vorspur-Öffnung vorne: das kurveninnere Rad zieht beim Einlenken früher mit, das Auto spricht direkter an."],["camber_front",1,1,"Etwas mehr negativer Sturz vorne: der Reifen steht in der Kurve flacher auf, die Front hält beim Einlenken besser."],["diff_preload",-1,1,"Weniger Diff-Vorspannung: das Differenzial sperrt beim Einlenken weniger und schiebt das Auto nicht geradeaus."]],"brake_soft":[["master_front",-1,3,"Kleinerer Hauptbremszylinder vorne: derselbe Fußdruck erzeugt mehr Bremsdruck – das Pedal beißt früher und fühlt sich kürzer an."],["master_rear",-1,1,"Kleinerer Hauptbremszylinder hinten, damit die Balance bleibt."]],"brake_sharp":[["master_front",1,3,"Größerer Hauptbremszylinder vorne: du brauchst mehr Fußkraft für denselben Druck – das Pedal wird länger und feiner dosierbar."],["abs",1,1,"Etwas mehr ABS nimmt der ersten Bremsberührung die Spitze."]],"nervous":[["toe_front",0,3,"Weniger Spur-Öffnung vorne: das Auto fällt beim Antippen nicht mehr sofort in die Kurve."],["steer_ratio",1,2,"Indirektere Lenkübersetzung: mehr Lenkweg für denselben Einschlag, kleine Bewegungen wirken weniger."],["arb_front",-1,2,"Weicherer Stabi vorne: die Front baut Seitenführung weicher auf statt schlagartig."],["toe_rear",1,1,"Mehr Spur hinten stabilisiert das Heck beim Einlenken."]],"tyre_out_f":[["camber_front",1,3,"Mehr negativer Sturz vorne: der Reifen steht in der Kurve flacher auf, die Außenschulter wird entlastet."],["pressure_front",-1,1,"Etwas weniger Luftdruck vorne verteilt die Last besser über die Breite."]],"tyre_in_f":[["camber_front",-1,3,"Weniger negativer Sturz vorne: der Reifen steht geradeaus nicht mehr auf der Innenkante."]],"tyre_out_r":[["camber_rear",1,3,"Mehr negativer Sturz hinten: entlastet die Außenschulter in der Kurve."],["pressure_rear",-1,1,"Etwas weniger Luftdruck hinten."]],"tyre_in_r":[["camber_rear",-1,3,"Weniger negativer Sturz hinten: der Reifen läuft nicht mehr auf der Innenkante."]],"press_high":[["pressure_front",-1,3,"Kaltdruck vorne runter: der Warmdruck landet dann im Fenster."],["pressure_rear",-1,3,"Kaltdruck hinten runter."]],"press_low":[["pressure_front",1,3,"Kaltdruck vorne rauf, damit der Reifen den Zieldruck erreicht."],["pressure_rear",1,3,"Kaltdruck hinten rauf."]]},"DOWNSIDES":{"bias|-1":"Hinterräder blockieren früher, das Heck kann beim harten Bremsen unruhig werden.","bias|1":"Das Auto lenkt beim Bremsen schlechter ein, Vorderräder blockieren früher.","arb_front|-1":"Mehr Rollen, trägere Reaktion bei schnellen Richtungswechseln.","arb_front|1":"Weniger Grip vorne – mehr Untersteuern in langsamen Kurven.","arb_rear|-1":"Das Auto dreht in langsamen Kurven schlechter ein.","arb_rear|1":"Heck wird nervöser, am Ausgang mehr Übersteuern möglich.","spring_front|-1":"Mehr Nicken beim Bremsen, Aero-Plattform vorne weniger stabil.","spring_rear|-1":"Mehr Einfedern hinten, Aero-Plattform hinten weniger stabil.","rh_front|-1":"Aufsetzen auf Bodenwellen und Kerbs wahrscheinlicher.","rh_front|1":"Weniger Abtrieb vorne, etwas mehr Untersteuern in schnellen Kurven.","rh_rear|-1":"Aero-Druck wandert nach hinten – in schnellen Kurven etwas mehr Untersteuern.","rh_rear|1":"Heck wird in schnellen Kurven leichter, etwas mehr Luftwiderstand.","wing|-1":"Weniger Abtrieb hinten – das Heck wird in schnellen Kurven leichter.","wing|1":"Mehr Luftwiderstand, weniger Topspeed auf den Geraden.","tc|-1":"Mehr Wheelspin möglich, Hinterreifen werden stärker beansprucht.","tc|1":"Das System regelt früher ab – am Ausgang etwas weniger Vortrieb.","abs|1":"Etwas längerer Bremsweg, weil das ABS früher eingreift.","camber_front|1":"Mehr Verschleiß an der Reifen-Innenkante, etwas schlechteres Bremsen.","camber_front|-1":"Weniger Grip vorne in schnellen Kurven.","camber_rear|-1":"Etwas weniger seitlicher Grip hinten.","toe_front|-1":"Etwas unruhiger auf der Geraden, etwas mehr Reifenverschleiß.","toe_rear|1":"Das Auto dreht etwas schlechter ein, minimal mehr Luftwiderstand.","diff_preload|-1":"Beim Beschleunigen dreht das kurveninnere Rad leichter durch.","lsc_front|-1":"Mehr Nicken beim Bremsen, Front taucht tiefer ein.","lsc_front|1":"Front wird beim Bremsen härter, weniger Grip vorne beim Einlenken.","lsr_rear|1":"Heck kann beim Einlenken leichter ausbrechen.","lsr_rear|-1":"Das Auto dreht beim Einlenken etwas schlechter.","lsc_rear|1":"Weniger Traktion beim Beschleunigen.","lsc_rear|-1":"Heck sackt beim Beschleunigen stärker ein, Aero-Plattform unruhiger.","lsr_front|-1":"Front hebt sich beim Beschleunigen langsamer – kann am Ausgang schieben verstärken, wenn übertrieben.","lsr_front|1":"Das Auto lenkt am Ausgang etwas schwerer.","hsc_front|-1":"Auf glattem Asphalt etwas mehr Bewegung, Plattform weniger stabil.","hsc_rear|-1":"Auf glattem Asphalt etwas mehr Bewegung, Plattform weniger stabil.","hsr_front|1":"Nach einem Kerb bleibt die Front einen Moment länger eingefedert – bei zu viel springt sie über schnelle Schlagfolgen.","hsr_rear|1":"Nach einem Kerb bleibt das Heck einen Moment länger eingefedert – bei zu viel verliert es auf Rüttelstrecken Traktion.","hsr_front|-1":"Die Front schwingt nach Schlägen länger nach.","hsr_rear|-1":"Das Heck schwingt nach Schlägen länger nach.","spring_front|1":"Weniger mechanischer Grip vorne, das Auto springt auf Kerbs mehr.","spring_rear|1":"Weniger mechanischer Grip hinten, etwas weniger Traktion am Ausgang.","bump_front|1":"Die Front darf tiefer einfedern – bei Abtrieb sinkt sie weiter ab, die Aero-Plattform wird etwas weicher.","bump_rear|1":"Das Heck darf tiefer einfedern – bei Abtrieb sinkt es weiter ab.","pressure_front|-1":"Reifen werden langsamer warm. Den warmen Druck nach ein paar Runden prüfen – zu wenig macht die Front schwammig.","pressure_rear|-1":"Reifen werden langsamer warm. Den warmen Druck nach ein paar Runden prüfen – zu wenig macht das Heck schwammig.","master_front|-1":"Das Pedal wird kürzer und bissiger - Blockieren kommt schneller.","master_front|1":"Du brauchst spürbar mehr Fußkraft für dieselbe Verzögerung.","steer_ratio|1":"Mehr Lenkarbeit, besonders in engen Kurven und beim Gegenlenken.","camber_front|0":"","pressure_front|1":"Weniger Aufstandsfläche - der Reifen wird schneller heiß in der Mitte.","pressure_rear|1":"Weniger Aufstandsfläche hinten, etwas weniger Traktion.","steer_ratio|-1":"Das Auto reagiert nervöser, kleine Lenkfehler wirken sich stärker aus.","caster_front|1":"Die Lenkung wird schwerer.","toe_front|0":"Das Auto lenkt einen Hauch träger ein.","toe_rear|0":"Das Heck wird beim Einlenken und Bremsen etwas lebendiger – nicht zu weit gehen.","rh_front|0":""},"DOWNSIDES_GOAL":{"topspeed|rh_front":"Nur so lange tiefer, wie es nicht aufsetzt. Setzt die Front auf Bodenwellen oder bei Topspeed auf, eine Stufe zurück.","topspeed|rh_rear":"Nur so lange tiefer, wie es nicht aufsetzt. Immer zusammen mit der Front ändern, sonst verschiebt sich die Balance."},"LABEL_CAT":{"bias":"Bremsbalance","arb_front":"Stabi vorne","arb_rear":"Stabi hinten","spring_front":"Federrate vorne","spring_rear":"Federrate hinten","rh_front":"Fahrzeughöhe vorne","rh_rear":"Fahrzeughöhe hinten","wing":"Heckflügel","tc":"Traktionskontrolle","abs":"ABS","camber_front":"Sturz vorne","camber_rear":"Sturz hinten","toe_front":"Spur vorne","toe_rear":"Spur hinten","diff_preload":"Diff-Vorspannung","lsc_front":"Druckstufe langsam vorne","lsc_rear":"Druckstufe langsam hinten","hsc_front":"Druckstufe schnell vorne","hsc_rear":"Druckstufe schnell hinten","lsr_front":"Zugstufe langsam vorne","lsr_rear":"Zugstufe langsam hinten","hsr_front":"Zugstufe schnell vorne","hsr_rear":"Zugstufe schnell hinten","bump_front":"Anschlaggummi-Abstand vorne","bump_rear":"Anschlaggummi-Abstand hinten","pressure_front":"Luftdruck kalt vorne","pressure_rear":"Luftdruck kalt hinten","steer_ratio":"Lenkübersetzung","caster_front":"Nachlauf vorne","master_front":"Hauptbremszylinder vorne","master_rear":"Hauptbremszylinder hinten"},"KEY_DE":[["arbblades?","Stabi (Blätter)"],["arb|antiroll","Stabi"],["springrate","Federrate"],["rideheight","Fahrzeughöhe"],["camber","Sturz"],["toe","Spur"],["wing","Heckflügel"],["brakepressurebias|brakebias","Bremsbalance"],["tractioncontrol|tcsetting","Traktionskontrolle"],["abssetting|^abs","ABS"],["preload","Vorspannung"],["lowspeedcompression|lscomp","Druckstufe langsam"],["highspeedcompression|hscomp","Druckstufe schnell"],["lowspeedrebound|lsrebound|lsreb|lsrbd","Zugstufe langsam"],["highspeedrebound|hsrebound|hsreb|hsrbd","Zugstufe schnell"],["startingpressure|coldpressure","Luftdruck kalt"],["lasthotpressure","Luftdruck warm (zuletzt)"],["cornerweight","Radlast"],["crossweight","Diagonalgewicht"],["fuellevel","Tankfüllung"],["bumprubbergap","Anschlaggummi-Abstand"],["brakepads","Bremsbeläge"],["lasttemps","Reifentemperatur zuletzt (außen, Mitte, innen)"],["treadremaining","Profil übrig"],["frontrhatspeed","Höhe vorne bei Tempo"],["rearrhatspeed","Höhe hinten bei Tempo"],["frontdownforce","Abtrieb-Anteil vorne"],["frontmastercyl","Hauptbremszylinder vorne"],["rearmastercyl","Hauptbremszylinder hinten"],["throttleshape","Gaskennlinie"],["dashdisplay","Display-Seite"],["enginemap|enginebrak","Motorkennfeld / Motorbremse"],["gearstack|gearratio","Getriebeübersetzung"],["finaldrive","Achsübersetzung"]],"CORNER_DE":{"leftfront":"vorne links","rightfront":"vorne rechts","leftrear":"hinten links","rightrear":"hinten rechts","front":"vorne","rear":"hinten","frontdampers":"Dämpfer vorne","reardampers":"Dämpfer hinten"},"GROUP_DE":{"tires":"Reifen","tiresaero":"Reifen & Aero","chassis":"Fahrwerk","dampers":"Dämpfer","drivetrain":"Antrieb","brakessystem":"Bremsen","systems":"Systeme","incardials":"Einstellungen im Auto","aero":"Aero","suspension":"Fahrwerk","brakes":"Bremsen","aerobalancecalc":"Aero-Rechner (nur Anzeige)","aerocalculator":"Aero-Rechner (nur Anzeige)"},"FT":{"WORTSCHATZ":["untersteuern","untersteuert","übersteuern","übersteuert","schiebt","schieben","heck","front","vorne","hinten","bremsen","bremse","anbremsen","einlenken","eingang","ausgang","beschleunigen","scheitel","scheitelpunkt","kurve","kurven","blockieren","blockiert","durchdrehen","traktion","nervös","träge","lenkung","lenkrad","kerbs","randsteine","bodenwellen","springt","aufsetzen","gerade","geraden","topspeed","reifen","rutscht","rutschen","dreht","drehen","gegenlenken","langsam","langsamen","langsamer","schnell","schnelle","schnellen","schneller","instabil","unruhig","richtungswechsel","schikane","haarnadel","haarnadeln","temperatur","luftdruck","pedal","überholen","ausbrechen","bricht","eindrehen","geradeaus","beim","gasgeben","lupfen","wankt","schwammig","abflug","kommt","rausbeschleunigen","geworden","kurvenausgang","kurveneingang","kurvenmitte","radieren","radiert","rausfahren","reinfahren","wegnehmen","hinterachse","vorderachse","vorderreifen","hinterreifen","vorderräder","hinterräder","bremspunkt","mitte","durchdrehen","dreht","übersteuer","untersteuer","ausgangs","eingangs","anbremszone","bremszone","gaspedal","einlenkpunkt","abtrieb","überhitzen","überhitzt","wackelt","schlingert"],"KURZ":["heck","kommt","komm","front","vorne","gas","geht","räder","auto","rein","raus","kurve","nicht","beim","mitte","bremse"],"SYNONYME":{"arsch":"heck","hintern":"heck","popo":"heck","po":"heck","hinterteil":"heck","heckpartie":"heck","karre":"auto","kiste":"auto","wagen":"auto","bock":"auto","kutsche":"auto","fahrzeug":"auto","ecke":"kurve","ecken":"kurven","biegung":"kurve","kehre":"haarnadel","spitzkehre":"haarnadel","nich":"nicht","nit":"nicht","net":"nicht","ned":"nicht","nischt":"nicht","nix":"nicht","us":"untersteuert","os":"übersteuert","u.s.":"untersteuert","o.s.":"übersteuert","understeer":"untersteuert","understeers":"untersteuert","understeering":"untersteuert","push":"untersteuert","pushes":"untersteuert","tight":"untersteuert","oversteer":"übersteuert","oversteers":"übersteuert","oversteering":"übersteuert","loose":"übersteuert","snappy":"übersteuert","snap":"übersteuert","entry":"eingang","turnin":"einlenken","braking":"bremsen","brake":"bremsen","brakes":"bremsen","mid":"mitte","midcorner":"mitte","apex":"scheitel","exit":"ausgang","throttle":"gas","power":"gas","slow":"langsam","highspeed":"schnell","lift":"lupfen","liftoff":"lupfen","lockup":"blockiert","wheelspin":"durchdrehen","curbs":"kerbs","curb":"kerbs","kerb":"kerbs","bumps":"bodenwellen","bumpy":"bodenwellen","bottoming":"aufsetzen","gaspedal":"gas","vollgas":"gas","gasgeben":"gas geben","gasgebn":"gas geben","gasgebe":"gas geben","rausgehen":"rausfahren","rausgeht":"rausfahren","rauskommen":"rausfahren","rausbeschl":"rausbeschleunigen","reinlenken":"einlenken","reinbremsen":"anbremsen","anbremsphase":"anbremsen","einlenkphase":"einlenken","lupft":"lupfen","lupfe":"lupfen","lastwechseln":"lastwechsel","mittig":"mitte","kurvenmitte":"kurvenmitte"},"WAS":[["us","untersteu|schieb|geradeaus|will (\\w+ ){0,3}nicht (rein|um|rum|herum|einlenk|in die|richtig)|dreht nicht (ein|rein)|lenkt (nicht|schlecht|kaum) ein|kommt nicht (an den|zum) (scheitel|apex)|(front|vorne|vorderachse|vorderr\\w*)\\W+(\\w+\\W+){0,3}(rutsch|schieb|kein grip|wenig grip|haftet nicht|geht weg)|(trägt|treibt|drückt) (es |mich )?(nach )?(raus|aussen|außen)|muss (immer )?(mehr|weiter|stärker) lenken|zu viel lenk|understeer|push|radier|kommt nicht (rum|herum|um die|durch die)|nicht (rum|herum) ?(kommt|komme)|(front|vorne) (geht|schiebt|rutscht|haut) (weg|ab|raus)|fährt (mir )?(geradeaus|nach aussen|nach außen)|lenkt nicht|(mehr|kein|zu wenig) grip (vorne|vorn|an der front)|vorne (mehr|kein|zu wenig) grip"],["os","übersteu|heck\\W+(\\w+\\W+){0,3}(kommt|bricht|rutscht|dreht|schwänzel|leicht|weg|tanz|wackel|überhol|aus)|hinten\\W+(\\w+\\W+){0,3}(rutscht|kommt|bricht|weg|leicht|dreht)|hinterachse\\W+(\\w+\\W+){0,3}(rutscht|weg|kommt)|dreht (sich|mich|weg|ein zu stark|zu stark ein|zu sehr ein)|gegenlenk|\\bquer\\b|drift|\\bspin|dreher|ausbrech|bricht aus|oversteer|\\bloose\\b|kreiselt|rotiert zu|(?<!nicht )dreht (er |sie |es |das auto |mich )?(zu |stark |sehr |extrem )*(ein|rein)\\b|heck (schwimmt|wandert|wird leicht)|hinten (schwimmt|leicht|kommt)|wird hinten leicht|kommt (mir |dir |uns |ihm )?(der |das |die )?(heck|hinten|hinterachse)|(mehr|kein|zu wenig) grip hinten|hinten (mehr|kein|zu wenig) grip"],["lockup","blockier|bremsplatt|räder (stehen|bleiben stehen)|abs regelt (dauernd|ständig|immer)|\\block ?up"],["brake_soft","pedal\\W+(\\w+\\W+){0,3}(weich|lang|schwammig|matschig)|bremse\\W+(\\w+\\W+){0,2}(weich|schwammig)|langer pedalweg"],["brake_sharp","pedal\\W+(\\w+\\W+){0,3}(bissig|giftig|kurz|hart|zu direkt)|bremse\\W+(\\w+\\W+){0,2}(bissig|giftig)|schlecht dosier"],["brake_unruhig","(bremsen|bremse|anbremsen|bremszone)\\W+(\\w+\\W+){0,4}(unruhig|zieht|instabil|nervös|schlinger|wackel)|(unruhig|zieht|instabil|schlinger)\\W+(\\w+\\W+){0,3}(beim |zum )?(bremsen|anbremsen)"],["traction","durchdreh|dreh\\w* durch|wheel ?spin|keine traktion|wenig traktion|traktion\\W+(\\w+\\W+){0,2}(fehlt|schlecht|mies)|räder drehen|dreh\\w*\\W+(\\w+\\W+){0,3}durch\\b"],["steer","träge\\W+(\\w+\\W+){0,2}lenk|lenk\\w*\\W+(\\w+\\W+){0,3}(träge|indirekt|spät|schwammig|langsam)|reagiert (zu )?(spät|träge|langsam)"],["nervous","nervös|zuckig|zappel|kippelig|zu direkt|hektisch|twitchy"],["fast_stab","(schnellen|schnelle|highspeed) kurve\\w*\\W+(\\w+\\W+){0,4}(unsicher|nicht voll|trau|angst|instabil|unruhig)|trau mich nicht|unsicher in schnell"],["straight","gerade\\w*\\W+(\\w+\\W+){0,3}(unruhig|wander|zieht|nervös|instabil|schwimmt)|(unruhig|wandert|schwimmt) auf der gerade"],["kerbs","kerb|curb|randstein|bodenwell|\\bbumps?\\b|buckel|unebenheit|spring\\w*|hüpf"],["hop","setzt auf|aufsetz|hoppel|funken|porpois|wippt|schaukel|nachschwing"],["tyres","reifen\\W+(\\w+\\W+){0,3}(baut|bauen|lassen|gehen) (ab|nach|kaputt)|reifenabbau|abbau|werde (immer )?langsamer|langsamer geworden|(gegen|am|zum) (ende|schluss)\\W+(\\w+\\W+){0,2}langsamer|reifen\\W+(\\w+\\W+){0,2}(baut|bauen|lassen|lässt|gehen|geht)\\W+(\\w+\\W+){0,4}(ab|nach|kaputt|ein)\\b|(grip|haftung)\\W+(\\w+\\W+){0,3}(lässt|geht|baut) (nach|ab|weg)|reifen\\W+(\\w+\\W+){0,5}(bauen|baut|gehen|geht)\\W+(\\w+\\W+){0,3}ab\\b|reifen\\W+(\\w+\\W+){0,3}(zu )?(heiss|heiß|warm|überhitz)|nach (ein paar|einigen|\\d+) runden (langsamer|schlechter|weg)|überhitz"],["press_low","reifen\\W+(\\w+\\W+){0,3}(nicht warm|kalt|kein temp)|druck\\W+(\\w+\\W+){0,2}(zu )?(niedrig|tief)"],["press_high","druck\\W+(\\w+\\W+){0,2}(zu )?(hoch|steigt)"],["topspeed","topspeed|top speed|endgeschwindig|(langsam|lahm|verliere|verlier)\\w*\\W+(\\w+\\W+){0,3}(gerade|geraden)|gerade\\w*\\W+(\\w+\\W+){0,3}(langsam|lahm|verliere)|windschatten|überholt mich auf der gerade"],["grip","(?<!vorne )(?<!hinten )(kein|keinen|zu wenig|null|wenig) grip(?! vorne| vorn| hinten)|rutscht (überall|alles|nur)|wie auf eis|klebt nicht|(?<!vorne )(?<!hinten )mehr (grip|haftung)(?! vorne| vorn| hinten)|grip fehlt|zu wenig haftung|grip ?verlust|verlier\\w*\\W+(\\w+\\W+){0,2}grip|grip\\W+(\\w+\\W+){0,2}verlier"],["direction","richtungswechsel|schikane\\w*\\W+(\\w+\\W+){0,3}(träge|langsam|schwer)|wankt|wankt\\b|links.?rechts|umlegen"]],"TEMP":"(innen|innenkante|aussen|außen|aussenkante|außenkante|schulter)\\W+(\\w+\\W+){0,3}(heiss|heiß|warm|zu heiss|überhitz)|(heiss|heiß)\\W+(\\w+\\W+){0,2}(innen|aussen|außen)","PHASE":[["lift","gas weg|vom gas|lupf|gas lupf|gas zu(rück)?nehmen|gas raus|lastwechsel|lift"],["entry","brems|einlenk|eingang|kurveneingang|turn.?in|reinfahr|rein in|in die kurve rein|anfang der kurve|beim reinfahren|einfahrt|reinlenk|anbrems|trail"],["mid","mitte|scheitel|apex|durch die kurve|in der kurve|rollen|mittendrin|mid"],["exit","ausgang|rausbeschleunig|beschleunig|gas ?geb|aufs gas|am gas|gas an|rausfahr|raus aus|herausbeschleunig|kurvenausgang|exit|traktion|rausgeh|aus der kurve raus"]],"LANGSAM":"langsam|\\beng|haarnadel|slow|hairpin|spitzkehre|1\\.? ?gang|2\\.? ?gang|ersten gang|zweiten gang|schikane|90 grad","SCHNELL":"schnell|highspeed|fast corner|high speed|hohem tempo|lang gezogen|langgezogen|5\\.? ?gang|6\\.? ?gang|vollgas|bergab|bei tempo","STARK":"extrem|sehr|total|massiv|brutal|krass|heftig|ständig|immer|jede kurve|unfahrbar|stark|richtig|!!|komplett|mega|voll","LEICHT":"leicht|etwas|bisschen|bissl|wenig\\b|manchmal|ab und zu|kaum|minimal|teilweise","OK":"kein problem|passt|ist gut|ist ok|\\bok\\b|stört nicht|stört mich nicht|alles gut","SCHNELLER":"\\bschneller\\b|schneller werden|mehr pace|mehr speed|mehr tempo|zeit (finden|holen|gutmachen)|\\bzu langsam\\b","PHASE_TEXT":{"entry":"beim Bremsen/Einlenken","mid":"in der Kurvenmitte","exit":"beim Gasgeben am Ausgang","lift":"beim Gas-Wegnehmen"},"WAS_OPTIONEN":{"entry":[["Front schiebt (Untersteuern)","us_entry"],["Heck kommt (Übersteuern)","os_entry"],["Räder blockieren","lockup"],["unruhig, zieht zur Seite","brake_stab"]],"mid":[["Front schiebt, langsame Kurven","us_mid_slow"],["Front schiebt, schnelle Kurven","us_mid_fast"],["Heck kommt, langsame Kurven","os_mid_slow"],["Heck kommt, schnelle Kurven","os_mid_fast"]],"exit":[["Front schiebt (Untersteuern)","us_exit"],["Heck kommt (Übersteuern)","os_exit"],["Räder drehen durch","traction"]],"lift":[["Heck kommt (Übersteuern)","os_lift"],["Front schiebt (Untersteuern)","us_lift"]]},"HILFE":"Beschreib es so, wie du es im Auto erlebst – WAS passiert und WANN. Zum Beispiel: „Beim Einlenken schiebt die Front geradeaus“, „Beim Gasgeben kommt das Heck“, „Über die Kerbs springt das Auto“, „Auf der Geraden bin ich langsamer als die anderen“."},"UNWICHTIG":"^(lasttemps|lasthotpressure|treadremaining|updatecount)"};

  /* ================================================================ Python-Nachbau: Zahlen */
  // round(v, n) wie Python: genau halbe Werte auf die gerade Ziffer
  function pyRound(v, n) {
    n = n || 0;
    if (typeof v !== "number" || !Number.isFinite(v)) return v;
    const f = Math.pow(10, n), x = Math.abs(v) * f, fr = x - Math.floor(x);
    if (Math.abs(fr - 0.5) > 1e-7 || Math.abs(v) >= 1e15) return Number(v.toFixed(n));
    const s = Math.abs(v).toFixed(100), p = s.indexOf(".");
    const rest = s.slice(p + 1 + n);
    if (!/^50*$/.test(rest)) return Number(v.toFixed(n));
    const A = n ? s.slice(0, p + 1 + n) : s.slice(0, p);
    let r = Number(A);
    if (Number(A[A.length - 1]) % 2 === 1) r = Number((r + 1 / f).toFixed(n));
    return v < 0 ? -r : r;
  }
  // f"{v:.nf}"
  const fmtF = (v, n) => { const s = Math.abs(pyRound(v, n)).toFixed(n); return (v < 0 || Object.is(v, -0)) ? "-" + s : s; };
  // round(v, n) mit None für nicht endliche Werte (Liste)
  const rund = (arr, n) => arr == null ? null : Array.from(arr, v => Number.isFinite(v) ? pyRound(v, n) : null);
  const median = a => { const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  // str(v) wie Python (Setup-Werte kommen fast immer als Text)
  function pyStr(v) {
    if (typeof v === "string") return v;
    if (v === true) return "True";
    if (v === false) return "False";
    if (v == null) return "None";
    if (typeof v === "number") return Number.isInteger(v) ? String(v) : String(v);
    return JSON.stringify(v);
  }
  const istDict = v => v !== null && typeof v === "object" && !Array.isArray(v);
  const einmal = arr => Array.from(new Set(arr));   // dict.fromkeys(...)

  /* ================================================================ numpy-Nachbau */
  function suche(x, xp) {
    const n = xp.length;
    if (x < xp[0]) return -1;
    if (x > xp[n - 1]) return n;
    let lo = 0, hi = n - 1;
    if (x >= xp[hi]) return hi;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (xp[mid] <= x) lo = mid; else hi = mid; }
    return lo;
  }
  function interp1(x, xp, fp) {
    const n = xp.length;
    if (Number.isNaN(x)) return x;
    if (n === 1) return fp[0];
    const j = suche(x, xp);
    if (j === -1) return fp[0];
    if (j === n) return fp[n - 1];
    if (j === n - 1) return fp[j];
    if (xp[j] === x) return fp[j];
    const slope = (fp[j + 1] - fp[j]) / (xp[j + 1] - xp[j]);
    let r = slope * (x - xp[j]) + fp[j];
    if (Number.isNaN(r)) {
      r = slope * (x - xp[j + 1]) + fp[j + 1];
      if (Number.isNaN(r) && fp[j] === fp[j + 1]) r = fp[j];
    }
    return r;
  }
  function interp(xs, xp, fp) { const out = new Float64Array(xs.length); for (let i = 0; i < xs.length; i++) out[i] = interp1(xs[i], xp, fp); return out; }
  function linspace(n) { const g = new Float64Array(n), step = 1 / (n - 1); for (let i = 0; i < n; i++) g[i] = i * step; g[n - 1] = 1; return g; }
  function searchsortedLinks(d, x) { let lo = 0, hi = d.length; while (lo < hi) { const m = (lo + hi) >> 1; if (d[m] < x) lo = m + 1; else hi = m; } return lo; }
  function pymod(a, b) { let m = a % b; if (m !== 0 && ((b < 0) !== (m < 0))) m += b; return m; }
  function unwrap(p) {
    const n = p.length, up = Float64Array.from(p);
    let kum = 0;
    for (let i = 1; i < n; i++) {
      const dd = p[i] - p[i - 1];
      let ddmod = pymod(dd + Math.PI, 2 * Math.PI) - Math.PI;
      if (ddmod === -Math.PI && dd > 0) ddmod = Math.PI;
      let korr = ddmod - dd;
      if (Math.abs(dd) < Math.PI) korr = 0;
      kum += korr;
      up[i] = p[i] + kum;
    }
    return up;
  }
  function gradient(f) {
    const n = f.length, g = new Float64Array(n);
    if (n < 2) return g;
    g[0] = f[1] - f[0]; g[n - 1] = f[n - 1] - f[n - 2];
    for (let i = 1; i < n - 1; i++) g[i] = (f[i + 1] - f[i - 1]) / 2;
    return g;
  }
  const nanToNum = v => Number.isNaN(v) ? 0 : v === Infinity ? Number.MAX_VALUE : v === -Infinity ? -Number.MAX_VALUE : v;
  function nanMin(arr) { let m = Infinity; for (const v of arr) { if (Number.isNaN(v)) return NaN; if (v < m) m = v; } return m; }
  function argmin(arr, lo, hi) {   // erstes Minimum, NaN zählt als Minimum (wie numpy)
    let b = lo;
    for (let i = lo; i < hi; i++) { if (Number.isNaN(arr[i])) return i; if (arr[i] < arr[b]) b = i; }
    return b;
  }
  const mean = arr => { let s = 0; for (const v of arr) s += v; return s / arr.length; };

  /* ================================================================ reference.py: Runde laden */
  const BRAKE_ON = 0.08, THROTTLE_ON = 0.50, MERGE_GAP_M = 40.0, MIN_BRAKE_M = 4.0, WIN_VOR_M = 180.0, WIN_NACH_M = 140.0;
  const NEEDED = ["Speed", "LapDistPct", "Brake", "Throttle", "Gear"];
  const SPALTEN = ["Speed", "LapDistPct", "Brake", "Throttle", "Gear", "SteeringWheelAngle", "RPM", "Lat", "Lon", "Yaw"];

  function csvZeile(z) {
    if (z.indexOf('"') < 0) return z.split(",");
    const out = []; let f = "", q = false;
    for (let i = 0; i < z.length; i++) {
      const c = z[i];
      if (q) { if (c === '"') { if (z[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
      else if (c === '"') q = true;
      else if (c === ",") { out.push(f); f = ""; }
      else f += c;
    }
    out.push(f);
    return out;
  }
  function zahl(s) { if (s == null) return NaN; const t = s.trim(); if (!t) return NaN; const v = Number(t); if (!Number.isNaN(v)) return v; const l = t.toLowerCase(); return l === "true" ? 1 : l === "false" ? 0 : NaN; }

  function csvLesen(text) {
    if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
    const zeilen = text.split(/\r\n|\n|\r/).filter(z => z.trim() !== "");
    if (!zeilen.length) throw new Error("Die Datei ist leer");
    const kopf = csvZeile(zeilen[0]);
    const idx = {};
    for (const s of SPALTEN) { const i = kopf.indexOf(s); if (i >= 0) idx[s] = i; }
    const missing = NEEDED.filter(c => !(c in idx));
    if (missing.length) throw new Error("In der Datei fehlen diese Spalten: " + missing.join(", "));
    const n = zeilen.length - 1, cols = {};
    for (const s in idx) cols[s] = new Float64Array(n);
    for (let r = 0; r < n; r++) {
      const f = csvZeile(zeilen[r + 1]);
      for (const s in idx) cols[s][r] = zahl(f[idx[s]]);
    }
    return { cols, n };
  }

  function sicherName(name) {
    name = String(name || "runde.csv").split(/[\\/]/).pop() || "runde.csv";
    let out = Array.from(name, ch => (/[\p{L}\p{N}]/u.test(ch) || " -_.()".includes(ch)) ? ch : "_").join("").trim() || "runde.csv";
    return out.toLowerCase().endsWith(".csv") ? out : out + ".csv";
  }

  function ausDateiname(name) {
    const clean = name.replace(/\.csv$/i, "").replace(/_/g, " ");
    const parts = clean.split(" - ").map(p => p.replace(/\s+/g, " ").trim()).filter(Boolean);
    let car = "?", track = "?", laptime = "?";
    for (let i = 0; i < parts.length; i++) {
      const m = /^(\d{1,2})[ :.](\d{2})[ :.](\d{3})$/.exec(parts[i]);
      if (m) { laptime = `${m[1]}:${m[2]}.${m[3]}`; if (i >= 2) { car = parts[i - 2]; track = parts[i - 1]; } break; }
    }
    if (car === "?" && parts.length >= 4) { car = parts[2]; track = parts[3]; }
    return [car, track, laptime];
  }

  function laengeAusGps(c) {
    if (!c.Lat || !c.Lon) return 4000.0;
    const lat = [], lon = [];
    for (let i = 0; i < c.Lat.length; i++) {
      const a = c.Lat[i], b = c.Lon[i];
      if (!(Math.abs(a) < 1e-9 && Math.abs(b) < 1e-9)) { lat.push(a * (Math.PI / 180)); lon.push(b * (Math.PI / 180)); }
    }
    if (lat.length < 50) return 4000.0;
    let m = 0;
    for (let i = 1; i < lat.length; i++) {
      const dlat = lat[i] - lat[i - 1], dlon = lon[i] - lon[i - 1];
      let a = Math.sin(dlat / 2) ** 2 + Math.cos(lat[i - 1]) * Math.cos(lat[i]) * Math.sin(dlon / 2) ** 2;
      a = Math.min(1, Math.max(0, a));
      m += 6371000 * 2 * Math.asin(Math.sqrt(a));
    }
    return (500 < m && m < 30000) ? m : 4000.0;
  }

  function gangAm(gear, idx) {
    const w = [];
    for (let i = Math.max(0, idx - 3); i < Math.min(gear.length, idx + 4); i++) { const g = Math.trunc(gear[i]); if (g > 0) w.push(g); }
    if (!w.length) return Math.trunc(gear[idx]);
    return pyRound(median(w), 0);
  }

  function zonenFinden(c, track_length) {
    const d = c.LapDistPct, thr = c.Throttle, speed = c.Speed, gear = c.Gear, n = d.length;
    const brake = Array.from(c.Brake, v => v > BRAKE_ON);
    let raw = [], i = 0;
    while (i < n) {
      if (brake[i]) { let j = i; while (j + 1 < n && brake[j + 1]) j++; raw.push([i, j]); i = j + 1; }
      else i++;
    }
    const L = Math.max(Number(track_length || 0), 500.0);
    raw = raw.filter(z => (d[z[1]] - d[z[0]]) * L >= MIN_BRAKE_M);
    const mergePct = MERGE_GAP_M / L, merged = [];
    for (const z of raw) {
      if (merged.length && d[z[0]] - d[merged[merged.length - 1][1]] < mergePct) merged[merged.length - 1][1] = z[1];
      else merged.push([z[0], z[1]]);
    }
    const zones = merged.map(([i, j], idx) => {
      let k = j;
      while (k < n - 1) {
        if (thr[k] > THROTTLE_ON && thr[Math.min(k + 6, n - 1)] > THROTTLE_ON) break;
        k++;
      }
      const apex = argmin(speed, i, k + 1);
      return { nr: idx + 1, brake_pct: d[i], brake_end_pct: d[j], throttle_pct: d[k], apex_pct: d[apex],
        v_in: speed[i], v_min: speed[apex], gear_apex: gangAm(gear, apex) };
    });
    zones.forEach((z, idx) => {
      let start = z.brake_pct - WIN_VOR_M / L, end = z.throttle_pct + WIN_NACH_M / L;
      if (idx > 0) start = Math.max(start, zones[idx - 1].throttle_pct + 5.0 / L);
      if (idx < zones.length - 1) end = Math.min(end, zones[idx + 1].brake_pct - 5.0 / L);
      z.win_start = Math.max(0.0, start);
      z.win_end = Math.min(1.0, Math.max(end, z.throttle_pct + 2.0 / L));
    });
    return zones;
  }

  // Lap(path): eine Runde mit allen Kanälen
  function rundeAus(text, name) {
    const t = csvLesen(text);
    const d0 = t.cols.LapDistPct;
    const breaks = [0];
    for (let i = 1; i < d0.length; i++) if (d0[i] < d0[i - 1] - 0.5) breaks.push(i);
    breaks.push(d0.length);
    let best = [breaks[0], breaks[1]];
    for (let s = 1; s < breaks.length - 1; s++) if (breaks[s + 1] - breaks[s] > best[1] - best[0]) best = [breaks[s], breaks[s + 1]];
    if (best[1] - best[0] < 2) throw new Error("In der Datei steht keine Runde");
    const cols = {};
    for (const k in t.cols) cols[k] = t.cols[k].slice(best[0], best[1]);
    for (const k of ["Brake", "Throttle"]) cols[k] = cols[k].map(v => Number.isNaN(v) ? v : Math.min(1, Math.max(0, v)));
    const [car, track, laptime] = ausDateiname(name);
    const track_length = laengeAusGps(cols);
    return { name, cols, car, track, laptime, track_length, zones: zonenFinden(cols, track_length),
      label() { return `${this.car} | ${this.track} | ${this.laptime}`; } };
  }

  function toXY(lap, lat0, lon0) {
    const c = lap.cols;
    if (!c.Lat || !c.Lon) return [null, null];
    const n = c.Lat.length, x = new Float64Array(n), y = new Float64Array(n), k = Math.cos(lat0 * (Math.PI / 180)) * 111320.0;
    for (let i = 0; i < n; i++) {
      const la = c.Lat[i], lo = c.Lon[i];
      if (Math.abs(la) < 1e-9 && Math.abs(lo) < 1e-9) { x[i] = NaN; y[i] = NaN; continue; }
      x[i] = (lo - lon0) * k; y[i] = (la - lat0) * 110540.0;
    }
    return [x, y];
  }
  function gpsUrsprung(lap) {
    const c = lap.cols;
    if (!c.Lat) return null;
    const la = [], lo = [];
    const lon = c.Lon || new Float64Array(c.Lat.length).fill(NaN);
    for (let i = 0; i < c.Lat.length; i++) {
      const a = c.Lat[i], b = lon[i];
      if (Number.isFinite(a) && Number.isFinite(b) && !(Math.abs(a) < 1e-9 && Math.abs(b) < 1e-9)) { la.push(a); lo.push(b); }
    }
    return la.length ? [mean(la), mean(lo)] : null;
  }

  /* ================================================================ linie.py: Linie ohne GPS */
  const DRIFT_FENSTER_M = 500.0;
  function rekonstruieren(lap, grid, L) {
    const c = lap.cols;
    if (!c.Yaw) return [null, null];
    const d = c.LapDistPct, yawRoh = c.Yaw;
    const fin = Array.from(yawRoh).filter(v => !Number.isNaN(v));
    if (!Array.from(yawRoh).some(Number.isFinite)) return [null, null];
    const m = mean(fin), sd = Math.sqrt(mean(fin.map(v => (v - m) ** 2)));
    if (sd < 1e-3) return [null, null];
    const yaw = unwrap(Float64Array.from(yawRoh, nanToNum));
    const n = d.length, x = new Float64Array(n), y = new Float64Array(n);
    for (let i = 1; i < n; i++) { const ds = (d[i] - d[i - 1]) * L; x[i] = x[i - 1] + ds * Math.cos(yaw[i - 1]); y[i] = y[i - 1] + ds * Math.sin(yaw[i - 1]); }
    const span = Math.max(d[n - 1] - d[0], 1e-6), fx = x[n - 1] - x[0], fy = y[n - 1] - y[0];
    for (let i = 0; i < n; i++) { const t = (d[i] - d[0]) / span; x[i] -= t * fx; y[i] -= t * fy; }
    return [interp(grid, d, x), interp(grid, d, y)];
  }
  function ausrichten(px, py, qx, qy) {
    const n = px.length, ok = [];
    for (let i = 0; i < n; i++) if (Number.isFinite(px[i]) && Number.isFinite(py[i]) && Number.isFinite(qx[i]) && Number.isFinite(qy[i])) ok.push(i);
    const qmx = mean(ok.map(i => qx[i])), qmy = mean(ok.map(i => qy[i]));
    let best = null;
    for (const spiegel of [false, true]) {
      const sy = spiegel ? -1 : 1;
      const pmx = mean(ok.map(i => px[i])), pmy = mean(ok.map(i => sy * py[i]));
      let hxx = 0, hxy = 0, hyx = 0, hyy = 0;
      for (const i of ok) { const ax = px[i] - pmx, ay = sy * py[i] - pmy, bx = qx[i] - qmx, by = qy[i] - qmy; hxx += ax * bx; hxy += ax * by; hyx += ay * bx; hyy += ay * by; }
      const th = Math.atan2(hxy - hyx, hxx + hyy), co = Math.cos(th), si = Math.sin(th);
      const ox = new Float64Array(n), oy = new Float64Array(n);
      for (let i = 0; i < n; i++) { const ax = px[i] - pmx, ay = sy * py[i] - pmy; ox[i] = co * ax - si * ay + qmx; oy[i] = si * ax + co * ay + qmy; }
      let err = 0;
      for (const i of ok) err += (ox[i] - qx[i]) ** 2 + (oy[i] - qy[i]) ** 2;
      err /= ok.length;
      if (best === null || err < best[0]) best = [err, ox, oy];
    }
    return [best[1], best[2], Math.sqrt(best[0])];
  }
  function glatt(v, n) {
    n = Math.max(3, Math.trunc(n) | 1);
    const h = n >> 1, len = v.length, out = new Float64Array(len);
    const p = new Float64Array(len + 2 * h);
    for (let i = 0; i < h; i++) p[i] = v[len - h + i];
    p.set(v, h);
    for (let i = 0; i < h; i++) p[h + len + i] = v[i];
    for (let i = 0; i < len; i++) { let s = 0; for (let k = 0; k < n; k++) s += p[i + k] * (1 / n); out[i] = s; }
    return out;
  }
  function linieFuer(lap, grid, L, refX, refY) {
    let [x, y] = rekonstruieren(lap, grid, L);
    if (x === null) return [null, null, null];
    let fehler;
    [x, y, fehler] = ausrichten(x, y, refX, refY);
    const schritt = L / Math.max(grid.length - 1, 1), n = DRIFT_FENSTER_M / schritt;
    const dx = glatt(x.map((v, i) => v - refX[i]), n), dy = glatt(y.map((v, i) => v - refY[i]), n);
    return [x.map((v, i) => v - dx[i]), y.map((v, i) => v - dy[i]), fehler];
  }

  /* ================================================================ vergleich.py: Streckenvergleich */
  const N_PUNKTE = 1500;
  const nPunkte = L => Math.trunc(Math.min(6000, Math.max(N_PUNKTE, Number(L || 0) / 4.0)));
  function sek(z) { const m = /^(\d{1,2}):(\d{2})\.(\d{3})$/.exec(String(z || "")); return m ? Number(m[1]) * 60 + Number(m[2]) + Number(m[3]) / 1000.0 : null; }
  const hatGps = lap => gpsUrsprung(lap) !== null;
  function laenge(lap) {
    if (hatGps(lap)) return lap.track_length;
    const T = sek(lap.laptime);
    if (!T) return lap.track_length;
    const d = lap.cols.LapDistPct, v = lap.cols.Speed.map(x => Number.isNaN(x) ? x : Math.max(x, 1.0));
    let spu = 0;
    for (let i = 1; i < d.length; i++) spu += (d[i] - d[i - 1]) / ((v[i - 1] + v[i]) / 2.0);
    const L = spu > 0 ? T / spu : 0.0;
    return (500 < L && L < 30000) ? L : lap.track_length;
  }
  function info(lap) {
    const teile = lap.name.replace(/\.csv$/i, "").replace(/_/g, " ").split(" - ").map(p => p.trim()).filter(Boolean);
    let fahrer = "";
    for (let i = 0; i < teile.length; i++) {
      if (/^\d{1,2}[ :.]\d{2}[ :.]\d{3}$/.test(teile[i])) { fahrer = i >= 3 ? teile[i - 3] : ""; break; }
    }
    if (!fahrer && teile.length > 1) fahrer = teile[1];
    return { label: lap.label(), zeit: lap.laptime, datei: lap.name, fahrer, auto: lap.car, strecke: lap.track };
  }
  function kumZeit(lap, grid, L) {
    const d = lap.cols.LapDistPct, v = lap.cols.Speed.map(x => Number.isNaN(x) ? x : Math.max(x, 1.0));
    const t = new Float64Array(d.length);
    for (let i = 1; i < d.length; i++) t[i] = t[i - 1] + (d[i] * L - d[i - 1] * L) / ((v[i - 1] + v[i]) / 2.0);
    return interp(grid, d, t);
  }
  function kanal(lap, grid, spalte, faktor) {
    const v = lap.cols[spalte];
    if (!v) return null;
    if (!Array.from(v).some(Number.isFinite)) return null;
    const r = interp(grid, lap.cols.LapDistPct, v.map(nanToNum));
    for (let i = 0; i < r.length; i++) r[i] *= faktor;
    return r;
  }
  function gang(lap, grid) {
    const d = lap.cols.LapDistPct, g = lap.cols.Gear, n = g.length;
    return Array.from(grid, x => Math.trunc(g[Math.min(n - 1, Math.max(0, searchsortedLinks(d, x)))]));
  }
  function xyAufGrid(lap, grid, lat0, lon0) {
    const [x, y] = toXY(lap, lat0, lon0);
    if (x === null) return [null, null];
    const d = lap.cols.LapDistPct, dd = [], xx = [], yy = [];
    for (let i = 0; i < x.length; i++) if (Number.isFinite(x[i]) && Number.isFinite(y[i])) { dd.push(d[i]); xx.push(x[i]); yy.push(y[i]); }
    if (dd.length < 50) return [null, null];
    return [interp(grid, dd, xx), interp(grid, dd, yy)];
  }
  function seitlich(xa, ya, xb, yb, fenster) {
    fenster = fenster || 25;
    const n = xa.length, tx = gradient(xb), ty = gradient(yb), out = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      let bj = -1, bd = Infinity;
      for (let o = -fenster; o <= fenster; o++) {
        const J = Math.min(n - 1, Math.max(0, i + o));
        const dist = (xb[J] - xa[i]) ** 2 + (yb[J] - ya[i]) ** 2;
        if (Number.isNaN(dist)) { bj = J; break; }   // numpy: erstes NaN gewinnt
        if (bj < 0 || dist < bd) { bj = J; bd = dist; }
      }
      const j = bj;
      let tn = Math.hypot(tx[j], ty[j]);
      if (tn === 0) tn = 1.0;
      out[i] = (tx[j] * (ya[i] - yb[j]) - ty[j] * (xa[i] - xb[j])) / tn;
    }
    return out;
  }
  function erster(d, werte, schwelle, lo, hi) {
    for (let i = 0; i < d.length; i++) if (d[i] >= lo && d[i] <= hi && werte[i] > schwelle) return d[i];
    return null;
  }
  function gaspunkt(lap, lo, hi, halten) {
    halten = halten || 6;
    const c = lap.cols, dd = [], br = [], th = [];
    for (let i = 0; i < c.LapDistPct.length; i++) {
      const x = c.LapDistPct[i];
      if (x >= lo && x <= hi) { dd.push(x); br.push(c.Brake[i] > BRAKE_ON); th.push(c.Throttle[i] > THROTTLE_ON); }
    }
    const erst = br.indexOf(true);
    if (erst < 0) return null;
    for (let i = erst; i < dd.length; i++) {
      if (br[i]) continue;
      const e = Math.min(i + halten, dd.length);
      let alle = true, brems = false;
      for (let k = i; k < e; k++) { if (!th[k]) alle = false; if (br[k]) brems = true; }
      if (th[i] && alle && !brems) return dd[i];
    }
    return null;
  }
  function tipp(dt, ba, bb, ga, gb, vminA, vminB, vausA, vausB, L) {
    if (dt <= 0.02) return dt > -0.02 ? "passt" : "hier bist du schneller";
    const teile = [];
    if (ba !== null && bb !== null) {
      const dm = (ba - bb) * L;
      if (dm < -8) teile.push(`${fmtF(Math.abs(dm), 0)} m zu früh gebremst`);
      else if (dm > 8 && vminA !== null && vminB !== null && vminA < vminB - 3) teile.push("zu spät gebremst und überbremst");
    }
    if (vminA !== null && vminB !== null && vminA < vminB - 3) teile.push(`Scheitel ${fmtF(vminB - vminA, 0)} km/h langsamer`);
    if (ga !== null && gb !== null) { const dm = (ga - gb) * L; if (dm > 8) teile.push(`Gas ${fmtF(dm, 0)} m später`); }
    if (vausA < vausB - 3) teile.push(`Ausgang ${fmtF(vausB - vausA, 0)} km/h langsamer`);
    return teile.join(", ") || "Zeit über die ganze Kurve verteilt";
  }
  function kurven(a, b, grid, delta, L) {
    const out = [], zs = b.zones;
    const da = a.cols.LapDistPct, db = b.cols.LapDistPct;
    zs.forEach((z, i) => {
      let lo = i === 0 ? 0.0 : (zs[i - 1].throttle_pct + z.brake_pct) / 2.0;
      const hi = i === zs.length - 1 ? 1.0 : (z.throttle_pct + zs[i + 1].brake_pct) / 2.0;
      lo = Math.max(lo, z.brake_pct - 250.0 / L);
      const dt = interp1(hi, grid, delta) - interp1(lo, grid, delta);
      const ba = erster(da, a.cols.Brake, BRAKE_ON, lo, hi), bb = erster(db, b.cols.Brake, BRAKE_ON, lo, hi);
      const ga = gaspunkt(a, lo, hi), gb = gaspunkt(b, lo, hi);
      const sa = [], sb = [];
      for (let k = 0; k < da.length; k++) if (da[k] >= lo && da[k] <= hi) sa.push(a.cols.Speed[k]);
      for (let k = 0; k < db.length; k++) if (db[k] >= lo && db[k] <= hi) sb.push(b.cols.Speed[k]);
      const vminA = sa.length ? nanMin(sa) * 3.6 : null, vminB = sb.length ? nanMin(sb) * 3.6 : null;
      const vausA = interp1(hi, da, a.cols.Speed) * 3.6, vausB = interp1(hi, db, b.cols.Speed) * 3.6;
      out.push({
        nr: z.nr, lo: pyRound(lo, 5), hi: pyRound(hi, 5),
        m: pyRound(z.apex_pct * L),
        dt: pyRound(dt, 3),
        bremse_m: ba === null || bb === null ? null : pyRound((ba - bb) * L),
        gas_m: ga === null || gb === null ? null : pyRound((ga - gb) * L),
        vmin: [vminA === null ? null : pyRound(vminA), vminB === null ? null : pyRound(vminB)],
        vaus: [pyRound(vausA), pyRound(vausB)],
        gang: z.gear_apex,
        tipp: tipp(dt, ba, bb, ga, gb, vminA, vminB, vausA, vausB, L),
      });
    });
    return out;
  }
  const KANAELE = [["speed", "Speed", 3.6], ["gas", "Throttle", 100.0], ["bremse", "Brake", 100.0], ["lenkung", "SteeringWheelAngle", 57.2958], ["rpm", "RPM", 1.0]];

  function einzeln(a) {
    const L = laenge(a), grid = linspace(nPunkte(L)), ta = kumZeit(a, grid, L);
    const kan = {};
    for (const [name, spalte, f] of KANAELE) { const k = kanal(a, grid, spalte, f); if (k !== null) kan[name] = rund(k, 1); }
    kan.gang = gang(a, grid);
    let karte = null;
    if (hatGps(a)) {
      const [lat0, lon0] = gpsUrsprung(a), [x, y] = xyAufGrid(a, grid, lat0, lon0);
      if (x !== null) karte = { x: rund(x, 1), y: rund(y, 1), quelle: "gps" };
    } else {
      const [rx, ry] = rekonstruieren(a, grid, L);
      if (rx !== null) karte = { x: rund(rx, 1), y: rund(ry, 1), quelle: "berechnet" };
    }
    const kv = a.zones.map(z => ({ nr: z.nr, m: pyRound(z.apex_pct * L), bremse_m: pyRound(z.brake_pct * L), gas_m: pyRound(z.throttle_pct * L),
      v_ein: pyRound(z.v_in * 3.6), vmin: pyRound(z.v_min * 3.6), gang: z.gear_apex }));
    return { a: info(a), laenge: pyRound(L), m: Array.from(grid, p => pyRound(p * L, 1)), t: rund(ta, 3), kanaele: kan, karte, kurven: kv };
  }

  function vergleichen(a, b) {
    const L = hatGps(b) ? b.track_length : (hatGps(a) ? a.track_length : laenge(a));
    const grid = linspace(nPunkte(L));
    const ta = kumZeit(a, grid, L), tb = kumZeit(b, grid, L), delta = ta.map((v, i) => v - tb[i]);
    const kan = {};
    for (const [name, spalte, f] of KANAELE) {
      const ka = kanal(a, grid, spalte, f), kb = kanal(b, grid, spalte, f);
      if (ka !== null && kb !== null) kan[name] = [rund(ka, 1), rund(kb, 1)];
    }
    kan.gang = [gang(a, grid), gang(b, grid)];
    let karte = null, linie = null;
    const quelle = hatGps(b) ? b : (hatGps(a) ? a : null);
    if (quelle !== null) {
      const [lat0, lon0] = gpsUrsprung(quelle), [xb, yb] = xyAufGrid(quelle, grid, lat0, lon0);
      if (xb !== null) {
        karte = { x: rund(xb, 1), y: rund(yb, 1) };
        let xa = null, ya = null;
        const andere = quelle === b ? a : b;
        if (hatGps(andere)) { [xa, ya] = xyAufGrid(andere, grid, lat0, lon0); karte.linie_quelle = "gps"; }
        else { [xa, ya] = linieFuer(andere, grid, L, xb, yb); karte.linie_quelle = xa !== null ? "berechnet" : null; }
        if (xa !== null) {
          let mx, my, rx, ry;
          if (quelle === b) [mx, my, rx, ry] = [xa, ya, xb, yb];
          else [mx, my, rx, ry] = [xb, yb, xa, ya];
          karte.x = rund(rx, 1); karte.y = rund(ry, 1);
          karte.xa = rund(mx, 1); karte.ya = rund(my, 1);
          const lin = seitlich(mx, my, rx, ry);
          for (let i = 0; i < lin.length; i++) if (Math.abs(lin[i]) > 25) lin[i] = NaN;
          linie = rund(lin, 2);
        }
      }
    }
    const kv = kurven(a, b, grid, delta, L);
    const verloren = kv.filter(k => k.dt > 0.02).sort((x, y) => y.dt - x.dt).slice(0, 3);
    return { a: info(a), b: info(b), laenge: pyRound(L), m: Array.from(grid, p => pyRound(p * L, 1)),
      t: rund(ta, 3), tb: rund(tb, 3), delta: rund(delta, 3), gesamt: pyRound(delta[delta.length - 1], 3),
      kanaele: kan, linie, karte, kurven: kv, top: verloren.map(k => ({ nr: k.nr, dt: k.dt, tipp: k.tipp })) };
  }

  /* ================================================================ setup_rules.py: Setup-Berater */
  const D = DATEN;
  const GOALS = D.GOALS, GOAL_NAME = Object.fromEntries(GOALS.map(([k, n]) => [k, n]));
  const RULES = D.RULES, ZU_NULL = 0;
  const PAIR_BLOCKS = D.PAIR_BLOCKS.map(([ziele, sperren]) => ({ ziele, sperren: new Set(sperren.map(([c, d]) => c + "|" + d)) }));
  const GOAL_BLOCKS = Object.fromEntries(Object.entries(D.GOAL_BLOCKS).map(([g, v]) => [g, v.map(([c, d]) => c + "|" + d)]));
  const DOWNSIDES = D.DOWNSIDES, DOWNSIDES_GOAL = D.DOWNSIDES_GOAL, LABEL_CAT = D.LABEL_CAT;
  const KEY_DE = D.KEY_DE.map(([p, de]) => [new RegExp(p), de]);
  const CORNER_DE = D.CORNER_DE, GROUP_DE = D.GROUP_DE;
  const NUM = /^\s*([+-]?\d+(?:[.,]\d+)?)\s*(.*)$/;

  const splitCamel = s => s.replace(/(?<=[a-z])(?=[A-Z])/g, " ");
  function niceKey(key) { const k = key.toLowerCase(); for (const [p, de] of KEY_DE) if (p.test(k)) return de; return splitCamel(key); }
  function nicePath(path) { return path.map(p => { const pl = p.toLowerCase(); return CORNER_DE[pl] || GROUP_DE[pl] || splitCamel(p); }).join(" › "); }
  function flatten(setup, path) {
    path = path || [];
    const out = [];
    if (!istDict(setup)) return out;
    for (const [k, v] of Object.entries(setup)) {
      if (k === "UpdateCount") continue;
      if (istDict(v)) out.push(...flatten(v, path.concat([k])));
      else out.push({ path, key: k, raw: pyStr(v).trim() });
    }
    return out;
  }
  function parseNum(raw) {
    const m = NUM.exec(raw);
    if (!m) return [null, null];
    const v = parseFloat(m[1].replace(",", "."));
    return Number.isNaN(v) ? [null, null] : [v, m[2].trim()];
  }
  function axleOf(it) {
    const txt = it.path.join(" ").toLowerCase() + " " + it.key.toLowerCase();
    if (txt.includes("front") && !txt.includes("rear")) return "front";
    if (txt.includes("rear") && !txt.includes("front")) return "rear";
    if (/\blf\b|\brf\b/.test(txt)) return "front";
    if (/\blr\b|\brr\b/.test(txt)) return "rear";
    return null;
  }
  function classify(it) {
    const k = it.key.toLowerCase(), full = (it.path.join(" ") + " " + it.key).toLowerCase(), ax = axleOf(it);
    if (it.path.join(" ").toLowerCase().includes("calc")) return null;
    if (["lasthot", "lasttemp", "tread", "cornerweight", "atspeed", "downforce", "fuel"].some(w => k.includes(w))) return null;
    if (/brakepressurebias|brakebias|brake_bias/.test(k)) return "bias";
    if (/frontmastercyl|frontmastercylinder/.test(k)) return "master_front";
    if (/rearmastercyl|rearmastercylinder/.test(k)) return "master_rear";
    if (/steeringratio|steerratio|steeringrack/.test(k)) return "steer_ratio";
    if (k.includes("caster")) return ax !== "rear" ? "caster_front" : null;
    if (k.includes("bumprubbergap") || k.includes("bumpstopgap")) return ax ? "bump_" + ax : null;
    if (/startingpressure|coldpressure/.test(k)) return ax ? "pressure_" + ax : null;
    if (/tractioncontrol|^tc\d?setting|tcsetting|^tc\d?$|tcgain/.test(k)) return "tc";
    if (/abssetting|^abs$|absgain/.test(k)) return "abs";
    if (k.includes("wing") && !k.includes("gurney")) return "wing";
    if (k.includes("preload") && full.includes("diff")) return "diff_preload";
    if (/arb|antiroll/.test(k) && !k.includes("preload")) return ax ? "arb_" + ax : null;
    if (k.includes("springrate") && !full.includes("heave") && !full.includes("third")) return ax ? "spring_" + ax : null;
    if (k.includes("rideheight")) return ax ? "rh_" + ax : null;
    if (k.includes("camber")) return ax ? "camber_" + ax : null;
    if (k.includes("toe")) return ax ? "toe_" + ax : null;
    for (const [pat, cat] of [[/lowspeedcompression|lscomp/, "lsc"], [/highspeedcompression|hscomp/, "hsc"], [/lowspeedrebound|lsreb|lsrbd/, "lsr"], [/highspeedrebound|hsreb|hsrbd/, "hsr"]]) {
      if (pat.test(k)) return ax ? cat + "_" + ax : null;
    }
    return null;
  }
  function stepFor(cat, value, unit) {
    const u = unit.toLowerCase(), base = cat.split("_")[0];
    if (["arb", "tc", "abs", "wing"].includes(base)) return 1.0;
    if (base === "spring") { if (u.includes("lb")) return 25.0; return Math.abs(value) >= 100 ? 10.0 : 5.0; }
    if (base === "rh") return u.includes("mm") ? 1.0 : 0.05;
    if (base === "bias") return 0.5;
    if (base === "camber") return 0.2;
    if (base === "toe") return u.includes("mm") ? 0.5 : 0.05;
    if (base === "diff") return 10.0;
    if (["lsc", "hsc", "lsr", "hsr"].includes(base)) return 2.0;
    if (base === "master") return 0.5;
    if (base === "steer") return 0.5;
    if (base === "caster") return 0.25;
    if (base === "bump") return u.includes("mm") ? 1.0 : 0.05;
    if (base === "pressure") { if (u.includes("kpa")) return 3.0; if (u.includes("psi")) return 0.5; return 0.05; }
    return null;
  }
  function decimalsOf(raw) {
    const w = raw.split(/\s+/).filter(Boolean);
    if (!w.length) return 0;
    const m = /[.,](\d+)/.exec(w[0]);
    return m ? m[1].length : 0;
  }
  function fmt(v, dec, unit, raw) {
    raw = raw || "";
    let s = fmtF(v, dec);
    if (raw.trim().startsWith("+") && v > 0) s = "+" + s;
    if (!unit) return s;
    const m = /^\s*[+-]?\d+(?:[.,]\d+)?(\s*)/.exec(raw);
    return s + (m ? m[1] : " ") + unit;
  }
  function joinWhere(paths) {
    if (paths.length === 2 && JSON.stringify(paths[0].slice(0, -1)) === JSON.stringify(paths[1].slice(0, -1))) {
      const a = paths[0][paths[0].length - 1].toLowerCase().replace(/dampers?$/, ""), b = paths[1][paths[1].length - 1].toLowerCase().replace(/dampers?$/, "");
      const s = [a, b].sort().join("+");
      if (s === "leftfront+rightfront" || s === "leftrear+rightrear") {
        const axle = a.includes("front") ? "vorne" : "hinten", head = nicePath(paths[0].slice(0, -1));
        return (head ? head + " › " : "") + axle + " links + rechts";
      }
    }
    return paths.map(nicePath).join(" + ");
  }
  function richtung(cat, d) {
    const name = LABEL_CAT[cat] || cat;
    let wort;
    if (cat.startsWith("rh")) wort = d < 0 ? "tiefer" : "höher";
    else if (["arb", "spring", "ls", "hs"].some(x => cat.startsWith(x))) wort = d < 0 ? "weicher" : "straffer";
    else wort = d < 0 ? "weniger" : "mehr";
    return name + " " + wort;
  }
  function rowsFor(cat, items, direction, why, downside, score) {
    const out = [], groups = new Map();
    for (const it of items) { const k = JSON.stringify([it.raw, it.key]); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(it); }
    for (const its of groups.values()) {
      const it = its[0], v = it.value, unit = it.unit, raw = it.raw, key = it.key;
      const step = stepFor(cat, v, unit);
      if (step === null) continue;
      const base = cat.split("_")[0];
      let neu;
      if (direction === ZU_NULL) {
        if (Math.abs(v) < 1e-9) continue;
        neu = Math.abs(v) <= step ? 0.0 : v - step * (v > 0 ? 1 : -1);
      } else if (base === "camber") neu = v <= 0 ? v - step * direction : v + step * direction;
      else neu = v + step * direction;
      if (["rh", "spring", "bump", "pressure", "steer", "caster", "master"].includes(base) && neu <= 0) continue;
      if (["arb", "lsc", "hsc", "lsr", "hsr"].includes(base) && v >= 0 && neu < 0) continue;
      if (["tc", "abs"].includes(base) && neu < 1) continue;
      if (base === "bias" && !(30 <= neu && neu <= 80)) continue;
      const dec = Math.max(decimalsOf(raw), step >= 1 ? 0 : String(step).split(".")[1].length);
      out.push({ cat, label: LABEL_CAT[cat] || niceKey(key), key, where: joinWhere(its.map(x => x.path)), current: raw, new: fmt(neu, dec, unit, raw), why, downside, score });
    }
    return out;
  }
  function advise(setup, goals, maxRows) {
    maxRows = maxRows || 6;
    const byCat = {};
    for (const it of flatten(setup)) {
      const cat = classify(it);
      if (!cat) continue;
      const [v, unit] = parseNum(it.raw);
      if (v === null) continue;
      Object.assign(it, { value: v, unit, cat });
      (byCat[cat] = byCat[cat] || []).push(it);
    }
    const staerke = {};
    for (const [g, v] of Object.entries(goals)) if (v) staerke[g] = Math.max(1, Math.min(3, Math.trunc(v)));
    goals = Object.keys(staerke).filter(g => g in RULES);
    const blocked = new Set();
    for (const g of goals) (GOAL_BLOCKS[g] || []).forEach(x => blocked.add(x));
    const gewaehlt = new Set(goals);
    const paare = PAIR_BLOCKS.filter(p => p.ziele.every(z => gewaehlt.has(z)));
    paare.forEach(p => p.sperren.forEach(x => blocked.add(x)));
    const score = new Map(), whys = new Map(), zero = new Map(), gesperrt = [];
    for (const g of goals) {
      const wg = staerke[g];
      for (const [cat, direction, weight, why] of RULES[g] || []) {
        if (weight <= 0) continue;
        const ck = cat + "|" + direction;
        if (blocked.has(ck)) {
          const paar = paare.find(q => q.sperren.has(ck)) || null;
          gesperrt.push([cat, direction, g, paar]);
          continue;
        }
        if (direction === ZU_NULL) {
          if (!zero.has(cat)) zero.set(cat, [0.0, why, g]);
          zero.get(cat)[0] += weight * wg;
          continue;
        }
        score.set(cat, (score.get(cat) || 0.0) + direction * weight * wg);
        if (!whys.has(cat)) whys.set(cat, []);
        whys.get(cat).push([direction, why, g]);
      }
    }
    const notes = [], missing = [];
    let rows = [];
    for (const [cat, sc] of Array.from(score.entries()).sort((x, y) => Math.abs(y[1]) - Math.abs(x[1]))) {
      const dirs = new Set(whys.get(cat).map(x => x[0]));
      if (Math.abs(sc) < 0.6) {
        if (dirs.size > 1) {
          const names = Array.from(new Set(whys.get(cat).map(x => GOAL_NAME[x[2]]))).sort().join(" / ");
          notes.push(`${LABEL_CAT[cat] || cat}: deine Ziele widersprechen sich (${names}) – bleibt unverändert.`);
        }
        continue;
      }
      if (!(cat in byCat)) { missing.push(LABEL_CAT[cat] || cat); continue; }
      const direction = sc > 0 ? 1 : -1;
      const hit = whys.get(cat).find(x => x[0] === direction);
      let why = hit ? hit[1] : "";
      const goal = hit ? hit[2] : null;
      if (dirs.size > 1) why += " (Hauptziel hat Vorrang vor dem Nebenziel.)";
      const downside = DOWNSIDES_GOAL[goal + "|" + cat] || DOWNSIDES[cat + "|" + direction] || "";
      rows = rows.concat(rowsFor(cat, byCat[cat], direction, why, downside, Math.abs(sc)));
    }
    for (const [cat, [gewicht, why, goal]] of zero.entries()) {
      if (Math.abs(score.get(cat) || 0.0) >= 0.6) {
        const andere = einmal((whys.get(cat) || []).map(x => GOAL_NAME[x[2]])).join(" / ");
        notes.push(`${LABEL_CAT[cat] || cat}: für „${GOAL_NAME[goal]}“ wäre weniger besser, „${andere}“ braucht aber mehr – der Vorschlag oben folgt „${andere}“.`);
        continue;
      }
      if (!(cat in byCat)) { missing.push(LABEL_CAT[cat] || cat); continue; }
      const downside = DOWNSIDES_GOAL[goal + "|" + cat] || DOWNSIDES[cat + "|" + ZU_NULL] || "";
      rows = rows.concat(rowsFor(cat, byCat[cat], ZU_NULL, why, downside, gewicht));
    }
    rows.sort((x, y) => y.score - x.score);
    for (const paar of paare) {
      const weg = einmal(gesperrt.filter(x => x[3] === paar).map(x => richtung(x[0], x[1])));
      if (!weg.length) continue;
      const namen = goals.filter(g => paar.ziele.includes(g)).map(g => GOAL_NAME[g]).join(" + ");
      notes.push(`Weil du „${namen}“ zusammen angehakt hast, schlage ich ${weg.join(", ")} nicht vor – das wäre der schnelle Weg, würde aber das andere Ziel kaputt machen.`);
    }
    const harte = gesperrt.filter(x => x[3] === null);
    if (harte.length) {
      const was = einmal(harte.map(x => richtung(x[0], x[1]))).join(", ");
      const weil = einmal(goals.filter(g => g in GOAL_BLOCKS).map(g => GOAL_NAME[g])).join(" / ");
      notes.push(`Weggelassen: ${was} – passt nicht zu „${weil}“. Ein Auto, das schon aufsetzt oder hoppelt, wird tiefer nur schlimmer.`);
    }
    for (const g of goals) if (g in D.GOAL_NOTES) notes.push(D.GOAL_NOTES[g]);
    if (rows.slice(0, maxRows).some(r => r.cat === "tc" || r.cat === "abs"))
      notes.push("TC/ABS: Bei den meisten Autos heißt eine höhere Stufe mehr Eingriff. Bei einzelnen Autos ist es umgekehrt – im Zweifel im Auto kurz prüfen.");
    if (missing.length) notes.push("Nicht in diesem Auto vorhanden, daher weggelassen: " + einmal(missing).join(", ") + ".");
    return [rows.slice(0, maxRows), notes];
  }
  function displayGroups(setup) {
    const out = new Map();
    for (const it of flatten(setup)) {
      const grp = nicePath(it.path) || "Allgemein";
      if (!out.has(grp)) out.set(grp, []);
      out.get(grp).push([niceKey(it.key), it.raw]);
    }
    return out;
  }

  /* ================================================================ setup_diag.py: zwei Setups vergleichen */
  const UNWICHTIG = new RegExp(D.UNWICHTIG, "i");
  function setupVergleich(a, b) {
    const karte = s => { const m = new Map(); for (const it of flatten(s)) if (!UNWICHTIG.test(it.key)) m.set(JSON.stringify([it.path, it.key]), it.raw); return m; };
    const ka = karte(a), kb = karte(b), out = [];
    for (const key of einmal([...ka.keys(), ...kb.keys()])) {
      const va = ka.has(key) ? ka.get(key) : "–", vb = kb.has(key) ? kb.get(key) : "–";
      if (va !== vb) { const [path, k] = JSON.parse(key); out.push({ wo: nicePath(path) || "Allgemein", name: niceKey(k), a: va, b: vb }); }
    }
    return out;
  }

  /* ================================================================ freitext.py: „Beschreib, was dich stört" */
  // Python-Regeln: \w, \W, \b und \d gelten auch für Umlaute
  const WZ = "\\p{L}\\p{N}_";
  function pyRe(src, flags) {
    let out = "", klasse = false;
    for (let i = 0; i < src.length; i++) {
      const c = src[i];
      if (c === "\\") {
        const n = src[++i];
        if (n === "w") out += klasse ? WZ : "[" + WZ + "]";
        else if (n === "W") out += "[^" + WZ + "]";
        else if (n === "b") out += `(?:(?<=[${WZ}])(?![${WZ}])|(?<![${WZ}])(?=[${WZ}]))`;
        else if (n === "d") out += "\\p{Nd}";
        else out += "\\" + n;
        continue;
      }
      if (c === "[" && !klasse) klasse = true;
      else if (c === "]" && klasse) klasse = false;
      out += c;
    }
    return new RegExp(out, (flags || "") + "u");
  }
  const FT = D.FT;
  const WAS = FT.WAS.map(([n, p]) => [n, pyRe(p)]);
  const PHASE = FT.PHASE.map(([n, p]) => [n, pyRe(p)]);
  const TEMP = pyRe(FT.TEMP, "g");
  const LANGSAM = pyRe(FT.LANGSAM), SCHNELL = pyRe(FT.SCHNELL), STARK = pyRe(FT.STARK), LEICHT = pyRe(FT.LEICHT), OKRX = pyRe(FT.OK), SCHNELLER = pyRe(FT.SCHNELLER);
  const UMLAUT_WOERTER = new Set(FT.WORTSCHATZ.concat(FT.KURZ).filter(w => /[äöü]/.test(w)));
  const skelett = w => w.replace(/ä/g, "a").replace(/ö/g, "o").replace(/ü/g, "u").replace(/ae/g, "a").replace(/oe/g, "o").replace(/ue/g, "u").replace(/(.)\1+/gu, "$1");
  const SKELETTE = new Map();
  for (const w of FT.WORTSCHATZ) { const s = skelett(w); if (!SKELETTE.has(s)) SKELETTE.set(s, w); }
  const SK_LISTE = Array.from(SKELETTE.keys());

  // difflib.SequenceMatcher(None, a, b).ratio()
  function ratio(a, b) {
    a = Array.from(a); b = Array.from(b);
    const b2j = new Map();
    b.forEach((c, j) => { if (!b2j.has(c)) b2j.set(c, []); b2j.get(c).push(j); });
    const flm = (alo, ahi, blo, bhi) => {
      let besti = alo, bestj = blo, bestsize = 0, j2len = new Map();
      for (let i = alo; i < ahi; i++) {
        const neu = new Map();
        for (const j of b2j.get(a[i]) || []) {
          if (j < blo) continue;
          if (j >= bhi) break;
          const k = (j2len.get(j - 1) || 0) + 1;
          neu.set(j, k);
          if (k > bestsize) { besti = i - k + 1; bestj = j - k + 1; bestsize = k; }
        }
        j2len = neu;
      }
      while (besti > alo && bestj > blo && a[besti - 1] === b[bestj - 1]) { besti--; bestj--; bestsize++; }
      while (besti + bestsize < ahi && bestj + bestsize < bhi && a[besti + bestsize] === b[bestj + bestsize]) bestsize++;
      return [besti, bestj, bestsize];
    };
    let M = 0;
    const q = [[0, a.length, 0, b.length]];
    while (q.length) {
      const [alo, ahi, blo, bhi] = q.pop(), [i, j, k] = flm(alo, ahi, blo, bhi);
      if (k) { M += k; if (alo < i && blo < j) q.push([alo, i, blo, j]); if (i + k < ahi && j + k < bhi) q.push([i + k, ahi, j + k, bhi]); }
    }
    const L = a.length + b.length;
    return L ? 2.0 * M / L : 1.0;
  }
  // difflib.get_close_matches(word, moeglich, n=1, cutoff)
  function aehnlichstes(word, moeglich, cutoff) {
    let best = null;
    for (const x of moeglich) {
      const r = ratio(x, word);
      if (r >= cutoff && (best === null || r > best[0] || (r === best[0] && x > best[1]))) best = [r, x];
    }
    return best ? best[1] : null;
  }
  function wort(w) {
    if (Object.hasOwn(FT.SYNONYME, w)) return FT.SYNONYME[w];
    if (FT.WORTSCHATZ.includes(w) || FT.KURZ.includes(w)) return w;
    if (["ae", "oe", "ue"].some(x => w.includes(x))) {
      const u = w.replace(/ae/g, "ä").replace(/oe/g, "ö").replace(/ue/g, "ü");
      if (UMLAUT_WOERTER.has(u)) return u;
    }
    if (w.startsWith("ueber") || w.startsWith("uber")) w = "über" + w.slice(w.startsWith("uber") ? 4 : 5);
    if (Array.from(w).length < 5) {
      const hit = Array.from(w).length >= 3 ? aehnlichstes(w, FT.KURZ, 0.85) : null;
      return hit || w;
    }
    const s = skelett(w);
    if (SKELETTE.has(s)) return SKELETTE.get(s);
    const hit = aehnlichstes(s, SK_LISTE, Array.from(w).length >= 8 ? 0.78 : 0.82);
    return hit ? SKELETTE.get(hit) : w;
  }
  function norm(text) {
    let t = " " + String(text || "").toLowerCase() + " ";
    t = t.replace(/ß/g, "ss");
    t = t.replace(/([a-zäöü])\1{2,}/g, "$1$1");
    t = t.replace(pyRe(String.raw`\bturn[ -]in\b`, "g"), "einlenken");
    t = t.replace(pyRe(String.raw`\bmid[ -]corner\b`, "g"), "mitte");
    t = t.replace(pyRe(String.raw`\bhigh[ -]speed\b`, "g"), "schnell");
    t = t.replace(pyRe(String.raw`\blift[ -]off\b`, "g"), "lupfen");
    t = t.replace(pyRe(String.raw`\bon power\b|\bon throttle\b`, "g"), "beim gas geben");
    t = t.replace(pyRe(String.raw`[^\wäöü%!?.,;:\n -]`, "g"), " ");
    return t.replace(/[a-zäöü]+/g, m => wort(m));
  }
  const staerkeVon = satz => STARK.test(satz) ? 3 : LEICHT.test(satz) ? 1 : 2;
  const SATZ_TRENNER = pyRe(String.raw`[.!?;\n]+|\baber\b|\bausserdem\b|\baußerdem\b|\bund dann\b|\bzusätzlich\b`);
  const saetze = t => t.split(SATZ_TRENNER).map(s => (s || "").trim()).filter(Boolean);
  function zieleFuer(was, phasen, satz) {
    const langsam = LANGSAM.test(satz), schnell = SCHNELL.test(satz);
    if (was === "us" || was === "os") {
      const p = was, out = [];
      if (phasen.includes("lift")) out.push(p + "_lift");
      if (phasen.includes("entry")) out.push(p + "_entry");
      if (phasen.includes("exit")) out.push(p + "_exit");
      if (phasen.includes("mid") || (!out.length && (langsam || schnell))) {
        if (langsam) out.push(p + "_mid_slow");
        if (schnell) out.push(p + "_mid_fast");
        if (!langsam && !schnell) return [out, ["tempo", p]];
      }
      if (!out.length) return [[], ["phase", p]];
      return [out, null];
    }
    if (was === "brake_unruhig") return [["brake_stab"], null];
    if (was === "fast_stab") return [["fast_stab"], null];
    return [[was], null];
  }
  function rueckfrage(art, p, satz) {
    const w = p === "us" ? "Untersteuern (Front schiebt)" : "Übersteuern (Heck kommt)";
    if (art === "phase") return { satz, frage: `${w} – wann genau passiert das?`, optionen: [
      { text: "beim Bremsen / Einlenken", key: p + "_entry" }, { text: "Mitte, langsame Kurven", key: p + "_mid_slow" },
      { text: "Mitte, schnelle Kurven", key: p + "_mid_fast" }, { text: "beim Gasgeben am Ausgang", key: p + "_exit" },
      { text: "beim Gas-Wegnehmen", key: p + "_lift" }] };
    return { satz, frage: `${w} in der Kurvenmitte – eher in langsamen oder schnellen Kurven?`, optionen: [
      { text: "langsame Kurven", key: p + "_mid_slow" }, { text: "schnelle Kurven", key: p + "_mid_fast" },
      { text: "beides", key: `${p}_mid_slow+${p}_mid_fast` }] };
  }
  function wasFrage(phase, satz) {
    const opt = (FT.WAS_OPTIONEN[phase] || []).filter(([, k]) => k in GOAL_NAME).map(([text, key]) => ({ text, key }));
    const s = FT.PHASE_TEXT[phase] || "dort";
    return { satz, frage: `${s.slice(0, 1).toUpperCase() + s.slice(1)}: was genau passiert?`, optionen: opt };
  }
  const schnellerFrage = satz => ({ satz, frage: "Schneller werden: wo fehlt dir am meisten?", optionen: [
    { text: "in den Kurven (mehr Grip)", key: "grip" }, { text: "auf den Geraden (Topspeed)", key: "topspeed" }, { text: "überall etwas", key: "grip+topspeed" }] });
  function temperatur(satz) {
    const out = [];
    for (const m of satz.matchAll(TEMP)) {
      const seite = m[0].includes("innen") ? "in" : "out", achsen = [];
      if (/vorne|vorder|front/.test(satz)) achsen.push("f");
      if (/hinten|hinter|heck/.test(satz)) achsen.push("r");
      for (const a of achsen.length ? achsen : ["f"]) out.push(`tyre_${seite}_${a}`);
    }
    return out;
  }
  function verstehen(text) {
    const t = norm(text), erkannt = new Map(), fragen = [], unklar = [];
    for (const satz of saetze(t)) {
      if (OKRX.test(satz) && !/aber|nur/.test(satz)) continue;
      const st = staerkeVon(satz), phasen = PHASE.filter(([, rx]) => rx.test(satz)).map(([p]) => p);
      let treffer = false, keys = temperatur(satz);
      for (const [was, rx] of WAS) {
        if (!rx.test(satz)) continue;
        const [ks, frage] = zieleFuer(was, phasen, satz);
        keys = keys.concat(ks);
        if (frage) fragen.push(rueckfrage(frage[0], frage[1], satz));
        treffer = treffer || !!ks.length || !!frage;
      }
      if (!treffer && !keys.length && SCHNELLER.test(satz) && !pyRe(String.raw`schneller als|\bwar\b|\bwaren\b|\bgeworden\b`).test(satz)) {
        if (pyRe(String.raw`kurve|ecke|kehre|schikane|haarnadel|\beng`).test(satz)) keys.push("grip");
        else if (/gerade/.test(satz)) keys.push("topspeed");
        else { fragen.push(schnellerFrage(satz)); treffer = true; }
      }
      for (const k of einmal(keys)) {
        if (!(k in GOAL_NAME)) continue;
        treffer = true;
        const alt = erkannt.get(k);
        if (!alt || st > alt.staerke) erkannt.set(k, { key: k, name: GOAL_NAME[k], staerke: st, satz });
      }
      if (!treffer && phasen.length) { fragen.push(wasFrage(phasen[0], satz)); treffer = true; }
      if (!treffer && Array.from(satz).length > 3) unklar.push(satz);
    }
    const gesehen = new Set(), fr = [];
    for (const f of fragen) {
      if (gesehen.has(f.frage)) continue;
      if (f.optionen.some(o => erkannt.has(o.key))) continue;
      gesehen.add(f.frage); fr.push(f);
    }
    return { erkannt: Array.from(erkannt.values()), fragen: fr, unklar, hilfe: (erkannt.size || fr.length) ? null : FT.HILFE };
  }

  /* ================================================================ Ablage im Browser */
  // Runden: nur solange die Seite offen ist (wie im Helfer: nichts bleibt gespeichert)
  const RUNDEN = new Map();          // id -> {lap, zeit}
  // gemerkte Setups: im Browser (localStorage), wie der Ordner „setups“ im Helfer
  const SETUP_KEY = "kt-lokal-setups";
  const setupsLaden = () => { try { return JSON.parse(localStorage.getItem(SETUP_KEY) || "{}") || {}; } catch (e) { return {}; } };
  function setupsSpeichern(alle) {
    try { localStorage.setItem(SETUP_KEY, JSON.stringify(alle)); }
    catch (e) { throw new Error("Der Browser hat keinen Platz mehr für gemerkte Setups. Lösch ein paar alte."); }
  }
  let CUR = null;                    // {setup, car, track, source}
  let C = null;                      // api aus dem Dashboard
  const EXTRA = { at: 0, team: [], g61: [] };

  function fehler(msg, status) { const e = new Error(msg); e.status = status || 400; return e; }
  const sicher = s => Array.from(String(s), ch => /[\p{L}\p{N}]/u.test(ch) || "-_ ".includes(ch) ? ch : "_").join("").trim().replace(/ /g, "_").slice(0, 60);
  function stempel() {
    const d = new Date(), z = n => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}_${z(d.getHours())}-${z(d.getMinutes())}`;
  }

  function rundenListe() {
    const refs = Array.from(RUNDEN.entries()).sort((x, y) => y[1].zeit - x[1].zeit).slice(0, 60)
      .map(([id, r]) => ({ typ: "ref", id, name: id.toLowerCase().endsWith(".csv") ? id.slice(0, -4) : id, zeit: r.zeit }));
    return { refs, eigene: [] };
  }
  function lapAus(d) {
    d = d || {};
    if (d.typ === "aktuell") throw fehler("Die Referenzrunde vom Live-Coach gibt es nur mit laufendem Team-Trainer. Lade eine Runde aus Garage 61 oder per CSV.");
    if (d.typ === "letzte" || d.typ === "eigen") throw fehler("Eigene Mitschnitte gibt es nur mit laufendem Team-Trainer. Lade eine Runde aus Garage 61 oder per CSV.");
    const r = RUNDEN.get(String(d.id || ""));
    if (!r) throw fehler(d.id ? "Datei nicht gefunden" : "Erst eine Runde laden – aus Garage 61 oder per CSV.");
    return r.lap;
  }

  function setupState() {
    const STATUS = CUR ? "Setup geladen" : "Setup rechts auswählen";
    const groups = [];
    if (CUR) for (const [name, items] of displayGroups(CUR.setup)) groups.push({ name, items });
    return { has: !!CUR, car: CUR ? CUR.car : "?", track: CUR ? CUR.track : "?", source: CUR ? CUR.source : "", status: STATUS, live: false, groups, lokal: true };
  }
  async function extraLaden() {
    if (!C || Date.now() - EXTRA.at < 120000) return;
    const [tm, g6] = await Promise.all([C.api("/trainer/setups").catch(() => ({ setups: [] })), C.api("/trainer/g61/setups").catch(() => ({ ok: false }))]);
    EXTRA.team = tm.setups || []; EXTRA.g61 = g6.ok ? g6.setups || [] : []; EXTRA.at = Date.now();
  }
  const g61Name = g => "g61:" + [g.team, g.pack, g.item].join("|");
  const datum = t => new Date(t).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "2-digit" });
  function gemerkteListe() {
    const alle = setupsLaden(), saved = Object.keys(alle).sort().reverse().slice(0, 80), notizen = {};
    saved.forEach(n => { notizen[n] = alle[n].notiz || ""; });
    return { saved, notizen };
  }

  async function setupLadenAus(name) {
    if (name.startsWith("team:")) {
      const d = await C.api("/trainer/setups/" + encodeURIComponent(name.slice(5)));
      if (!istDict(d.setup)) throw fehler(d.error || "Setup nicht gefunden");
      return { setup: d.setup, car: d.car || "?", track: d.track || "?", source: "Teamsetup von " + (d.von || "?") };
    }
    if (name.startsWith("g61:")) {
      const [team, pack, item] = name.slice(4).split("|");
      const d = await C.api(`/trainer/g61/setups?team=${encodeURIComponent(team)}&pack=${encodeURIComponent(pack)}&item=${encodeURIComponent(item)}`);
      if (!istDict(d.setup)) throw fehler(d.error || "Setup nicht gefunden");
      const g = EXTRA.g61.find(x => g61Name(x) === name) || {};
      return { setup: d.setup, car: d.car || g.cn || "?", track: d.track || g.tn || "?", source: "Garage 61" + (g.teamName ? " · " + g.teamName : "") };
    }
    const data = setupsLaden()[name];
    if (!data) throw fehler("Setup nicht gefunden");
    return { setup: data.setup, car: data.car || "?", track: data.track || "?", source: `gemerkt am ${data.saved || "?"}` };
  }

  /* ================================================================ Adressen wie im Helfer */
  async function call(path, opts) {
    opts = opts || {};
    const u = new URL(path, "http://lokal"), p = u.pathname.replace(/\/+$/, ""), q = u.searchParams;
    const body = opts.body || {};
    const post = !!(opts.method === "POST" || opts.body !== undefined || opts.raw);
    try {
      if (!post) {
        if (p === "/laps") return rundenListe();
        if (p === "/setup/meta") return { goals: GOALS.map(([key, name, group]) => ({ key, name, group })), groups: D.GROUPS, severity: D.SEVERITY, help: D.GOAL_HELP, basics: D.BASICS };
        if (p === "/setup/state") return setupState();
        if (p === "/setup/saved") {
          const g = gemerkteListe();
          await extraLaden();
          const extra = [];
          if (EXTRA.team.length) extra.push({ label: "Teamsetups F2F", items: EXTRA.team.map(t => ({ name: "team:" + t.id, text: `${t.von} · ${t.car} · ${t.track} · ${datum(t.at)}${t.notiz ? " · " + t.notiz : ""}` })) });
          for (const tn of einmal(EXTRA.g61.map(x => x.teamName))) extra.push({ label: "Garage 61 · " + tn, items: EXTRA.g61.filter(x => x.teamName === tn)
            .map(x => ({ name: g61Name(x), text: `${x.name} · ${x.cn}${x.tn ? " · " + x.tn : ""}${x.packName ? " (" + x.packName + ")" : ""}` })) });
          return Object.assign(g, { extra });
        }
        if (p === "/setup/get") {
          const name = q.get("name") || "";
          if (name === "aktuell") {
            if (!CUR) throw fehler("Es ist kein aktuelles Setup geladen.");
            return { car: CUR.car, track: CUR.track, notiz: "", setup: CUR.setup };
          }
          const data = setupsLaden()[name];
          if (!data) throw fehler("Setup nicht gefunden", 500);
          return { car: data.car || "?", track: data.track || "?", notiz: data.notiz || "", setup: data.setup };
        }
        throw fehler("Unbekannt", 404);
      }
      if (p === "/lap/upload") {
        const name = sicherName(opts.name || "");
        const raw = opts.raw instanceof ArrayBuffer ? new TextDecoder("utf-8").decode(opts.raw) : String(opts.raw || "");
        let lap;
        try { lap = rundeAus(raw, name); } catch (e) { throw fehler("Datei passt nicht: " + e.message); }
        const zweck = q.get("zweck") || "ref";
        if (zweck !== "vergleich") throw fehler("Die Referenzrunde für den Live-Coach braucht den laufenden Team-Trainer.");
        RUNDEN.set(name, { lap, zeit: Date.now() / 1000 });
        return { ok: true, id: name, typ: "ref", laps: rundenListe() };
      }
      if (p === "/lap/delete") {
        if (body.alle_eigenen) return { ok: true, geloescht: 0 };
        if (!RUNDEN.delete(String(body.id || ""))) throw fehler("Datei nicht gefunden", 500);
        return { ok: true };
      }
      if (p === "/vergleich") return vergleichen(lapAus(body.a), lapAus(body.b));
      if (p === "/einzel") return einzeln(lapAus(body.a));
      if (p === "/setup/live") return setupState();
      if (p === "/setup/text") return verstehen(String(body.text || "").slice(0, 2000));
      if (p === "/setup/diff") {
        const lade = (name) => {
          if (istDict(name)) { if (!istDict(name.setup)) throw fehler("Setup fehlt.", 500); return name.setup; }
          if (name === "aktuell") { if (!CUR) throw fehler("Es ist kein aktuelles Setup geladen.", 500); return CUR.setup; }
          const data = setupsLaden()[name];
          if (!data) throw fehler("Setup nicht gefunden", 500);
          return data.setup;
        };
        return { diff: setupVergleich(lade(body.a), lade(body.b)) };
      }
      if (p === "/setup/advise") {
        const roh = body.severity || {}, sev = {};
        for (const [k] of GOALS) sev[k] = Math.max(0, Math.min(3, Math.trunc(Number(roh[k]) || 0)));
        if (!CUR) return { rows: [], notes: ["Zuerst ein Setup laden: oben aus dem Team, aus Garage 61 oder ein gemerktes."] };
        const [rows, notes] = advise(CUR.setup, sev);
        return { rows, notes };
      }
      if (p === "/setup/save") {
        if (!CUR) throw fehler("Es ist noch kein Setup geladen.");
        const alle = setupsLaden(), st = stempel(), name = `${st}_${sicher(CUR.car)}_${sicher(CUR.track)}.json`;
        alle[name] = { car: CUR.car, track: CUR.track, saved: st, notiz: String(body.notiz || "").slice(0, 300), setup: CUR.setup };
        setupsSpeichern(alle);
        return { ok: true, name };
      }
      if (p === "/setup/import") {
        if (!istDict(body.setup)) throw fehler("Setup fehlt.");
        const alle = setupsLaden(), st = stempel();
        const car = String(body.car || "?").slice(0, 120), track = String(body.track || "?").slice(0, 120);
        const name = `${st}_${sicher(body.von || "Team")}_${sicher(car)}_${sicher(track)}.json`;
        alle[name] = { car, track, saved: st, notiz: String(body.notiz || "").slice(0, 300), quelle: String(body.quelle || "").slice(0, 120), setup: body.setup };
        setupsSpeichern(alle);
        return { ok: true, name };
      }
      if (p === "/setup/load") {
        CUR = await setupLadenAus(String(body.name || ""));
        return setupState();
      }
      throw fehler("Unbekannt", 404);
    } catch (e) {
      if (e.status) throw e;
      throw fehler(e.message || String(e), 500);
    }
  }

  window.F2FTrainerLokal = {
    call,
    ctx(c) { C = c; },
    // für den Trackguide (NEU 19.12.2026): eine Runde aus einer CSV lesen, wie im Helfer
    runde: (text, name) => rundeAus(text, sicherName(name)),
    info,
    pyRound,
    // für Tests
    _test: { pyRound, fmtF, rundeAus, einzeln, vergleichen, advise, flatten, setupVergleich, verstehen, ratio, norm, displayGroups },
  };
})();
