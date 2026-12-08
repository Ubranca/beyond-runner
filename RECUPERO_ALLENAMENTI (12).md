# Recupero delle sedute mancanti

Questa versione aggiunge una procedura di recupero per il caso in cui `training_plans` e `training_weeks` siano stati salvati, ma l'inserimento in `workouts` sia fallito.

## Cosa fa
- Rilegge il piano e le settimane già presenti nell'account autenticato.
- Genera 7 voci per settimana: recupero, 4 sedute di corsa (compreso il lungo) e 2 sedute di palestra.
- Usa esclusivamente valori ammessi dal vincolo `workouts_sport_check`: per il giorno di recupero imposta `sport = other` (non `recovery`), mentre `workout_type` resta `recovery`.
- Compila anche `sport`, `workout_type`, `scheduled_at`, `duration_minutes`, `distance_km`, `elevation_m`, `intensity`, `instructions`, oltre ai campi usati dal calendario.
- Prima di inserire controlla le coppie `week_id + day_name` già presenti e crea soltanto quelle mancanti.
- Non elimina né ricrea piano, questionario, settimane o registri.

## Come usarla
1. Sostituire nel repository GitHub i file aggiornati mantenendo la struttura delle cartelle.
2. Attendere il deploy automatico Netlify.
3. Aprire BEYOND LIMITS e accedere con il proprio account.
4. Se esistono settimane ma non allenamenti, compare il pulsante **Genera le sedute mancanti**.
5. Premere il pulsante una sola volta e attendere il messaggio di conferma.
6. Verificare che il calendario mostri le sedute.

La procedura è progettata per essere ripetibile: se un inserimento si interrompe a metà, al tentativo successivo salta i giorni già presenti.

## Nota sul programma
La correzione del vincolo sport evita il valore non ammesso `recovery` nel campo `sport`; `other` è usato per il giorno di riposo. La generazione produce una struttura iniziale coerente con i target settimanali già salvati. Non è un piano clinico o una prescrizione individualizzata: carichi, intensità e palestra vanno verificati in base alla valutazione dell'atleta, alla disponibilità reale e a eventuali dolori o infortuni.
