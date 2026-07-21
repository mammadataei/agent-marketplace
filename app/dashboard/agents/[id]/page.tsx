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
    return <div className="text-zinc-500">Loading...</div>;
  }

  if (!agent) {
    return <div className="text-zinc-500">Agent not found.</div>;
  }

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold mb-6">Edit Agent</h1>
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
