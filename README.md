# Vesper

Modulo di interfaccia per Foundry VTT 14 e anteprima interattiva del suo stile. Versione corrente: **1.0.0-alpha.2**. Compatibilità dichiarata: **verified 14**.

- `vesper-ui/`: sorgente del modulo, pronto per `Data/modules/vesper-ui`.
- `index.html`, `preview/`: anteprima con dati dimostrativi; condivide i componenti del modulo.
- `tests/`: controlli Playwright e simulazione delle API di Foundry v14.
- `artifacts/`: ZIP installabile e schermate dell’anteprima.

Le istruzioni per il modulo e i limiti di compatibilità sono in [vesper-ui/README.md](vesper-ui/README.md).

## Release GitHub e manifest Foundry

Il workflow `.github/workflows/release.yml` pubblica lo ZIP e `module.json` quando viene inviato un tag, per esempio `v0.12.1`, corrispondente alla versione del modulo. Il manifest di installazione e aggiornamento resta all’indirizzo `https://github.com/tommasopaitowsky/vesper-ui/releases/latest/download/module.json`; lo ZIP punta alla release della versione esatta. Il repository e le release devono essere pubblici per il download senza login da Foundry.

Tutte le versioni, comprese le alpha, vengono pubblicate sul manifest originale `latest`, secondo la scelta del progetto. Il download ZIP resta fissato alla versione esatta.

Per preparare i file dell’alpha localmente:

```sh
python3 build.py --repository tommasopaitowsky/vesper-ui --release-version 1.0.0-alpha.2
```

Il manifesto generato in `artifacts/module.json` è identico a quello contenuto nello ZIP. Gli URL derivano dal repository specificato; il workflow usa automaticamente il repository GitHub in cui viene eseguito. Per una nuova release aggiorna le versioni in `vesper-ui/module.json`, `vesper-ui/scripts/ui.mjs` e `package.json`, aggiorna `RELEASE_NOTES.md`, esegui i test e pubblica il tag corrispondente.

## Nuove schede personaggio · alpha

Tutte le sezioni della nuova scheda hanno template Vesper: caratteristiche, risorse, abilità, inventario, capacità, incantesimi, effetti, biografia, tratti speciali, bastione e fama. La classe D&D 5e 6.x del mondo prepara i dati e gestisce attività, tiri, modifiche e avanzamenti. Il ritratto usa sempre `actor.img`, indipendentemente dalle preferenze di immagine del token. Il GM abilita **Schede personaggio Vesper · alpha** nelle impostazioni del modulo; ogni utente può scegliere **La mia scheda personaggio → Vesper / Legacy**. PF attuali e temporanei sono modificabili dalla vista di gioco; il totale di iniziativa è nell’intestazione. Il mondo e il sistema gestiscono tiri, modifiche e permessi. L’editor nativo salva automaticamente nel mondo.

Per il test in Foundry 14.371 usa il manifest `https://github.com/tommasopaitowsky/vesper-ui/releases/latest/download/module.json`. Il prototipo autonomo si trova in `/preview/character/` e usa soltanto dati dimostrativi nel browser. I test automatizzati e il confronto con template/CSS D&D 6.1.2 non sostituiscono il collaudo nel mondo.

## Anteprima e pacchetto

```sh
python3 build.py
python3 -m http.server 3000 --bind 0.0.0.0 --directory public
```

Il server serve soltanto i file del progetto esposti in `public/`, senza includere le cartelle di configurazione dell’ambiente. La cartella `public` viene generata con collegamenti ai file del progetto: non è parte del modulo.

## Controlli

Node.js e Playwright sono richiesti soltanto per lo sviluppo. Il modulo non ha dipendenze npm.

```sh
npm install
npx playwright install chromium
npm test
```

Per usare un Chromium già installato:

```sh
VESPER_CHROMIUM=/usr/bin/chromium npm test
```

Il server dell’anteprima deve essere attivo. `VESPER_TEST_URL` consente di specificare una base diversa da `http://127.0.0.1:3000`. I test generano schermate in `artifacts/` e usano una simulazione delle API v14; non avviano né certificano Foundry. La suite comprende budget XP, salvataggio degli appunti nel mondo, aggiornamento della campagna, regressioni dell’interfaccia, livelli nativi delle mappe e passaggio automatico a Tattica.

## Risorse dell’anteprima

Le foto sono incluse soltanto nell’anteprima, non nello ZIP del modulo. In Foundry viene mostrata la scena del mondo.

- [Castello nella nebbia · sorgente Unsplash](https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=2560&q=85).
- [Foresta · sorgente Unsplash](https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=2560&q=85).
- [Città notturna · sorgente Unsplash](https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=2560&q=85).

Uso secondo la [licenza Unsplash](https://unsplash.com/license).

Per la verifica facoltativa della pipeline di input della build 14.371 puoi fornire copie locali dei file del tuo Foundry, che non vengono aggiunte al pacchetto:

```sh
VESPER_FOUNDRY_REFERENCE=/percorso/foundry.mjs VESPER_PIXI_REFERENCE=/percorso/pixi.min.js VESPER_CHROMIUM=/usr/bin/chromium node tests/native-input-reference.cjs
```
