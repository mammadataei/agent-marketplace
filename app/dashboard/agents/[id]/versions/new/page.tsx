"use client";

import { FileArchive, Globe, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { use, useRef, useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default function NewVersionPage({ params }: PageProps) {
  const { id } = use(params);
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [distributionType, setDistributionType] = useState<"package" | "api">(
    "package",
  );
  const [changelog, setChangelog] = useState("");
  const [baseUrl, setBaseUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (distributionType === "package") {
      if (!file) {
        setError("Please select a ZIP file");
        return;
      }

      if (file.size > 100 * 1024 * 1024) {
        setError("File size exceeds 100MB limit");
        return;
      }

      setUploading(true);
      try {
        const formData = new FormData();
        formData.append("file", file);
        if (changelog) {
          formData.append("changelog", changelog);
        }

        const response = await fetch(`/api/agents/${id}/versions`, {
          method: "POST",
          body: formData,
        });

        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || "Failed to create version");
        }

        router.push(`/dashboard/agents/${id}/versions`);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Upload failed");
      } finally {
        setUploading(false);
      }
    } else {
      if (!baseUrl) {
        setError("Base URL is required");
        return;
      }

      try {
        new URL(baseUrl);
      } catch {
        setError("Invalid URL format");
        return;
      }

      const versionMatch = baseUrl.match(/v(\d+\.\d+\.\d+)/);
      const version = versionMatch ? versionMatch[1] : null;
      if (!version) {
        setError(
          "URL must contain a version number (e.g., https://api.example.com/v1.0.0/agent)",
        );
        return;
      }

      setUploading(true);
      try {
        const response = await fetch(`/api/agents/${id}/versions`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            version,
            baseUrl,
            changelog,
          }),
        });

        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || "Failed to create version");
        }

        router.push(`/dashboard/agents/${id}/versions`);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Registration failed");
      } finally {
        setUploading(false);
      }
    }
  };

  return (
    <div className="max-w-2xl">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">
          Create New Version
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Upload a package ZIP or register an API endpoint.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="space-y-3">
          <Label>Distribution Type</Label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setDistributionType("package")}
              className={`flex items-center gap-3 rounded-lg border p-4 text-left transition-colors ${
                distributionType === "package"
                  ? "border-primary bg-primary/5 ring-1 ring-primary/20"
                  : "border-border/60 hover:border-border hover:bg-muted/40"
              }`}
            >
              <div
                className={`flex size-9 items-center justify-center rounded-md ${
                  distributionType === "package"
                    ? "bg-primary/10 text-primary"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                <FileArchive className="size-4.5" />
              </div>
              <div>
                <div className="text-sm font-medium">Package</div>
                <div className="text-xs text-muted-foreground">
                  Upload ZIP file
                </div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setDistributionType("api")}
              className={`flex items-center gap-3 rounded-lg border p-4 text-left transition-colors ${
                distributionType === "api"
                  ? "border-primary bg-primary/5 ring-1 ring-primary/20"
                  : "border-border/60 hover:border-border hover:bg-muted/40"
              }`}
            >
              <div
                className={`flex size-9 items-center justify-center rounded-md ${
                  distributionType === "api"
                    ? "bg-primary/10 text-primary"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                <Globe className="size-4.5" />
              </div>
              <div>
                <div className="text-sm font-medium">API</div>
                <div className="text-xs text-muted-foreground">
                  Register endpoint
                </div>
              </div>
            </button>
          </div>
        </div>

        {distributionType === "package" ? (
          <div className="space-y-2">
            <Label htmlFor="file">Agent Package (ZIP)</Label>
            <button
              type="button"
              className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-border/60 bg-muted/20 p-10 text-center transition-colors hover:border-border hover:bg-muted/40 cursor-pointer w-full"
              onClick={() => fileInputRef.current?.click()}
            >
              {file ? (
                <div className="flex items-center gap-3">
                  <div className="flex size-10 items-center justify-center rounded-md bg-primary/10 text-primary">
                    <FileArchive className="size-5" />
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-medium">{file.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {(file.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  <div className="mb-3 flex size-10 items-center justify-center rounded-full bg-muted">
                    <Upload className="size-5 text-muted-foreground" />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Drop ZIP file here or{" "}
                    <span className="font-medium text-foreground">
                      click to browse
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground/70">
                    Max 100MB
                  </p>
                </>
              )}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".zip"
              className="hidden"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
            <p className="text-xs text-muted-foreground">
              ZIP must contain manifest.json or agent.yaml at the root.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            <Label htmlFor="baseUrl">API Base URL</Label>
            <Input
              id="baseUrl"
              type="url"
              placeholder="https://api.example.com/v1.0.0/agent"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Include version in URL (e.g., /v1.0.0/). Private network URLs are
              blocked.
            </p>
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="changelog">Changelog (Markdown)</Label>
          <Textarea
            id="changelog"
            placeholder={"## Changes\n- Added feature X\n- Fixed bug Y"}
            rows={6}
            value={changelog}
            onChange={(e) => setChangelog(e.target.value)}
          />
        </div>

        {error && (
          <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <div className="flex gap-3 pt-2">
          <button
            type="submit"
            disabled={uploading}
            className={buttonVariants({ size: "sm" })}
          >
            {uploading ? (
              "Processing..."
            ) : distributionType === "package" ? (
              <>
                <Upload className="size-4" />
                Upload & Create Version
              </>
            ) : (
              <>
                <Globe className="size-4" />
                Register Endpoint
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => router.back()}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
