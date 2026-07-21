import type { NextRequest } from "next/server";
import * as agentService from "@/server/services/agents";
import { artifactStorage } from "@/server/lib/storage";

type RouteContext = { params: Promise<{ id: string; version: string }> };

export async function GET(_request: NextRequest, ctx: RouteContext) {
  try {
    const { id, version } = await ctx.params;
    const versionRecord = agentService.getVersion(id, version);

    if (!versionRecord) {
      return Response.json({ error: "Version not found" }, { status: 404 });
    }

    if (versionRecord.distributionType !== "package") {
      return Response.json(
        { error: "Download is only available for package-type versions" },
        { status: 400 },
      );
    }

    if (!versionRecord.artifactUrl) {
      return Response.json(
        { error: "No artifact available for this version" },
        { status: 404 },
      );
    }

    const artifactKey = `${id}/v${version}/package.zip`;
    const artifact = await artifactStorage.get(artifactKey);

    if (!artifact) {
      return Response.json(
        { error: "Artifact file not found" },
        { status: 404 },
      );
    }

    return new Response(new Uint8Array(artifact), {
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="${id}-v${version}.zip"`,
        "Content-Length": artifact.length.toString(),
      },
    });
  } catch (error) {
    if (error instanceof Error) {
      return Response.json({ error: error.message }, { status: 500 });
    }
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
