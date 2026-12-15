# Vesper 1.0.0-alpha.2 · Impaginazione completa delle schede

Tutte le sezioni dei PG hanno layout Vesper: caratteristiche, abilità, salvezze, risorse, preferiti, inventario, classi e capacità, incantesimi, effetti, biografia, tratti speciali, bastione e fama. Rimossi i pannelli legacy con filigrane, sfondi e barre proprie, che il solo CSS esterno non riusciva a uniformare.

Gli oggetti e gli incantesimi usano schede con dettagli distribuiti e comandi contestuali; informazioni, attività e risorse rimangono accessibili anche quando la finestra è stretta. Ricerca, gruppi, preparazione, equipaggiamento, slot e azioni conservano i gestori D&D. Anche i componenti del bastione e gli editor dei tratti sono impaginati da Vesper.

L’immagine del personaggio usa sempre il ritratto `actor.img`, senza seguire la scelta token di D&D. La texture del token non viene modificata. Restano PF modificabili al volo, ispirazione vicino al nome, iniziativa nell’intestazione, scelta personale Legacy/Vesper e abilitazione del GM.

Pubblicazione sul manifest originale:
https://github.com/tommasopaitowsky/vesper-ui/releases/latest/download/module.json

Chi ha installato la prima alpha riceve il passaggio al canale originale tramite l’aggiornamento del suo manifest. Nessuna migrazione dei dati del mondo. Ricaricare il client dopo l’aggiornamento.

Verifiche automatiche su ogni sezione a quattro dimensioni di finestra, vista/modifica/sola lettura, selezione del ritratto, PF e gestori di inventario/ricerca/slot con codice e CSS D&D 6.1.2. Tiri, avanzamenti e compatibilità con gli altri moduli richiedono anche il collaudo nel mondo reale.
