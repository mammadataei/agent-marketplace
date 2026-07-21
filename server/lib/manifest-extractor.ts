import { BlobReader, TextWriter, ZipReader } from "@zip.js/zip.js";
import { yamlToJson } from "./yaml-converter";

const MANIFEST_FILENAMES = ["manifest.json", "agent.yaml", "agent.yml"];
const MAX_ZIP_SIZE = 100 * 1024 * 1024; // 100MB

export interface ManifestResult {
  manifest: Record<string, unknown>;
  version: string;
}

export async function extractManifestFromZip(
  zipBuffer: Buffer,
): Promise<ManifestResult> {
  if (zipBuffer.length > MAX_ZIP_SIZE) {
    throw new Error(
      `File size (${Math.round(zipBuffer.length / 1024 / 1024)}MB) exceeds maximum allowed size (100MB)`,
    );
  }

  const zipBlob = new Blob([new Uint8Array(zipBuffer)]);
  const reader = new BlobReader(zipBlob);
  const zipReader = new ZipReader(reader);

  try {
    const entries = await zipReader.getEntries();

    let manifestEntry = null;
    for (const entry of entries) {
      if (entry.directory) continue;
      const filename = entry.filename.split("/").pop();
      if (filename && MANIFEST_FILENAMES.includes(filename)) {
        manifestEntry = entry;
        break;
      }
    }

    if (!manifestEntry) {
      throw new Error(
        "ZIP must contain manifest.json or agent.yaml at the root",
      );
    }

    const text = await manifestEntry.getData(new TextWriter());
    let manifest: Record<string, unknown>;

    const filename = manifestEntry.filename.split("/").pop();
    if (filename?.endsWith(".json")) {
      manifest = JSON.parse(text) as Record<string, unknown>;
    } else {
      manifest = yamlToJson(text) as Record<string, unknown>;
    }

    const agent = manifest.agent as Record<string, unknown> | undefined;
    if (!agent?.version || typeof agent.version !== "string") {
      throw new Error("Manifest missing required 'agent.version' field");
    }

    return { manifest, version: agent.version };
  } finally {
    await zipReader.close();
  }
}
