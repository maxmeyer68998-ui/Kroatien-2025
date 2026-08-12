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

### 🤖 KI-Funktionen (Gemini)

Optional und kostenlos über den Gemini-Free-Tier (~1.500 Requests/Tag).
Ohne `GEMINI_API_KEY` laufen alle anderen Funktionen unverändert weiter.

| Route | Zweck |
|---|---|
| `GET /api/ai/status` | Meldet, ob KI aktiv ist — zum Ausblenden der Buttons im Frontend |
| `POST /api/ai/receipt` | Kassenbon fotografieren → Betrag, Händler, Datum, Kategorie |
| `POST /api/ai/chat-question` | Frage an den Chatverlauf („Was war für Donnerstag geplant?") |
| `POST /api/ai/suggest-activities` | Aktivitätsvorschläge, ohne Bereits-Geplantes zu wiederholen |
| `POST /api/ai/suggest-packlist` | Packlisten-Ergänzungen aus Dauer und Aktivitäten |

Der Kassenbon-Scan gibt bewusst nur einen **Entwurf** zurück und schreibt
nichts in die Datenbank — der Nutzer bestätigt den Betrag, bevor er in die
Schuldenberechnung eingeht.

**Einbindung** in `server/index.ts`, dort wo die übrigen Routen registriert werden:

```ts
import { registerAiRoutes } from "./ai/routes";

registerAiRoutes(app, { requireAuth: isAuthenticated, db });
```

**Schema-Update** vor dem ersten Start: `railway-ai-features.sql` ausführen.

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

Vorlage: `.env.example`

```env
NODE_ENV=production
DATABASE_URL=postgresql://... (automatisch von Railway)
SESSION_SECRET=ihr-sicherer-session-schluessel
GEMINI_API_KEY=...        # optional, aktiviert die KI-Funktionen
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