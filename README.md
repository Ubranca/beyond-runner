# BEYOND LIMITS
## PUSH FURTHER. GO BEYOND.

Questo archivio è la **base tecnica iniziale** del progetto BEYOND LIMITS: frontend React/Vite, struttura Supabase e configurazione Netlify. Non è ancora la piattaforma completa descritta nel brief.

### Stato reale di questa versione
- Include una prima applicazione React derivata dal prototipo precedente.
- Include una prima bozza di schema SQL per allenamenti e registri.
- Non include ancora tutte le funzionalità definitive: inviti privati, ruoli admin completi, community multiutente, XP sicuri lato server, Ranked, Challenges, Garmin e push notification.
- La schermata di autenticazione e alcune funzionalità esistenti devono essere revisionate da Muse prima di qualsiasi pubblicazione. **Non mettere online come prodotto finito.**
- I dati di esempio o il piano sportivo preesistente non costituiscono una prescrizione individualizzata.

## Stack
- React + Vite
- Supabase Auth + PostgreSQL + RLS
- Netlify
- GitHub

## Avvio locale (Windows)
1. Installa Node.js LTS.
2. Estrai lo ZIP.
3. Apri la cartella `beyond-limits` in Visual Studio Code.
4. Apri il terminale integrato.
5. Esegui:

```bash
npm install
copy .env.example .env
npm run dev
```

6. Apri l'indirizzo locale mostrato da Vite, normalmente `http://localhost:5173`.

Prima di collegare Supabase, configura `.env` con il Project URL e la publishable/anon key del **nuovo progetto BEYOND LIMITS**. Non inserire mai `service_role`.

## Supabase: attenzione
La migrazione SQL inclusa è una base preesistente per allenamenti individuali, non lo schema definitivo multiutente. Non eseguirla alla cieca nel database di produzione. Chiedi prima a Muse di:
1. analizzare lo schema e il codice esistenti;
2. progettare migrazioni incrementali per il modello BEYOND LIMITS;
3. implementare inviti privati e ruoli in modo server-side;
4. verificare tutte le policy RLS;
5. preservare i dati e non usare `DROP`, `TRUNCATE` o reset distruttivi.

## Pubblicazione Netlify
Quando l'app sarà pronta:
- Build command: `npm run build`
- Publish directory: `dist`
- Variabili ambiente: `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`
- Configura gli URL di redirect in Supabase Auth usando il dominio effettivo del sito.

## Documentazione
- `docs/SETUP_WINDOWS.md`: passaggi per configurare il PC.
- `docs/MUSE_PROMPT.md`: istruzioni da dare a Muse.
- `docs/ROADMAP.md`: fasi e criteri di completamento.
- `supabase/migrations/001_initial_schema.sql`: schema iniziale ereditato, da revisionare prima dell'uso.

### Questionario iniziale atleta (versione aggiornata)
La schermata di valutazione iniziale viene mostrata agli utenti autenticati che non hanno ancora compilato il questionario. Le risposte sono salvate nella tabella privata `athlete_intake`.

Prima di pubblicare questa versione, esegui una sola volta `supabase/migrations/002_athlete_intake.sql` nel SQL Editor del progetto Supabase. La migrazione è incrementale e non elimina dati o tabelle esistenti. Dopo averla eseguita, ricarica il sito.

Il generatore usa il chilometraggio settimanale dichiarato per scalare il volume di riferimento e usa i dati dell'obiettivo inseriti nel questionario. Il programma resta una bozza da verificare e adattare: non sostituisce una valutazione professionale, soprattutto in presenza di dolore o infortuni.

## Correzione del vincolo sport

Il generatore usa i valori ammessi dal vincolo Supabase `workouts_sport_check`. Le giornate di recupero hanno `sport = 'other'` e `workout_type = 'recovery'`, evitando l'inserimento non valido `sport = 'recovery'`. La correzione si applica sia alla creazione di un nuovo piano sia al recupero delle sedute mancanti.
