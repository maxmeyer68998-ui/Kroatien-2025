import {
  boolean,
  index,
  json,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

/**
 * Drizzle-Schema für VacationSync.
 *
 * Abgeleitet aus `railway-database-setup.sql` — beide Dateien beschreiben
 * dieselben Tabellen und müssen synchron gehalten werden. `drizzle.config.ts`
 * zeigt auf diese Datei.
 */

export const userTypeEnum = pgEnum("user_type", ["admin", "regular"]);

export const categoryEnum = pgEnum("category_type", [
  "food",
  "activities",
  "finances",
  "general",
]);

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  phone: varchar("phone").unique(),
  userType: userTypeEnum("user_type").notNull().default("regular"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const trips = pgTable("trips", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name").notNull(),
  description: text("description"),
  startDate: timestamp("start_date"),
  endDate: timestamp("end_date"),
  createdBy: uuid("created_by").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const shoppingItems = pgTable("shopping_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  tripId: uuid("trip_id").notNull(),
  category: categoryEnum("category").notNull(),
  name: varchar("name").notNull(),
  quantity: varchar("quantity"),
  unit: varchar("unit"),
  completed: boolean("completed").default(false),
  addedBy: uuid("added_by").notNull(),
  addedByName: varchar("added_by_name"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const activities = pgTable("activities", {
  id: uuid("id").primaryKey().defaultRandom(),
  tripId: uuid("trip_id").notNull(),
  category: categoryEnum("category").notNull(),
  name: varchar("name").notNull(),
  description: text("description"),
  date: varchar("date"),
  startTime: varchar("start_time"),
  duration: varchar("duration"),
  location: varchar("location"),
  price: varchar("price"),
  completed: boolean("completed").default(false),
  addedBy: uuid("added_by").notNull(),
  addedByName: varchar("added_by_name"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const polls = pgTable("polls", {
  id: uuid("id").primaryKey().defaultRandom(),
  tripId: uuid("trip_id").notNull(),
  category: categoryEnum("category").notNull(),
  question: text("question").notNull(),
  createdBy: uuid("created_by").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const pollOptions = pgTable("poll_options", {
  id: uuid("id").primaryKey().defaultRandom(),
  pollId: uuid("poll_id").notNull(),
  option: varchar("option").notNull(),
  votes: varchar("votes").default("0"),
});

export const pollVotes = pgTable("poll_votes", {
  id: uuid("id").primaryKey().defaultRandom(),
  pollId: uuid("poll_id").notNull(),
  userId: uuid("user_id").notNull(),
  userName: varchar("user_name").notNull(),
  vote: varchar("vote").notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

/**
 * `amount` ist bewusst VARCHAR, weil das produktive Railway-Schema es so
 * angelegt hat. Für Geldbeträge wäre NUMERIC(10,2) korrekt — siehe
 * `railway-ai-features.sql` für den optionalen Umstellungsschritt.
 */
export const expenses = pgTable("expenses", {
  id: uuid("id").primaryKey().defaultRandom(),
  tripId: uuid("trip_id").notNull(),
  description: varchar("description").notNull(),
  amount: varchar("amount").notNull(),
  paidBy: uuid("paid_by").notNull(),
  category: categoryEnum("category").notNull(),
  merchant: varchar("merchant"),
  expenseDate: varchar("expense_date"),
  source: varchar("source").default("manual"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const chatMessages = pgTable("chat_messages", {
  id: uuid("id").primaryKey().defaultRandom(),
  tripId: uuid("trip_id").notNull(),
  category: categoryEnum("category").notNull(),
  message: text("message").notNull(),
  userId: uuid("user_id").notNull(),
  userName: varchar("user_name"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const activityFeed = pgTable("activity_feed", {
  id: uuid("id").primaryKey().defaultRandom(),
  tripId: uuid("trip_id").notNull(),
  activityType: varchar("activity_type").notNull(),
  description: text("description").notNull(),
  userId: uuid("user_id").notNull(),
  userName: varchar("user_name").notNull(),
  category: varchar("category", { length: 50 }),
  createdAt: timestamp("created_at").defaultNow(),
});

export const musicRequests = pgTable("music_requests", {
  id: uuid("id").primaryKey().defaultRandom(),
  tripId: uuid("trip_id").notNull(),
  songTitle: varchar("song_title").notNull(),
  artist: varchar("artist"),
  requestedBy: uuid("requested_by").notNull(),
  requestedByName: varchar("requested_by_name"),
  spotifyUrl: text("spotify_url"),
  youtubeUrl: text("youtube_url"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const packlistItems = pgTable("packlist_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  tripId: uuid("trip_id").notNull(),
  itemName: varchar("item_name").notNull(),
  category: varchar("category"),
  addedBy: uuid("added_by").notNull(),
  addedByName: varchar("added_by_name"),
  packed: boolean("packed").default(false),
  packedBy: uuid("packed_by"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const session = pgTable(
  "session",
  {
    sid: varchar("sid").primaryKey(),
    sess: json("sess").notNull(),
    expire: timestamp("expire", { precision: 6 }).notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

export type Category = (typeof categoryEnum.enumValues)[number];

export type User = typeof users.$inferSelect;
export type Trip = typeof trips.$inferSelect;
export type ShoppingItem = typeof shoppingItems.$inferSelect;
export type Activity = typeof activities.$inferSelect;
export type Poll = typeof polls.$inferSelect;
export type PollOption = typeof pollOptions.$inferSelect;
export type PollVote = typeof pollVotes.$inferSelect;
export type Expense = typeof expenses.$inferSelect;
export type ChatMessage = typeof chatMessages.$inferSelect;
export type ActivityFeedEntry = typeof activityFeed.$inferSelect;
export type MusicRequest = typeof musicRequests.$inferSelect;
export type PacklistItem = typeof packlistItems.$inferSelect;

export type NewUser = typeof users.$inferInsert;
export type NewTrip = typeof trips.$inferInsert;
export type NewShoppingItem = typeof shoppingItems.$inferInsert;
export type NewActivity = typeof activities.$inferInsert;
export type NewExpense = typeof expenses.$inferInsert;
export type NewChatMessage = typeof chatMessages.$inferInsert;
export type NewPacklistItem = typeof packlistItems.$inferInsert;
