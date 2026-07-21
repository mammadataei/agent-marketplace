import * as yaml from "js-yaml";

export function yamlToJson(yamlContent: string): unknown {
  return yaml.load(yamlContent);
}

export function jsonToYaml(obj: unknown): string {
  return yaml.dump(obj, { indent: 2, lineWidth: 120 });
}
