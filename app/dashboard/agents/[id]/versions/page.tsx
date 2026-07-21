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
import { listVersions, getAgent } from "@/server/services/agents";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function VersionsPage({ params }: PageProps) {
  const { id } = await params;
  const agent = getAgent(id);
  const versions = listVersions(id);

  if (!agent) {
    return <div className="p-8 text-center text-zinc-500">Agent not found</div>;
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">{agent.displayName} — Versions</h1>
          <p className="text-zinc-500 text-sm mt-1">
            Manage versions and distribution for this agent
          </p>
        </div>
        <Link
          href={`/dashboard/agents/${id}/versions/new`}
          className={buttonVariants()}
        >
          New Version
        </Link>
      </div>

      {versions.length === 0 ? (
        <div className="rounded-lg border p-12 text-center">
          <p className="text-zinc-500 mb-4">No versions yet.</p>
          <Link
            href={`/dashboard/agents/${id}/versions/new`}
            className={buttonVariants()}
          >
            Create your first version
          </Link>
        </div>
      ) : (
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Version</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Changelog</TableHead>
                <TableHead>Created</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {versions.map((v) => (
                <TableRow key={v.id}>
                  <TableCell className="font-mono font-medium">
                    v{v.version}
                  </TableCell>
                  <TableCell>
                    <span
                      className={`inline-block rounded-full px-2 py-1 text-xs font-medium ${
                        v.distributionType === "api"
                          ? "bg-blue-100 text-blue-700"
                          : "bg-purple-100 text-purple-700"
                      }`}
                    >
                      {v.distributionType}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span
                      className={`inline-block rounded-full px-2 py-1 text-xs font-medium ${
                        v.status === "published"
                          ? "bg-green-100 text-green-700"
                          : v.status === "approved"
                            ? "bg-blue-100 text-blue-700"
                            : v.status === "rejected"
                              ? "bg-red-100 text-red-700"
                              : v.status === "scanning"
                                ? "bg-yellow-100 text-yellow-700"
                                : "bg-zinc-100 text-zinc-500"
                      }`}
                    >
                      {v.status}
                    </span>
                  </TableCell>
                  <TableCell className="max-w-[200px] truncate text-zinc-500">
                    {v.changelog || "—"}
                  </TableCell>
                  <TableCell className="text-zinc-500">
                    {new Date(v.createdAt).toLocaleDateString()}
                  </TableCell>
                  <TableCell>
                    <Link
                      href={`/dashboard/agents/${id}/versions/${v.version}`}
                      className="text-sm text-blue-600 hover:underline"
                    >
                      View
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
