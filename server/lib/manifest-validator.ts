import Ajv from "ajv";
import addFormats from "ajv-formats";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const manifestSchema = JSON.parse(
  readFileSync(
    join(process.cwd(), "public/schemas/agent-manifest/v1.json"),
    "utf-8",
  ),
);

const ajv = new Ajv({ allErrors: true });
addFormats(ajv);
const validate = ajv.compile(manifestSchema);

export interface ManifestValidationResult {
  valid: boolean;
  errors?: string[];
}

export function validateManifest(manifest: unknown): ManifestValidationResult {
  const valid = validate(manifest) as boolean;
  if (valid) {
    return { valid: true };
  }

  const errors = (validate.errors || []).map((err) => {
    const path = err.instancePath || "";
    return `${path}: ${err.message}`;
  });

  return { valid: false, errors };
}
