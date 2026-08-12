import { GoogleGenAI } from "@google/genai";
import { z } from "zod";

import type { Category } from "@shared/schema";

/**
 * Gemini-Anbindung für VacationSync.
 *
 * Das Modul ist bewusst frei von Express- und DB-Abhängigkeiten: es nimmt
 * einfache Daten entgegen und gibt validierte Objekte zurück. Die Verdrahtung
 * passiert in `server/ai/routes.ts`.
 *
 * Kosten: Der kostenlose Gemini-Tarif deckt ~1.500 Requests/Tag ab. Für eine
 * Reisegruppe reicht das deutlich; ein Abo ist nicht nötig.
 */

const DEFAULT_MODEL = "gemini-3-flash-preview";

const CATEGORIES = ["food", "activities", "finances", "general"] as const;

export class AiNotConfiguredError extends Error {
  constructor() {
    super("GEMINI_API_KEY ist nicht gesetzt — KI-Funktionen sind deaktiviert.");
    this.name = "AiNotConfiguredError";
  }
}

export class AiResponseError extends Error {
  constructor(message: string, readonly raw?: string) {
    super(message);
    this.name = "AiResponseError";
  }
}

let cachedClient: GoogleGenAI | null = null;

export function isAiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY);
}

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new AiNotConfiguredError();
  if (!cachedClient) cachedClient = new GoogleGenAI({ apiKey });
  return cachedClient;
}

function getModel(): string {
  return process.env.GEMINI_MODEL || DEFAULT_MODEL;
}

type Part = { text: string } | { inlineData: { data: string; mimeType: string } };

/**
 * Ruft Gemini mit erzwungenem JSON-Output auf und validiert die Antwort
 * zusätzlich gegen ein Zod-Schema. Das JSON-Schema steuert das Modell, Zod
 * schützt den Rest der App vor Überraschungen.
 */
async function generateJson<T>(options: {
  parts: Part[];
  systemInstruction: string;
  jsonSchema: Record<string, unknown>;
  validator: z.ZodType<T>;
}): Promise<T> {
  const ai = getClient();

  const response = await ai.models.generateContent({
    model: getModel(),
    contents: [{ role: "user", parts: options.parts }],
    config: {
      systemInstruction: options.systemInstruction,
      responseMimeType: "application/json",
      responseJsonSchema: options.jsonSchema,
      temperature: 0.2,
    },
  });

  const text = response.text;
  if (!text) {
    throw new AiResponseError("Gemini hat eine leere Antwort geliefert.");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new AiResponseError("Gemini-Antwort war kein gültiges JSON.", text);
  }

  const result = options.validator.safeParse(parsed);
  if (!result.success) {
    throw new AiResponseError(
      `Gemini-Antwort passt nicht zum erwarteten Format: ${result.error.message}`,
      text,
    );
  }

  return result.data;
}

/* -------------------------------------------------------------------------- */
/* Kassenbon-Scan                                                             */
/* -------------------------------------------------------------------------- */

export const receiptDraftSchema = z.object({
  description: z.string().min(1),
  amount: z.number().nonnegative(),
  currency: z.string().min(1),
  merchant: z.string().nullable(),
  date: z.string().nullable(),
  category: z.enum(CATEGORIES),
  confidence: z.enum(["high", "medium", "low"]),
});

export type ReceiptDraft = z.infer<typeof receiptDraftSchema>;

const RECEIPT_JSON_SCHEMA = {
  type: "object",
  properties: {
    description: {
      type: "string",
      description: "Kurze Beschreibung der Ausgabe, max. 60 Zeichen, deutsch.",
    },
    amount: { type: "number", description: "Gesamtbetrag als Zahl, ohne Währungszeichen." },
    currency: { type: "string", description: "ISO-Code, z. B. EUR oder HRK." },
    merchant: { type: ["string", "null"], description: "Name des Händlers, sonst null." },
    date: { type: ["string", "null"], description: "Datum als YYYY-MM-DD, sonst null." },
    category: { type: "string", enum: [...CATEGORIES] },
    confidence: { type: "string", enum: ["high", "medium", "low"] },
  },
  required: ["description", "amount", "currency", "merchant", "date", "category", "confidence"],
} as const;

/**
 * Liest einen fotografierten Kassenbon aus.
 *
 * Gibt bewusst nur einen *Entwurf* zurück und schreibt nichts in die DB — der
 * Nutzer bestätigt den Betrag, bevor er in der Schuldenberechnung landet.
 */
export async function parseReceipt(input: {
  imageBase64: string;
  mimeType: string;
}): Promise<ReceiptDraft> {
  return generateJson({
    systemInstruction: [
      "Du liest Kassenbons für eine Reisekassen-App aus.",
      "Gib immer den Gesamtbetrag zurück, nicht Einzelposten.",
      "Wähle die Kategorie: 'food' für Lebensmittel/Restaurant, 'activities' für",
      "Eintritte/Ausflüge/Transport, sonst 'general'. 'finances' nur, wenn nichts passt.",
      "Wenn der Bon unleserlich ist, setze confidence auf 'low'.",
    ].join(" "),
    parts: [
      { inlineData: { data: input.imageBase64, mimeType: input.mimeType } },
      { text: "Lies diesen Kassenbon aus." },
    ],
    jsonSchema: RECEIPT_JSON_SCHEMA as unknown as Record<string, unknown>,
    validator: receiptDraftSchema,
  });
}

/* -------------------------------------------------------------------------- */
/* Chat-Rückfrage                                                             */
/* -------------------------------------------------------------------------- */

export const chatAnswerSchema = z.object({
  answer: z.string().min(1),
  foundInChat: z.boolean(),
});

export type ChatAnswer = z.infer<typeof chatAnswerSchema>;

const CHAT_ANSWER_JSON_SCHEMA = {
  type: "object",
  properties: {
    answer: { type: "string", description: "Antwort auf Deutsch, maximal 3 Sätze." },
    foundInChat: {
      type: "boolean",
      description: "true, wenn die Antwort im Verlauf steht; false bei Spekulation.",
    },
  },
  required: ["answer", "foundInChat"],
} as const;

export interface ChatContextMessage {
  userName: string | null;
  message: string;
  createdAt: Date | null;
}

/**
 * Beantwortet Fragen wie „Was haben wir für Donnerstag beschlossen?" aus dem
 * Chatverlauf. `foundInChat: false` markiert Antworten ohne Beleg im Verlauf.
 */
export async function answerFromChat(input: {
  question: string;
  messages: ChatContextMessage[];
  tripName: string;
}): Promise<ChatAnswer> {
  const transcript = input.messages
    .map((m) => {
      const stamp = m.createdAt ? m.createdAt.toISOString().slice(0, 16).replace("T", " ") : "?";
      return `[${stamp}] ${m.userName ?? "Unbekannt"}: ${m.message}`;
    })
    .join("\n");

  return generateJson({
    systemInstruction: [
      `Du beantwortest Fragen zum Gruppenchat der Reise "${input.tripName}".`,
      "Stütze dich ausschließlich auf den Verlauf. Wenn die Antwort dort nicht steht,",
      "setze foundInChat auf false und sage klar, dass nichts dazu besprochen wurde.",
      "Erfinde keine Termine, Orte oder Beträge.",
    ].join(" "),
    parts: [{ text: `Chatverlauf:\n${transcript}\n\nFrage: ${input.question}` }],
    jsonSchema: CHAT_ANSWER_JSON_SCHEMA as unknown as Record<string, unknown>,
    validator: chatAnswerSchema,
  });
}

/* -------------------------------------------------------------------------- */
/* Aktivitäts-Vorschläge                                                      */
/* -------------------------------------------------------------------------- */

export const activitySuggestionSchema = z.object({
  name: z.string().min(1),
  description: z.string(),
  location: z.string().nullable(),
  estimatedPrice: z.string().nullable(),
  estimatedDuration: z.string().nullable(),
  category: z.enum(CATEGORIES),
});

export const activitySuggestionsSchema = z.object({
  suggestions: z.array(activitySuggestionSchema),
});

export type ActivitySuggestion = z.infer<typeof activitySuggestionSchema>;

const ACTIVITY_JSON_SCHEMA = {
  type: "object",
  properties: {
    suggestions: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          description: { type: "string", description: "Ein Satz, deutsch." },
          location: { type: ["string", "null"] },
          estimatedPrice: { type: ["string", "null"], description: "z. B. '15 € p. P.'" },
          estimatedDuration: { type: ["string", "null"], description: "z. B. '2 Stunden'" },
          category: { type: "string", enum: [...CATEGORIES] },
        },
        required: [
          "name",
          "description",
          "location",
          "estimatedPrice",
          "estimatedDuration",
          "category",
        ],
      },
    },
  },
  required: ["suggestions"],
} as const;

export async function suggestActivities(input: {
  tripName: string;
  tripDescription: string | null;
  destination?: string;
  existingActivities: string[];
  count?: number;
}): Promise<ActivitySuggestion[]> {
  const count = input.count ?? 5;
  const result = await generateJson({
    systemInstruction: [
      "Du schlägst Aktivitäten für eine Gruppenreise vor.",
      "Bleibe konkret und realistisch: echte Orte, plausible Preise.",
      "Wiederhole keine Aktivität, die bereits geplant ist.",
      "Antworte auf Deutsch.",
    ].join(" "),
    parts: [
      {
        text: [
          `Reise: ${input.tripName}`,
          input.tripDescription ? `Beschreibung: ${input.tripDescription}` : null,
          input.destination ? `Ziel: ${input.destination}` : null,
          input.existingActivities.length
            ? `Bereits geplant: ${input.existingActivities.join(", ")}`
            : "Bisher ist nichts geplant.",
          `Schlage ${count} weitere Aktivitäten vor.`,
        ]
          .filter(Boolean)
          .join("\n"),
      },
    ],
    jsonSchema: ACTIVITY_JSON_SCHEMA as unknown as Record<string, unknown>,
    validator: activitySuggestionsSchema,
  });

  return result.suggestions.slice(0, count);
}

/* -------------------------------------------------------------------------- */
/* Packlisten-Vorschläge                                                      */
/* -------------------------------------------------------------------------- */

export const packlistSuggestionSchema = z.object({
  itemName: z.string().min(1),
  category: z.string(),
  reason: z.string().nullable(),
});

export const packlistSuggestionsSchema = z.object({
  suggestions: z.array(packlistSuggestionSchema),
});

export type PacklistSuggestion = z.infer<typeof packlistSuggestionSchema>;

const PACKLIST_JSON_SCHEMA = {
  type: "object",
  properties: {
    suggestions: {
      type: "array",
      items: {
        type: "object",
        properties: {
          itemName: { type: "string" },
          category: {
            type: "string",
            description: "z. B. Kleidung, Technik, Dokumente, Hygiene, Strand",
          },
          reason: {
            type: ["string", "null"],
            description: "Kurzer Grund, falls er sich aus den Aktivitäten ergibt.",
          },
        },
        required: ["itemName", "category", "reason"],
      },
    },
  },
  required: ["suggestions"],
} as const;

export async function suggestPacklist(input: {
  tripName: string;
  startDate: Date | null;
  endDate: Date | null;
  plannedActivities: string[];
  existingItems: string[];
  count?: number;
}): Promise<PacklistSuggestion[]> {
  const count = input.count ?? 10;
  const days =
    input.startDate && input.endDate
      ? Math.max(
          1,
          Math.round((input.endDate.getTime() - input.startDate.getTime()) / 86_400_000),
        )
      : null;

  const result = await generateJson({
    systemInstruction: [
      "Du ergänzt die Packliste einer Reisegruppe.",
      "Leite Vorschläge aus Reisedauer, Jahreszeit und den geplanten Aktivitäten ab.",
      "Nenne nichts, was bereits auf der Liste steht. Keine Selbstverständlichkeiten",
      "wie 'Kleidung' — sei spezifisch. Antworte auf Deutsch.",
    ].join(" "),
    parts: [
      {
        text: [
          `Reise: ${input.tripName}`,
          days ? `Dauer: ${days} Tage` : null,
          input.startDate ? `Start: ${input.startDate.toISOString().slice(0, 10)}` : null,
          input.plannedActivities.length
            ? `Geplante Aktivitäten: ${input.plannedActivities.join(", ")}`
            : null,
          input.existingItems.length
            ? `Bereits auf der Liste: ${input.existingItems.join(", ")}`
            : "Die Liste ist noch leer.",
          `Schlage ${count} Gegenstände vor.`,
        ]
          .filter(Boolean)
          .join("\n"),
      },
    ],
    jsonSchema: PACKLIST_JSON_SCHEMA as unknown as Record<string, unknown>,
    validator: packlistSuggestionsSchema,
  });

  return result.suggestions.slice(0, count);
}

export type { Category };
