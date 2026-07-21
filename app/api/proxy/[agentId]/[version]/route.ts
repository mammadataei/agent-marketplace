import type { NextRequest } from "next/server";
import * as agentService from "@/server/services/agents";

const PROXY_TIMEOUT = 30_000; // 30 seconds
const MAX_RESPONSE_SIZE = 10 * 1024 * 1024; // 10MB
const STRIPPED_HEADERS = ["authorization", "cookie", "host", "connection"];

type RouteContext = { params: Promise<{ agentId: string; version: string }> };

export async function POST(request: NextRequest, ctx: RouteContext) {
  try {
    const { agentId, version } = await ctx.params;
    const versionRecord = agentService.getVersion(agentId, version);

    if (!versionRecord || !versionRecord.baseUrl) {
      return Response.json(
        { error: `Version ${version} not found or has no endpoint` },
        { status: 404 },
      );
    }

    if (versionRecord.status !== "published") {
      return Response.json(
        { error: `Version ${version} is not published` },
        { status: 404 },
      );
    }

    return proxyRequest(request, versionRecord.baseUrl);
  } catch (error) {
    if (error instanceof Error) {
      return Response.json({ error: error.message }, { status: 500 });
    }
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function GET(_request: NextRequest, ctx: RouteContext) {
  try {
    const { agentId, version } = await ctx.params;
    const versionRecord = agentService.getVersion(agentId, version);

    if (!versionRecord) {
      return Response.json(
        { error: `Version ${version} not found` },
        { status: 404 },
      );
    }

    const manifest = versionRecord.manifestJson
      ? JSON.parse(versionRecord.manifestJson)
      : null;

    return Response.json({
      version: versionRecord.version,
      capabilities: manifest?.capabilities || null,
    });
  } catch (error) {
    if (error instanceof Error) {
      return Response.json({ error: error.message }, { status: 500 });
    }
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}

async function proxyRequest(request: NextRequest, baseUrl: string) {
  const body = await request.json();
  const { path = "/", method = "POST", headers = {}, body: requestBody } = body;

  const targetUrl = new URL(path, baseUrl);

  const filteredHeaders: Record<string, string> = {};
  for (const [key, value] of Object.entries(headers)) {
    if (!STRIPPED_HEADERS.includes(key.toLowerCase())) {
      filteredHeaders[key] = value as string;
    }
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), PROXY_TIMEOUT);

    const response = await fetch(targetUrl.toString(), {
      method,
      headers: {
        ...filteredHeaders,
        "Content-Type": "application/json",
      },
      body: requestBody ? JSON.stringify(requestBody) : undefined,
      signal: controller.signal,
    });

    clearTimeout(timeout);

    const contentLength = Number.parseInt(
      response.headers.get("content-length") || "0",
      10,
    );
    if (contentLength > MAX_RESPONSE_SIZE) {
      return Response.json(
        {
          error:
            "Response from developer API exceeds maximum allowed size (10MB)",
        },
        { status: 502 },
      );
    }

    const responseData = await response.arrayBuffer();
    if (responseData.byteLength > MAX_RESPONSE_SIZE) {
      return Response.json(
        {
          error:
            "Response from developer API exceeds maximum allowed size (10MB)",
        },
        { status: 502 },
      );
    }

    return new Response(responseData, {
      status: response.status,
      headers: {
        "Content-Type":
          response.headers.get("content-type") || "application/json",
      },
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      return Response.json(
        {
          error:
            "Gateway timeout. Developer API did not respond within 30 seconds.",
        },
        { status: 504 },
      );
    }
    return Response.json(
      { error: "Could not reach developer API" },
      { status: 502 },
    );
  }
}
