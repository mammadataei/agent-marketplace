import type { NextRequest } from "next/server";
import * as agentService from "@/server/services/agents";
import { extractManifestFromZip } from "@/server/lib/manifest-extractor";
import { validateManifest } from "@/server/lib/manifest-validator";
import { artifactStorage, computeSha256 } from "@/server/lib/storage";
import { runSecurityScan } from "@/server/lib/security";

type RouteContext = { params: Promise<{ id: string; version: string }> };

export async function POST(request: NextRequest, ctx: RouteContext) {
  try {
    const { id, version } = await ctx.params;
    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return Response.json({ error: "No file provided" }, { status: 400 });
    }

    const existing = agentService.getVersion(id, version);
    if (!existing) {
      return Response.json({ error: "Version not found" }, { status: 404 });
    }

    if (existing.status !== "uploaded" && existing.status !== "rejected") {
      return Response.json(
        {
          error: `Cannot re-upload a ${existing.status} version. Create a new version with a higher version number.`,
        },
        { status: 409 },
      );
    }

    const zipBuffer = Buffer.from(await file.arrayBuffer());

    let manifestResult;
    try {
      manifestResult = await extractManifestFromZip(zipBuffer);
    } catch (error) {
      return Response.json(
        {
          error:
            error instanceof Error
              ? error.message
              : "Failed to extract manifest",
        },
        { status: 400 },
      );
    }

    if (manifestResult.version !== version) {
      return Response.json(
        {
          error: `Manifest version (${manifestResult.version}) does not match requested version (${version})`,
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

    const artifactKey = `${id}/v${version}/package.zip`;
    const manifestKey = `${id}/v${version}/manifest.json`;

    const { url: artifactUrl } = await artifactStorage.put(
      artifactKey,
      zipBuffer,
    );
    await artifactStorage.put(
      manifestKey,
      Buffer.from(JSON.stringify(manifestResult.manifest, null, 2)),
    );

    const result = agentService.reuploadVersion(id, version, {
      manifestJson: JSON.stringify(manifestResult.manifest),
      artifactUrl,
      artifactSize: zipBuffer.length,
      artifactHash: computeSha256(zipBuffer),
    });

    if (!result) {
      return Response.json({ error: "Version not found" }, { status: 404 });
    }

    runSecurityScan(result.id, id, manifestResult.manifest, zipBuffer).catch(
      (err) => console.error("Security scan failed:", err),
    );

    return Response.json(result);
  } catch (error) {
    if (error instanceof agentService.ConflictError) {
      return Response.json({ error: error.message }, { status: 409 });
    }
    if (error instanceof Error) {
      return Response.json({ error: error.message }, { status: 500 });
    }
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
