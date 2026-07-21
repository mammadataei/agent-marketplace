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

    const { getLatestScanReportByVersion } = await import(
      "@/server/repositories/agents"
    );
    const report = getLatestScanReportByVersion(versionRecord.id);

    if (!report) {
      return Response.json({ error: "No scan report found" }, { status: 404 });
    }

    return Response.json({
      ...report,
      findings: report.findingsJson ? JSON.parse(report.findingsJson) : [],
    });
  } catch (error) {
    if (error instanceof Error) {
      return Response.json({ error: error.message }, { status: 500 });
    }
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
