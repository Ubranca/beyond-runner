# Ripristino del questionario iniziale

1. Apri Supabase → SQL Editor nel progetto BEYOND LIMITS.
2. Apri il file `supabase/migrations/002_athlete_intake.sql` presente in questa cartella.
3. Copia tutto il contenuto, esegui la query e verifica che Supabase mostri `Success`.
4. Carica su GitHub i file aggiornati mantenendo le stesse cartelle e sovrascrivendo i file esistenti quando richiesto.
5. Attendi il deploy automatico Netlify e ricarica il sito.
6. Dopo il login, se il questionario non è mai stato compilato, comparirà prima della dashboard. Compilalo e premi `Salva questionario e continua`.

La migrazione crea solo `public.athlete_intake` e la relativa policy RLS. Non contiene `DROP TABLE`, `TRUNCATE` o cancellazioni di dati esistenti.

Se Supabase segnala un errore, fermati e condividi il messaggio completo prima di eseguire altre query.
