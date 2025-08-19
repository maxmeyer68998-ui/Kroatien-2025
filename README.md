# VacationSync - Kollaborative Reiseplanung

Eine next-generation kollaborative Reiseplanungs-Anwendung mit ultra-modernem, futuristischem 3D-Interface für die "Kroatien 2025" Gruppenreise.

## Features

### 🎨 Design
- Ultra-futuristisches Cyber-Theme
- 3D Glassmorphism Effekte
- Neon-Glows und holographische Animationen
- Orbitron Font mit Gradient-Animationen
- Particle-Background-Effekte
- Mobile-optimiert mit responsive Layouts

### 🚀 Funktionen
- **4 Kategorien**: Food, Activities, Finances, General
- **Real-time Chat**: Mit Benutzernamen und Timestamps
- **Ja/Nein Polls**: Mit optionalen Notizen
- **Expense Tracking**: Automatische Berechnungen und Schulden-Management
- **Shopping Listen**: Kollaborative Einkaufslisten
- **Activity Management**: Terminplanung und Aktivitätsverwaltung
- **Real-time Activity Feed**: Alle Benutzeraktionen live

### 🔐 Authentication
- Token-basierte Authentifizierung
- 7-Tage Token-Persistenz
- Benutzer-Profile und Rollenverwaltung

## Tech Stack

- **Frontend**: React 18, TypeScript, Tailwind CSS, shadcn/ui
- **Backend**: Express.js, TypeScript, WebSocket
- **Database**: PostgreSQL mit Drizzle ORM
- **State Management**: TanStack Query
- **Build**: Vite (Frontend), ESBuild (Backend)
- **Deployment**: Railway (empfohlen)

## Local Development

```bash
# Dependencies installieren
npm install

# Development Server starten
npm run dev

# App läuft auf http://localhost:5000
```

## Deployment auf Railway

### Voraussetzungen
- GitHub Account
- Railway Account (railway.app)

### Setup
1. Repository auf GitHub hochladen
2. Railway mit GitHub verbinden
3. "Deploy from GitHub repo" wählen
4. PostgreSQL Service hinzufügen
5. Environment Variables setzen
6. Database Setup Script ausführen

Detaillierte Anleitung: `RAILWAY-SETUP-GUIDE.md`

## Database Setup

Das komplette Database Setup Script für Railway PostgreSQL:
```bash
# Siehe railway-database-setup.sql
```

## Environment Variables

```env
NODE_ENV=production
DATABASE_URL=postgresql://... (automatisch von Railway)
SESSION_SECRET=ihr-sicherer-session-schluessel
```

## Project Structure

```
├── client/src/          # React Frontend
├── server/             # Express Backend
├── shared/            # Geteilte Types & Schema
├── railway.json       # Railway Deployment Config
└── package.json       # Dependencies & Scripts
```

## Features im Detail

### Kategorien
- **Food**: Shopping-Listen, Restaurantplanung
- **Activities**: Terminplanung, Standorte, Preise
- **Finances**: Ausgabenverfolgung, automatische Schuldenberechnung
- **General**: Chat, Polls, allgemeine Organisation

### Real-time Kollaboration
- WebSocket-basierte Live-Updates
- Optimistische Updates mit React Query
- Activity Feed für alle Benutzeraktionen

## Support

Bei Deployment-Problemen: Siehe `DEPLOYMENT-ALTERNATIVES.md` für weitere Platform-Optionen.

---

**VacationSync** - Macht Gruppenreisen einfach und visuell spektakulär.