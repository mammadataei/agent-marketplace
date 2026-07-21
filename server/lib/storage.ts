import { createHash } from "node:crypto";
import { mkdir, readFile, stat, unlink, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

export interface StorageAdapter {
  put(key: string, data: Buffer): Promise<{ url: string }>;
  get(key: string): Promise<Buffer | null>;
  delete(key: string): Promise<void>;
  getSignedUrl(key: string): Promise<string>;
}

export class LocalStorageAdapter implements StorageAdapter {
  private baseDir: string;
  private publicPrefix: string;

  constructor(baseDir: string, publicPrefix: string) {
    this.baseDir = baseDir;
    this.publicPrefix = publicPrefix;
  }

  async put(key: string, data: Buffer): Promise<{ url: string }> {
    const filePath = join(this.baseDir, key);
    await mkdir(dirname(filePath), { recursive: true });
    await writeFile(filePath, data);
    return { url: `${this.publicPrefix}/${key}` };
  }

  async get(key: string): Promise<Buffer | null> {
    const filePath = join(this.baseDir, key);
    try {
      await stat(filePath);
      return readFile(filePath);
    } catch {
      return null;
    }
  }

  async delete(key: string): Promise<void> {
    const filePath = join(this.baseDir, key);
    try {
      await unlink(filePath);
    } catch {
      // Ignore if file doesn't exist
    }
  }

  async getSignedUrl(key: string): Promise<string> {
    return `${this.publicPrefix}/${key}`;
  }
}

export const artifactStorage = new LocalStorageAdapter(
  join(process.cwd(), "public/uploads/artifacts"),
  "/uploads/artifacts",
);

export function computeSha256(data: Buffer): string {
  return createHash("sha256").update(data).digest("hex");
}
