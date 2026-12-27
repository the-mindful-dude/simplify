CREATE TABLE "asset_publications" (
  "id" text PRIMARY KEY NOT NULL,
  "organization_id" text NOT NULL,
  "asset_id" text NOT NULL,
  "version" text NOT NULL,
  "publisher" text NOT NULL,
  "actor_user_id" text NOT NULL,
  "account_connection_id" text NOT NULL,
  "repository_id" text NOT NULL,
  "repository_owner" text NOT NULL,
  "repository_name" text NOT NULL,
  "repository_url" text NOT NULL,
  "requested_ref" text NOT NULL,
  "commit_sha" text NOT NULL,
  "manifest_path" text NOT NULL,
  "manifest" jsonb NOT NULL,
  "artifact_integrity" text NOT NULL,
  "artifact_size" integer NOT NULL,
  "published_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "asset_publications_artifact_size_check" CHECK ("artifact_size" >= 0),
  CONSTRAINT "asset_publications_commit_sha_check" CHECK (length("commit_sha") between 40 and 64 and "commit_sha" !~ '[^0-9a-f]')
);
--> statement-breakpoint
ALTER TABLE "asset_publications" ADD CONSTRAINT "asset_publications_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE UNIQUE INDEX "asset_publications_org_asset_version_unique" ON "asset_publications" USING btree ("organization_id","asset_id","version");
--> statement-breakpoint
CREATE INDEX "asset_publications_asset_published_idx" ON "asset_publications" USING btree ("asset_id","published_at");
--> statement-breakpoint
CREATE TABLE "asset_publication_files" (
  "id" text PRIMARY KEY NOT NULL,
  "publication_id" text NOT NULL,
  "path" text NOT NULL,
  "content" text NOT NULL,
  "integrity" text NOT NULL,
  "size" integer NOT NULL,
  "position" integer NOT NULL,
  CONSTRAINT "asset_publication_files_size_check" CHECK ("size" >= 0),
  CONSTRAINT "asset_publication_files_position_check" CHECK ("position" >= 0)
);
--> statement-breakpoint
ALTER TABLE "asset_publication_files" ADD CONSTRAINT "asset_publication_files_publication_id_asset_publications_id_fk" FOREIGN KEY ("publication_id") REFERENCES "public"."asset_publications"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE UNIQUE INDEX "asset_publication_files_publication_path_unique" ON "asset_publication_files" USING btree ("publication_id","path");
--> statement-breakpoint
CREATE INDEX "asset_publication_files_publication_position_idx" ON "asset_publication_files" USING btree ("publication_id","position");
--> statement-breakpoint
CREATE FUNCTION prevent_asset_publication_update() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'Published asset versions are immutable';
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER asset_publications_immutable_update
BEFORE UPDATE ON "asset_publications"
FOR EACH ROW EXECUTE FUNCTION prevent_asset_publication_update();
--> statement-breakpoint
CREATE TRIGGER asset_publication_files_immutable_update
BEFORE UPDATE ON "asset_publication_files"
FOR EACH ROW EXECUTE FUNCTION prevent_asset_publication_update();