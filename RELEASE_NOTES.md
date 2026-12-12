# Vesper 0.9.0

Controlli touch autonomi per Foundry 14: TouchVTT non è più necessario. Dopo l’aggiornamento disattiva TouchVTT da Gestione moduli e ricarica il mondo. Se resta attivo, Vesper gli lascia il controllo per evitare gesti duplicati.

Il profilo Tablet include pinch e spostamento con più dita, selezione e trascinamento nativi dei token, bersagli rapidi, pressione prolungata e otto direzioni di rotazione. I documenti si trascinano dai ritratti e dagli elementi nativi; le finestre si spostano e ridimensionano al tocco. Le liste native trascinabili si scorrono con due dita.

Altro → Strumenti aggiunge Percorso con tappe e Rimuovi un’area. Il pannello di misura permette tappe, annullamento e conferma del movimento, usando le API native della 14 e i permessi del mondo. Le preferenze sono integrate in Aspetto e il GM può imporle dal pannello nativo delle impostazioni. Desktop e Alt+V disattivano il motore Vesper.

Codice touch originale MIT. Compatibilità verified 14; riferimento 14.371. Test automatici senza TouchVTT e verifica locale della pipeline Pixi/MouseInteractionManager della build 14.371 superati; il collaudo nel mondo su tablet reale rimane necessario.
