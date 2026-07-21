import type { NextRequest } from "next/server";
import * as agentService from "@/server/services/agents";
import { validateUrl } from "@/server/lib/url-validator";

type RouteContext = { params: Promise<{ id: string; version: string }> };

export async function PUT(request: NextRequest, ctx: RouteContext) {
  try {
    const { id, version } = await ctx.params;
    const body = await request.json();
    const { baseUrl } = body;

    if (!baseUrl) {
      return Response.json({ error: "Base URL is required" }, { status: 400 });
    }

    const urlValidation = validateUrl(baseUrl);
    if (!urlValidation.valid) {
      return Response.json({ error: urlValidation.error }, { status: 400 });
    }

    const result = agentService.updateEndpoint(id, version, baseUrl);
    if (!result) {
      return Response.json({ error: "Version not found" }, { status: 404 });
    }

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

export async function GET(_request: NextRequest, ctx: RouteContext) {
  try {
    const { id, version } = await ctx.params;
    const versionRecord = agentService.getVersion(id, version);
    if (!versionRecord) {
      return Response.json({ error: "Version not found" }, { status: 404 });
    }

    return Response.json({
      baseUrl: versionRecord.baseUrl,
      distributionType: versionRecord.distributionType,
    });
  } catch (error) {
    if (error instanceof Error) {
      return Response.json({ error: error.message }, { status: 500 });
    }
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
