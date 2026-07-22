"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AgentForm } from "@/app/components/agent-form";
import type { CreateAgentInput } from "@/server/lib/validation";

interface Agent {
  id: string;
  name: string;
  displayName: string;
  description: string | null;
  tags: string[];
  author: string;
  license: string | null;
  homepage: string | null;
  pricingModel: string;
  price: number | null;
  guideMd: string | null;
}

function Skeleton() {
  return (
    <div className="max-w-2xl space-y-6 animate-pulse">
      <div className="space-y-2">
        <div className="h-8 w-48 rounded bg-muted" />
      </div>
      <div className="space-y-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="space-y-2">
            <div className="h-4 w-24 rounded bg-muted" />
            <div className="h-10 w-full rounded-md bg-muted" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function EditAgentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const [agent, setAgent] = useState<Agent | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    params.then(({ id }) => {
      fetch(`/api/agents/${id}`)
        .then((res) => res.json())
        .then((data) => {
          setAgent(data);
          setLoading(false);
        });
    });
  }, [params]);

  const handleSubmit = async (values: CreateAgentInput) => {
    if (!agent) return;

    const res = await fetch(`/api/agents/${agent.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });

    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || "Failed to update agent");
    }

    router.push("/dashboard/agents");
  };

  if (loading) {
    return <Skeleton />;
  }

  if (!agent) {
    return (
      <div className="max-w-2xl text-center py-16">
        <p className="text-muted-foreground">Agent not found.</p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-semibold tracking-tight mb-1">Edit Agent</h1>
      <p className="text-sm text-muted-foreground mb-6">
        Update the details for {agent.displayName}.
      </p>
      <AgentForm
        defaultValues={{
          name: agent.name,
          displayName: agent.displayName,
          description: agent.description ?? undefined,
          tags: agent.tags,
          author: agent.author,
          license: agent.license ?? undefined,
          homepage: agent.homepage ?? undefined,
          pricingModel: agent.pricingModel as "purchase" | "api",
          price: agent.price ?? undefined,
          guideMd: agent.guideMd ?? undefined,
        }}
        onSubmit={handleSubmit}
        submitLabel="Save Changes"
      />
    </div>
  );
}
