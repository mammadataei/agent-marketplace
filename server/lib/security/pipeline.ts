import type {
  MergedScanReport,
  ScanContext,
  ScanResult,
  ScanResultStatus,
  SecurityScanner,
} from "./types";

export class ScanPipeline {
  private scanners: SecurityScanner[];

  constructor(scanners: SecurityScanner[]) {
    this.scanners = scanners;
  }

  async run(ctx: ScanContext): Promise<{
    status: ScanResultStatus;
    phase1: ScanResult[];
    phase2: ScanResult[] | null;
    merged: MergedScanReport;
  }> {
    const phase1Scanners = this.scanners.filter((s) => s.phase === 1);
    const phase1 = await Promise.all(phase1Scanners.map((s) => s.scan(ctx)));

    const phase1Failed = phase1.some((r) => r.status === "fail");
    if (phase1Failed) {
      return {
        status: "fail",
        phase1,
        phase2: null,
        merged: this.merge(phase1, null),
      };
    }

    const phase2Scanners = this.scanners.filter((s) => s.phase === 2);
    const phase2 = await Promise.all(phase2Scanners.map((s) => s.scan(ctx)));

    const allResults = [...phase1, ...phase2];
    const hasFail = allResults.some((r) => r.status === "fail");

    return {
      status: hasFail ? "fail" : "pass",
      phase1,
      phase2,
      merged: this.merge(phase1, phase2),
    };
  }

  private merge(
    phase1: ScanResult[],
    phase2: ScanResult[] | null,
  ): MergedScanReport {
    const all = [...phase1, ...(phase2 || [])];
    const allFindings = all.flatMap((r) => r.findings);

    const counts = { pass: 0, warn: 0, fail: 0 };
    for (const r of all) {
      counts[r.status]++;
    }

    let overallStatus: ScanResultStatus = "pass";
    if (counts.fail > 0) overallStatus = "fail";
    else if (counts.warn > 0) overallStatus = "warn";

    const phase1Status = this.worstStatus(phase1);
    const phase2Status = phase2 ? this.worstStatus(phase2) : null;

    const summaryParts: string[] = [];
    if (counts.fail > 0) summaryParts.push(`${counts.fail} failed`);
    if (counts.warn > 0) summaryParts.push(`${counts.warn} warnings`);
    summaryParts.push(`${counts.pass} passed`);

    return {
      status: overallStatus,
      findings: allFindings,
      summary: `${all.length} checks: ${summaryParts.join(", ")}`,
      phase1Status,
      phase2Status,
      totalChecks: all.length,
      passed: counts.pass,
      warnings: counts.warn,
      failures: counts.fail,
    };
  }

  private worstStatus(results: ScanResult[]): ScanResultStatus {
    if (results.some((r) => r.status === "fail")) return "fail";
    if (results.some((r) => r.status === "warn")) return "warn";
    return "pass";
  }
}
