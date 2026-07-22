import { Eye, Package, Plus } from "lucide-react";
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
import { getAgent, listVersions } from "@/server/services/agents";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ id: string }>;
};

const statusStyles: Record<string, string> = {
  published: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20",
  approved: "bg-sky-50 text-sky-700 ring-1 ring-sky-600/20",
  rejected: "bg-rose-50 text-rose-700 ring-1 ring-rose-600/20",
  scanning: "bg-amber-50 text-amber-700 ring-1 ring-amber-600/20",
  uploaded: "bg-zinc-100 text-zinc-600 ring-1 ring-zinc-500/20",
};

const typeStyles: Record<string, string> = {
  api: "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-600/20",
  package: "bg-violet-50 text-violet-700 ring-1 ring-violet-600/20",
};

export default async function VersionsPage({ params }: PageProps) {
  const { id } = await params;
  const agent = getAgent(id);
  const versions = listVersions(id);

  if (!agent) {
    return (
      <div className="text-center py-16">
        <p className="text-muted-foreground">Agent not found</p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {agent.displayName}{" "}
            <span className="text-muted-foreground font-normal">
              — Versions
            </span>
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage versions and distribution for this agent.
          </p>
        </div>
        <Link
          href={`/dashboard/agents/${id}/versions/new`}
          className={buttonVariants({ size: "sm" })}
        >
          <Plus className="size-4" />
          New Version
        </Link>
      </div>

      {versions.length === 0 ? (
        <div className="rounded-lg border border-border/60 bg-muted/20 p-16 text-center">
          <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-muted">
            <Package className="size-6 text-muted-foreground" />
          </div>
          <h3 className="text-sm font-medium text-foreground">
            No versions yet
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Create your first version to distribute this agent.
          </p>
          <Link
            href={`/dashboard/agents/${id}/versions/new`}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            <Plus className="size-4" />
            Create Version
          </Link>
        </div>
      ) : (
        <div className="rounded-lg border border-border/60">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Version</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Changelog</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="text-right">Actions</TableHead>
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
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                        typeStyles[v.distributionType] ?? typeStyles.package
                      }`}
                    >
                      {v.distributionType}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                        statusStyles[v.status] ?? statusStyles.uploaded
                      }`}
                    >
                      {v.status}
                    </span>
                  </TableCell>
                  <TableCell className="max-w-[200px] truncate text-sm text-muted-foreground">
                    {v.changelog || "—"}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {new Date(v.createdAt).toLocaleDateString()}
                  </TableCell>
                  <TableCell className="text-right">
                    <Link
                      href={`/dashboard/agents/${id}/versions/${v.version}`}
                      className={buttonVariants({
                        variant: "outline",
                        size: "sm",
                      })}
                    >
                      <Eye className="size-3.5" />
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
