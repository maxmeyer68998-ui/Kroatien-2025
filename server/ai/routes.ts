import type { Express, RequestHandler, Response } from "express";
import { and, desc, eq } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { z } from "zod";

import * as schema from "@shared/schema";
import {
  AiNotConfiguredError,
  AiResponseError,
  answerFromChat,
  isAiConfigured,
  parseReceipt,
  suggestActivities,
  suggestPacklist,
} from "./gemini";

/**
 * Express-Routen für die KI-Funktionen.
 *
 * Verdrahtung in `server/index.ts` (bzw. dort, wo die übrigen Routen
 * registriert werden):
 *
 *   import { registerAiRoutes } from "./ai/routes";
 *   registerAiRoutes(app, { requireAuth: isAuthenticated, db });
 *
 * Nutzt die App `@neondatabase/serverless` statt `pg`, muss nur der
 * `NodePgDatabase`-Import auf `NeonDatabase` geändert werden.
 */

export type AiDatabase = NodePgDatabase<typeof schema>;

export interface AiRouteDeps {
  /** Bestehende Auth-Middleware der App. */
  requireAuth: RequestHandler;
  db: AiDatabase;
}

/** Bild-Uploads: Formate, die Gemini zuverlässig verarbeitet. */
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic"] as const;

/** ~6 MB Rohbild. Größere Bons bringen keine bessere Erkennung, nur Latenz. */
const MAX_BASE64_LENGTH = 8_000_000;

/** Wie viele Chat-Nachrichten als Kontext in eine Rückfrage gehen. */
const CHAT_CONTEXT_LIMIT = 200;

const receiptRequestSchema = z.object({
  imageBase64: z.string().min(1).max(MAX_BASE64_LENGTH),
  mimeType: z.enum(ALLOWED_IMAGE_TYPES),
});

const chatQuestionRequestSchema = z.object({
  tripId: z.string().uuid(),
  question: z.string().min(3).max(500),
  category: z.enum(["food", "activities", "finances", "general"]).optional(),
});

const tripRequestSchema = z.object({
  tripId: z.string().uuid(),
});

/**
 * Einfache Tagesquote pro Nutzer. Der kostenlose Gemini-Tarif liegt bei ~1.500
 * Requests/Tag — ohne Bremse leert ein Client mit Retry-Schleife das Kontingent
 * für die ganze Gruppe.
 */
const DAILY_LIMIT_PER_USER = 60;
const usage = new Map<string, { day: string; count: number }>();

function withinQuota(userId: string): boolean {
  const today = new Date().toISOString().slice(0, 10);
  const entry = usage.get(userId);

  if (!entry || entry.day !== today) {
    usage.set(userId, { day: today, count: 1 });
    return true;
  }
  if (entry.count >= DAILY_LIMIT_PER_USER) return false;

  entry.count += 1;
  return true;
}

/**
 * Liest die User-ID aus der Session. Passt sich an die beiden Varianten an,
 * die im Projekt vorkommen (Passport-User bzw. eigene Session-Property).
 */
function getUserId(req: unknown): string | null {
  const candidate = req as {
    user?: { id?: string; claims?: { sub?: string } };
    session?: { userId?: string };
  };
  return candidate.user?.id ?? candidate.user?.claims?.sub ?? candidate.session?.userId ?? null;
}

function handleAiError(error: unknown, res: Response): void {
  if (error instanceof AiNotConfiguredError) {
    res.status(503).json({ error: "KI-Funktionen sind auf diesem Server nicht konfiguriert." });
    return;
  }
  if (error instanceof AiResponseError) {
    res.status(502).json({ error: error.message });
    return;
  }
  console.error("[ai] Unerwarteter Fehler:", error);
  res.status(500).json({ error: "KI-Anfrage fehlgeschlagen." });
}

export function registerAiRoutes(app: Express, deps: AiRouteDeps): void {
  const { requireAuth, db } = deps;

  /** Erlaubt dem Frontend, KI-Buttons auszublenden, wenn kein Key gesetzt ist. */
  app.get("/api/ai/status", (_req, res) => {
    res.json({ enabled: isAiConfigured() });
  });

  /**
   * Kassenbon auslesen.
   *
   * Schreibt bewusst nichts in die DB: Der Entwurf geht ans Frontend, der
   * Nutzer bestätigt ihn und legt die Ausgabe über die bestehende
   * Expenses-Route an. So kann eine Fehlerkennung die Schuldenberechnung nicht
   * still verfälschen.
   */
  app.post("/api/ai/receipt", requireAuth, async (req, res) => {
    const userId = getUserId(req);
    if (!userId) {
      res.status(401).json({ error: "Nicht angemeldet." });
      return;
    }

    const parsed = receiptRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Ungültiges Bild.", details: parsed.error.flatten() });
      return;
    }
    if (!withinQuota(userId)) {
      res.status(429).json({ error: "Tageslimit für KI-Anfragen erreicht." });
      return;
    }

    try {
      const draft = await parseReceipt(parsed.data);
      res.json({ draft });
    } catch (error) {
      handleAiError(error, res);
    }
  });

  /** Frage an den Chatverlauf, z. B. „Was haben wir für Donnerstag beschlossen?". */
  app.post("/api/ai/chat-question", requireAuth, async (req, res) => {
    const userId = getUserId(req);
    if (!userId) {
      res.status(401).json({ error: "Nicht angemeldet." });
      return;
    }

    const parsed = chatQuestionRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Ungültige Anfrage.", details: parsed.error.flatten() });
      return;
    }
    if (!withinQuota(userId)) {
      res.status(429).json({ error: "Tageslimit für KI-Anfragen erreicht." });
      return;
    }

    const { tripId, question, category } = parsed.data;

    try {
      const [trip] = await db.select().from(schema.trips).where(eq(schema.trips.id, tripId));
      if (!trip) {
        res.status(404).json({ error: "Reise nicht gefunden." });
        return;
      }

      const messages = await db
        .select({
          userName: schema.chatMessages.userName,
          message: schema.chatMessages.message,
          createdAt: schema.chatMessages.createdAt,
        })
        .from(schema.chatMessages)
        .where(
          category
            ? and(
                eq(schema.chatMessages.tripId, tripId),
                eq(schema.chatMessages.category, category),
              )
            : eq(schema.chatMessages.tripId, tripId),
        )
        .orderBy(desc(schema.chatMessages.createdAt))
        .limit(CHAT_CONTEXT_LIMIT);

      if (messages.length === 0) {
        res.json({ answer: "Zu diesem Bereich gibt es noch keine Nachrichten.", foundInChat: false });
        return;
      }

      const answer = await answerFromChat({
        question,
        tripName: trip.name,
        messages: messages.reverse(),
      });
      res.json(answer);
    } catch (error) {
      handleAiError(error, res);
    }
  });

  /** Aktivitätsvorschläge auf Basis dessen, was schon geplant ist. */
  app.post("/api/ai/suggest-activities", requireAuth, async (req, res) => {
    const userId = getUserId(req);
    if (!userId) {
      res.status(401).json({ error: "Nicht angemeldet." });
      return;
    }

    const parsed = tripRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Ungültige Anfrage." });
      return;
    }
    if (!withinQuota(userId)) {
      res.status(429).json({ error: "Tageslimit für KI-Anfragen erreicht." });
      return;
    }

    try {
      const [trip] = await db
        .select()
        .from(schema.trips)
        .where(eq(schema.trips.id, parsed.data.tripId));
      if (!trip) {
        res.status(404).json({ error: "Reise nicht gefunden." });
        return;
      }

      const existing = await db
        .select({ name: schema.activities.name })
        .from(schema.activities)
        .where(eq(schema.activities.tripId, trip.id));

      const suggestions = await suggestActivities({
        tripName: trip.name,
        tripDescription: trip.description,
        existingActivities: existing.map((a) => a.name),
      });
      res.json({ suggestions });
    } catch (error) {
      handleAiError(error, res);
    }
  });

  /** Packlisten-Ergänzungen aus Reisedauer und geplanten Aktivitäten. */
  app.post("/api/ai/suggest-packlist", requireAuth, async (req, res) => {
    const userId = getUserId(req);
    if (!userId) {
      res.status(401).json({ error: "Nicht angemeldet." });
      return;
    }

    const parsed = tripRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Ungültige Anfrage." });
      return;
    }
    if (!withinQuota(userId)) {
      res.status(429).json({ error: "Tageslimit für KI-Anfragen erreicht." });
      return;
    }

    try {
      const [trip] = await db
        .select()
        .from(schema.trips)
        .where(eq(schema.trips.id, parsed.data.tripId));
      if (!trip) {
        res.status(404).json({ error: "Reise nicht gefunden." });
        return;
      }

      const [plannedActivities, existingItems] = await Promise.all([
        db
          .select({ name: schema.activities.name })
          .from(schema.activities)
          .where(eq(schema.activities.tripId, trip.id)),
        db
          .select({ itemName: schema.packlistItems.itemName })
          .from(schema.packlistItems)
          .where(eq(schema.packlistItems.tripId, trip.id)),
      ]);

      const suggestions = await suggestPacklist({
        tripName: trip.name,
        startDate: trip.startDate,
        endDate: trip.endDate,
        plannedActivities: plannedActivities.map((a) => a.name),
        existingItems: existingItems.map((i) => i.itemName),
      });
      res.json({ suggestions });
    } catch (error) {
      handleAiError(error, res);
    }
  });
}
