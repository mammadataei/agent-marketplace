import { randomUUID } from "node:crypto";
import { type CreateAgentInput, createAgentSchema } from "../lib/validation";
import { compareSemver, isValidSemver } from "../lib/semver";
import * as agentRepo from "../repositories/agents";

const VALID_STATUS_TRANSITIONS: Record<string, string[]> = {
  uploaded: ["scanning"],
  scanning: ["approved", "rejected"],
  approved: ["published"],
  rejected: ["uploaded"],
  published: [],
};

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
  return agentRepo.listAgents(filters).map((a) => {
    const latestVersion = agentRepo.getLatestPublishedVersion(a.id);
    return {
      ...a,
      tags: a.tags ? JSON.parse(a.tags) : [],
      latestVersion: latestVersion?.version || null,
    };
  });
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

export function createVersion(
  agentId: string,
  version: string,
  input: {
    changelog?: string;
    distributionType: "package" | "api";
    baseUrl?: string;
    manifestJson?: string;
    artifactUrl?: string;
    artifactSize?: number;
    artifactHash?: string;
  },
) {
  const agent = agentRepo.getAgent(agentId);
  if (!agent) return null;

  if (!isValidSemver(version)) {
    throw new ValidationError({
      version: ["Invalid version format. Expected X.Y.Z"],
    });
  }

  const existing = agentRepo.getAgentVersion(agentId, version);
  if (existing) {
    throw new ConflictError(`Version ${version} already exists for this agent`);
  }

  if (input.distributionType === "api" && !input.baseUrl) {
    throw new ValidationError({
      baseUrl: ["Base URL is required for API-type agents"],
    });
  }

  return agentRepo.createAgentVersion({
    id: randomUUID(),
    agentId,
    version,
    status: "uploaded",
    changelog: input.changelog,
    manifestJson: input.manifestJson,
    artifactUrl: input.artifactUrl,
    artifactSize: input.artifactSize,
    artifactHash: input.artifactHash,
    distributionType: input.distributionType,
    baseUrl: input.baseUrl,
  });
}

export function getVersion(agentId: string, version: string) {
  return agentRepo.getAgentVersion(agentId, version) || null;
}

export function listVersions(agentId: string) {
  const versions = agentRepo.listAgentVersions(agentId);
  return versions.sort((a, b) => compareSemver(b.version, a.version));
}

export function reuploadVersion(
  agentId: string,
  version: string,
  input: {
    manifestJson?: string;
    artifactUrl?: string;
    artifactSize?: number;
    artifactHash?: string;
  },
) {
  const existing = agentRepo.getAgentVersion(agentId, version);
  if (!existing) return null;

  if (existing.status !== "uploaded" && existing.status !== "rejected") {
    throw new ConflictError(
      `Cannot re-upload a ${existing.status} version. Create a new version with a higher version number.`,
    );
  }

  return agentRepo.updateAgentVersion(agentId, version, {
    ...input,
    status: "uploaded",
  });
}

export function archiveVersion(agentId: string, version: string) {
  const existing = agentRepo.getAgentVersion(agentId, version);
  if (!existing) return null;
  return agentRepo.updateVersionStatus(agentId, version, "archived");
}

export function updateChangelog(
  agentId: string,
  version: string,
  changelog: string,
) {
  const existing = agentRepo.getAgentVersion(agentId, version);
  if (!existing) return null;
  return agentRepo.updateAgentVersion(agentId, version, { changelog });
}

export function updateEndpoint(
  agentId: string,
  version: string,
  baseUrl: string,
) {
  const existing = agentRepo.getAgentVersion(agentId, version);
  if (!existing) return null;

  if (existing.distributionType !== "api") {
    throw new ConflictError("Can only update endpoint for API-type versions");
  }

  if (existing.status === "published") {
    throw new ConflictError("Cannot update endpoint of a published version");
  }

  return agentRepo.updateAgentVersion(agentId, version, { baseUrl });
}

export function updateVersionStatus(
  agentId: string,
  version: string,
  status: string,
) {
  const existing = agentRepo.getAgentVersion(agentId, version);
  if (!existing) return null;

  const allowed = VALID_STATUS_TRANSITIONS[existing.status];
  if (!allowed || !allowed.includes(status)) {
    throw new ConflictError(
      `Cannot transition from "${existing.status}" to "${status}"`,
    );
  }

  return agentRepo.updateVersionStatus(agentId, version, status);
}

export function getLatestPublishedVersion(agentId: string) {
  return agentRepo.getLatestPublishedVersion(agentId) || null;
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
