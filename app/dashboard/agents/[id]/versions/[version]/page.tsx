import { ArrowLeft, ChevronRight, Download, ExternalLink } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { buttonVariants } from "@/components/ui/button";
import { getAgent, getVersion } from "@/server/services/agents";

type PageProps = {
  params: Promise<{ id: string; version: string }>;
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

export default async function VersionDetailPage({ params }: PageProps) {
  const { id, version } = await params;
  const agent = getAgent(id);
  const versionRecord = getVersion(id, version);

  if (!agent || !versionRecord) {
    notFound();
  }

  const manifest = versionRecord.manifestJson
    ? (JSON.parse(versionRecord.manifestJson) as Record<string, unknown>)
    : null;

  return (
    <div>
      {/* Breadcrumb */}
      <nav className="mb-6 flex items-center gap-1.5 text-sm text-muted-foreground">
        <Link
          href="/dashboard/agents"
          className="hover:text-foreground transition-colors"
        >
          Agents
        </Link>
        <ChevronRight className="size-3.5" />
        <Link
          href={`/dashboard/agents/${id}`}
          className="hover:text-foreground transition-colors"
        >
          {agent.displayName}
        </Link>
        <ChevronRight className="size-3.5" />
        <Link
          href={`/dashboard/agents/${id}/versions`}
          className="hover:text-foreground transition-colors"
        >
          Versions
        </Link>
        <ChevronRight className="size-3.5" />
        <span className="text-foreground font-medium">
          v{versionRecord.version}
        </span>
      </nav>

      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">
          Version {versionRecord.version}
        </h1>
      </div>

      <div className="space-y-6">
        {/* Status Card */}
        <div className="rounded-lg border border-border/60 bg-card p-5">
          <h2 className="text-sm font-medium text-foreground mb-3">Status</h2>
          <div className="flex flex-wrap items-center gap-3">
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                statusStyles[versionRecord.status] ?? statusStyles.uploaded
              }`}
            >
              {versionRecord.status}
            </span>
            <span className="text-sm text-muted-foreground">
              Created {new Date(versionRecord.createdAt).toLocaleDateString()}
            </span>
            {versionRecord.publishedAt && (
              <>
                <span className="text-muted-foreground">·</span>
                <span className="text-sm text-muted-foreground">
                  Published{" "}
                  {new Date(versionRecord.publishedAt).toLocaleDateString()}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Distribution Card */}
        <div className="rounded-lg border border-border/60 bg-card p-5">
          <h2 className="text-sm font-medium text-foreground mb-3">
            Distribution
          </h2>
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground w-16">Type</span>
              <span
                className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                  typeStyles[versionRecord.distributionType] ??
                  typeStyles.package
                }`}
              >
                {versionRecord.distributionType}
              </span>
            </div>

            {versionRecord.distributionType === "package" && (
              <>
                {versionRecord.artifactSize && (
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground w-16">
                      Size
                    </span>
                    <span className="text-sm">
                      {(versionRecord.artifactSize / 1024 / 1024).toFixed(2)} MB
                    </span>
                  </div>
                )}
                {versionRecord.artifactHash && (
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground w-16">
                      SHA-256
                    </span>
                    <code className="text-xs bg-muted rounded px-2 py-1 font-mono">
                      {versionRecord.artifactHash.slice(0, 16)}...
                    </code>
                  </div>
                )}
                <div className="pt-1">
                  <a
                    href={`/api/agents/${id}/versions/${version}/download`}
                    className={buttonVariants({
                      variant: "outline",
                      size: "sm",
                    })}
                  >
                    <Download className="size-3.5" />
                    Download Package
                  </a>
                </div>
              </>
            )}

            {versionRecord.distributionType === "api" && (
              <>
                {versionRecord.baseUrl && (
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground w-16">
                      Endpoint
                    </span>
                    <code className="text-xs bg-muted rounded px-2 py-1">
                      {versionRecord.baseUrl}
                    </code>
                  </div>
                )}
                {versionRecord.status === "published" && (
                  <div className="pt-1">
                    <Link
                      href={`/dashboard/agents/${id}/versions/${version}/endpoint`}
                      className={buttonVariants({
                        variant: "outline",
                        size: "sm",
                      })}
                    >
                      <ExternalLink className="size-3.5" />
                      Manage Endpoint
                    </Link>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Changelog Card */}
        <div className="rounded-lg border border-border/60 bg-card p-5">
          <h2 className="text-sm font-medium text-foreground mb-3">
            Changelog
          </h2>
          {versionRecord.changelog ? (
            <pre className="text-sm whitespace-pre-wrap text-muted-foreground">
              {versionRecord.changelog}
            </pre>
          ) : (
            <p className="text-sm text-muted-foreground">
              No changelog provided.
            </p>
          )}
        </div>

        {/* Manifest Card */}
        {manifest && (
          <div className="rounded-lg border border-border/60 bg-card p-5">
            <h2 className="text-sm font-medium text-foreground mb-3">
              Manifest
            </h2>
            <pre className="text-xs bg-muted rounded-lg p-4 overflow-x-auto font-mono">
              {JSON.stringify(manifest, null, 2)}
            </pre>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-3 pt-2">
          {["uploaded", "rejected"].includes(versionRecord.status) && (
            <Link
              href={`/dashboard/agents/${id}/versions/${version}/reupload`}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              Re-upload Artifact
            </Link>
          )}
          <Link
            href={`/dashboard/agents/${id}/versions`}
            className={buttonVariants({ variant: "ghost", size: "sm" })}
          >
            <ArrowLeft className="size-3.5" />
            Back to Versions
          </Link>
        </div>
      </div>
    </div>
  );
}
