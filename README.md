# GRAVER

Idle game HTML5. Potenzia la ruota della miniera, frantuma rocce e investi l’oro nelle abilità.

[Apri GRAVER su GitHub Pages](https://86cyt4t45p-cyber.github.io/GRAVER/)

## Sorgenti e sviluppo

- `index.html` contiene l’interfaccia e i collegamenti della web app.
- `assets/game.js` contiene simulazione, salvataggi, grafica canvas e interazioni.
- `assets/game.css` contiene l’interfaccia responsive.
- `manifest.webmanifest`, `assets/pwa.js` e `sw.js` gestiscono installazione e avvio offline.
- `assets/icons/` contiene le icone iOS e Android. Il PNG da 512 px ha uno sfondo opaco.

Servi la radice con un server HTTP locale. Per esempio, con Python esegui `python -m http.server 8000` e apri `http://localhost:8000/`. GitHub Pages pubblica dalla radice di `main`. Usa un branch e una pull request per ogni modifica. Aggiorna il numero mostrato in gioco e quello della cache in `sw.js` quando cambia la build web.

La v0.7.17 mantiene il formato dei salvataggi precedenti. Il file originale della [v0.7.16](https://github.com/86cyt4t45p-cyber/GRAVER/blob/9eff99cb8be1cae7d3ddf18d02b9df8c5e6dc58d/index.html) resta disponibile nella cronologia.

## v0.7.18

- Prezzi iniziali ridotti per Potenza, Velocità, Calibro e Valore. I prezzi dei livelli successivi seguono la curva esistente.
- La miniera mostra quanto oro manca al primo potenziamento. Con la ruota selezionata, Invio e Spazio equivalgono a un tocco.
- In caso di errore il gioco ritenta l’autosalvataggio ogni 10 secondi. Se tutte le copie sono illeggibili mantiene sospesa la scrittura fino all’importazione.
- L’interfaccia evidenzia i potenziamenti acquistabili, indica i livelli al limite e riduce gli aggiornamenti ripetuti delle schede.

Esegui i test dalla radice con `node --test tests/game.test.mjs`. Coprono acquisto e rollback, conflitto di scrittura, backup e importazione, limite dei guadagni offline e primo acquisto.

### Misure di progressione

Simulazione con seme fisso, acquisto del potenziamento meno costoso ogni volta che è accessibile e confronto a dieci minuti. I tempi dipendono da frequenza dei tocchi e casualità.

| Stile | Primo acquisto v0.7.17 → v0.7.18 | Rame | Ferro |
| --- | ---: | ---: | ---: |
| Passivo | 11 → 11 s | 154 → 134 s | 484 → 429 s |
| Tocco ogni 0,4 s | 4,75 → 4,75 s | 78 → 66,5 s | 250 → 195 s |
| Tocco ogni 0,2 s | 2,75 → 2,75 s | 67 → 49 s | 181 → 155 s |

## v0.7.19

Apri **Obiettivi → Museo dei minerali** per seguire 15 ritrovamenti tra minerali, varianti e rarità. I ritrovamenti restano nella partita dopo una rinascita e viaggiano con l’esportazione. Una partita precedente recupera eterite, prisma abissale e geode solare dai contatori già presenti. Gli altri esemplari si registrano quando li frantumi. I traguardi da 5, 10 e 15 esemplari danno rispettivamente +2%, +3% e +5% all’oro.

La stima di produzione e i guadagni offline usano il rapporto fra oro medio e durata media delle rocce. Il calcolo include le probabilità reali di estrazione, la resistenza delle varianti e il tempo del nucleo a due strati. Tocchi, abilità attive e scelta del bivio variano il rendimento del gioco dal vivo.

- `node --test tests/game.test.mjs` verifica salvataggi, museo e rendimento.
- `node tools/progression.mjs` ripete nove misure da dieci minuti con tre stili e tre semi. Il risultato include primi acquisti, accesso alle vene e minerali raccolti.
- `node tools/build-web.mjs` impacchetta in `dist/` soltanto i file web da includere nel futuro wrapper nativo. Per avviarlo in locale esegui `python -m http.server 8000 --directory dist`.

## Collaudo mobile

Su iPhone apri il sito da Safari e scegli **Condividi → Aggiungi alla schermata Home → Apri come app web**. Apri GRAVER dall’icona, guadagna oro, salva, chiudi l’app e riaprila dalla stessa icona. Confronta oro e potenziamenti. Dopo il primo avvio online, ripeti in modalità aereo. Su Android verifica installazione e icona in Chrome, quindi ripeti le prove.

Per trasferire una partita tra origini, profili o contenitori usa l’esportazione e l’importazione dal menu salvataggi. Una partita salvata nel browser può richiedere un’importazione nell’app installata.

## Percorso per App Store e Google Play

Il prossimo passo è produrre un bundle con i soli file web sopra elencati e usarlo come `webDir` di [Capacitor](https://capacitorjs.com/docs/v8/getting-started). Il wrapper dovrà includere il gioco nel pacchetto, così da avviarsi anche senza rete al primo lancio. Dopo aver scelto l’identificativo dell’app, aggiungi le piattaforme Android e iOS e verifica su dispositivi salvataggi, sospensione, ripresa, importazione ed esportazione. Per i salvataggi nativi valuta uno storage durevole e prevedi la migrazione dalle copie web. Prima di distribuire servono build firmate, test su TestFlight e Google Play e verifica dei requisiti di revisione degli store. Per iOS consulta le [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/#minimum-functionality).

