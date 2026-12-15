# Scheda personaggio Vesper · demo navigabile

Prototipo autonomo per valutare la nuova scheda D&D 5.5, prima dell’integrazione nel modulo Foundry. Non cambia la versione installabile del modulo e non si collega a un mondo.

Avvio dalla radice del repository:

```sh
python3 build.py
python3 -m http.server 3000 --bind 0.0.0.0 --directory public
```

Aprire `/preview/character/` sul server dell’anteprima.

La demo comprende navigazione, bozza con Salva/Annulla, risorse, inventario, incantesimi e ispirazione accanto al nome. Le impostazioni simulano l’abilitazione del GM, la preferenza personale Legacy/Vesper e un osservatore in sola lettura. La vista Legacy è illustrativa; nel modulo sarà la scheda nativa del sistema. I tiri sono dimostrativi e i dati vengono salvati soltanto nel browser.

Nella vista di gioco i PF attuali sono modificabili direttamente: Invio o l’uscita dal campo conferma, Esc annulla. Il massimo resta nella sezione Risorse della modalità modifica. Il bonus d’iniziativa è nell’intestazione e resta visibile in tutte le sezioni; si aggiorna quando cambia Destrezza. Le modifiche rapide rispettano il ruolo di proprietario o GM e non sono disponibili all’osservatore.

I titoli usano Cormorant Garamond 400; testi, controlli e valori usano Manrope. Il ritratto deriva dal concept generato per questa anteprima; gli altri asset sono quelli locali del progetto.

Verifica della demo, con il server attivo:

```sh
VESPER_CHROMIUM=/usr/bin/chromium node tests/character-preview.cjs
```

La suite controlla persistenza, gestione della bozza, validazione, permessi simulati, interazioni e disposizione su PC e tablet. Non certifica la compatibilità con Foundry: l’integrazione dei documenti e delle attività del sistema sarà una fase successiva.
