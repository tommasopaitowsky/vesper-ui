# Vesper · Cinematic UI

Modulo di interfaccia per **Foundry VTT 14**, sviluppato prendendo come riferimento la cura tipografica e compositiva degli esempi di Alchemy: titoli serif, testi puliti, divisori oro tenue, pannelli trasparenti e spazio per l’immagine della scena.

Versione di riferimento: **14.371**. Il modulo include i font e i controlli touch autonomi: non richiede altri moduli. Il manifesto dichiara `minimum: "14"`, `verified: "14"` e `maximum: "14"`.

## Installazione e aggiornamenti da GitHub

Manifest per Foundry: **https://github.com/tommasopaitowsky/vesper-ui/releases/latest/download/module.json**.

In **Configurazione di Foundry → Moduli aggiuntivi → Installa modulo**, incolla il link nel campo **URL Manifest**. Le versioni successive si installano con **Aggiorna**. Manifest e ZIP della release vengono pubblicati insieme.

Se stai usando uno ZIP precedente senza indirizzo di aggiornamento, sostituisci una volta la cartella `vesper-ui` con lo ZIP della release GitHub: include già il manifest per gli aggiornamenti futuri. Non serve cambiare l’ID del modulo o i dati del mondo.

## Nuova scheda personaggio · 1.0.0-alpha.2

Manifest originale per installazione e aggiornamento: **https://github.com/tommasopaitowsky/vesper-ui/releases/latest/download/module.json**.

Usa **Aggiorna** dalla gestione moduli per ricevere questa versione. Il manifest originale comprende anche le alpha; non esiste un canale separato di test. Il manifest della prima alpha viene aggiornato per accompagnare le installazioni esistenti al canale originale. Per una nuova installazione usa **Installa modulo → URL Manifest**.

1. Ricarica il mondo dopo l’installazione.
2. Come GM, apri **Impostazioni → Configura impostazioni → Vesper** e attiva **Schede personaggio Vesper · alpha**.
3. Ogni giocatore può scegliere **La mia scheda personaggio → Vesper / Legacy**. La scelta è salvata sull’utente e non modifica quella degli altri.
4. Apri un PG dall’elenco personaggi o dal token. **Legacy** torna alla scheda precedente; il pulsante **Vesper** nella sua intestazione riapre la nuova.

Il sistema viene riconosciuto dal mondo. Questa alpha integra i PG di **D&D 5e 6.x**, verificando il codice di **6.1.2**; PNG, Cthulhu, Cyberpunk e altri sistemi usano le schede native. Il GM può disabilitare la funzione senza migrare i dati degli attori.

I PF attuali e temporanei si modificano senza attivare l’editor. Invio o l’uscita dal campo confermano; Esc annulla. Il totale d’iniziativa include i bonus preparati dal sistema ed è visibile nell’intestazione anche cambiando sezione. Il pulsante Modifica attiva l’editor Vesper, con salvataggi gestiti da D&D: i campi vengono salvati automaticamente nel mondo, diversamente dal prototipo con Salva/Annulla. Specie, classi, livelli e avanzamenti si gestiscono nelle sezioni native.

Ogni sezione ha un layout Vesper, senza contenitori, filigrane, barre e tabelle della scheda legacy. L’immagine principale e il ritratto in modifica usano sempre `actor.img`: la preferenza nativa per l’immagine token e la sua texture restano separate. Inventario, capacità, incantesimi, riposi, effetti e attività usano i gestori originali D&D. I controlli automatizzati verificano integrazione, permessi, aggiornamenti PF e disposizione con template/CSS D&D 6.1.2; il collaudo di tiri, avanzamenti e moduli aggiuntivi nel mondo resta da completare.

## Installazione manuale

1. Estrai `vesper-ui-1.0.0-alpha.2.zip` nella cartella dati di Foundry, sotto `Data/modules/`.
2. Controlla che esista `Data/modules/vesper-ui/module.json`, senza una seconda cartella `vesper-ui` annidata.
3. Riavvia il server Foundry per far rilevare il nuovo modulo.
4. Apri il mondo di test e attiva **Vesper · Cinematic UI** da **Impostazioni → Gestione moduli**.
5. Apri l’ingranaggio di Vesper per scegliere tavolozza, dimensione del testo e intensità delle sfumature. Il GM può impostare anche nome e oneliner della campagna.

Lo ZIP è per l’installazione manuale: non è un URL manifesto per l’installatore di pacchetti di Foundry.

Per aggiornare da una versione precedente, sovrascrivi la cartella `vesper-ui` con quella dello ZIP, riavvia Foundry e ricarica la pagina del browser con Ctrl+F5. Le preferenze esistenti vengono mantenute.

## Unità di movimento e sensi dei PG · 0.12.1

L'opzione di mondo **Vesper → PG D&D · unità di movimento e sensi**, attiva di default, segue **D&D 5e → Usa Unità Metriche di Lunghezza**. Attivala nelle regole di D&D per i metri o disattivala per i piedi. Ricarica il mondo dopo l'aggiornamento o un cambio di impostazione.

Vesper uniforma i valori effettivi dei soli personaggi di tipo `character` ogni volta che il sistema prepara la scheda. I moduli che leggono le velocità e i sensi calcolati vedono gli stessi numeri. La configurazione di modifica, le esportazioni e i moduli che leggono i dati di origine possono mostrare i valori salvati. Il calcolo non scrive nei documenti. Le schede di PNG e mostri, i compendi e i raggi manuali dei token rimangono invariati.

### Mappe con unità diverse

Un PG con scurovisione da 60 ft ha 18 m sulla scheda in un mondo metrico. Con la sincronizzazione dei sensi e le correzioni di scena abilitate, vede fino a 12 caselle sia su una mappa da 5 ft sia su una da 1,5 m. Il cambio di mappa non altera la scheda.

### Bonus di movimento

D&D 5e determina se un effetto è attivo e il valore del beneficio al livello corrente. Per i riferimenti `@scale` che dichiarano una distanza Vesper converte il bonus nell'unità della velocità di base prima della somma. Dopo i calcoli del sistema uniforma il risultato all'unità del mondo. Con una base di 9 m oppure 30 ft e Movimento Senza Armatura attivo, un monaco di 2° livello ottiene 12 m o 40 ft, uno di 6° ottiene 13,5 m o 45 ft. Disattivando il beneficio si torna alla base, in assenza di altri modificatori.

### Valori senza unità

Per le distanze ereditate senza unità Vesper controlla sia la provenienza ufficiale sia il valore di camminata o scurovisione. Sono riconosciute le dieci specie base del Manuale del Giocatore 2024, le corrispondenti voci del compendio SRD 5.2 e l'elfo dei boschi verificato. I valori digitati direttamente sulla scheda, le specie personalizzate e i bonus numerici privi di indicazioni conservano l'interpretazione di D&D 5e. Per mantenere il significato di un numero inserito manualmente quando si cambia il sistema di misura del mondo, indicare l'unità nel campo di origine.

## Visione e sensi D&D in metri e piedi · 0.11.0

Il GM può attivare **Configura impostazioni → Vesper → Sensi D&D · metri e piedi**. Questa opzione di mondo è attiva per impostazione predefinita e richiede **D&D 5e → Sincronizza Sensi con Visione del Token**. Ricarica il mondo dopo l'aggiornamento. Puoi nascondere il tema di Vesper senza disattivare la correzione.

Vesper legge l'unità dei sensi della scheda e usa la griglia della scena di ciascun token. Applica la conversione di D&D 5e ai raggi di scurovisione, vista cieca, vista pura e percezione tellurica derivati dalla scheda. Il sistema continua a scegliere la modalità di visione e il raggio maggiore. Un raggio di 60 ft o 18 m copre 12 caselle da 5 ft o da 1,5 m. Muri, luce e altri limiti di visibilità restano in vigore.

I raggi inseriti direttamente nel token sono espressi nell'unità della scena. Senza un senso corrispondente sulla scheda rimangono invariati. Vesper non abilita la visione di un token che l'ha disattivata. Il modulo lascia al sistema le unità sconosciute e non riscrive schede, prototipi, luci, aure o sagome.

### Impostare una griglia metrica

1. In **Configura impostazioni → D&D 5e**, attiva **Usa Unità Metriche di Lunghezza**, salva e ricarica. Peso e volume hanno opzioni separate. Controlla le vecchie schede con distanze prive di unità esplicite, perché il nuovo valore predefinito può cambiare il significato di quei numeri.
2. Per ogni scena esistente da convertire, mantieni invariata la dimensione in pixel e imposta la distanza a **1,5** e l'unità a **m** per sostituire una griglia da **5 ft**.
3. Controlla i valori manuali della scena. Per conservare la stessa estensione, ad esempio, una luce di 20 ft deve diventare di 6 m.

## Movimento D&D in metri e piedi · 0.10.0

In **Impostazioni di gioco → Vesper → Movimento D&D · metri e piedi** puoi attivare o disattivare la correzione per questo dispositivo. È attiva di default anche quando nascondi il tema con Alt+V. Ricarica il mondo dopo l'aggiornamento.

Il righello usa la velocità effettiva del singolo attore per il tipo di movimento scelto e la converte nell'unità della scena con il convertitore di D&D 5e. Il colore segue il costo del percorso, compreso il terreno difficile. Argon per D&D 5e, se presente, usa lo stesso criterio di conversione per le caselle disponibili. Nessuna dipendenza aggiuntiva.

| Velocità | Griglia | Movimento normale | Con uno scatto |
|---|---|---|---|
| 9 m | 5 ft | 6 caselle | 12 caselle |
| 30 ft | 1,5 m | 6 caselle | 12 caselle |
| 24 m in volo | 5 ft | 16 caselle | 32 caselle |

Gli esempi si riferiscono a terreno normale su un percorso rettilineo. Il righello mantiene le etichette della scena. Vesper lascia intatti schede, griglia, misure degli incantesimi e cronologia del movimento. Se un'unità è assente o sconosciuta, oppure se il sistema non espone il convertitore, resta il comportamento originale. Un valore già salvato con l'unità sbagliata va corretto sulla scheda.

## Tablet e comandi touch · dalla 0.9.0 senza dipendenze

In **Ingranaggio → Aspetto → Layout del dispositivo** scegli **Automatico**, **Desktop** o **Tablet**. La scelta è personale per quel client; non cambia lo schermo degli altri utenti. Automatico riconosce un dispositivo con puntatore principale al tocco e lato corto fino a 1280 pixel CSS, in entrambi gli orientamenti. Un computer con mouse conserva il layout desktop; sui dispositivi ibridi puoi scegliere Tablet manualmente. La stessa preferenza è nelle impostazioni native del modulo.

Il profilo Tablet, disponibile a GM e giocatori, lascia libera la mappa: intestazione compatta, switch **Storia / Tattica** sempre presente e barra inferiore con **Scheda, Chat, Journal, Dadi, Fight e Altro**. Il combattimento compare quando esiste un incontro accessibile; round e personaggio di turno restano in un indicatore compatto. I pannelli si aprono uno alla volta, sul lato in orizzontale o dal basso in verticale, e si chiudono con la croce, premendo di nuovo il comando oppure toccando la mappa.

- **Chat** conserva le carte native complete in Tattica, con attacchi, danni, incantesimi e tiri salvezza. Journal e appunti nel mondo restano accessibili anche in Storia.
- **Altro** raccoglie personaggi e scene, biblioteca tattica con cartelle, strumenti, audio, preferenze touch e pausa del GM. **Scheda** apre il personaggio assegnato al tuo utente, come il ritratto nel layout desktop.
- Il pulsante **Mappa e livelli** accanto al titolo raccoglie il selettore dei livelli nativi, **Attiva scena** e **Richiama tutti**, con i permessi GM originali. Aprire una mappa resta un’anteprima locale.
- I comandi principali hanno bersagli di almeno 44 px. Le finestre native con intestazione vengono contenute nello schermo e adattate quando cambia lo spazio visibile, anche con la tastiera virtuale. Al ritorno a Desktop o con Alt+V vengono ripristinate le posizioni iniziali.
- Nell’editor delle iniziative il GM trova **Salva** e **Annulla** al tocco, oltre a Invio ed Escape. Nelle liste si **scorre sui nomi** e si **trascina dal ritratto**: il payload del documento rimane quello nativo di Foundry.

### Gesti autonomi Vesper

**Aggiorna Vesper, disattiva TouchVTT da Gestione moduli e ricarica il mondo.** Il motore touch originale di Vesper è attivo inizialmente nel profilo Tablet. Se TouchVTT è ancora attivo, Vesper gli lascia la gestione dei gesti e lo segnala nelle impostazioni: i due motori non elaborano contemporaneamente gli stessi eventi. Non serve disinstallare TouchVTT per fare la prova.

- **Un dito** seleziona e trascina i token con il flusso nativo di Foundry. Il rilascio completa il movimento normale. Un doppio tap conserva la funzione nativa del doppio clic.
- **Due dita** eseguono pinch e spostamento della mappa. La preferenza **Separati** usa due dita per lo zoom e tre per spostare. L’arrivo di un secondo dito annulla un trascinamento in corso senza spostare il token.
- **Pressione prolungata, circa mezzo secondo**: clic destro nativo, HUD del token o menu contestuale nelle liste native. Le otto frecce aggiunte al menu del token impostano l’orientamento con `PlaceableObject.rotate`.
- I giocatori possono scegliere **un bersaglio** o **più bersagli** toccando un token visibile non proprio, con lo strumento Selezione. Il GM conserva la selezione normale e il comando Bersagli. Gli oggetti nascosti alla vista dell’utente non vengono intercettati.
- **Finestre native**: trascina l’intestazione per spostarle e l’angolo di ridimensionamento per cambiarne la misura. Lo spazio disponibile segue anche la tastiera virtuale.
- **Documenti**: trascina dai ritratti nelle liste Vesper; i nomi restano scorrevoli con un dito. Anche gli elementi nativi dichiarati trascinabili inviano il loro payload originale a canvas e schede. Nelle liste native di elementi trascinabili puoi scorrere con due dita.

In **Altro → Strumenti** trovi gli strumenti di selezione, bersagli, misura e aree e due comandi aggiuntivi:

- **Percorso con tappe**: attivalo, trascina un token e rilascialo. Foundry conserva l’anteprima; il pannello compatto offre **Aggiungi tappa, Togli ultima tappa, Muovi lungo il percorso, Annulla percorso**. Toccare la mappa modifica la destinazione senza confermare lo spostamento. Il movimento confermato usa lo stesso flusso nativo della 14.
- **Rimuovi un’area**: seleziona il comando e tocca un’area che puoi eliminare. I controlli rispettano proprietà, blocchi e pausa del gioco. Non richiede il tasto Canc.

Con **Misura distanze**, il rilascio mantiene il righello e apre lo stesso pannello di tappe. **Muovi lungo il percorso** richiede un solo token controllato e una misura iniziata su quel token: usa `TokenDocument.move` della 14, conserva la quota relativa e lascia a Foundry collisioni, terreno e limiti di movimento. Toccare un campo o una finestra nativa annulla un’anteprima trattenuta, evitando che un rilascio nell’interfaccia sposti un token.

In **Aspetto → Comandi al tocco** puoi disattivare il motore, scegliere i gesti, i bersagli, le frecce e il lato del pannello di misurazione. Sono preferenze client proprie di Vesper. Il GM può imporre ciascuna preferenza dal pannello nativo delle impostazioni; i campi imposti sono bloccati per il client. Il passaggio a Desktop o Alt+V disattiva i gesti Vesper e ripristina gli stili del canvas.

Il motore è codice originale MIT. Le prove automatiche senza TouchVTT coprono pinch, spostamento, selezione, annullamento, pressione prolungata, rotazione, percorsi, aree, documenti, finestre e permessi con API simulate. Una verifica locale usa anche la classe di interazione della build 14.371 e Pixi 7.4.3; i relativi file di Foundry non vengono inclusi nel progetto o nello ZIP. Rimane necessario il collaudo nel mondo reale su Safari/iPadOS o Android e con i sistemi installati.

## Novità nella 0.7.4: modifica manuale delle iniziative

Nel pannello **Combattimento**, il GM può cliccare il numero dell’iniziativa (o **—** se ancora vuota) accanto a ogni partecipante e scrivere il valore desiderato, mantenendo lo stile Vesper.

- **Invio** oppure un clic fuori dal campo salva il valore. **Escape** annulla la modifica.
- Sono validi zero, numeri negativi e decimali, anche con virgola italiana. Un campo vuoto rimuove il valore e ripristina **—**.
- Il pulsante **Tira** continua a usare il tiro nativo. Una modifica manuale non tira dadi e non genera un tiro in chat.
- La modifica funziona sia durante la preparazione sia a combattimento iniziato. Vesper usa [`Combat.setInitiative`](https://foundryvtt.com/api/v14/classes/foundry.documents.Combat.html#setinitiative), lasciando al sistema ordinamento e mantenimento del partecipante attualmente di turno.
- L’editor conserva la bozza durante gli aggiornamenti del pannello. Se l’iniziativa è stata modificata nel frattempo, il salvataggio viene fermato: Escape recupera il valore aggiornato. In caso di errore puoi correggere o riprovare.

La modifica manuale è riservata al GM. I giocatori continuano a vedere le iniziative accessibili e a tirare quelle dei propri personaggi con i permessi nativi. La funzione è integrata in Vesper e non richiede Easy Initiative; riguarda l’inserimento manuale richiesto, senza cambiare le regole del sistema di gioco.

## Novità nella 0.7.3: impostazioni a schede e inviti nativi

L’ingranaggio apre un pannello di dimensioni contenute con tre schede:

- **Aspetto**: preset, colori personali, dimensione del testo e sfumature laterali.
- **Campagna**, per il GM: nome e oneliner, con il pulsante di salvataggio.
- **Sessione**: **Link d’invito**, logout, ritorno alla configurazione e ripristino dell’interfaccia originale. I comandi riservati al GM non compaiono ai giocatori.

Il pannello mantiene un’altezza massima di 600 px, ridotta sugli schermi più bassi, e scorre soltanto nella sezione interna. Le schede si usano anche con frecce, Home ed End; cambiare scheda conserva le modifiche ancora da salvare alla campagna. I giocatori hanno Aspetto e Sessione.

**Link d’invito**, in **Impostazioni → Sessione**, apre direttamente la finestra nativa `foundry.applications.sidebar.apps.InvitationLinks`. Sono disponibili gli indirizzi locali e Internet IPv4/IPv6 forniti dal server, i controlli per mostrarli o copiarli e la verifica della connessione di Foundry. La finestra impostazioni di Vesper si chiude prima dell’apertura, per lasciare accessibili i controlli nativi.

**Torna alla configurazione** usa direttamente [`game.shutDown()`](https://foundryvtt.com/api/v14/classes/foundry.Game.html#shutdown), come il pannello nativo: il GM termina il mondo per tutti e Foundry chiede conferma quando altri utenti sono collegati. **Logout** usa `game.logOut()`. Le due scorciatoie rimangono accanto all’ingranaggio e sono disponibili anche nella scheda Sessione.

## Novità nella 0.7.2: personaggi dei giocatori e comandi di sessione

In **Storia**, l’elenco mostra soltanto i personaggi assegnati a un utente giocatore o con permesso **Proprietario (Owner)** per almeno un giocatore, anche offline. Ogni personaggio compare una sola volta e resta soggetto ai permessi di visibilità dell’utente corrente. PNG e creature senza un giocatore proprietario rimangono nel catalogo completo di **Tattica**. Icone dei token, clic per aprire la scheda e trascinamento sulla mappa restano disponibili.

Accanto all’ingranaggio, in alto a destra, trovi **Link d’invito**, **Logout** e **Torna alla configurazione**. I pulsanti riusano le azioni abilitate nel [menu nativo di Foundry 14](https://foundryvtt.com/api/v14/classes/foundry.applications.ui.MainMenu.html#items), compresi la finestra degli inviti, le conferme e i permessi. **Torna alla configurazione**, riservato al GM, termina il mondo per tutti e torna al setup secondo il normale flusso di Foundry. Prima dei comandi di uscita Vesper prova a salvare gli appunti nel mondo. Sugli schermi piccoli le icone si dispongono su due righe senza coprire il titolo della scena.

## Novità nella 0.7.1: trascinamento e personaggi in Storia

- **Trascinamento dai pannelli di destra**: trascina un personaggio o una creatura da Personaggi sulla mappa per posizionare il relativo token. Funziona anche dalle cartelle, dai risultati della ricerca e dai documenti aperti dentro un compendio. Puoi iniziare dal nome o dall’immagine.
- Anche **Oggetti e Diari** inviano i dati nativi di trascinamento: il comportamento al rilascio, per esempio su una scheda, rimane quello di Foundry e del sistema di gioco. Le cartelle e l’intestazione di un compendio mantengono la loro funzione di navigazione.
- Dalla 0.7.2, in **Storia**, il pannello **Personaggi** elenca soltanto gli Actor accessibili assegnati o appartenenti ai giocatori. Non crea righe per gli account o per il narratore. Lo stile dell’elenco resta invariato; il sottotitolo indica la cartella, se presente. I personaggi assegnati a giocatori collegati compaiono per primi, poi segue l’ordine alfabetico. L’elenco è scorrevole e conserva la posizione durante gli aggiornamenti.
- Le icone usano l’**immagine del token prototipo**; per immagini casuali con wildcard o video si usa il ritratto della scheda. Un clic continua ad aprire la scheda originale; trascinare colloca il token attraverso il gestore nativo della mappa.

Vesper prepara i dati del documento e lascia a Foundry la creazione dei token, l’eventuale importazione dal compendio, il livello di destinazione e i permessi di rilascio. Il trascinamento non attiva la scena in anteprima. I documenti privati restano esclusi per i giocatori e l’accesso viene ricontrollato all’inizio del trascinamento.

## Novità nella 0.7.0

- **Controlli token anche in Storia**: selezione, bersagli e righello restano sopra la chat in entrambe le modalità.
- **Scelta di avvio rispettata**: un combattimento già presente non forza più Tattica al caricamento del mondo, al cambio di scena o riattivando Vesper. Il primo token di un nuovo incontro continua ad aprire temporaneamente Tattica; questo passaggio automatico non riscrive la preferenza di modalità salvata con il selettore Storia / Tattica.
- **Tavolozza Personalizzato**, nell’ingranaggio di Vesper: scegli **Sfondo** e **Accento** con i selettori colore. I colori sono personali per client e vengono ricordati; i tre preset restano disponibili e passare a un preset conserva i tuoi colori per quando torni a Personalizzato. Il testo si adatta a sfondi chiari o scuri. Colori applicati a pannelli, chat, finestre e schede tematizzate. Le impostazioni native del modulo consentono anche di inserire colori esadecimali.
- **Comandi GM accanto al titolo della mappa**: **Attiva scena** rende attiva la scena visualizzata; **Richiama tutti (Pull everyone)** porta gli utenti alla scena e al livello correnti con l’API nativa [`Scene.pullUsers`](https://foundryvtt.com/api/v14/classes/foundry.documents.Scene.html#pullusers). Quest’ultimo comando non attiva la scena. La dicitura **Anteprima GM / Attiva** indica lo stato corrente; i pulsanti restano disponibili anche chiudendo la galleria.

L’apertura di una mappa dalla galleria e il cambio di livello continuano a essere viste locali del GM: il gruppo viene coinvolto soltanto dai relativi comandi espliciti. I pulsanti di attivazione e richiamo non compaiono ai giocatori.

## Correzione nella 0.6.1: tre icone sopra la chat

La finestra flottante degli strumenti è sostituita da una barra compatta sulla sinistra, sopra la chat, con soltanto tre icone: **selezione token**, **bersagli** e **misura distanza**. Le icone mantengono lo stile Vesper, mostrano il nome al passaggio del mouse e indicano lo strumento attivo. Usano ancora i controlli nativi di Foundry e i relativi permessi. Dalla 0.7.0 la barra è disponibile sia in Storia sia in Tattica, anche quando la chat è nascosta.

Non ci sono più trascinamento, intestazione o pulsante nella barra inferiore per la vecchia finestra. Chat completa e pulsanti dei sistemi restano accessibili. Il campo di compatibilità del manifesto è aggiornato a **verified 14**.

## Novità nella 0.6.0: chat tattica completa

In **Tattica**, la scheda Chat ospita il **ChatLog nativo completo di Foundry**, con lo stile Vesper. Le carte conservano i pulsanti dei sistemi per attacchi, danni, critici, incantesimi, tiri salvezza e posizionamento delle aree, i collegamenti ai documenti e i dettagli dei dadi. La cronologia, il caricamento dei messaggi precedenti, le modalità di tiro e il campo di scrittura rimangono gestiti dalla chat nativa. Il limite dei 30 riepiloghi appartiene soltanto alla vista Storia.

Il modulo sposta lo stesso elemento del ChatLog nel pannello, mantenendo i suoi gestori dei clic e gli aggiornamenti di Foundry. Tornando a **Storia** o disattivando Vesper con **Alt+V**, lo restituisce alla posizione originale. I comandi della chat non vengono intercettati dai comandi dell’interfaccia Vesper. Permessi, sussurri e tiri riservati restano gestiti dal renderer e dai controlli nativi. La compatibilità delle carte delle versioni installate di D&D, Cthulhu, Cyberpunk e degli altri moduli richiede comunque il collaudo nel mondo reale.

Gli strumenti usano l’API pubblica [`SceneControls.activate`](https://foundryvtt.com/api/v14/classes/foundry.applications.ui.SceneControls.html#activate). Dalla 0.6.1 sono raccolti nelle tre icone sopra la chat. Il controllo diretto del canvas conserva le scorciatoie di Foundry.

Sugli schermi piccoli, la chat completa si apre dal pulsante **Chat**: l’apertura dei pannelli tattici libera il loro spazio. Chat e pannelli si alternano per non sovrapporsi. L’anteprima indipendente illustra lo stile generale; la chat completa e gli strumenti connessi al canvas richiedono il modulo in Foundry.

## Novità nella 0.5.1: gestione dei partecipanti e cancellazione degli incontri

Il GM trova una **× accanto a ogni partecipante** del pannello Combattimento: il comando **Rimuovi … dall’incontro** toglie soltanto la partecipazione al combattimento. La scheda del personaggio e il token sulla mappa rimangono al loro posto. Il modulo usa la rimozione nativa dei documenti Combatant, lasciando a Foundry l’aggiornamento dell’ordine e del turno. Il comando è disponibile durante la preparazione e a combattimento iniziato, anche per i partecipanti nascosti che vede il GM.

**Cancella incontro**, disponibile in entrambe le fasi e anche con un incontro vuoto, apre una conferma nativa: **Mantieni incontro**, o Esc, annulla la richiesta; **Cancella incontro** elimina l’incontro e la sua lista di partecipanti. Schede e token non vengono cancellati. Il comando **Termina incontro** resta disponibile negli scontri già iniziati e continua a usare il flusso nativo di Foundry.

Queste operazioni sono riservate al GM anche nei controlli delle azioni. Se l’incontro corrente cambia durante la conferma, Vesper interrompe la cancellazione; in caso di errore mantiene il pannello utilizzabile e consente di riprovare. I giocatori conservano i propri comandi di iniziativa.

## Novità nella 0.5.0: livelli delle mappe e Tattica automatica

Nelle scene con più livelli nativi di Foundry 14, il GM trova un selettore centrato **sotto Storia / Tattica**, disponibile in entrambe le modalità. Il menu mostra i livelli disponibili nell’ordine fornito da Foundry e le frecce passano al precedente o al successivo. Il livello corrente segue la vista del canvas; nomi, aggiunte e rimozioni si aggiornano dal mondo. Il selettore scompare nelle scene con un solo livello e per i giocatori.

Il cambio usa [`Scene.view({level})`](https://foundryvtt.com/api/v14/interfaces/foundry.documents.types.SceneViewOptions.html) e [`Scene.availableLevels`](https://foundryvtt.com/api/v14/classes/foundry.documents.Scene.html#availablelevels): riguarda **soltanto la vista del GM su quel client** e lascia a Foundry la gestione di nebbia, visibilità, token e transizioni. Non attiva la scena per il gruppo. L’integrazione riguarda i livelli nativi della generazione 14.

Quando il **primo token entra nel combattimento corrente**, anche durante la preparazione e prima dei tiri di iniziativa, Vesper passa temporaneamente a **Tattica** e apre il pannello Combattimento. Un incontro vuoto non cambia la modalità. Il comportamento si applica ai client GM e giocatore che hanno accesso all’incontro; i partecipanti nascosti continuano a rispettare i filtri del pannello. Dalla 0.7.0 il caricamento del mondo e la visualizzazione di un incontro già presente rispettano la preferenza manuale, senza forzare Tattica.

Dopo il passaggio automatico puoi tornare liberamente a Storia: aggiunte successive, iniziative e cambi di turno non forzano nuovamente Tattica. Se togli tutti i partecipanti e poi aggiungi un nuovo primo token, il passaggio si ripete. La fine del combattimento lascia la modalità scelta. Il modulo non si riattiva se lo hai disabilitato con Alt+V.

La preferenza client **Tattica automatica in combattimento**, attiva inizialmente, è disponibile in **Impostazioni → Configura impostazioni → Vesper**. Ogni schermo conserva la propria modalità; il cambio automatico non modifica le impostazioni degli altri client. Nell’anteprima, la scena **La torre delle promesse** mostra un esempio del selettore dei livelli.

## Correzione nella 0.4.1

La oneliner viene aggiornata a schermo al salvataggio, anche cambiando soltanto quella e lasciando invariato il titolo. Le notifiche delle impostazioni usano direttamente il nuovo valore, senza dipendere dal momento in cui Foundry aggiorna la propria lettura delle impostazioni. Il comportamento vale anche per le impostazioni native e per nome e oneliner salvati insieme. Una oneliner vuota rimane vuota.

## Novità nella 0.4.0

- **Nome e oneliner della campagna**, configurabili dal GM nell’ingranaggio di Vesper o nelle impostazioni del modulo. Il titolo occupa uno spazio limitato e va a capo; se non è personalizzato usa il nome del mondo.
- **Interfaccia nativa nascosta sia in Storia sia in Tattica**, senza sovrapposizioni di barre e pulsanti. **Alt+V** ripristina Foundry originale. Le funzioni di gestione completa aprono invece finestre native separate, con lo stile Vesper.
- **Journal del mondo accessibile in Storia**, con cartelle, ricerca e permessi nativi. Il pulsante Journal apre la biblioteca narrativa sulla destra; la chiusura restituisce spazio alla compagnia e alle scene. Chat, Journal e appunti personali rimangono accessi distinti.
- **Galleria di tutte le scene accessibili**, scorrevole con il mouse. La scena visualizzata compare per prima, poi le altre seguono l’ordine di Foundry. Il clic apre un’anteprima; **Apri mappa su questo schermo** cambia soltanto la propria vista, mentre **Mostra al gruppo**, riservato al GM, attiva la scena per il tavolo.
- **Nome del personaggio nei tiri manuali di iniziativa**: il dialogo mostra “Iniziativa di …”, anche quando sono aperti più tiri. Formula e inserimento manuale restano gestiti da Foundry e dal sistema.
- **Appunti personali salvati nel mondo**, con migrazione degli appunti precedenti e recupero delle bozze locali. Dettagli nella sezione dedicata qui sotto.
- **Stile Vesper nelle schede native di personaggi e mostri**, con adattamenti CSS per `dnd5e`, `CoC7` e `cyberpunk-red-core`, e nei Journal. Font, colori, campi e divisori seguono il tema; struttura, dati e azioni restano quelli del sistema. La preferenza client **Stile Vesper per schede e journal** consente di disattivarlo.

## Novità nella 0.3.0: cartelle e difficoltà degli incontri

- **Cartelle e sottocartelle native** in Personaggi, Oggetti, Diari e Compendi, comprese le cartelle interne a un compendio. I documenti senza cartella restano al livello principale.
- Apertura e chiusura delle cartelle con mouse o tastiera, colori delle cartelle e ordinamento alfabetico o manuale dei contenuti secondo l’impostazione della cartella.
- La ricerca mostra i risultati nel loro percorso e apre temporaneamente le cartelle necessarie. Cancellando il testo ripristina le aperture precedenti.
- Le cartelle aperte vengono ricordate separatamente per pannello e compendio nel browser, con una chiave per mondo e utente. Il GM vede anche le cartelle vuote; i giocatori vedono soltanto i percorsi che contengono documenti accessibili.
- I rami chiusi vengono caricati visivamente quando li apri; le cartelle grandi mantengono il pulsante per mostrare altri documenti.

### Difficoltà D&D 2024 / 5.5

Il pannello Combattimento mostra una scheda con cinque indicatori a rombo e il livello di difficoltà. Quando il combattimento è iniziato, un’etichetta compatta resta visibile anche in Storia; un avviso compare all’inizio e quando cambia il livello. Font, linee e colori seguono lo stile di Vesper.

Il calcolo usa i budget XP **Bassa, Moderata e Alta del 2024**, sommati per il livello di ciascun PG presente nell’incontro. Non applica moltiplicatori per il numero dei mostri. La fonte numerica è la tabella `ENCOUNTER_DIFFICULTY` del [sistema ufficiale dnd5e](https://raw.githubusercontent.com/foundryvtt/dnd5e/master/module/config.mjs). Le cinque etichette sono una convenzione di Vesper, approvata per questo modulo; le regole 2024 definiscono tre budget.

| Livello | XP degli avversari, con le impostazioni iniziali |
| --- | --- |
| Facilissimo | Inferiori alla soglia Bassa |
| Facile | Dalla soglia Bassa, fino a prima della Moderata |
| Normale | Dalla Moderata, fino a prima dell’Alta |
| Difficile | Dall’Alta, fino a prima del 150% dell’Alta |
| Impossibile | Dal 150% dell’Alta in su |

In **Impostazioni → Configura impostazioni → Vesper**, il GM può attivare l’avviso e modificare quattro percentuali: le soglie di Facile, Normale e Difficile rispetto ai budget ufficiali, e Impossibile rispetto alla soglia Alta personalizzata. Le soglie devono rimanere crescenti. Le impostazioni riguardano il mondo e sono condivise dai giocatori.

Il gruppo è composto dai partecipanti di tipo `character` con livello da 1 a 20 e disposizione non ostile. Uno stesso PG presente più volte viene contato una volta. Gli avversari sono i partecipanti `npc` non amichevoli, compresi quelli nascosti; ogni token nemico viene contato separatamente. Gli NPC alleati non aggiungono XP. Se gli XP non sono disponibili, viene usato il grado di sfida. La stima riguarda la composizione dell’incontro e comprende anche i partecipanti già segnati come sconfitti, finché restano nel combattimento. Se mancano livelli o dati XP validi, il modulo mostra una valutazione non disponibile.

Il **GM attivo principale** esegue il calcolo anche quando usa l’interfaccia originale. Sul combattimento salva soltanto il livello pubblico; XP, soglie del gruppo e dati degli avversari nascosti restano nella vista del GM. I player ricevono il livello e l’avviso tramite gli aggiornamenti di Foundry. Il calcolo è attivo soltanto nel sistema `dnd5e`; Cthulhu e Cyberpunk mantengono i pannelli senza applicare le regole XP di D&D.

Le etichette sono una stima del budget dell’incontro: non simulano risorse, tattiche, equipaggiamento o risultato dello scontro. La rimozione di un partecipante aggiorna la stima attraverso gli aggiornamenti nativi del combattimento.

## Novità nella 0.2.0

- Il selettore dei dadi permette di scegliere **tipo, quantità e modificatore positivo o negativo**. La formula viene mostrata prima del pulsante **Tira**: per esempio `4d20 + 3` o `2d6 - 2`. Il selettore conserva i valori finché l’interfaccia rimane aperta; i tiri usano il motore e la modalità di visibilità di Foundry. Il limite del selettore è 1000 dadi per tiro. I comandi `/r` nella chat continuano a usare il parser nativo.
- Lo switch **Storia / Tattica** resta disponibile. La modalità Storia conserva la composizione cinematica; Tattica aggiunge una colonna integrata con **Personaggi, Diari, Oggetti, Compendi e Combattimento**.
- Le directory tattiche permettono ricerca per nome e cartella, apertura dei documenti negli editor e nelle schede native e consultazione degli indici dei compendi. Il collegamento **Gestione completa** apre la directory nativa per operazioni avanzate come creazione, importazione e organizzazione delle cartelle.
- Il pannello Combattimento compare quando esiste un incontro corrente, anche durante la preparazione. Mostra round, turno, ordine delle iniziative e stato di sconfitta. Il GM può tirare le iniziative, avviare l’incontro, avanzare o arretrare di turno e terminarlo con la conferma nativa di Foundry. I giocatori vedono i partecipanti consentiti e possono tirare soltanto l’iniziativa dei propri combattenti. Le formule di iniziativa restano quelle del sistema di gioco.

## Cosa fa

- Usa come sfondo il canvas della scena corrente: immagini, video e mappe restano gestiti da Foundry.
- Aggiunge intestazione della scena, chat di sessione, Journal, appunti personali, personaggi dei giocatori, galleria scorrevole delle scene e barra dei comandi.
- Offre **Oro antico**, **Verde occulto**, **Neon** e **Personalizzato** con sfondo e accento a scelta, selezionabili in ogni sistema. Le preferenze sono locali al client.
- In modalità **Storia** lascia spazio alla scena. **Tattica** aggiunge la colonna integrata di Vesper, la chat completa e le tre icone degli strumenti essenziali; le barre originali restano nascoste in entrambe le modalità. Per gli strumenti avanzati, le macro e la navigazione originale premi **Alt+V**. Le scorciatoie native del canvas restano gestite da Foundry.
- In Storia il pulsante dei pannelli apre il Journal; in Tattica mostra o nasconde la colonna integrata. Audio e gestione completa aprono finestre native separate.
- In Storia riepiloga gli ultimi 30 messaggi visibili. Il collegamento sotto ogni riepilogo apre una finestra della chat nativa. In Tattica la chat completa è già integrata nel pannello, con carte e pulsanti del sistema.
- Invia messaggi e comandi attraverso `ui.chat.processMessage`, conservando il parser di Foundry.
- Tira d4, d6, d8, d10, d12, d20 e d100 usando `foundry.dice.Roll` e la modalità di tiro corrente. L’etichetta iniziale è d20 per D&D, d100 per sistemi con ID CoC/Cthulhu, d10 per sistemi con ID Cyberpunk.
- Apre le schede originali dei personaggi accessibili e applica il tema anche al loro contenuto, quando la relativa preferenza è attiva. Le azioni e i dati rimangono gestiti dal sistema.

## Comandi

| Comando | Effetto |
| --- | --- |
| **Alt+V** | Attiva o disattiva Vesper, ripristinando l’interfaccia originale |
| **H** | Mostra o nasconde l’interfaccia per l’immersione |
| **Esc** | Esce dall’immersione o chiude menu, pannelli e finestre di Vesper |
| **Storia / Tattica** | Passa tra la composizione cinematica e mappa con pannelli integrati |
| Ritratto del personaggio | Apre la scheda originale, quando accessibile |

H non intercetta la scrittura nei campi di testo. Finestre e impostazioni native restano disponibili; è possibile disattivare il modulo anche dalla gestione moduli.

## Appunti personali nel mondo

Ogni utente ha un Journal personale nel mondo, raccolto nella cartella **Appunti personali · Vesper**. Il testo viene salvato automaticamente dopo una breve pausa di scrittura; **Salva ora** permette di richiedere subito il salvataggio. L’indicatore conferma **Salvato nel mondo** quando Foundry ha completato l’aggiornamento. Gli appunti si ritrovano accedendo allo stesso mondo con lo stesso utente da un altro browser o dispositivo e sono inclusi nei backup del mondo che comprendono i Journal.

I permessi nativi assegnano la proprietà all’utente e nessun accesso agli altri giocatori. **Il GM conserva l’accesso previsto da Foundry.** I Journal personali vengono esclusi dal catalogo narrativo di Vesper; restano documenti nativi del mondo.

Se il giocatore non può creare Journal, un GM connesso prepara il documento personale al primo utilizzo. La richiesta inviata al GM non contiene il testo degli appunti. Finché il documento non è disponibile, l’indicatore segnala la bozza locale in attesa; dopo la prima creazione, il proprietario può salvare anche senza un GM connesso.

Al primo avvio, apri Vesper nello **stesso browser e con lo stesso utente** della versione precedente: gli appunti locali vengono importati quando il documento del mondo è vuoto. Se esistono già testi differenti, compare **Recupera appunti locali / unisci versioni**, che conserva entrambe le versioni nello stesso testo. Le bozze nel browser aiutano anche a recuperare un salvataggio interrotto. Una modifica ricevuta da un altro dispositivo aggiorna un editor senza modifiche pendenti; se stai scrivendo, Vesper interrompe il salvataggio automatico e propone di unire le versioni.

## Permessi e sistemi

La chat controlla `ChatMessage.visible` e `isContentVisible` e ricava il testo dal risultato del renderer di Foundry v14, rimuovendo sezioni segrete non rivelate. Non legge `message.content` per ricostruire la chat. Sussurri non visibili e risultati di tiri ciechi non entrano nei riepiloghi. Le schede richiedono almeno il permesso `LIMITED`; per i giocatori l’elenco delle scene rispetta navigazione e permessi. L’attivazione per il gruppo resta riservata al GM.

Gli adattamenti delle schede sono applicati alle finestre native di D&D, Cthulhu e Cyberpunk; le schede di altri sistemi ricevono il tema di base. La compatibilità visiva con le versioni installate dei sistemi, con la struttura finale dell’interfaccia di **14.371** e con altri moduli di interfaccia richiede ancora il collaudo reale. Lo stile delle schede è disattivabile separatamente.

## Verifiche svolte

L’anteprima e il modulo condividono componenti HTML, stili e interazioni. I controlli automatici nel browser verificano il funzionamento dell’anteprima su quattro dimensioni dello schermo, il caricamento locale dei font, messaggi, dadi, appunti, tavolozze e scorciatoie.

I controlli della 0.7.0 verificano le preferenze di modalità dopo il ricaricamento con un fight esistente, il passaggio temporaneo al primo token, i controlli in Storia, i colori personalizzati e i preset, il salvataggio dei colori, la leggibilità su sfondi chiari, la separazione fra attivazione e richiamo sul livello corrente, il mantenimento dell’anteprima, i permessi GM e l’impaginazione dei pulsanti accanto al titolo.

I controlli della 0.5.1 verificano rimozione singola e dell’ultimo partecipante, cancellazione dell’incontro in preparazione e in corso, conferma e rinuncia, mantenimento degli attori, permessi GM, errori e nuovi tentativi, cambio di incontro durante la conferma e disposizione dei pulsanti su tre dimensioni dello schermo.

I controlli della chat tattica verificano che il ChatLog mantenga lo stesso elemento e i propri gestori di attacco/danni/critici/salvezza/aree e collegamenti, una cronologia superiore a 30 messaggi, composizione nativa, ricollocamento dopo un nuovo render, ritorno a Storia e Alt+V. Nella 0.6.1 verificano anche le tre icone sopra la chat su quattro dimensioni dello schermo, la loro attivazione attraverso l’API nativa, i permessi del giocatore, la gestione degli errori e l’accesso alla chat su uno schermo piccolo.

Un ambiente con API simulate di Foundry v14 verifica filtri per messaggi e scene, permessi sulle schede, parser nativo, modalità dei tiri, formule con più dadi e modificatori, directory e compendi riservati, partecipanti nascosti, comandi del GM e iniziative dei player, ritorno ai controlli originali e riattivazione. I controlli della 0.4.0 coprono anche titolo lungo, assenza delle barre native nelle due modalità, Journal in Storia, galleria completa, differenza tra vista locale e attivazione, nomi nei tiri manuali e reversibilità dello stile delle schede. I test degli appunti verificano migrazione, utenti separati, lettura da client con memorie locali indipendenti, aggiornamenti remoti e recupero dei conflitti. Nella 0.5.0 si aggiungono navigazione locale dei livelli, aggiornamenti nativi, ordine, errori, posizione su quattro dimensioni dello schermo e cambio automatico a Tattica con rispetto della scelta manuale e della disattivazione del modulo. **Questi controlli non sostituiscono un mondo Foundry con licenza.**

## Font e licenza

Codice, icone e ritratti vettoriali originali: MIT. Font inclusi: **Cormorant Garamond** e **Manrope**, SIL Open Font License; le licenze complete sono in `assets/fonts/`. Nessun asset dell’interfaccia di Alchemy è incluso.

I controlli della 0.7.1 usano veri eventi HTML5 di trascinamento nell’HUD, con destinazioni native simulate: personaggi in Storia e Tattica, creature non assegnate, cartelle e ricerca, oggetti sulle schede, diari e documenti nei compendi. Verificano anche il mantenimento dei dati aggiunti dal sistema, il trascinamento dall’immagine del token, i permessi aggiornati dopo il rendering e il clic ordinario per aprire la scheda.

I controlli della 0.7.3 riproducono la forma delle API della build 14.371: il menu principale non contiene inviti e la sua voce world richiede il contesto MainMenu. Vesper usa invece gli stessi punti di ingresso del pannello Settings nativo. I test verificano le tre schede, la conservazione delle bozze, l’altezza del pannello su cinque schermi, il passaggio dal dialogo alle finestre native, la conferma di uscita, gli indirizzi locali/IPv4/IPv6, copia e verifica connessione, con API simulate.

I controlli della 0.7.4 verificano inserimento manuale con Invio o perdita del focus, annullamento, zero, negativi, decimali, rimozione del valore, mancata generazione di tiri, errori e retry, aggiornamenti concorrenti, incontro cambiato o partecipante rimosso, blocco dei doppi invii, permessi GM/giocatore, ordinamento e turno corrente con API simulate, tre sistemi e tre dimensioni dello schermo. L’anteprima usa lo stesso editor.
