import { Bot, Plus } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { listAgents } from "@/server/services/agents";

export const dynamic = "force-dynamic";

const statusStyles: Record<string, string> = {
  published: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20",
  draft: "bg-amber-50 text-amber-700 ring-1 ring-amber-600/20",
  archived: "bg-zinc-100 text-zinc-500 ring-1 ring-zinc-500/20",
};

export default function AgentsPage() {
  const agents = listAgents();

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Agents</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage your AI agents and their distribution.
          </p>
        </div>
        <Link
          href="/dashboard/agents/new"
          className={buttonVariants({ size: "sm" })}
        >
          <Plus className="size-4" />
          Create Agent
        </Link>
      </div>

      {agents.length === 0 ? (
        <div className="rounded-lg border border-border/60 bg-muted/20 p-16 text-center">
          <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-muted">
            <Bot className="size-6 text-muted-foreground" />
          </div>
          <h3 className="text-sm font-medium text-foreground">No agents yet</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Create your first agent to get started.
          </p>
          <Link
            href="/dashboard/agents/new"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            <Plus className="size-4" />
            Create Agent
          </Link>
        </div>
      ) : (
        <div className="rounded-lg border border-border/60">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Name</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Version</TableHead>
                <TableHead>Pricing</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {agents.map((agent) => (
                <TableRow key={agent.id}>
                  <TableCell>
                    <Link
                      href={`/dashboard/agents/${agent.id}`}
                      className="font-medium text-foreground hover:underline"
                    >
                      {agent.displayName}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                        statusStyles[agent.status] ?? statusStyles.draft
                      }`}
                    >
                      {agent.status}
                    </span>
                  </TableCell>
                  <TableCell className="font-mono text-sm text-muted-foreground">
                    {agent.latestVersion ? `v${agent.latestVersion}` : "—"}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {agent.pricingModel}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {new Date(agent.createdAt).toLocaleDateString()}
                  </TableCell>
                  <TableCell className="text-right">
                    <Link
                      href={`/dashboard/agents/${agent.id}/versions`}
                      className={buttonVariants({
                        variant: "outline",
                        size: "sm",
                      })}
                    >
                      Versions
                    </Link>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
