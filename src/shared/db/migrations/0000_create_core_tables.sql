CREATE TYPE "public"."appointment_status" AS ENUM('booked', 'cancelled', 'completed');--> statement-breakpoint
CREATE TYPE "public"."cancelled_by" AS ENUM('patient', 'doctor');--> statement-breakpoint
CREATE TYPE "public"."email_kind" AS ENUM('confirmation', 'reschedule', 'cancellation', 'reminder');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('patient', 'doctor');--> statement-breakpoint
CREATE TABLE "appointments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"doctor_id" uuid NOT NULL,
	"patient_id" text NOT NULL,
	"period" "tstzrange" NOT NULL,
	"status" "appointment_status" DEFAULT 'booked' NOT NULL,
	"reason" text,
	"cancelled_by" "cancelled_by",
	"cancel_reason" text,
	"cancelled_at" timestamp with time zone,
	"version" integer DEFAULT 1 NOT NULL,
	"reminder_sent_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "appointments_reason_length" CHECK (char_length("appointments"."reason") <= 140),
	CONSTRAINT "appointments_period_not_empty" CHECK (NOT isempty("appointments"."period")),
	CONSTRAINT "appointments_cancellation_consistent" CHECK (("appointments"."status" = 'cancelled') = ("appointments"."cancelled_by" IS NOT NULL))
);
--> statement-breakpoint
CREATE TABLE "availability_rules" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"doctor_id" uuid NOT NULL,
	"weekday" integer NOT NULL,
	"start_local" time NOT NULL,
	"end_local" time NOT NULL,
	"valid_from" date NOT NULL,
	"valid_until" date,
	CONSTRAINT "availability_rules_weekday_range" CHECK ("availability_rules"."weekday" BETWEEN 1 AND 7),
	CONSTRAINT "availability_rules_end_after_start" CHECK ("availability_rules"."end_local" > "availability_rules"."start_local"),
	CONSTRAINT "availability_rules_valid_range" CHECK ("availability_rules"."valid_until" IS NULL OR "availability_rules"."valid_until" >= "availability_rules"."valid_from")
);
--> statement-breakpoint
CREATE TABLE "doctors" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text,
	"slug" text NOT NULL,
	"display_name" text NOT NULL,
	"specialty_id" uuid NOT NULL,
	"bio" text NOT NULL,
	"languages" text[] NOT NULL,
	"city" text NOT NULL,
	"address" text NOT NULL,
	"insurance" text[] NOT NULL,
	"slot_minutes" integer DEFAULT 20 NOT NULL,
	"timezone" text DEFAULT 'Europe/Berlin' NOT NULL,
	"avatar_seed" text NOT NULL,
	"practice_name" text NOT NULL,
	"practice_phone" text NOT NULL,
	"access_note" text,
	"focus_tags" text[] DEFAULT '{}'::text[] NOT NULL,
	"accepting_new_patients" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "doctors_user_id_unique" UNIQUE("user_id"),
	CONSTRAINT "doctors_slug_unique" UNIQUE("slug"),
	CONSTRAINT "doctors_slot_minutes_range" CHECK ("doctors"."slot_minutes" BETWEEN 5 AND 120)
);
--> statement-breakpoint
CREATE TABLE "outbox_emails" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"to_address" text NOT NULL,
	"subject" text NOT NULL,
	"html" text NOT NULL,
	"kind" "email_kind" NOT NULL,
	"appointment_id" uuid,
	"sent_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "specialties" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	CONSTRAINT "specialties_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "time_off_periods" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"doctor_id" uuid NOT NULL,
	"period" "tstzrange" NOT NULL,
	"reason" text,
	CONSTRAINT "time_off_periods_period_not_empty" CHECK (NOT isempty("time_off_periods"."period"))
);
--> statement-breakpoint
CREATE TABLE "user" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"role" "user_role" DEFAULT 'patient' NOT NULL,
	"is_demo" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_doctor_id_doctors_id_fk" FOREIGN KEY ("doctor_id") REFERENCES "public"."doctors"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_patient_id_user_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "availability_rules" ADD CONSTRAINT "availability_rules_doctor_id_doctors_id_fk" FOREIGN KEY ("doctor_id") REFERENCES "public"."doctors"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "doctors" ADD CONSTRAINT "doctors_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "doctors" ADD CONSTRAINT "doctors_specialty_id_specialties_id_fk" FOREIGN KEY ("specialty_id") REFERENCES "public"."specialties"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "outbox_emails" ADD CONSTRAINT "outbox_emails_appointment_id_appointments_id_fk" FOREIGN KEY ("appointment_id") REFERENCES "public"."appointments"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "time_off_periods" ADD CONSTRAINT "time_off_periods_doctor_id_doctors_id_fk" FOREIGN KEY ("doctor_id") REFERENCES "public"."doctors"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "appointments_doctor_id_start_idx" ON "appointments" USING btree ("doctor_id",lower("period"));--> statement-breakpoint
CREATE INDEX "appointments_patient_id_start_idx" ON "appointments" USING btree ("patient_id",lower("period"));--> statement-breakpoint
CREATE INDEX "availability_rules_doctor_id_idx" ON "availability_rules" USING btree ("doctor_id");--> statement-breakpoint
CREATE INDEX "doctors_specialty_id_idx" ON "doctors" USING btree ("specialty_id");--> statement-breakpoint
CREATE INDEX "doctors_city_idx" ON "doctors" USING btree ("city");--> statement-breakpoint
CREATE INDEX "outbox_emails_sent_at_idx" ON "outbox_emails" USING btree ("sent_at");--> statement-breakpoint
CREATE INDEX "time_off_periods_doctor_id_idx" ON "time_off_periods" USING btree ("doctor_id");