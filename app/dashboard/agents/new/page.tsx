"use client";

import { useRouter } from "next/navigation";
import { AgentForm } from "@/app/components/agent-form";
import type { CreateAgentInput } from "@/server/lib/validation";

export default function NewAgentPage() {
  const router = useRouter();

  const handleSubmit = async (values: CreateAgentInput) => {
    const res = await fetch("/api/agents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });

    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || "Failed to create agent");
    }

    router.push("/dashboard/agents");
  };

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-semibold tracking-tight mb-1">
        Create Agent
      </h1>
      <p className="text-sm text-muted-foreground mb-6">
        Set up a new AI agent for distribution.
      </p>
      <AgentForm onSubmit={handleSubmit} submitLabel="Create Agent" />
    </div>
  );
}
