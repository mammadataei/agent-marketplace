import type { NextRequest } from "next/server";
import * as agentService from "@/server/services/agents";
import { extractManifestFromZip } from "@/server/lib/manifest-extractor";
import { validateManifest } from "@/server/lib/manifest-validator";
import { artifactStorage, computeSha256 } from "@/server/lib/storage";
import { validateUrl } from "@/server/lib/url-validator";
import { runSecurityScan } from "@/server/lib/security";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, ctx: RouteContext) {
  try {
    const { id } = await ctx.params;
    const contentType = request.headers.get("content-type") || "";

    if (contentType.includes("multipart/form-data")) {
      return handlePackageUpload(request, id);
    }
    return handleApiEndpoint(request, id);
  } catch (error) {
    if (error instanceof agentService.ValidationError) {
      return Response.json(
        { error: "Validation failed", fieldErrors: error.fieldErrors },
        { status: 400 },
      );
    }
    if (error instanceof agentService.ConflictError) {
      return Response.json({ error: error.message }, { status: 409 });
    }
    if (error instanceof Error) {
      return Response.json({ error: error.message }, { status: 500 });
    }
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}

async function handlePackageUpload(request: NextRequest, agentId: string) {
  const formData = await request.formData();
  const file = formData.get("file") as File | null;
  const changelog = (formData.get("changelog") as string) || undefined;

  if (!file) {
    return Response.json({ error: "No file provided" }, { status: 400 });
  }

  const zipBuffer = Buffer.from(await file.arrayBuffer());

  let manifestResult;
  try {
    manifestResult = await extractManifestFromZip(zipBuffer);
  } catch (error) {
    return Response.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to extract manifest",
      },
      { status: 400 },
    );
  }

  const validation = validateManifest(manifestResult.manifest);
  if (!validation.valid) {
    return Response.json(
      { error: "Manifest validation failed", details: validation.errors },
      { status: 400 },
    );
  }

  const version = manifestResult.version;
  const artifactKey = `${agentId}/v${version}/package.zip`;
  const manifestKey = `${agentId}/v${version}/manifest.json`;

  const { url: artifactUrl } = await artifactStorage.put(
    artifactKey,
    zipBuffer,
  );
  await artifactStorage.put(
    manifestKey,
    Buffer.from(JSON.stringify(manifestResult.manifest, null, 2)),
  );

  const agent = agentService.getAgent(agentId);
  if (!agent) {
    return Response.json({ error: "Agent not found" }, { status: 404 });
  }

  const versionRecord = agentService.createVersion(agentId, version, {
    changelog,
    distributionType: "package",
    manifestJson: JSON.stringify(manifestResult.manifest),
    artifactUrl,
    artifactSize: zipBuffer.length,
    artifactHash: computeSha256(zipBuffer),
  });

  if (versionRecord) {
    runSecurityScan(
      versionRecord.id,
      agentId,
      manifestResult.manifest,
      zipBuffer,
    ).catch((err) => console.error("Security scan failed:", err));
  }

  return Response.json(versionRecord, { status: 201 });
}

async function handleApiEndpoint(request: NextRequest, agentId: string) {
  const body = await request.json();
  const { version, baseUrl, changelog } = body;

  if (!version) {
    return Response.json({ error: "Version is required" }, { status: 400 });
  }

  if (!baseUrl) {
    return Response.json({ error: "Base URL is required" }, { status: 400 });
  }

  const urlValidation = validateUrl(baseUrl);
  if (!urlValidation.valid) {
    return Response.json({ error: urlValidation.error }, { status: 400 });
  }

  const agent = agentService.getAgent(agentId);
  if (!agent) {
    return Response.json({ error: "Agent not found" }, { status: 404 });
  }

  const versionRecord = agentService.createVersion(agentId, version, {
    changelog,
    distributionType: "api",
    baseUrl,
  });

  return Response.json(versionRecord, { status: 201 });
}

export async function GET(_request: NextRequest, ctx: RouteContext) {
  try {
    const { id } = await ctx.params;
    const versions = agentService.listVersions(id);
    return Response.json(versions);
  } catch (error) {
    if (error instanceof Error) {
      return Response.json({ error: error.message }, { status: 500 });
    }
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
