# Setup BEYOND LIMITS su Windows

## 1. Software
Installa:
- Node.js LTS: https://nodejs.org/
- Visual Studio Code: https://code.visualstudio.com/
- Git: https://git-scm.com/

## 2. Apri il progetto
- Estrai `beyond-limits-project.zip`.
- Apri Visual Studio Code.
- File → Apri cartella → seleziona `beyond-limits`.
- Terminale → Nuovo terminale.

## 3. Avvio
Nel terminale:

```powershell
npm install
Copy-Item .env.example .env
npm run dev
```

Apri l'URL locale che compare nel terminale (di solito http://localhost:5173).

## 4. GitHub
- Crea un repository privato chiamato `beyond-limits`.
- Nel terminale, dalla cartella del progetto:

```bash
git init
git add .
git commit -m "Initial BEYOND LIMITS project"
git branch -M main
git remote add origin https://github.com/TUO-ACCOUNT/beyond-limits.git
git push -u origin main
```

Sostituisci `TUO-ACCOUNT` con il tuo username GitHub. Non caricare mai `.env`.

## 5. Supabase
- Crea un progetto nuovo chiamato `beyond-limits`.
- Non usare il progetto SEMI DI FUTURO.
- Copia Project URL e publishable/anon key in `.env`.
- Non copiare mai la service_role key nel frontend.
- Non eseguire la migrazione iniziale prima che Muse abbia verificato schema, autenticazione e RLS.

## 6. Netlify
Quando il progetto è stato verificato:
- Importa il repository GitHub in Netlify.
- Build command: `npm run build`
- Publish directory: `dist`
- Aggiungi le variabili `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.
- Pubblica e poi aggiorna gli URL di redirect in Supabase Auth.

## 7. Regola di sicurezza
Le funzioni amministrative, inviti, assegnazione XP e verifiche devono stare lato server (Edge Functions o backend sicuro). Mai nel browser. Prima di ogni migrazione strutturale, fare backup.
