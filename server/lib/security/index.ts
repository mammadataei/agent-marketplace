import { BlobReader, TextWriter, ZipReader } from "@zip.js/zip.js";
import { randomUUID } from "node:crypto";
import * as agentRepo from "../../repositories/agents";
import { ScanPipeline } from "./pipeline";
import { manifestComplianceScanner } from "./scanners/manifest-compliance";
import { staticPatternsScanner } from "./scanners/static-patterns";
import { dependencyAuditScanner } from "./scanners/dependency-audit";
import { llmScanner } from "./scanners/llm-scanner";
import type { ScanContext } from "./types";

const TEXT_EXTENSIONS = new Set([
  ".py",
  ".js",
  ".ts",
  ".jsx",
  ".tsx",
  ".json",
  ".yaml",
  ".yml",
  ".toml",
  ".cfg",
  ".ini",
  ".txt",
  ".md",
  ".sh",
  ".bash",
  ".env",
  ".rst",
]);

function isTextFile(filename: string): boolean {
  const ext = filename.slice(filename.lastIndexOf(".")).toLowerCase();
  return TEXT_EXTENSIONS.has(ext);
}

async function extractFilesFromZip(
  zipBuffer: Buffer,
): Promise<{ files: Map<string, string>; rawFiles: Map<string, Buffer> }> {
  const files = new Map<string, string>();
  const rawFiles = new Map<string, Buffer>();

  const zipBlob = new Blob([new Uint8Array(zipBuffer)]);
  const reader = new BlobReader(zipBlob);
  const zipReader = new ZipReader(reader);

  try {
    const entries = await zipReader.getEntries();
    for (const entry of entries) {
      if (entry.directory) continue;
      const filename = entry.filename;

      const data = await entry.getData(new TextWriter());
      const buffer = Buffer.from(data);
      rawFiles.set(filename, buffer);

      if (isTextFile(filename) && buffer.length <= 50 * 1024) {
        files.set(filename, data);
      }
    }
  } finally {
    await zipReader.close();
  }

  return { files, rawFiles };
}

function createDefaultPipeline(): ScanPipeline {
  return new ScanPipeline([
    manifestComplianceScanner,
    staticPatternsScanner,
    dependencyAuditScanner,
    llmScanner,
  ]);
}

export async function runSecurityScan(
  versionId: string,
  agentId: string,
  manifest: Record<string, unknown>,
  zipBuffer: Buffer,
): Promise<void> {
  const startTime = Date.now();

  try {
    await agentRepo.updateVersionStatus(
      agentId,
      getVersionNumber(versionId),
      "scanning",
    );

    const { files, rawFiles } = await extractFilesFromZip(zipBuffer);

    const manifestRecord = manifest as Record<string, unknown>;
    const distRecord = manifestRecord.distribution as
      | Record<string, unknown>
      | undefined;
    const distributionType =
      (distRecord?.type as "package" | "api") || "package";

    const ctx: ScanContext = {
      versionId,
      agentId,
      manifest,
      files,
      rawFiles,
      distributionType,
    };

    const pipeline = createDefaultPipeline();
    const result = await pipeline.run(ctx);

    const duration = Date.now() - startTime;

    agentRepo.createScanReport({
      id: randomUUID(),
      versionId,
      status: result.status,
      phase1Status: result.merged.phase1Status,
      phase2Status: result.merged.phase2Status,
      findingsJson: JSON.stringify(result.merged.findings),
      summary: result.merged.summary,
      duration,
    });

    const newStatus = result.status === "fail" ? "rejected" : "approved";
    agentRepo.updateVersionStatus(
      agentId,
      getVersionNumber(versionId),
      newStatus,
    );
  } catch (error) {
    console.error(`Scan failed for version ${versionId}:`, error);

    agentRepo.createScanReport({
      id: randomUUID(),
      versionId,
      status: "fail",
      phase1Status: null,
      phase2Status: null,
      findingsJson: JSON.stringify([
        {
          severity: "critical",
          message: `Scan pipeline crashed: ${error instanceof Error ? error.message : "Unknown error"}`,
          rule: "pipeline-crash",
        },
      ]),
      summary: "Scan pipeline crashed",
      duration: Date.now() - startTime,
    });

    const version = agentRepo.getAgentVersionById(versionId);
    if (version) {
      agentRepo.updateVersionStatus(
        version.agentId,
        version.version,
        "rejected",
      );
    }
  }
}

function getVersionNumber(versionId: string): string {
  const version = agentRepo.getAgentVersionById(versionId);
  if (!version) throw new Error(`Version ${versionId} not found`);
  return version.version;
}
