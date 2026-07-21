import type { NextRequest } from "next/server";
import * as agentService from "@/server/services/agents";

type RouteContext = { params: Promise<{ id: string; version: string }> };

export async function GET(_request: NextRequest, ctx: RouteContext) {
  try {
    const { id, version } = await ctx.params;
    const versionRecord = agentService.getVersion(id, version);
    if (!versionRecord) {
      return Response.json({ error: "Version not found" }, { status: 404 });
    }
    return Response.json(versionRecord);
  } catch (error) {
    if (error instanceof Error) {
      return Response.json({ error: error.message }, { status: 500 });
    }
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, ctx: RouteContext) {
  try {
    const { id, version } = await ctx.params;
    const result = agentService.archiveVersion(id, version);
    if (!result) {
      return Response.json({ error: "Version not found" }, { status: 404 });
    }
    return Response.json({ message: "Version archived", version: result });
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

export async function PUT(request: NextRequest, ctx: RouteContext) {
  try {
    const { id, version } = await ctx.params;
    const body = await request.json();

    if (body.changelog !== undefined) {
      const result = agentService.updateChangelog(id, version, body.changelog);
      if (!result) {
        return Response.json({ error: "Version not found" }, { status: 404 });
      }
      return Response.json(result);
    }

    return Response.json(
      { error: "No valid fields to update" },
      { status: 400 },
    );
  } catch (error) {
    if (error instanceof Error) {
      return Response.json({ error: error.message }, { status: 500 });
    }
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
