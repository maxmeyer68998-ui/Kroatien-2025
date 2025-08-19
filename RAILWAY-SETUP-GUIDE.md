# Railway Deployment Setup - VacationSync

## Schritt 1: Railway Account (2 Minuten)
1. Gehen Sie zu **railway.app**
2. Klicken Sie "Login with GitHub"
3. Repository-Zugriff gewähren

## Schritt 2: Neues Projekt erstellen (3 Minuten)
1. Klicken Sie "New Project"
2. Wählen Sie "Deploy from GitHub repo"
3. Wählen Sie Ihr VacationSync Repository
4. Railway erkennt automatisch Node.js

## Schritt 3: PostgreSQL hinzufügen (2 Minuten)
1. Im Project Dashboard: "Add Service"
2. Wählen Sie "Database" → "PostgreSQL"
3. Railway erstellt automatisch eine PostgreSQL-Instanz
4. Connection String wird automatisch als `DATABASE_URL` bereitgestellt

## Schritt 4: Environment Variables setzen (3 Minuten)
Im Railway Dashboard unter "Variables":

```
NODE_ENV=production
DATABASE_URL=[wird automatisch gesetzt]
SESSION_SECRET=[generieren Sie einen zufälligen String]
```

Für Replit Auth (falls Sie das beibehalten möchten):
```
REPLIT_CLIENT_ID=[Ihr Replit Auth Client ID]
REPLIT_CLIENT_SECRET=[Ihr Replit Auth Secret]
```

## Schritt 5: Deploy auslösen
1. Railway startet automatisch das erste Deployment
2. Build-Logs in Real-time verfolgen
3. Nach ~2-3 Minuten ist die App live

## Schritt 6: Database Setup (einmalig)
Railway bietet eine Database Console:
1. Klicken Sie auf PostgreSQL Service
2. "Connect" → "psql"
3. SQL-Setup Script ausführen (wird bereitgestellt)

## Was passiert automatisch
- Frontend wird mit Vite gebaut
- Backend wird mit ESBuild kompiliert
- PostgreSQL wird provisioniert
- SSL-Zertifikate werden erstellt
- Custom Domain (optional)

## Kosten
- Starter Plan: $5/Monat
- PostgreSQL: ~$5/Monat
- Traffic-basierte Abrechnung

## URL
Ihre App wird verfügbar unter:
`https://[project-name].up.railway.app`

## Backup & Rollback
Railway erstellt automatische Backups und ermöglicht einfache Rollbacks zwischen Deployments.

Die komplette Migration dauert etwa 10 Minuten und Ihre App läuft ohne Änderungen.