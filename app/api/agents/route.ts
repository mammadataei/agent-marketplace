import type { NextRequest } from "next/server";
import * as agentService from "@/server/services/agents";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status") ?? undefined;
    const pricingModel = searchParams.get("pricing_model") ?? undefined;

    const agents = agentService.listAgents({ status, pricingModel });
    return Response.json(agents);
  } catch (_error) {
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const agent = agentService.createAgent(body);
    return Response.json(agent, { status: 201 });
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
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
