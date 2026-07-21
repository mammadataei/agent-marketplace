import { randomUUID } from "node:crypto";
import { type CreateAgentInput, createAgentSchema } from "../lib/validation";
import * as agentRepo from "../repositories/agents";

export function createAgent(input: CreateAgentInput) {
  const parsed = createAgentSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.flatten().fieldErrors);
  }

  const existing = agentRepo.getAgentByName(parsed.data.name);
  if (existing) {
    throw new ConflictError(
      `Agent with name "${parsed.data.name}" already exists`,
    );
  }

  return agentRepo.createAgent({
    id: randomUUID(),
    ...parsed.data,
    tags: parsed.data.tags ? JSON.stringify(parsed.data.tags) : null,
  });
}

export function listAgents(filters?: {
  status?: string;
  pricingModel?: string;
}) {
  return agentRepo.listAgents(filters).map((a) => ({
    ...a,
    tags: a.tags ? JSON.parse(a.tags) : [],
  }));
}

export function getAgent(id: string) {
  const agent = agentRepo.getAgent(id);
  if (!agent) return null;
  return {
    ...agent,
    tags: agent.tags ? JSON.parse(agent.tags) : [],
  };
}

export function updateAgent(id: string, input: Partial<CreateAgentInput>) {
  const existing = agentRepo.getAgent(id);
  if (!existing) return null;

  if (input.name && input.name !== existing.name) {
    const conflict = agentRepo.getAgentByName(input.name);
    if (conflict) {
      throw new ConflictError(`Agent with name "${input.name}" already exists`);
    }
  }

  return agentRepo.updateAgent(id, {
    ...input,
    tags: input.tags ? JSON.stringify(input.tags) : undefined,
  });
}

export function archiveAgent(id: string) {
  const existing = agentRepo.getAgent(id);
  if (!existing) return null;
  return agentRepo.archiveAgent(id);
}

export function listVersions(agentId: string) {
  return agentRepo.listAgentVersions(agentId);
}

export class ValidationError extends Error {
  constructor(public fieldErrors: Record<string, string[]>) {
    super("Validation failed");
    this.name = "ValidationError";
  }
}

export class ConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConflictError";
  }
}
