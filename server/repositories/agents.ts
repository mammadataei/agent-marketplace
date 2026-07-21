import { eq, sql } from "drizzle-orm";
import { db } from "../db";
import { agents, agentVersions } from "../db/schema";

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

export function createAgentVersion(data: NewAgentVersion) {
  return db.insert(agentVersions).values(data).returning().get();
}

export function listAgentVersions(agentId: string) {
  return db
    .select()
    .from(agentVersions)
    .where(eq(agentVersions.agentId, agentId))
    .all();
}
