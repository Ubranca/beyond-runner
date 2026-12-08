# Roadmap BEYOND LIMITS

| Fase | Risultato atteso | Criterio di completamento |
|---|---|---|
| 1. Audit | Mappa di codice, database, rischi e lacune | Report verificato e architettura approvata |
| 2. UI | Schermate responsive in italiano, temi chiaro/scuro | Navigazione e layout testati su desktop/mobile |
| 3. Accesso | Inviti, account, ruoli e RLS | Test con admin e almeno due utenti |
| 4. Sport | Programmi, log, palestra, feed, XP, Ranked, sfide | Flussi reali con dati persistenti |
| 5. Integrazioni | Import FIT, notifiche, predisposizione Garmin | Errori gestiti e stato integrazione dichiarato |
| 6. Rilascio | Test, backup, deploy | Build pulita, policy verificate, dominio e redirect configurati |

## Modello dati da progettare
Profili e ruoli; inviti; valutazioni atleta private; programmi, settimane, allenamenti e log; programmi e log palestra; account collegati e attività importate; post, like e commenti; stagioni, transazioni XP e punteggi; sfide e partecipanti; notifiche e push subscription; segnalazioni e audit admin.

## Regola dati
Mai riscrivere lo schema iniziale con reset distruttivi. Aggiungere nuove migrazioni versionate, fare backup e verificare la compatibilità prima del deploy.
