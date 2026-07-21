import Link from "next/link";
import { notFound } from "next/navigation";
import { buttonVariants } from "@/components/ui/button";
import { getVersion, getAgent } from "@/server/services/agents";

type PageProps = {
  params: Promise<{ id: string; version: string }>;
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
    <div className="max-w-3xl mx-auto">
      <div className="mb-6">
        <div className="flex items-center gap-2 text-sm text-zinc-500 mb-2">
          <Link href="/dashboard/agents" className="hover:underline">
            Agents
          </Link>
          <span>/</span>
          <Link href={`/dashboard/agents/${id}`} className="hover:underline">
            {agent.displayName}
          </Link>
          <span>/</span>
          <Link
            href={`/dashboard/agents/${id}/versions`}
            className="hover:underline"
          >
            Versions
          </Link>
          <span>/</span>
        </div>
        <h1 className="text-2xl font-bold">v{versionRecord.version}</h1>
      </div>

      <div className="space-y-6">
        <div className="rounded-lg border p-4">
          <h2 className="font-semibold mb-3">Status</h2>
          <div className="flex items-center gap-3">
            <span
              className={`inline-block rounded-full px-3 py-1 text-xs font-medium ${
                versionRecord.status === "published"
                  ? "bg-green-100 text-green-700"
                  : versionRecord.status === "approved"
                    ? "bg-blue-100 text-blue-700"
                    : versionRecord.status === "rejected"
                      ? "bg-red-100 text-red-700"
                      : versionRecord.status === "scanning"
                        ? "bg-yellow-100 text-yellow-700"
                        : "bg-zinc-100 text-zinc-500"
              }`}
            >
              {versionRecord.status}
            </span>
            <span className="text-sm text-zinc-500">
              Created {new Date(versionRecord.createdAt).toLocaleString()}
            </span>
            {versionRecord.publishedAt && (
              <span className="text-sm text-zinc-500">
                Published {new Date(versionRecord.publishedAt).toLocaleString()}
              </span>
            )}
          </div>
        </div>

        <div className="rounded-lg border p-4">
          <h2 className="font-semibold mb-3">Distribution</h2>
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-sm text-zinc-500">Type:</span>
              <span
                className={`inline-block rounded-full px-2 py-1 text-xs font-medium ${
                  versionRecord.distributionType === "api"
                    ? "bg-blue-100 text-blue-700"
                    : "bg-purple-100 text-purple-700"
                }`}
              >
                {versionRecord.distributionType}
              </span>
            </div>

            {versionRecord.distributionType === "package" && (
              <>
                {versionRecord.artifactSize && (
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-zinc-500">Size:</span>
                    <span className="text-sm">
                      {(versionRecord.artifactSize / 1024 / 1024).toFixed(2)} MB
                    </span>
                  </div>
                )}
                {versionRecord.artifactHash && (
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-zinc-500">SHA-256:</span>
                    <code className="text-xs bg-zinc-100 px-2 py-1 rounded font-mono">
                      {versionRecord.artifactHash.slice(0, 16)}...
                    </code>
                  </div>
                )}
                <div className="pt-2">
                  <a
                    href={`/api/agents/${id}/versions/${version}/download`}
                    className={buttonVariants({
                      variant: "outline",
                      size: "sm",
                    })}
                  >
                    Download Package
                  </a>
                </div>
              </>
            )}

            {versionRecord.distributionType === "api" && (
              <>
                {versionRecord.baseUrl && (
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-zinc-500">Endpoint:</span>
                    <code className="text-xs bg-zinc-100 px-2 py-1 rounded">
                      {versionRecord.baseUrl}
                    </code>
                  </div>
                )}
                {versionRecord.status === "published" && (
                  <div className="pt-2">
                    <Link
                      href={`/dashboard/agents/${id}/versions/${version}/endpoint`}
                      className={buttonVariants({
                        variant: "outline",
                        size: "sm",
                      })}
                    >
                      Manage Endpoint
                    </Link>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        <div className="rounded-lg border p-4">
          <h2 className="font-semibold mb-3">Changelog</h2>
          {versionRecord.changelog ? (
            <pre className="text-sm whitespace-pre-wrap font-sans">
              {versionRecord.changelog}
            </pre>
          ) : (
            <p className="text-sm text-zinc-500">No changelog provided</p>
          )}
        </div>

        {manifest && (
          <div className="rounded-lg border p-4">
            <h2 className="font-semibold mb-3">Manifest</h2>
            <pre className="text-xs bg-zinc-100 p-3 rounded overflow-x-auto">
              {JSON.stringify(manifest, null, 2)}
            </pre>
          </div>
        )}

        <div className="flex gap-3 pt-4">
          {["uploaded", "rejected"].includes(versionRecord.status) && (
            <Link
              href={`/dashboard/agents/${id}/versions/${version}/reupload`}
              className={buttonVariants({ variant: "outline" })}
            >
              Re-upload Artifact
            </Link>
          )}
          <Link
            href={`/dashboard/agents/${id}/versions`}
            className={buttonVariants({ variant: "outline" })}
          >
            Back to Versions
          </Link>
        </div>
      </div>
    </div>
  );
}
