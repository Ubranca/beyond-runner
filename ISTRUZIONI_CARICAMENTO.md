# Istruzioni di caricamento — BEYOND LIMITS

## GitHub
1. Estrai lo ZIP sul computer.
2. Crea su GitHub un repository **privato** chiamato `beyond-limits`.
3. Nel repository scegli **Add file → Upload files**.
4. Trascina il contenuto della cartella `beyond-limits` (non la cartella contenitore e non il file ZIP).
5. Premi **Commit changes**.

## Netlify (solo dopo aver verificato il progetto)
1. In Netlify scegli **Add new site → Import an existing project**.
2. Collega GitHub e seleziona `beyond-limits`.
3. Build command: `npm run build`.
4. Publish directory: `dist`.
5. Le variabili d'ambiente Supabase si aggiungeranno quando il nuovo progetto Supabase sarà pronto.

## Importante
Questo pacchetto è uno starter, non una piattaforma pronta per utenti reali. Non pubblicarlo come servizio finito, non eseguire ancora la migrazione SQL e non inserire credenziali reali. Prima completeremo autenticazione invite-only, sicurezza RLS, backend XP e test.
