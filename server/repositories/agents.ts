import { and, eq, sql } from "drizzle-orm";
import { db } from "../db";
import { agents, agentVersions, scanReports } from "../db/schema";

export type NewAgent = typeof agents.$inferInsert;
export type Agent = typeof agents.$inferSelect;

export function createAgent(data: NewAgent): Agent {
  return db.insert(agents).values(data).returning().get();
}

export function listAgents(filters?: {
  status?: string;
  pricingModel?: string;
}): Agent[] {
  const conditions = [];
  if (filters?.status) {
    conditions.push(eq(agents.status, filters.status));
  }
  if (filters?.pricingModel) {
    conditions.push(eq(agents.pricingModel, filters.pricingModel));
  }

  if (conditions.length === 0) {
    return db.select().from(agents).all();
  }

  return db.select().from(agents).where(sql.join(conditions, sql` AND `)).all();
}

export function getAgent(id: string): Agent | undefined {
  return db.select().from(agents).where(eq(agents.id, id)).get();
}

export function getAgentByName(name: string): Agent | undefined {
  return db.select().from(agents).where(eq(agents.name, name)).get();
}

export function updateAgent(
  id: string,
  data: Partial<NewAgent>,
): Agent | undefined {
  return db
    .update(agents)
    .set({ ...data, updatedAt: new Date().toISOString() })
    .where(eq(agents.id, id))
    .returning()
    .get();
}

export function archiveAgent(id: string): Agent | undefined {
  return db
    .update(agents)
    .set({ status: "archived", updatedAt: new Date().toISOString() })
    .where(eq(agents.id, id))
    .returning()
    .get();
}

export type NewAgentVersion = typeof agentVersions.$inferInsert;
export type AgentVersion = typeof agentVersions.$inferSelect;

export function createAgentVersion(data: NewAgentVersion): AgentVersion {
  return db.insert(agentVersions).values(data).returning().get();
}

export function getAgentVersion(
  agentId: string,
  version: string,
): AgentVersion | undefined {
  return db
    .select()
    .from(agentVersions)
    .where(
      and(
        eq(agentVersions.agentId, agentId),
        eq(agentVersions.version, version),
      ),
    )
    .get();
}

export function listAgentVersions(agentId: string): AgentVersion[] {
  return db
    .select()
    .from(agentVersions)
    .where(eq(agentVersions.agentId, agentId))
    .all();
}

export function updateAgentVersion(
  agentId: string,
  version: string,
  data: Partial<NewAgentVersion>,
): AgentVersion | undefined {
  return db
    .update(agentVersions)
    .set(data)
    .where(
      and(
        eq(agentVersions.agentId, agentId),
        eq(agentVersions.version, version),
      ),
    )
    .returning()
    .get();
}

export function updateVersionStatus(
  agentId: string,
  version: string,
  status: string,
): AgentVersion | undefined {
  const updateData: Record<string, unknown> = { status };
  if (status === "published") {
    updateData.publishedAt = new Date().toISOString();
  }
  return db
    .update(agentVersions)
    .set(updateData)
    .where(
      and(
        eq(agentVersions.agentId, agentId),
        eq(agentVersions.version, version),
      ),
    )
    .returning()
    .get();
}

export function getLatestPublishedVersion(
  agentId: string,
): AgentVersion | undefined {
  return db
    .select()
    .from(agentVersions)
    .where(
      and(
        eq(agentVersions.agentId, agentId),
        eq(agentVersions.status, "published"),
      ),
    )
    .all()
    .sort((a, b) => {
      const [aMaj, aMin, aPat] = a.version.split(".").map(Number);
      const [bMaj, bMin, bPat] = b.version.split(".").map(Number);
      if (aMaj !== bMaj) return bMaj - aMaj;
      if (aMin !== bMin) return bMin - aMin;
      return bPat - aPat;
    })[0];
}

export function deleteAgentVersion(agentId: string, version: string): boolean {
  const result = db
    .delete(agentVersions)
    .where(
      and(
        eq(agentVersions.agentId, agentId),
        eq(agentVersions.version, version),
      ),
    )
    .run();
  return result.changes > 0;
}

export function getAgentVersionById(
  versionId: string,
): AgentVersion | undefined {
  return db
    .select()
    .from(agentVersions)
    .where(eq(agentVersions.id, versionId))
    .get();
}

export type NewScanReport = typeof scanReports.$inferInsert;
export type ScanReport = typeof scanReports.$inferSelect;

export function createScanReport(data: NewScanReport): ScanReport {
  return db.insert(scanReports).values(data).returning().get();
}

export function getLatestScanReportByVersion(
  versionId: string,
): ScanReport | undefined {
  return db
    .select()
    .from(scanReports)
    .where(eq(scanReports.versionId, versionId))
    .all()
    .sort(
      (a, b) =>
        new Date(b.scannedAt).getTime() - new Date(a.scannedAt).getTime(),
    )[0];
}
