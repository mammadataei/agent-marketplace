import { eq } from "drizzle-orm";
import { db } from "./index";
import { agentVersions, agents, scanReports } from "./schema";

const agentData = [
  {
    name: "code-reviewer",
    displayName: "Code Reviewer",
    description:
      "Automated code review agent that analyzes pull requests for bugs, style issues, and best practices.",
    author: "openai-community",
    license: "MIT",
    homepage: "https://github.com/openai-community/code-reviewer",
    pricingModel: "free",
    price: null,
    tags: JSON.stringify(["code-quality", "review", "utilities"]),
    status: "published",
  },
  {
    name: "data-analyst",
    displayName: "Data Analyst Pro",
    description:
      "Powerful data analysis agent that can clean, transform, and visualize datasets using Python.",
    author: "analytics-labs",
    license: "Apache-2.0",
    homepage: "https://analytics-labs.dev/data-analyst",
    pricingModel: "purchase",
    price: 1500,
    tags: JSON.stringify(["data", "analytics", "python"]),
    status: "published",
  },
  {
    name: "email-writer",
    displayName: "Email Writer",
    description:
      "AI-powered email drafting agent that composes professional, concise, and well-toned emails.",
    author: "writing-tools",
    license: "MIT",
    homepage: "https://writing-tools.io/email-writer",
    pricingModel: "free",
    price: null,
    tags: JSON.stringify(["writing", "communication", "productivity"]),
    status: "published",
  },
  {
    name: "sql-generator",
    displayName: "SQL Generator",
    description:
      "Converts natural language queries into optimized SQL statements for PostgreSQL and MySQL.",
    author: "db-ai",
    license: "GPL-3.0",
    homepage: "https://db-ai.dev/sql-generator",
    pricingModel: "subscription",
    price: 999,
    tags: JSON.stringify(["database", "sql", "productivity"]),
    status: "published",
  },
  {
    name: "image-captioner",
    displayName: "Image Captioner",
    description:
      "Generates descriptive captions for images using state-of-the-art vision-language models.",
    author: "vision-studio",
    license: "MIT",
    homepage: "https://vision-studio.ai/image-captioner",
    pricingModel: "purchase",
    price: 2500,
    tags: JSON.stringify(["vision", "ai", "multimodal"]),
    status: "published",
  },
  {
    name: "api-mocker",
    displayName: "API Mocker",
    description:
      "Automatically generates realistic mock API endpoints from OpenAPI/Swagger specifications.",
    author: "devtools-inc",
    license: "MIT",
    homepage: "https://devtools-inc.dev/api-mocker",
    pricingModel: "free",
    price: null,
    tags: JSON.stringify(["testing", "api", "mocking"]),
    status: "published",
  },
  {
    name: "security-scanner",
    displayName: "Security Scanner",
    description:
      "Scans codebases for common security vulnerabilities including OWASP Top 10 patterns.",
    author: "secure-code",
    license: "LGPL-3.0",
    homepage: "https://securecode.io/scanner",
    pricingModel: "purchase",
    price: 5000,
    tags: JSON.stringify(["security", "scanning", "compliance"]),
    status: "draft",
  },
  {
    name: "doc-writer",
    displayName: "Doc Writer",
    description:
      "Automatically generates comprehensive documentation for code, APIs, and README files.",
    author: "docs-team",
    license: "MIT",
    homepage: "https://docs-team.dev/doc-writer",
    pricingModel: "free",
    price: null,
    tags: JSON.stringify(["documentation", "productivity", "automation"]),
    status: "published",
  },
  {
    name: "test-generator",
    displayName: "Test Generator",
    description:
      "Creates unit and integration tests from source code with coverage tracking.",
    author: "qa-labs",
    license: "MIT",
    homepage: "https://qa-labs.dev/test-generator",
    pricingModel: "purchase",
    price: 3000,
    tags: JSON.stringify(["testing", "qa", "automation"]),
    status: "published",
  },
  {
    name: "translation-agent",
    displayName: "Translation Agent",
    description:
      "Multi-language translation agent supporting 50+ languages with context-aware accuracy.",
    author: "lingua-ai",
    license: "Apache-2.0",
    homepage: "https://lingua-ai.dev/translation",
    pricingModel: "subscription",
    price: 1999,
    tags: JSON.stringify(["translation", "nlp", "multilingual"]),
    status: "published",
  },
];

const now = new Date();
function daysAgo(d: number) {
  return new Date(now.getTime() - d * 86_400_000).toISOString();
}

async function seed() {
  console.log("Clearing existing data...");
  db.delete(scanReports).run();
  db.delete(agentVersions).run();
  db.delete(agents).run();

  console.log("Seeding agents...");
  const insertedAgents = agentData.map((a) => {
    const id = crypto.randomUUID();
    db.insert(agents)
      .values({
        id,
        createdAt: daysAgo(Math.floor(Math.random() * 30) + 1),
        updatedAt: daysAgo(Math.floor(Math.random() * 7)),
        ...a,
      })
      .run();
    return { id, name: a.name };
  });

  console.log("Seeding agent versions...");
  const versionStatuses = ["uploaded", "scanning", "published", "failed"] as const;
  const insertedVersions: { id: string; agentId: string; version: string }[] = [];

  for (const agent of insertedAgents) {
    const versionCount = Math.floor(Math.random() * 3) + 1;
    for (let v = 0; v < versionCount; v++) {
      const vid = crypto.randomUUID();
      const ver = `1.${v}.0`;
      const status = versionStatuses[Math.floor(Math.random() * versionStatuses.length)];
      const daysOffset = Math.floor(Math.random() * 20) + 1;

      db.insert(agentVersions)
        .values({
          id: vid,
          agentId: agent.id,
          version: ver,
          status,
          changelog: `Version ${ver} release notes for ${agent.name}.`,
          distributionType: "package",
          artifactUrl: `https://artifacts.example.com/${agent.name}/${ver}.zip`,
          artifactSize: Math.floor(Math.random() * 5_000_000) + 100_000,
          artifactHash: crypto.randomUUID().replace(/-/g, ""),
          publishedAt: status === "published" ? daysAgo(daysOffset) : null,
          createdAt: daysAgo(daysOffset),
        })
        .run();

      insertedVersions.push({ id: vid, agentId: agent.id, version: ver });
    }
  }

  console.log("Seeding scan reports...");
  for (const ver of insertedVersions) {
    if (Math.random() > 0.3) {
      const status = Math.random() > 0.15 ? "pass" : "fail";
      db.insert(scanReports)
        .values({
          id: crypto.randomUUID(),
          versionId: ver.id,
          status,
          phase1Status: "completed",
          phase2Status: status === "pass" ? "completed" : "failed",
          findingsJson: JSON.stringify({
            warnings: Math.floor(Math.random() * 5),
            errors: status === "fail" ? Math.floor(Math.random() * 3) + 1 : 0,
          }),
          summary:
            status === "pass"
              ? "No critical issues found."
              : "Security vulnerabilities detected in dependencies.",
          scannedAt: daysAgo(Math.floor(Math.random() * 10)),
          duration: Math.floor(Math.random() * 60_000) + 5_000,
        })
        .run();
    }
  }

  console.log("Seed complete!");
  console.log(`  - ${insertedAgents.length} agents`);
  console.log(`  - ${insertedVersions.length} versions`);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
