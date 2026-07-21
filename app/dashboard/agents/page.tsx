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

export default function AgentsPage() {
  const agents = listAgents();

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Agents</h1>
        <Link href="/dashboard/agents/new" className={buttonVariants()}>
          Create Agent
        </Link>
      </div>

      {agents.length === 0 ? (
        <div className="rounded-lg border p-12 text-center">
          <p className="text-zinc-500 mb-4">No agents yet.</p>
          <Link href="/dashboard/agents/new" className={buttonVariants()}>
            Create your first agent
          </Link>
        </div>
      ) : (
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Latest Version</TableHead>
                <TableHead>Pricing</TableHead>
                <TableHead>Created</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {agents.map((agent) => (
                <TableRow key={agent.id}>
                  <TableCell>
                    <Link
                      href={`/dashboard/agents/${agent.id}`}
                      className="font-medium hover:underline"
                    >
                      {agent.displayName}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <span
                      className={`inline-block rounded-full px-2 py-1 text-xs font-medium ${
                        agent.status === "published"
                          ? "bg-green-100 text-green-700"
                          : agent.status === "archived"
                            ? "bg-zinc-100 text-zinc-500"
                            : "bg-yellow-100 text-yellow-700"
                      }`}
                    >
                      {agent.status}
                    </span>
                  </TableCell>
                  <TableCell className="font-mono text-sm">
                    {agent.latestVersion ? `v${agent.latestVersion}` : "—"}
                  </TableCell>
                  <TableCell>{agent.pricingModel}</TableCell>
                  <TableCell className="text-zinc-500">
                    {new Date(agent.createdAt).toLocaleDateString()}
                  </TableCell>
                  <TableCell>
                    <Link
                      href={`/dashboard/agents/${agent.id}/versions`}
                      className="text-sm text-blue-600 hover:underline"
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
