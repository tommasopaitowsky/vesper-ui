# Vesper 0.7.3

Le impostazioni sono divise in Aspetto, Campagna (GM) e Sessione, in un pannello di altezza contenuta con scorrimento interno. Le schede supportano la tastiera e conservano le bozze della campagna durante la navigazione.

In Impostazioni → Sessione, Link d’invito apre la finestra nativa di Foundry con indirizzi locali e Internet IPv4/IPv6, copia dei link e verifica della connessione. Il comando usa direttamente InvitationLinks, disponibile nel pannello Settings della build 14.371.

Corretto Torna alla configurazione: ora chiama direttamente game.shutDown(), mantenendo il flusso di uscita nativo e la conferma quando altri utenti sono collegati. Logout e ritorno alla configurazione restano disponibili anche accanto all’ingranaggio. Le finestre native si aprono dopo la chiusura del pannello modale di Vesper.

Compatibilità dichiarata verified 14; versione di riferimento Foundry VTT 14.371. Riferimenti controllati nel codice della build; test automatici con API native simulate.
