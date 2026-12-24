/**
 * Database schema. All timestamps are `timestamptz` in UTC; appointment and time-off times
 * are `tstzrange` [start, end). Weekly availability is stored as local wall-clock times
 * plus the doctor's IANA time zone (ADR 0004). Column names are snake_case (drizzle `casing`).
 */
import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  customType,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  time,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';
import { parseInstantRange, serializeInstantRange, type InstantRange } from './instant-range';

const instantRange = customType<{ data: InstantRange; driverData: string }>({
  dataType: () => 'tstzrange',
  toDriver: serializeInstantRange,
  fromDriver: parseInstantRange,
});

const createdAt = () => timestamp({ withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

export const userRole = pgEnum('user_role', ['patient', 'doctor']);
export const appointmentStatus = pgEnum('appointment_status', ['booked', 'cancelled', 'completed']);
export const cancelledBy = pgEnum('cancelled_by', ['patient', 'doctor']);
export const emailKind = pgEnum('email_kind', [
  'confirmation',
  'reschedule',
  'cancellation',
  'reminder',
]);

/** Account table used by Better Auth (its core fields) plus the role and demo flag. */
export const user = pgTable('user', {
  id: text().primaryKey(),
  name: text().notNull(),
  email: text().notNull().unique('user_email_unique'),
  emailVerified: boolean().notNull().default(false),
  image: text(),
  role: userRole().notNull().default('patient'),
  isDemo: boolean().notNull().default(false),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

/** Better Auth sessions. Signing out or the nightly demo reset deletes them. */
export const session = pgTable(
  'session',
  {
    id: text().primaryKey(),
    token: text().notNull().unique('session_token_unique'),
    userId: text()
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    ipAddress: text(),
    userAgent: text(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [index('session_user_id_idx').on(table.userId)],
);

/** Better Auth sign-in methods. The demo signs in without one, but the adapter expects the table. */
export const account = pgTable(
  'account',
  {
    id: text().primaryKey(),
    accountId: text().notNull(),
    providerId: text().notNull(),
    userId: text()
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    accessToken: text(),
    refreshToken: text(),
    idToken: text(),
    accessTokenExpiresAt: timestamp({ withTimezone: true }),
    refreshTokenExpiresAt: timestamp({ withTimezone: true }),
    scope: text(),
    password: text(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [index('account_user_id_idx').on(table.userId)],
);

/** Better Auth one-time values (email verification and similar). */
export const verification = pgTable(
  'verification',
  {
    id: text().primaryKey(),
    identifier: text().notNull(),
    value: text().notNull(),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [index('verification_identifier_idx').on(table.identifier)],
);

export const specialties = pgTable('specialties', {
  id: uuid().primaryKey().defaultRandom(),
  slug: text().notNull().unique('specialties_slug_unique'),
  name: text().notNull(),
});

export const doctors = pgTable(
  'doctors',
  {
    id: uuid().primaryKey().defaultRandom(),
    /** Only doctors who can sign in (the demo doctor) have an account. */
    userId: text()
      .unique('doctors_user_id_unique')
      .references(() => user.id, { onDelete: 'set null' }),
    slug: text().notNull().unique('doctors_slug_unique'),
    displayName: text().notNull(),
    specialtyId: uuid()
      .notNull()
      .references(() => specialties.id),
    bio: text().notNull(),
    /** ISO 639-1 codes, for example `['de', 'en', 'tr']`. */
    languages: text().array().notNull(),
    city: text().notNull(),
    address: text().notNull(),
    /** `statutory` (GKV) and/or `private` (PKV). */
    insurance: text().array().notNull(),
    slotMinutes: integer().notNull().default(20),
    timezone: text().notNull().default('Europe/Berlin'),
    /** Seed for the generated avatar; never a photo. */
    avatarSeed: text().notNull(),
    practiceName: text().notNull(),
    /** Fictional; shown when online changes are locked (under 24 hours). */
    practicePhone: text().notNull(),
    accessNote: text(),
    focusTags: text()
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    acceptingNewPatients: boolean().notNull().default(true),
    createdAt: createdAt(),
  },
  (table) => [
    index('doctors_specialty_id_idx').on(table.specialtyId),
    index('doctors_city_idx').on(table.city),
    check('doctors_slot_minutes_range', sql`${table.slotMinutes} BETWEEN 5 AND 120`),
  ],
);

export const availabilityRules = pgTable(
  'availability_rules',
  {
    id: uuid().primaryKey().defaultRandom(),
    doctorId: uuid()
      .notNull()
      .references(() => doctors.id, { onDelete: 'cascade' }),
    /** ISO weekday: 1 = Monday … 7 = Sunday. */
    weekday: integer().notNull(),
    /** Wall-clock times in the doctor's time zone. */
    startLocal: time().notNull(),
    endLocal: time().notNull(),
    validFrom: date({ mode: 'string' }).notNull(),
    validUntil: date({ mode: 'string' }),
  },
  (table) => [
    index('availability_rules_doctor_id_idx').on(table.doctorId),
    check('availability_rules_weekday_range', sql`${table.weekday} BETWEEN 1 AND 7`),
    check('availability_rules_end_after_start', sql`${table.endLocal} > ${table.startLocal}`),
    check(
      'availability_rules_valid_range',
      sql`${table.validUntil} IS NULL OR ${table.validUntil} >= ${table.validFrom}`,
    ),
  ],
);

export const timeOffPeriods = pgTable(
  'time_off_periods',
  {
    id: uuid().primaryKey().defaultRandom(),
    doctorId: uuid()
      .notNull()
      .references(() => doctors.id, { onDelete: 'cascade' }),
    period: instantRange().notNull(),
    reason: text(),
  },
  (table) => [
    index('time_off_periods_doctor_id_idx').on(table.doctorId),
    check('time_off_periods_period_not_empty', sql`NOT isempty(${table.period})`),
  ],
);

export const appointments = pgTable(
  'appointments',
  {
    id: uuid().primaryKey().defaultRandom(),
    doctorId: uuid()
      .notNull()
      .references(() => doctors.id),
    /** Deleting a demo patient deletes their appointments. */
    patientId: text()
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    period: instantRange().notNull(),
    status: appointmentStatus().notNull().default('booked'),
    reason: text(),
    cancelledBy: cancelledBy(),
    cancelReason: text(),
    cancelledAt: timestamp({ withTimezone: true }),
    /** Optimistic concurrency for reschedule: bumped on every change. */
    version: integer().notNull().default(1),
    reminderSentAt: timestamp({ withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    index('appointments_doctor_id_start_idx').on(table.doctorId, sql`lower(${table.period})`),
    index('appointments_patient_id_start_idx').on(table.patientId, sql`lower(${table.period})`),
    check('appointments_reason_length', sql`char_length(${table.reason}) <= 140`),
    check('appointments_period_not_empty', sql`NOT isempty(${table.period})`),
    check(
      'appointments_cancellation_consistent',
      sql`(${table.status} = 'cancelled') = (${table.cancelledBy} IS NOT NULL)`,
    ),
    // The two exclusion constraints that make double-booking impossible are in the custom
    // migration 0001_add_appointment_overlap_constraints.sql (ADR 0003).
  ],
);

/** Emails "sent" in demo mode, shown at /demo/outbox. */
export const outboxEmails = pgTable(
  'outbox_emails',
  {
    id: uuid().primaryKey().defaultRandom(),
    toAddress: text().notNull(),
    subject: text().notNull(),
    html: text().notNull(),
    kind: emailKind().notNull(),
    appointmentId: uuid().references(() => appointments.id, { onDelete: 'set null' }),
    sentAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('outbox_emails_sent_at_idx').on(table.sentAt)],
);

/**
 * Attempts per key and fixed window (demo login per visitor, booking per patient). One upsert
 * counts an attempt atomically; old windows are removed by the nightly cleanup.
 */
export const rateLimits = pgTable(
  'rate_limits',
  {
    key: text().notNull(),
    windowStart: timestamp({ withTimezone: true }).notNull(),
    attempts: integer().notNull().default(1),
  },
  (table) => [
    primaryKey({ name: 'rate_limits_pkey', columns: [table.key, table.windowStart] }),
    index('rate_limits_window_start_idx').on(table.windowStart),
  ],
);

export type User = typeof user.$inferSelect;
export type UserRole = (typeof userRole.enumValues)[number];
export type Specialty = typeof specialties.$inferSelect;
export type Doctor = typeof doctors.$inferSelect;
export type AvailabilityRule = typeof availabilityRules.$inferSelect;
export type TimeOffPeriod = typeof timeOffPeriods.$inferSelect;
export type Appointment = typeof appointments.$inferSelect;
export type AppointmentStatus = (typeof appointmentStatus.enumValues)[number];
export type OutboxEmail = typeof outboxEmails.$inferSelect;
