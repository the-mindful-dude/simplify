CREATE TABLE "github_account_connections" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"github_account_id" text NOT NULL,
	"account_type" text NOT NULL,
	"account_login" text NOT NULL,
	"installation_id" bigint NOT NULL,
	"status" text NOT NULL,
	"connected_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"disconnected_at" timestamp with time zone,
	CONSTRAINT "github_account_connections_type_check" CHECK ("github_account_connections"."account_type" in ('User', 'Organization')),
	CONSTRAINT "github_account_connections_status_check" CHECK ("github_account_connections"."status" in ('active', 'suspended', 'revoked', 'disconnected'))
);
--> statement-breakpoint
CREATE TABLE "organization_audit_events" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"actor_user_id" text NOT NULL,
	"subject_user_id" text NOT NULL,
	"action" text NOT NULL,
	"occurred_at" timestamp with time zone NOT NULL,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "organization_memberships" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"user_id" text NOT NULL,
	"role" text NOT NULL,
	"status" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"accepted_at" timestamp with time zone,
	"removed_at" timestamp with time zone,
	CONSTRAINT "organization_memberships_role_check" CHECK ("organization_memberships"."role" in ('owner', 'admin', 'publisher', 'maintainer', 'member')),
	CONSTRAINT "organization_memberships_status_check" CHECK ("organization_memberships"."status" in ('pending', 'active', 'suspended', 'removed'))
);
--> statement-breakpoint
CREATE TABLE "organizations" (
	"id" text PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"created_by_user_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "github_webhook_deliveries" (
	"delivery_id" text PRIMARY KEY NOT NULL,
	"event" text NOT NULL,
	"received_at" timestamp with time zone NOT NULL,
	"claimed_at" timestamp with time zone NOT NULL,
	"status" text NOT NULL,
	"error" text,
	"processed_at" timestamp with time zone,
	CONSTRAINT "github_webhook_deliveries_status_check" CHECK ("github_webhook_deliveries"."status" in ('processing', 'processed', 'failed'))
);
--> statement-breakpoint
ALTER TABLE "github_account_connections" ADD CONSTRAINT "github_account_connections_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organization_audit_events" ADD CONSTRAINT "organization_audit_events_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organization_memberships" ADD CONSTRAINT "organization_memberships_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "github_account_connections_org_unique" ON "github_account_connections" USING btree ("organization_id");--> statement-breakpoint
CREATE UNIQUE INDEX "github_account_connections_installation_unique" ON "github_account_connections" USING btree ("installation_id");--> statement-breakpoint
CREATE INDEX "github_account_connections_account_idx" ON "github_account_connections" USING btree ("github_account_id");--> statement-breakpoint
CREATE INDEX "organization_audit_events_org_time_idx" ON "organization_audit_events" USING btree ("organization_id","occurred_at");--> statement-breakpoint
CREATE UNIQUE INDEX "organization_memberships_org_user_unique" ON "organization_memberships" USING btree ("organization_id","user_id");--> statement-breakpoint
CREATE INDEX "organization_memberships_user_status_idx" ON "organization_memberships" USING btree ("user_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "organizations_slug_unique" ON "organizations" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "github_webhook_deliveries_status_claimed_idx" ON "github_webhook_deliveries" USING btree ("status","claimed_at");