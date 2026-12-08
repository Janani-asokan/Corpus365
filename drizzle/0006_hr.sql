CREATE TABLE "hr_attendance" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"employee_id" uuid NOT NULL,
	"day" date NOT NULL,
	"check_in" timestamp with time zone NOT NULL,
	"check_out" timestamp with time zone,
	"source" text DEFAULT 'web' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "hr_attendance_employee_day_key" UNIQUE("employee_id","day"),
	CONSTRAINT "hr_attendance_order" CHECK ("hr_attendance"."check_out" is null or "hr_attendance"."check_out" >= "hr_attendance"."check_in"),
	CONSTRAINT "hr_attendance_source" CHECK ("source" in ('web', 'regularised'))
);
--> statement-breakpoint
CREATE TABLE "hr_candidates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" uuid NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"phone" text,
	"designation" text NOT NULL,
	"department_id" uuid,
	"joining_date" date NOT NULL,
	"status" text DEFAULT 'offer_sent' NOT NULL,
	"checklist" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"employee_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "hr_candidates_status" CHECK ("status" in ('offer_sent', 'offer_accepted', 'joined', 'withdrawn'))
);
--> statement-breakpoint
CREATE TABLE "hr_career_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"employee_id" uuid NOT NULL,
	"field" text NOT NULL,
	"from_value" text,
	"to_value" text,
	"changed_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "hr_compensation" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"employee_id" uuid NOT NULL,
	"effective_from" date NOT NULL,
	"basic" bigint NOT NULL,
	"hra" bigint DEFAULT 0 NOT NULL,
	"allowances" bigint DEFAULT 0 NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "hr_compensation_employee_from_key" UNIQUE("employee_id","effective_from"),
	CONSTRAINT "hr_compensation_amounts" CHECK ("hr_compensation"."basic" >= 0 and "hr_compensation"."hra" >= 0 and "hr_compensation"."allowances" >= 0)
);
--> statement-breakpoint
CREATE TABLE "hr_delegations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"from_employee_id" uuid NOT NULL,
	"to_employee_id" uuid NOT NULL,
	"from_date" date NOT NULL,
	"to_date" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "hr_delegations_range" CHECK ("hr_delegations"."to_date" >= "hr_delegations"."from_date"),
	CONSTRAINT "hr_delegations_not_self" CHECK ("hr_delegations"."from_employee_id" <> "hr_delegations"."to_employee_id")
);
--> statement-breakpoint
CREATE TABLE "hr_departments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" uuid NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "hr_departments_org_name_key" UNIQUE("org_id","name")
);
--> statement-breakpoint
CREATE TABLE "hr_employees" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" uuid NOT NULL,
	"user_id" uuid,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"phone" text,
	"department_id" uuid,
	"designation" text NOT NULL,
	"manager_id" uuid,
	"shift_id" uuid,
	"access" text DEFAULT 'employee' NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"date_of_joining" date NOT NULL,
	"date_of_birth" date,
	"work_location" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "hr_employees_org_email_key" UNIQUE("org_id","email"),
	CONSTRAINT "hr_employees_org_code_key" UNIQUE("org_id","code"),
	CONSTRAINT "hr_employees_access" CHECK ("access" in ('admin', 'manager', 'employee')),
	CONSTRAINT "hr_employees_status" CHECK ("status" in ('active', 'exited')),
	CONSTRAINT "hr_employees_not_own_manager" CHECK ("hr_employees"."manager_id" is distinct from "hr_employees"."id")
);
--> statement-breakpoint
CREATE TABLE "hr_exits" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"employee_id" uuid NOT NULL,
	"last_day" date NOT NULL,
	"reason" text NOT NULL,
	"status" text DEFAULT 'in_progress' NOT NULL,
	"checklist" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "hr_exits_status" CHECK ("status" in ('in_progress', 'completed', 'cancelled'))
);
--> statement-breakpoint
CREATE TABLE "hr_files" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" uuid NOT NULL,
	"employee_id" uuid,
	"name" text NOT NULL,
	"asset_id" uuid NOT NULL,
	"uploaded_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "hr_holidays" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" uuid NOT NULL,
	"day" date NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "hr_holidays_org_day_key" UNIQUE("org_id","day")
);
--> statement-breakpoint
CREATE TABLE "hr_jobs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"name" text NOT NULL,
	"assignee_id" uuid,
	"start_date" date,
	"due_date" date,
	"planned_hours" integer,
	"status" text DEFAULT 'open' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "hr_jobs_status" CHECK ("status" in ('open', 'in_progress', 'done')),
	CONSTRAINT "hr_jobs_hours" CHECK ("hr_jobs"."planned_hours" is null or "hr_jobs"."planned_hours" between 0 and 10000)
);
--> statement-breakpoint
CREATE TABLE "hr_key_results" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"objective_id" uuid NOT NULL,
	"title" text NOT NULL,
	"target" integer NOT NULL,
	"current" integer DEFAULT 0 NOT NULL,
	"unit" text DEFAULT '%' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "hr_key_results_values" CHECK ("hr_key_results"."target" > 0 and "hr_key_results"."current" >= 0)
);
--> statement-breakpoint
CREATE TABLE "hr_leave_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"employee_id" uuid NOT NULL,
	"leave_type_id" uuid NOT NULL,
	"from_date" date NOT NULL,
	"to_date" date NOT NULL,
	"days" integer NOT NULL,
	"reason" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"decided_by" uuid,
	"decided_at" timestamp with time zone,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "hr_leave_requests_status" CHECK ("status" in ('pending', 'approved', 'rejected', 'cancelled')),
	CONSTRAINT "hr_leave_requests_range" CHECK ("hr_leave_requests"."to_date" >= "hr_leave_requests"."from_date"),
	CONSTRAINT "hr_leave_requests_days" CHECK ("hr_leave_requests"."days" > 0)
);
--> statement-breakpoint
CREATE TABLE "hr_leave_types" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" uuid NOT NULL,
	"name" text NOT NULL,
	"annual_days" integer NOT NULL,
	"paid" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "hr_leave_types_org_name_key" UNIQUE("org_id","name"),
	CONSTRAINT "hr_leave_types_days" CHECK ("hr_leave_types"."annual_days" between 0 and 365)
);
--> statement-breakpoint
CREATE TABLE "hr_letter_templates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" uuid NOT NULL,
	"name" text NOT NULL,
	"body" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "hr_letter_templates_org_name_key" UNIQUE("org_id","name")
);
--> statement-breakpoint
CREATE TABLE "hr_letters" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"employee_id" uuid NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"issued_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "hr_objectives" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" uuid NOT NULL,
	"owner_id" uuid NOT NULL,
	"title" text NOT NULL,
	"period" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "hr_orgs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"owner_id" uuid NOT NULL,
	"gstin" text,
	"weekly_offs" integer[] DEFAULT '{0}'::integer[] NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "hr_posts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" uuid NOT NULL,
	"author_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"about_id" uuid,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "hr_posts_kind" CHECK ("kind" in ('announcement', 'praise'))
);
--> statement-breakpoint
CREATE TABLE "hr_projects" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" uuid NOT NULL,
	"name" text NOT NULL,
	"client" text,
	"owner_id" uuid,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "hr_projects_org_name_key" UNIQUE("org_id","name"),
	CONSTRAINT "hr_projects_status" CHECK ("status" in ('active', 'completed'))
);
--> statement-breakpoint
CREATE TABLE "hr_regularisations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"employee_id" uuid NOT NULL,
	"day" date NOT NULL,
	"check_in" text NOT NULL,
	"check_out" text NOT NULL,
	"reason" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"decided_by" uuid,
	"decided_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "hr_regularisations_status" CHECK ("status" in ('pending', 'approved', 'rejected', 'cancelled')),
	CONSTRAINT "hr_regularisations_in" CHECK ("check_in" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
	CONSTRAINT "hr_regularisations_out" CHECK ("check_out" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$')
);
--> statement-breakpoint
CREATE TABLE "hr_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"employee_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"title" text NOT NULL,
	"details" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"amount" bigint,
	"status" text DEFAULT 'pending' NOT NULL,
	"decided_by" uuid,
	"decided_at" timestamp with time zone,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "hr_requests_kind" CHECK ("kind" in ('travel', 'benefit')),
	CONSTRAINT "hr_requests_status" CHECK ("status" in ('pending', 'approved', 'rejected', 'cancelled')),
	CONSTRAINT "hr_requests_amount" CHECK ("hr_requests"."amount" is null or "hr_requests"."amount" >= 0)
);
--> statement-breakpoint
CREATE TABLE "hr_reviews" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"employee_id" uuid NOT NULL,
	"reviewer_id" uuid NOT NULL,
	"period" text NOT NULL,
	"rating" integer NOT NULL,
	"strengths" text NOT NULL,
	"improvements" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "hr_reviews_rating" CHECK ("hr_reviews"."rating" between 1 and 5)
);
--> statement-breakpoint
CREATE TABLE "hr_shifts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" uuid NOT NULL,
	"name" text NOT NULL,
	"start_time" text NOT NULL,
	"end_time" text NOT NULL,
	"grace_minutes" integer DEFAULT 10 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "hr_shifts_org_name_key" UNIQUE("org_id","name"),
	CONSTRAINT "hr_shifts_start" CHECK ("start_time" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
	CONSTRAINT "hr_shifts_end" CHECK ("end_time" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
	CONSTRAINT "hr_shifts_grace" CHECK ("hr_shifts"."grace_minutes" between 0 and 120)
);
--> statement-breakpoint
CREATE TABLE "hr_tasks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" uuid NOT NULL,
	"title" text NOT NULL,
	"details" text,
	"assignee_id" uuid NOT NULL,
	"created_by_id" uuid,
	"due_date" date,
	"status" text DEFAULT 'open' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "hr_tasks_status" CHECK ("status" in ('open', 'done'))
);
--> statement-breakpoint
CREATE TABLE "hr_time_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"employee_id" uuid NOT NULL,
	"job_id" uuid,
	"day" date NOT NULL,
	"minutes" integer DEFAULT 0 NOT NULL,
	"description" text,
	"billable" boolean DEFAULT true NOT NULL,
	"timer_started_at" timestamp with time zone,
	"timesheet_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "hr_time_logs_minutes" CHECK ("hr_time_logs"."minutes" between 0 and 1440)
);
--> statement-breakpoint
CREATE TABLE "hr_timesheets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"employee_id" uuid NOT NULL,
	"week_start" date NOT NULL,
	"total_minutes" integer NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"decided_by" uuid,
	"decided_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "hr_timesheets_employee_week_key" UNIQUE("employee_id","week_start"),
	CONSTRAINT "hr_timesheets_status" CHECK ("status" in ('pending', 'approved', 'rejected', 'cancelled'))
);
--> statement-breakpoint
ALTER TABLE "hr_attendance" ADD CONSTRAINT "hr_attendance_employee_id_hr_employees_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."hr_employees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_candidates" ADD CONSTRAINT "hr_candidates_org_id_hr_orgs_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."hr_orgs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_candidates" ADD CONSTRAINT "hr_candidates_department_id_hr_departments_id_fk" FOREIGN KEY ("department_id") REFERENCES "public"."hr_departments"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_candidates" ADD CONSTRAINT "hr_candidates_employee_id_hr_employees_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."hr_employees"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_career_history" ADD CONSTRAINT "hr_career_history_employee_id_hr_employees_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."hr_employees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_career_history" ADD CONSTRAINT "hr_career_history_changed_by_users_id_fk" FOREIGN KEY ("changed_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_compensation" ADD CONSTRAINT "hr_compensation_employee_id_hr_employees_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."hr_employees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_delegations" ADD CONSTRAINT "hr_delegations_from_employee_id_hr_employees_id_fk" FOREIGN KEY ("from_employee_id") REFERENCES "public"."hr_employees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_delegations" ADD CONSTRAINT "hr_delegations_to_employee_id_hr_employees_id_fk" FOREIGN KEY ("to_employee_id") REFERENCES "public"."hr_employees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_departments" ADD CONSTRAINT "hr_departments_org_id_hr_orgs_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."hr_orgs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_employees" ADD CONSTRAINT "hr_employees_org_id_hr_orgs_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."hr_orgs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_employees" ADD CONSTRAINT "hr_employees_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_employees" ADD CONSTRAINT "hr_employees_department_id_hr_departments_id_fk" FOREIGN KEY ("department_id") REFERENCES "public"."hr_departments"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_employees" ADD CONSTRAINT "hr_employees_manager_id_hr_employees_id_fk" FOREIGN KEY ("manager_id") REFERENCES "public"."hr_employees"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_employees" ADD CONSTRAINT "hr_employees_shift_id_hr_shifts_id_fk" FOREIGN KEY ("shift_id") REFERENCES "public"."hr_shifts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_exits" ADD CONSTRAINT "hr_exits_employee_id_hr_employees_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."hr_employees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_files" ADD CONSTRAINT "hr_files_org_id_hr_orgs_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."hr_orgs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_files" ADD CONSTRAINT "hr_files_employee_id_hr_employees_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."hr_employees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_files" ADD CONSTRAINT "hr_files_asset_id_media_assets_id_fk" FOREIGN KEY ("asset_id") REFERENCES "public"."media_assets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_files" ADD CONSTRAINT "hr_files_uploaded_by_hr_employees_id_fk" FOREIGN KEY ("uploaded_by") REFERENCES "public"."hr_employees"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_holidays" ADD CONSTRAINT "hr_holidays_org_id_hr_orgs_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."hr_orgs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_jobs" ADD CONSTRAINT "hr_jobs_project_id_hr_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."hr_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_jobs" ADD CONSTRAINT "hr_jobs_assignee_id_hr_employees_id_fk" FOREIGN KEY ("assignee_id") REFERENCES "public"."hr_employees"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_key_results" ADD CONSTRAINT "hr_key_results_objective_id_hr_objectives_id_fk" FOREIGN KEY ("objective_id") REFERENCES "public"."hr_objectives"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_leave_requests" ADD CONSTRAINT "hr_leave_requests_employee_id_hr_employees_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."hr_employees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_leave_requests" ADD CONSTRAINT "hr_leave_requests_leave_type_id_hr_leave_types_id_fk" FOREIGN KEY ("leave_type_id") REFERENCES "public"."hr_leave_types"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_leave_requests" ADD CONSTRAINT "hr_leave_requests_decided_by_hr_employees_id_fk" FOREIGN KEY ("decided_by") REFERENCES "public"."hr_employees"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_leave_types" ADD CONSTRAINT "hr_leave_types_org_id_hr_orgs_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."hr_orgs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_letter_templates" ADD CONSTRAINT "hr_letter_templates_org_id_hr_orgs_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."hr_orgs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_letters" ADD CONSTRAINT "hr_letters_employee_id_hr_employees_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."hr_employees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_letters" ADD CONSTRAINT "hr_letters_issued_by_hr_employees_id_fk" FOREIGN KEY ("issued_by") REFERENCES "public"."hr_employees"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_objectives" ADD CONSTRAINT "hr_objectives_org_id_hr_orgs_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."hr_orgs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_objectives" ADD CONSTRAINT "hr_objectives_owner_id_hr_employees_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."hr_employees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_orgs" ADD CONSTRAINT "hr_orgs_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_posts" ADD CONSTRAINT "hr_posts_org_id_hr_orgs_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."hr_orgs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_posts" ADD CONSTRAINT "hr_posts_author_id_hr_employees_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."hr_employees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_posts" ADD CONSTRAINT "hr_posts_about_id_hr_employees_id_fk" FOREIGN KEY ("about_id") REFERENCES "public"."hr_employees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_projects" ADD CONSTRAINT "hr_projects_org_id_hr_orgs_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."hr_orgs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_projects" ADD CONSTRAINT "hr_projects_owner_id_hr_employees_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."hr_employees"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_regularisations" ADD CONSTRAINT "hr_regularisations_employee_id_hr_employees_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."hr_employees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_regularisations" ADD CONSTRAINT "hr_regularisations_decided_by_hr_employees_id_fk" FOREIGN KEY ("decided_by") REFERENCES "public"."hr_employees"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_requests" ADD CONSTRAINT "hr_requests_employee_id_hr_employees_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."hr_employees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_requests" ADD CONSTRAINT "hr_requests_decided_by_hr_employees_id_fk" FOREIGN KEY ("decided_by") REFERENCES "public"."hr_employees"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_reviews" ADD CONSTRAINT "hr_reviews_employee_id_hr_employees_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."hr_employees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_reviews" ADD CONSTRAINT "hr_reviews_reviewer_id_hr_employees_id_fk" FOREIGN KEY ("reviewer_id") REFERENCES "public"."hr_employees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_shifts" ADD CONSTRAINT "hr_shifts_org_id_hr_orgs_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."hr_orgs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_tasks" ADD CONSTRAINT "hr_tasks_org_id_hr_orgs_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."hr_orgs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_tasks" ADD CONSTRAINT "hr_tasks_assignee_id_hr_employees_id_fk" FOREIGN KEY ("assignee_id") REFERENCES "public"."hr_employees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_tasks" ADD CONSTRAINT "hr_tasks_created_by_id_hr_employees_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."hr_employees"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_time_logs" ADD CONSTRAINT "hr_time_logs_employee_id_hr_employees_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."hr_employees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_time_logs" ADD CONSTRAINT "hr_time_logs_job_id_hr_jobs_id_fk" FOREIGN KEY ("job_id") REFERENCES "public"."hr_jobs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_time_logs" ADD CONSTRAINT "hr_time_logs_timesheet_id_hr_timesheets_id_fk" FOREIGN KEY ("timesheet_id") REFERENCES "public"."hr_timesheets"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_timesheets" ADD CONSTRAINT "hr_timesheets_employee_id_hr_employees_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."hr_employees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_timesheets" ADD CONSTRAINT "hr_timesheets_decided_by_hr_employees_id_fk" FOREIGN KEY ("decided_by") REFERENCES "public"."hr_employees"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "hr_candidates_org_idx" ON "hr_candidates" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "hr_candidates_department_idx" ON "hr_candidates" USING btree ("department_id");--> statement-breakpoint
CREATE INDEX "hr_candidates_employee_idx" ON "hr_candidates" USING btree ("employee_id");--> statement-breakpoint
CREATE INDEX "hr_career_history_employee_idx" ON "hr_career_history" USING btree ("employee_id");--> statement-breakpoint
CREATE INDEX "hr_career_history_changed_by_idx" ON "hr_career_history" USING btree ("changed_by");--> statement-breakpoint
CREATE INDEX "hr_delegations_from_idx" ON "hr_delegations" USING btree ("from_employee_id");--> statement-breakpoint
CREATE INDEX "hr_delegations_to_idx" ON "hr_delegations" USING btree ("to_employee_id");--> statement-breakpoint
CREATE UNIQUE INDEX "hr_employees_org_user_key" ON "hr_employees" USING btree ("org_id","user_id");--> statement-breakpoint
CREATE INDEX "hr_employees_user_idx" ON "hr_employees" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "hr_employees_manager_idx" ON "hr_employees" USING btree ("manager_id");--> statement-breakpoint
CREATE INDEX "hr_employees_department_idx" ON "hr_employees" USING btree ("department_id");--> statement-breakpoint
CREATE INDEX "hr_employees_shift_idx" ON "hr_employees" USING btree ("shift_id");--> statement-breakpoint
CREATE UNIQUE INDEX "hr_exits_employee_key" ON "hr_exits" USING btree ("employee_id");--> statement-breakpoint
CREATE INDEX "hr_files_org_idx" ON "hr_files" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "hr_files_employee_idx" ON "hr_files" USING btree ("employee_id");--> statement-breakpoint
CREATE INDEX "hr_files_asset_idx" ON "hr_files" USING btree ("asset_id");--> statement-breakpoint
CREATE INDEX "hr_files_uploaded_by_idx" ON "hr_files" USING btree ("uploaded_by");--> statement-breakpoint
CREATE INDEX "hr_jobs_project_idx" ON "hr_jobs" USING btree ("project_id");--> statement-breakpoint
CREATE INDEX "hr_jobs_assignee_idx" ON "hr_jobs" USING btree ("assignee_id");--> statement-breakpoint
CREATE INDEX "hr_key_results_objective_idx" ON "hr_key_results" USING btree ("objective_id");--> statement-breakpoint
CREATE INDEX "hr_leave_requests_employee_idx" ON "hr_leave_requests" USING btree ("employee_id");--> statement-breakpoint
CREATE INDEX "hr_leave_requests_type_idx" ON "hr_leave_requests" USING btree ("leave_type_id");--> statement-breakpoint
CREATE INDEX "hr_leave_requests_decided_by_idx" ON "hr_leave_requests" USING btree ("decided_by");--> statement-breakpoint
CREATE INDEX "hr_letters_employee_idx" ON "hr_letters" USING btree ("employee_id");--> statement-breakpoint
CREATE INDEX "hr_letters_issued_by_idx" ON "hr_letters" USING btree ("issued_by");--> statement-breakpoint
CREATE INDEX "hr_objectives_org_idx" ON "hr_objectives" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "hr_objectives_owner_idx" ON "hr_objectives" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "hr_orgs_owner_idx" ON "hr_orgs" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "hr_posts_org_idx" ON "hr_posts" USING btree ("org_id","created_at");--> statement-breakpoint
CREATE INDEX "hr_posts_author_idx" ON "hr_posts" USING btree ("author_id");--> statement-breakpoint
CREATE INDEX "hr_posts_about_idx" ON "hr_posts" USING btree ("about_id");--> statement-breakpoint
CREATE INDEX "hr_projects_owner_idx" ON "hr_projects" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "hr_regularisations_employee_idx" ON "hr_regularisations" USING btree ("employee_id");--> statement-breakpoint
CREATE INDEX "hr_regularisations_decided_by_idx" ON "hr_regularisations" USING btree ("decided_by");--> statement-breakpoint
CREATE INDEX "hr_requests_employee_idx" ON "hr_requests" USING btree ("employee_id");--> statement-breakpoint
CREATE INDEX "hr_requests_decided_by_idx" ON "hr_requests" USING btree ("decided_by");--> statement-breakpoint
CREATE INDEX "hr_reviews_employee_idx" ON "hr_reviews" USING btree ("employee_id");--> statement-breakpoint
CREATE INDEX "hr_reviews_reviewer_idx" ON "hr_reviews" USING btree ("reviewer_id");--> statement-breakpoint
CREATE INDEX "hr_tasks_assignee_idx" ON "hr_tasks" USING btree ("assignee_id");--> statement-breakpoint
CREATE INDEX "hr_tasks_created_by_idx" ON "hr_tasks" USING btree ("created_by_id");--> statement-breakpoint
CREATE INDEX "hr_tasks_org_idx" ON "hr_tasks" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "hr_time_logs_employee_day_idx" ON "hr_time_logs" USING btree ("employee_id","day");--> statement-breakpoint
CREATE INDEX "hr_time_logs_job_idx" ON "hr_time_logs" USING btree ("job_id");--> statement-breakpoint
CREATE INDEX "hr_time_logs_timesheet_idx" ON "hr_time_logs" USING btree ("timesheet_id");--> statement-breakpoint
CREATE UNIQUE INDEX "hr_time_logs_one_timer_key" ON "hr_time_logs" USING btree ("employee_id") WHERE "hr_time_logs"."timer_started_at" is not null;--> statement-breakpoint
CREATE INDEX "hr_timesheets_decided_by_idx" ON "hr_timesheets" USING btree ("decided_by");--> statement-breakpoint
CREATE TRIGGER hr_orgs_set_updated_at BEFORE UPDATE ON "hr_orgs" FOR EACH ROW EXECUTE FUNCTION set_updated_at();--> statement-breakpoint
CREATE TRIGGER hr_employees_set_updated_at BEFORE UPDATE ON "hr_employees" FOR EACH ROW EXECUTE FUNCTION set_updated_at();--> statement-breakpoint
CREATE TRIGGER hr_attendance_set_updated_at BEFORE UPDATE ON "hr_attendance" FOR EACH ROW EXECUTE FUNCTION set_updated_at();--> statement-breakpoint
CREATE TRIGGER hr_candidates_set_updated_at BEFORE UPDATE ON "hr_candidates" FOR EACH ROW EXECUTE FUNCTION set_updated_at();--> statement-breakpoint
CREATE TRIGGER hr_exits_set_updated_at BEFORE UPDATE ON "hr_exits" FOR EACH ROW EXECUTE FUNCTION set_updated_at();