CREATE TABLE "defense_interviews" (
	"interview_id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"claim_ids" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "question_reviews" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"question_id" uuid NOT NULL,
	"admin_id" uuid,
	"from_status" text NOT NULL,
	"to_status" text NOT NULL,
	"comment" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "resume_claims" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"resume_id" uuid NOT NULL,
	"section" text NOT NULL,
	"project" text NOT NULL,
	"text" text NOT NULL,
	"status" text DEFAULT 'unassessed' NOT NULL,
	"angles" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"evidence_quote" text,
	"evidence_turn_id" uuid,
	"last_assessed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "defense_interviews" ADD CONSTRAINT "defense_interviews_interview_id_interviews_id_fk" FOREIGN KEY ("interview_id") REFERENCES "public"."interviews"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "defense_interviews" ADD CONSTRAINT "defense_interviews_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "question_reviews" ADD CONSTRAINT "question_reviews_question_id_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."questions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "question_reviews" ADD CONSTRAINT "question_reviews_admin_id_users_id_fk" FOREIGN KEY ("admin_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "resume_claims" ADD CONSTRAINT "resume_claims_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "resume_claims" ADD CONSTRAINT "resume_claims_resume_id_resumes_id_fk" FOREIGN KEY ("resume_id") REFERENCES "public"."resumes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "question_reviews_q_idx" ON "question_reviews" USING btree ("question_id");--> statement-breakpoint
CREATE INDEX "claims_user_idx" ON "resume_claims" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "claims_resume_text_idx" ON "resume_claims" USING btree ("resume_id","text");