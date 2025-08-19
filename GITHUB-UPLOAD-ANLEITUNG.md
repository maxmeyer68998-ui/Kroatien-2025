# GitHub Upload - Schritt für Schritt

## Option 1: Direkt über GitHub Website (Einfachste Methode)

### Schritt 1: Neues Repository erstellen
1. Gehen Sie zu **github.com**
2. Klicken Sie **"New repository"**
3. Repository Name: z.B. `vacation-sync` oder `kroatien-2025`
4. Wählen Sie **"Public"** oder **"Private"**
5. **"Create repository"** klicken

### Schritt 2: Code hochladen
1. Klicken Sie **"uploading an existing file"**
2. Alle Dateien von Replit auswählen und hochladen:

**Wichtige Ordner/Dateien:**
```
📁 client/ (kompletter Ordner)
📁 server/ (kompletter Ordner) 
📁 shared/ (kompletter Ordner)
📄 package.json
📄 railway.json
📄 railway-database-setup.sql
📄 README.md
📄 .gitignore
📄 Procfile
📄 tsconfig.json
📄 vite.config.ts
📄 tailwind.config.ts
📄 components.json
```

**NICHT hochladen:**
- node_modules/ Ordner
- dist/ Ordner
- .env Dateien
- tokens.json

### Schritt 3: Commit
1. Commit Message: "Initial VacationSync commit"
2. **"Commit new files"** klicken

## Option 2: Mit Git (für Fortgeschrittene)

```bash
# In Replit Terminal
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/[IHR-USERNAME]/[REPOSITORY-NAME].git
git push -u origin main
```

## Option 3: ZIP Download und Upload

### Von Replit herunterladen
1. Alle wichtigen Dateien markieren
2. Download als ZIP
3. ZIP auf Ihrem Computer entpacken
4. Auf GitHub hochladen

## Was passiert danach?

Sobald der Code auf GitHub ist:
1. **railway.app** öffnen
2. **"Login with GitHub"**
3. **"Deploy from GitHub repo"** wählen
4. Ihr neues VacationSync Repository auswählen
5. Railway erkennt automatisch `railway.json` und startet das Deployment

## Repository sollte enthalten:
- ✅ Kompletten Quellcode (client/, server/, shared/)
- ✅ Railway Deployment-Dateien
- ✅ Database Setup Script
- ✅ README.md mit Dokumentation
- ✅ .gitignore für saubere Repository

**Empfehlung: Option 1** (Upload über GitHub Website) ist am einfachsten für den Start.