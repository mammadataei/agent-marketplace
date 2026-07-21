export type FindingSeverity = "info" | "low" | "medium" | "high" | "critical";

export type Finding = {
  severity: FindingSeverity;
  message: string;
  file?: string;
  line?: number;
  rule?: string;
};

export type ScanResultStatus = "pass" | "warn" | "fail";

export type ScanResult = {
  scannerId: string;
  scannerName: string;
  status: ScanResultStatus;
  findings: Finding[];
  summary: string;
};

export type ScanContext = {
  versionId: string;
  agentId: string;
  manifest: Record<string, unknown>;
  files: Map<string, string>;
  rawFiles: Map<string, Buffer>;
  distributionType: "package" | "api";
};

export interface SecurityScanner {
  id: string;
  name: string;
  phase: 1 | 2;
  scan(ctx: ScanContext): Promise<ScanResult>;
}

export type MergedScanReport = {
  status: ScanResultStatus;
  findings: Finding[];
  summary: string;
  phase1Status: ScanResultStatus | null;
  phase2Status: ScanResultStatus | null;
  totalChecks: number;
  passed: number;
  warnings: number;
  failures: number;
};
