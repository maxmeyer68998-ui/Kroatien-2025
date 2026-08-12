-- VacationSync: Schema-Ergänzungen für die KI-Funktionen
-- Ausführen NACH railway-database-setup.sql, in der Railway PostgreSQL Console.
-- Das Script ist idempotent und kann gefahrlos mehrfach laufen.

-- Felder, die der Kassenbon-Scan füllt.
-- `source` unterscheidet manuell erfasste von gescannten Ausgaben, damit sich
-- Fehlerkennungen im Nachhinein gezielt finden lassen.
ALTER TABLE expenses ADD COLUMN IF NOT EXISTS merchant VARCHAR;
ALTER TABLE expenses ADD COLUMN IF NOT EXISTS expense_date VARCHAR;
ALTER TABLE expenses ADD COLUMN IF NOT EXISTS source VARCHAR DEFAULT 'manual';

UPDATE expenses SET source = 'manual' WHERE source IS NULL;

-- Indizes für die Abfragen der KI-Routen: Chat-Kontext und Vorschlagslisten
-- lesen jeweils gefiltert nach trip_id.
CREATE INDEX IF NOT EXISTS idx_chat_messages_trip_created
    ON chat_messages (trip_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activities_trip
    ON activities (trip_id);
CREATE INDEX IF NOT EXISTS idx_packlist_items_trip
    ON packlist_items (trip_id);
CREATE INDEX IF NOT EXISTS idx_expenses_trip
    ON expenses (trip_id);

SELECT 'VacationSync AI-Features Schema Update Complete!' as result;

-- ---------------------------------------------------------------------------
-- OPTIONAL, nicht Teil der KI-Features:
--
-- `expenses.amount` ist VARCHAR. Für Geldbeträge ist das falsch — Sortierung
-- und Summenbildung arbeiten dann alphabetisch ('9' > '10'). Umstellung:
--
--   ALTER TABLE expenses
--     ALTER COLUMN amount TYPE NUMERIC(10,2)
--     USING replace(amount, ',', '.')::NUMERIC(10,2);
--
-- Vorher prüfen, ob alle Werte konvertierbar sind:
--
--   SELECT id, amount FROM expenses
--   WHERE replace(amount, ',', '.') !~ '^[0-9]+(\.[0-9]+)?$';
--
-- Der Anwendungscode muss dafür angepasst werden, deshalb hier nur als Hinweis.
-- ---------------------------------------------------------------------------
