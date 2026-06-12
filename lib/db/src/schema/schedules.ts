import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const schedulesTable = pgTable("schedules", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  date: text("date").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const timeBlocksTable = pgTable("time_blocks", {
  id: serial("id").primaryKey(),
  scheduleId: integer("schedule_id")
    .notNull()
    .references(() => schedulesTable.id, { onDelete: "cascade" }),
  category: text("category").notNull(),
  label: text("label").notNull(),
  startTime: text("start_time").notNull(),
  endTime: text("end_time").notNull(),
  color: text("color").notNull(),
  note: text("note"),
});

export const templatesTable = pgTable("templates", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  lifestyle: text("lifestyle").notNull(),
});

export const templateBlocksTable = pgTable("template_blocks", {
  id: serial("id").primaryKey(),
  templateId: integer("template_id")
    .notNull()
    .references(() => templatesTable.id, { onDelete: "cascade" }),
  category: text("category").notNull(),
  label: text("label").notNull(),
  startTime: text("start_time").notNull(),
  endTime: text("end_time").notNull(),
  color: text("color").notNull(),
  note: text("note"),
});

export const schedulesRelations = relations(schedulesTable, ({ many }) => ({
  blocks: many(timeBlocksTable),
}));

export const timeBlocksRelations = relations(timeBlocksTable, ({ one }) => ({
  schedule: one(schedulesTable, {
    fields: [timeBlocksTable.scheduleId],
    references: [schedulesTable.id],
  }),
}));

export const templatesRelations = relations(templatesTable, ({ many }) => ({
  blocks: many(templateBlocksTable),
}));

export const templateBlocksRelations = relations(templateBlocksTable, ({ one }) => ({
  template: one(templatesTable, {
    fields: [templateBlocksTable.templateId],
    references: [templatesTable.id],
  }),
}));

export const insertScheduleSchema = createInsertSchema(schedulesTable).omit({ id: true, createdAt: true });
export const insertTimeBlockSchema = createInsertSchema(timeBlocksTable).omit({ id: true });

export type InsertSchedule = z.infer<typeof insertScheduleSchema>;
export type Schedule = typeof schedulesTable.$inferSelect;
export type InsertTimeBlock = z.infer<typeof insertTimeBlockSchema>;
export type TimeBlock = typeof timeBlocksTable.$inferSelect;
export type Template = typeof templatesTable.$inferSelect;
export type TemplateBlock = typeof templateBlocksTable.$inferSelect;
