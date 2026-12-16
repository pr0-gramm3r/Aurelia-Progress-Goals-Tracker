import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  photoUrl: text('photo_url'),
  passwordHash: text('password_hash'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const targets = pgTable('targets', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  description: text('description').default('').notNull(),
  timeframe: text('timeframe').notNull(), // 'week' | 'month' | 'year'
  category: text('category').notNull(), // 'Career' | 'Health' | 'Learning' | 'Finance' | 'Creative'
  currentValue: integer('current_value').default(0).notNull(),
  targetValue: integer('target_value').default(1).notNull(),
  unit: text('unit').default('milestones').notNull(),
  deadline: text('deadline').notNull(), // YYYY-MM-DD
  achieved: boolean('achieved').default(false).notNull(),
  achievedAt: timestamp('achieved_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const todos = pgTable('todos', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  notes: text('notes').default('').notNull(),
  completed: boolean('completed').default(false).notNull(),
  completedAt: timestamp('completed_at'),
  priority: text('priority').default('medium').notNull(), // 'low' | 'medium' | 'high'
  category: text('category').default('Personal').notNull(),
  dueDate: text('due_date').notNull(), // YYYY-MM-DD
  linkedTargetId: integer('linked_target_id').references(() => targets.id, {
    onDelete: 'set null',
  }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const privateNotes = pgTable('private_notes', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  content: text('content').notNull(),
  category: text('category').default('Personal').notNull(),
  pinned: boolean('pinned').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const activityLogs = pgTable(
  'activity_logs',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    date: text('date').notNull(), // YYYY-MM-DD
    tasksCompleted: integer('tasks_completed').default(0).notNull(),
    targetUpdates: integer('target_updates').default(0).notNull(),
    focusMinutes: integer('focus_minutes').default(0).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('activity_logs_user_date_idx').on(table.userId, table.date)]
);

export const usersRelations = relations(users, ({ many }) => ({
  targets: many(targets),
  todos: many(todos),
  privateNotes: many(privateNotes),
  activityLogs: many(activityLogs),
}));

export const targetsRelations = relations(targets, ({ one, many }) => ({
  user: one(users, {
    fields: [targets.userId],
    references: [users.id],
  }),
  todos: many(todos),
}));

export const todosRelations = relations(todos, ({ one }) => ({
  user: one(users, {
    fields: [todos.userId],
    references: [users.id],
  }),
  linkedTarget: one(targets, {
    fields: [todos.linkedTargetId],
    references: [targets.id],
  }),
}));

export const privateNotesRelations = relations(privateNotes, ({ one }) => ({
  user: one(users, {
    fields: [privateNotes.userId],
    references: [users.id],
  }),
}));

export const activityLogsRelations = relations(activityLogs, ({ one }) => ({
  user: one(users, {
    fields: [activityLogs.userId],
    references: [users.id],
  }),
}));
