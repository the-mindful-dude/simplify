CREATE TABLE "asset_visibility" (
  "organization_id" text NOT NULL,
  "asset_id" text NOT NULL,
  "publisher" text NOT NULL,
  "visibility" text DEFAULT 'private' NOT NULL,
  "changed_by_user_id" text NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "asset_visibility_value_check" CHECK ("visibility" in ('private', 'public'))
);
--> statement-breakpoint
ALTER TABLE "asset_visibility" ADD CONSTRAINT "asset_visibility_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE UNIQUE INDEX "asset_visibility_org_asset_unique" ON "asset_visibility" USING btree ("organization_id","asset_id");
--> statement-breakpoint
CREATE INDEX "asset_visibility_public_lookup_idx" ON "asset_visibility" USING btree ("visibility","publisher","asset_id");
--> statement-breakpoint
CREATE UNIQUE INDEX "asset_visibility_public_identity_unique" ON "asset_visibility" USING btree ("publisher","asset_id") WHERE "visibility" = 'public';
--> statement-breakpoint
INSERT INTO "asset_visibility" (
  "organization_id", "asset_id", "publisher", "visibility", "changed_by_user_id"
)
SELECT DISTINCT ON ("organization_id", "asset_id")
  "organization_id", "asset_id", "publisher", 'private', "actor_user_id"
FROM "asset_publications"
ORDER BY "organization_id", "asset_id", "published_at" DESC, "id" DESC;
--> statement-breakpoint
CREATE TABLE "asset_visibility_events" (
  "id" text PRIMARY KEY NOT NULL,
  "organization_id" text NOT NULL,
  "asset_id" text NOT NULL,
  "publisher" text NOT NULL,
  "previous_visibility" text,
  "visibility" text NOT NULL,
  "actor_user_id" text NOT NULL,
  "changed_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "asset_visibility_events_previous_check" CHECK ("previous_visibility" is null or "previous_visibility" in ('private', 'public')),
  CONSTRAINT "asset_visibility_events_value_check" CHECK ("visibility" in ('private', 'public'))
);
--> statement-breakpoint
ALTER TABLE "asset_visibility_events" ADD CONSTRAINT "asset_visibility_events_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX "asset_visibility_events_org_asset_time_idx" ON "asset_visibility_events" USING btree ("organization_id","asset_id","changed_at");
--> statement-breakpoint
CREATE FUNCTION prevent_asset_visibility_event_mutation() RETURNS trigger AS $visibility$
BEGIN
  IF TG_OP = 'DELETE' AND pg_trigger_depth() > 1 THEN
    RETURN OLD;
  END IF;
  RAISE EXCEPTION 'Asset visibility audit events are immutable';
END;
$visibility$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER asset_visibility_events_immutable
BEFORE UPDATE OR DELETE ON "asset_visibility_events"
FOR EACH ROW EXECUTE FUNCTION prevent_asset_visibility_event_mutation();
