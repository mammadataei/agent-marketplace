import { generateObject } from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import { z } from "zod";
import type { ScanContext, ScanResult, SecurityScanner } from "../types";

const DANGEROUS_PATTERNS = [
  "eval(",
  "exec(",
  "subprocess",
  "os.system",
  "os.popen",
  "__import__(",
  "compile(",
  "execfile(",
  "input(",
  "raw_input(",
  "requests.get",
  "requests.post",
  "urllib",
  "httpx",
  "fetch(",
  "XMLHttpRequest",
  "websocket",
  "socket.",
  "paramiko",
  "ftplib",
  "smtplib",
  "open('/etc",
  "open('/proc",
  "open('~/.ssh",
  "shutil.rmtree",
  "pathlib",
  "os.remove",
  "os.unlink",
];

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

const MAX_FILE_SIZE = 50 * 1024;

function getProvider() {
  if (process.env.NODE_ENV === "development") {
    return createOpenAI({
      baseURL: process.env.OLLAMA_BASE_URL || "http://localhost:11434/v1",
      apiKey: "ollama",
    });
  }
  return createOpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });
}

function getModel() {
  const provider = getProvider();
  if (process.env.NODE_ENV === "development") {
    return provider("llama3.2");
  }
  return provider("gpt-4o-mini");
}

function isTextFile(filename: string): boolean {
  const ext = filename.slice(filename.lastIndexOf(".")).toLowerCase();
  return TEXT_EXTENSIONS.has(ext);
}

function containsDangerousPatterns(content: string): boolean {
  const lower = content.toLowerCase();
  return DANGEROUS_PATTERNS.some((p) => lower.includes(p.toLowerCase()));
}

function selectRelevantFiles(ctx: ScanContext): Map<string, string> {
  const selected = new Map<string, string>();

  const manifest = ctx.manifest as Record<string, unknown>;
  const runtime = manifest.runtime as Record<string, unknown> | undefined;
  const entrypoint = runtime?.entrypoint as string | undefined;

  if (entrypoint && ctx.files.has(entrypoint)) {
    const content = ctx.files.get(entrypoint);
    if (content !== undefined) selected.set(entrypoint, content);
  }

  const depsFile = runtime?.dependencies_file as string | undefined;
  if (depsFile && ctx.files.has(depsFile)) {
    const content = ctx.files.get(depsFile);
    if (content !== undefined) selected.set(depsFile, content);
  }

  const depFiles = [
    "requirements.txt",
    "package.json",
    "setup.py",
    "pyproject.toml",
  ];
  for (const df of depFiles) {
    if (ctx.files.has(df) && !selected.has(df)) {
      const content = ctx.files.get(df);
      if (content !== undefined) selected.set(df, content);
    }
  }

  for (const [filename, content] of ctx.files) {
    if (selected.has(filename)) continue;
    if (!isTextFile(filename)) continue;
    if (content.length > MAX_FILE_SIZE) continue;
    if (containsDangerousPatterns(content)) {
      selected.set(filename, content);
    }
  }

  return selected;
}

function buildSecurityPrompt(
  manifest: Record<string, unknown>,
  files: Map<string, string>,
): string {
  const manifestStr = JSON.stringify(manifest, null, 2);

  const filesStr = Array.from(files.entries())
    .map(([name, content]) => `--- FILE: ${name} ---\n${content}`)
    .join("\n\n");

  return `You are a security auditor for an AI agent marketplace. Analyze the following agent package for security issues and manifest compliance.

## Agent Manifest
${manifestStr}

## Source Code Files
${filesStr}

## Analysis Tasks

Evaluate the code against the manifest and check for:

1. **Manifest Compliance**: Does the code match the declared capabilities, permissions, and runtime interface?
   - If manifest declares permissions: ["network:outbound"], are there network calls? (expected)
   - If NO network permissions declared, are there ANY network calls? (violation)
   - Does the code's input/output interface match capabilities.inputs/outputs?

2. **Dangerous Patterns**: Does the code contain:
   - Shell injection (os.system, subprocess with shell=True)
   - Code execution (eval, exec, __import__)
   - Path traversal (open with user-controlled paths)
   - Obfuscation (base64 encoded strings, high entropy)
   - Data exfiltration (sending data to external endpoints)

3. **Undeclared Behavior**: Are there behaviors not declared in the manifest?
   - File system operations beyond what's declared
   - Network calls to unexpected endpoints
   - Process spawning or system commands

4. **Interface Consistency**: Does the code export/provide the functions matching the manifest's claimed inputs and outputs?

Respond with your findings. For each issue, specify severity (info/low/medium/high/critical), a clear message, and which file it was found in.`;
}

export const llmScanner: SecurityScanner = {
  id: "llm-security",
  name: "LLM Security Analysis",
  phase: 2,
  async scan(ctx: ScanContext): Promise<ScanResult> {
    const relevantFiles = selectRelevantFiles(ctx);

    if (relevantFiles.size === 0) {
      return {
        scannerId: "llm-security",
        scannerName: "LLM Security Analysis",
        status: "warn",
        findings: [
          {
            severity: "low",
            message: "No text source files found in package for LLM analysis",
          },
        ],
        summary: "No analyzable source files found",
      };
    }

    const prompt = buildSecurityPrompt(ctx.manifest, relevantFiles);

    try {
      const { object } = await generateObject({
        model: getModel(),
        schema: z.object({
          status: z.enum(["pass", "warn", "fail"]),
          summary: z.string(),
          findings: z.array(
            z.object({
              severity: z.enum(["info", "low", "medium", "high", "critical"]),
              message: z.string(),
              file: z.string().optional(),
              rule: z.string().optional(),
            }),
          ),
        }),
        prompt,
      });

      return {
        scannerId: "llm-security",
        scannerName: "LLM Security Analysis",
        status: object.status,
        findings: object.findings,
        summary: object.summary,
      };
    } catch (error) {
      return {
        scannerId: "llm-security",
        scannerName: "LLM Security Analysis",
        status: "warn",
        findings: [
          {
            severity: "medium",
            message: `LLM scan failed: ${error instanceof Error ? error.message : "Unknown error"}`,
            rule: "llm-scan-error",
          },
        ],
        summary: "LLM analysis could not complete",
      };
    }
  },
};
