import { integer, sqliteTable, text, unique } from "drizzle-orm/sqlite-core";

export const agents = sqliteTable("agents", {
  id: text("id").primaryKey(),
  name: text("name").notNull().unique(),
  displayName: text("display_name").notNull(),
  description: text("description"),
  iconUrl: text("icon_url"),
  tags: text("tags"),
  author: text("author").notNull(),
  license: text("license"),
  homepage: text("homepage"),
  pricingModel: text("pricing_model").notNull().default("purchase"),
  price: integer("price"),
  guideMd: text("guide_md"),
  manifestJson: text("manifest_json"),
  status: text("status").notNull().default("draft"),
  createdAt: text("created_at")
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
  updatedAt: text("updated_at")
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
});

export const agentVersions = sqliteTable(
  "agent_versions",
  {
    id: text("id").primaryKey(),
    agentId: text("agent_id")
      .notNull()
      .references(() => agents.id),
    version: text("version").notNull(),
    status: text("status").notNull().default("uploaded"),
    changelog: text("changelog"),
    manifestJson: text("manifest_json"),
    artifactUrl: text("artifact_url"),
    artifactSize: integer("artifact_size"),
    artifactHash: text("artifact_hash"),
    distributionType: text("distribution_type").notNull().default("package"),
    baseUrl: text("base_url"),
    publishedAt: text("published_at"),
    createdAt: text("created_at")
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [unique().on(t.agentId, t.version)],
);

export const scanReports = sqliteTable("scan_reports", {
  id: text("id").primaryKey(),
  versionId: text("version_id")
    .notNull()
    .references(() => agentVersions.id),
  status: text("status").notNull(),
  phase1Status: text("phase1_status"),
  phase2Status: text("phase2_status"),
  findingsJson: text("findings_json"),
  summary: text("summary"),
  scannedAt: text("scanned_at")
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
  duration: integer("duration"),
});
