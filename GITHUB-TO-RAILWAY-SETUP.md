# GitHub zu Railway Migration

## Da Sie bereits einen GitHub Account haben:

### Schritt 1: Code zu GitHub (falls noch nicht geschehen)
Falls Ihr VacationSync Code noch nicht auf GitHub ist:
1. Erstellen Sie ein neues Repository auf GitHub
2. Code hochladen (alle Railway-Dateien sind bereits vorbereitet)

### Schritt 2: Railway mit GitHub verbinden
1. **railway.app** öffnen
2. **"Login with GitHub"** klicken
3. GitHub-Account autorisieren
4. Railway kann jetzt auf Ihre Repositories zugreifen

### Schritt 3: Deployment starten
1. **"New Project"** klicken
2. **"Deploy from GitHub repo"** wählen
3. **VacationSync Repository** auswählen
4. Railway erkennt automatisch:
   - `railway.json` (bereits erstellt)
   - `package.json` mit Build-Scripts
   - Node.js Umgebung

### Schritt 4: PostgreSQL Service hinzufügen
1. Im Project Dashboard: **"Add Service"**
2. **"Database"** → **"PostgreSQL"** wählen
3. Railway erstellt automatisch:
   - PostgreSQL Instanz
   - `DATABASE_URL` Environment Variable
   - Backup-System

### Schritt 5: Environment Variables setzen
Im Railway Dashboard unter "Variables":
```
NODE_ENV=production
SESSION_SECRET=ihr-geheimer-session-schluessel-2025
```

### Schritt 6: Database Setup (einmalig)
1. PostgreSQL Service öffnen
2. **"Connect"** → **"psql"** klicken
3. Inhalt von `railway-database-setup.sql` copy-paste

## Vorteile mit GitHub Integration
- Automatische Deployments bei Code-Änderungen
- Git-basierte Rollbacks
- Branch-basierte Deployments möglich
- Team-Collaboration ready

## Ihre App ist dann live unter:
`https://[ihr-project-name].up.railway.app`

Mit GitHub Account dauert die komplette Migration nur 5-8 Minuten!