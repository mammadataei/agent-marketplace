import type { ScanContext, ScanResult, SecurityScanner } from "../types";

export const staticPatternsScanner: SecurityScanner = {
  id: "static-patterns",
  name: "Static Security Patterns",
  phase: 1,
  async scan(_ctx: ScanContext): Promise<ScanResult> {
    // TODO: Detect dangerous patterns via regex/AST:
    //   - os.system(), subprocess.call(shell=True)
    //   - eval(), exec(), __import__()
    //   - file operations on /etc, /proc, ~/.ssh
    //   - Base64-encoded strings (potential obfuscation)
    // TODO: Check for unexpected binary files
    // TODO: Flag hidden files (.env, .git with credentials)
    // TODO: Detect obfuscated code (high entropy strings)
    return {
      scannerId: "static-patterns",
      scannerName: "Static Security Patterns",
      status: "pass",
      findings: [],
      summary: "Not yet implemented — passing by default",
    };
  },
};
