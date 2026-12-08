# Vesper · Cinematic UI

Modulo di interfaccia per **Foundry VTT 14**, sviluppato prendendo come riferimento la cura tipografica e compositiva degli esempi di Alchemy: titoli serif, testi puliti, divisori oro tenue, pannelli trasparenti e spazio per l’immagine della scena.

Versione richiesta per il collaudo: **14.371**. Il modulo non richiede librerie o altri moduli e include i font. Il manifesto dichiara la generazione 14; la versione non è ancora marcata come `verified`, perché manca il collaudo in un’installazione Foundry reale.

## Installazione e aggiornamenti da GitHub

Manifest per Foundry: **https://github.com/tommasopaitowsky/vesper-ui/releases/latest/download/module.json**.

In **Configurazione di Foundry → Moduli aggiuntivi → Installa modulo**, incolla il link nel campo **URL Manifest**. Le versioni successive si installano con **Aggiorna**. Manifest e ZIP della release vengono pubblicati insieme.

Se stai usando uno ZIP precedente senza indirizzo di aggiornamento, sostituisci una volta la cartella `vesper-ui` con lo ZIP della release GitHub: include già il manifest per gli aggiornamenti futuri. Non serve cambiare l’ID del modulo o i dati del mondo.

## Installazione manuale

1. Estrai `vesper-ui-0.6.0.zip` nella cartella dati di Foundry, sotto `Data/modules/`.
2. Controlla che esista `Data/modules/vesper-ui/module.json`, senza una seconda cartella `vesper-ui` annidata.
3. Riavvia il server Foundry per far rilevare il nuovo modulo.
4. Apri il mondo di test e attiva **Vesper · Cinematic UI** da **Impostazioni → Gestione moduli**.
5. Apri l’ingranaggio di Vesper per scegliere tavolozza, dimensione del testo e intensità delle sfumature. Il GM può impostare anche nome e oneliner della campagna.

Lo ZIP è per l’installazione manuale: non è un URL manifesto per l’installatore di pacchetti di Foundry.

Per aggiornare da una versione precedente, sovrascrivi la cartella `vesper-ui` con quella dello ZIP, riavvia Foundry e ricarica la pagina del browser con Ctrl+F5. Le preferenze esistenti vengono mantenute.

## Novità nella 0.6.0: chat tattica completa e strumenti di gioco

In **Tattica**, la scheda Chat ospita il **ChatLog nativo completo di Foundry**, con lo stile Vesper. Le carte conservano i pulsanti dei sistemi per attacchi, danni, critici, incantesimi, tiri salvezza e posizionamento delle aree, i collegamenti ai documenti e i dettagli dei dadi. La cronologia, il caricamento dei messaggi precedenti, le modalità di tiro e il campo di scrittura rimangono gestiti dalla chat nativa. Il limite dei 30 riepiloghi appartiene soltanto alla vista Storia.

Il modulo sposta lo stesso elemento del ChatLog nel pannello, mantenendo i suoi gestori dei clic e gli aggiornamenti di Foundry. Tornando a **Storia** o disattivando Vesper con **Alt+V**, lo restituisce alla posizione originale. I comandi della chat non vengono intercettati dai comandi dell’interfaccia Vesper. Permessi, sussurri e tiri riservati restano gestiti dal renderer e dai controlli nativi. La compatibilità delle carte delle versioni installate di D&D, Cthulhu, Cyberpunk e degli altri moduli richiede comunque il collaudo nel mondo reale.

La finestra **Strumenti di gioco** compare in Tattica su desktop. Offre i controlli nativi disponibili per **selezionare token, scegliere bersagli, misurare distanze**, gestire le **aree di effetto** quando presenti fra i controlli del sistema e disegnare forme essenziali. Il modulo usa l’API pubblica [`SceneControls.activate`](https://foundryvtt.com/api/v14/classes/foundry.applications.ui.SceneControls.html#activate), rispettando la disponibilità e i permessi di ciascun comando. Non aggiunge strumenti di amministrazione come muri, illuminazione, eliminazione in blocco o movimento senza vincoli.

Puoi trascinare la finestra dalla sua intestazione, oppure spostarla con le frecce della tastiera quando l’intestazione è selezionata. La posizione viene ricordata nel browser per mondo e utente e resta entro lo schermo quando ridimensioni la finestra. La **×** chiude il pannello; il pulsante **Strumenti di gioco** nella barra inferiore lo riapre. La selezione dello strumento resta nativa e il controllo diretto del canvas conserva le scorciatoie di Foundry.

Sugli schermi piccoli, gli strumenti si aprono dal loro pulsante e la chat completa si apre dal pulsante **Chat**: l’apertura dei pannelli tattici libera il loro spazio. Chat e pannelli si alternano per non sovrapporsi. L’anteprima indipendente illustra lo stile generale; la chat completa e gli strumenti connessi al canvas richiedono il modulo in Foundry.

## Novità nella 0.5.1: gestione dei partecipanti e cancellazione degli incontri

Il GM trova una **× accanto a ogni partecipante** del pannello Combattimento: il comando **Rimuovi … dall’incontro** toglie soltanto la partecipazione al combattimento. La scheda del personaggio e il token sulla mappa rimangono al loro posto. Il modulo usa la rimozione nativa dei documenti Combatant, lasciando a Foundry l’aggiornamento dell’ordine e del turno. Il comando è disponibile durante la preparazione e a combattimento iniziato, anche per i partecipanti nascosti che vede il GM.

**Cancella incontro**, disponibile in entrambe le fasi e anche con un incontro vuoto, apre una conferma nativa: **Mantieni incontro**, o Esc, annulla la richiesta; **Cancella incontro** elimina l’incontro e la sua lista di partecipanti. Schede e token non vengono cancellati. Il comando **Termina incontro** resta disponibile negli scontri già iniziati e continua a usare il flusso nativo di Foundry.

Queste operazioni sono riservate al GM anche nei controlli delle azioni. Se l’incontro corrente cambia durante la conferma, Vesper interrompe la cancellazione; in caso di errore mantiene il pannello utilizzabile e consente di riprovare. I giocatori conservano i propri comandi di iniziativa.

## Novità nella 0.5.0: livelli delle mappe e Tattica automatica

Nelle scene con più livelli nativi di Foundry 14, il GM trova un selettore centrato **sotto Storia / Tattica**, disponibile in entrambe le modalità. Il menu mostra i livelli disponibili nell’ordine fornito da Foundry e le frecce passano al precedente o al successivo. Il livello corrente segue la vista del canvas; nomi, aggiunte e rimozioni si aggiornano dal mondo. Il selettore scompare nelle scene con un solo livello e per i giocatori.

Il cambio usa [`Scene.view({level})`](https://foundryvtt.com/api/v14/interfaces/foundry.documents.types.SceneViewOptions.html) e [`Scene.availableLevels`](https://foundryvtt.com/api/v14/classes/foundry.documents.Scene.html#availablelevels): riguarda **soltanto la vista del GM su quel client** e lascia a Foundry la gestione di nebbia, visibilità, token e transizioni. Non attiva la scena per il gruppo. L’integrazione riguarda i livelli nativi della generazione 14.

Quando il **primo token entra nel combattimento corrente**, anche durante la preparazione e prima dei tiri di iniziativa, Vesper passa a **Tattica** e apre il pannello Combattimento. Il cambio funziona anche entrando in un mondo con un incontro già popolato o selezionando un altro incontro corrente. Un incontro vuoto non cambia la modalità. Il comportamento si applica ai client GM e giocatore che hanno accesso all’incontro; i partecipanti nascosti continuano a rispettare i filtri del pannello.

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
- Aggiunge intestazione della scena, chat di sessione, Journal, appunti personali, compagnia, galleria scorrevole delle scene e barra dei comandi.
- Offre **Oro antico**, **Verde occulto** e **Neon**, selezionabili in ogni sistema. Le preferenze sono locali al client.
- In modalità **Storia** lascia spazio alla scena. **Tattica** aggiunge la colonna integrata di Vesper, la chat completa e la finestra degli strumenti essenziali; le barre originali restano nascoste in entrambe le modalità. Per gli strumenti avanzati, le macro e la navigazione originale premi **Alt+V**. Le scorciatoie native del canvas restano gestite da Foundry.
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

I controlli della 0.5.1 verificano rimozione singola e dell’ultimo partecipante, cancellazione dell’incontro in preparazione e in corso, conferma e rinuncia, mantenimento degli attori, permessi GM, errori e nuovi tentativi, cambio di incontro durante la conferma e disposizione dei pulsanti su tre dimensioni dello schermo.

I controlli della 0.6.0 verificano che il ChatLog mantenga lo stesso elemento e i propri gestori di attacco/danni/critici/salvezza/aree e collegamenti, una cronologia superiore a 30 messaggi, composizione nativa, ricollocamento dopo un nuovo render, ritorno a Storia e Alt+V. Verificano anche attivazione degli strumenti attraverso l’API nativa, disponibilità per il giocatore, esclusione dei comandi avanzati, spostamento e ridimensionamento del pannello, gestione degli errori e accesso alla chat su uno schermo piccolo.

Un ambiente con API simulate di Foundry v14 verifica filtri per messaggi e scene, permessi sulle schede, parser nativo, modalità dei tiri, formule con più dadi e modificatori, directory e compendi riservati, partecipanti nascosti, comandi del GM e iniziative dei player, ritorno ai controlli originali e riattivazione. I controlli della 0.4.0 coprono anche titolo lungo, assenza delle barre native nelle due modalità, Journal in Storia, galleria completa, differenza tra vista locale e attivazione, nomi nei tiri manuali e reversibilità dello stile delle schede. I test degli appunti verificano migrazione, utenti separati, lettura da client con memorie locali indipendenti, aggiornamenti remoti e recupero dei conflitti. Nella 0.5.0 si aggiungono navigazione locale dei livelli, aggiornamenti nativi, ordine, errori, posizione su quattro dimensioni dello schermo e cambio automatico a Tattica con rispetto della scelta manuale e della disattivazione del modulo. **Questi controlli non sostituiscono un mondo Foundry con licenza.**

## Font e licenza

Codice, icone e ritratti vettoriali originali: MIT. Font inclusi: **Cormorant Garamond** e **Manrope**, SIL Open Font License; le licenze complete sono in `assets/fonts/`. Nessun asset dell’interfaccia di Alchemy è incluso.
