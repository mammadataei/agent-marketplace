"use client";

import { use, useState, useRef } from "react";
import { useRouter } from "next/navigation";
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
    <div className="max-w-2xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Create New Version</h1>
        <p className="text-zinc-500 text-sm mt-1">
          Upload a package ZIP or register an API endpoint
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="space-y-3">
          <Label>Distribution Type</Label>
          <div className="flex gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="distributionType"
                value="package"
                checked={distributionType === "package"}
                onChange={() => setDistributionType("package")}
                className="accent-blue-600"
              />
              <span>Package (upload ZIP)</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="distributionType"
                value="api"
                checked={distributionType === "api"}
                onChange={() => setDistributionType("api")}
                className="accent-blue-600"
              />
              <span>API (register endpoint)</span>
            </label>
          </div>
        </div>

        {distributionType === "package" ? (
          <div className="space-y-2">
            <Label htmlFor="file">Agent Package (ZIP)</Label>
            <div
              className="border-2 border-dashed rounded-lg p-8 text-center cursor-pointer hover:border-zinc-400 transition-colors"
              onClick={() => fileInputRef.current?.click()}
            >
              {file ? (
                <div>
                  <p className="font-medium">{file.name}</p>
                  <p className="text-sm text-zinc-500">
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
              ) : (
                <div>
                  <p className="text-zinc-500">
                    Drop ZIP file here or click to browse
                  </p>
                  <p className="text-xs text-zinc-400 mt-1">Max 100MB</p>
                </div>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".zip"
              className="hidden"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
            <p className="text-xs text-zinc-500">
              ZIP must contain manifest.json or agent.yaml at the root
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
            <p className="text-xs text-zinc-500">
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
          <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={uploading}
            className={buttonVariants()}
          >
            {uploading
              ? "Processing..."
              : distributionType === "package"
                ? "Upload & Create Version"
                : "Register Endpoint"}
          </button>
          <button
            type="button"
            onClick={() => router.back()}
            className={buttonVariants({ variant: "outline" })}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
