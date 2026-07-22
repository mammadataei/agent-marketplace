"use client";

import { useForm } from "@tanstack/react-form";
import { CreditCard, FileText, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  type CreateAgentInput,
  createAgentSchema,
} from "@/server/lib/validation";
import { TagInput } from "./tag-input";

interface AgentFormProps {
  defaultValues?: Partial<CreateAgentInput>;
  onSubmit: (values: CreateAgentInput) => Promise<void>;
  submitLabel: string;
}

const LICENSE_OPTIONS = [
  "MIT",
  "Apache-2.0",
  "GPL-3.0",
  "BSD-3-Clause",
  "Proprietary",
  "Other",
];

function SectionHeader({
  icon: Icon,
  title,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
}) {
  return (
    <div className="flex items-center gap-2 pb-2 border-b border-border/60">
      <Icon className="size-4 text-muted-foreground" />
      <h3 className="text-sm font-medium text-foreground">{title}</h3>
    </div>
  );
}

export function AgentForm({
  defaultValues,
  onSubmit,
  submitLabel,
}: AgentFormProps) {
  const form = useForm({
    defaultValues: {
      name: "",
      displayName: "",
      description: "",
      tags: [],
      author: "",
      license: "",
      homepage: "",
      pricingModel: "purchase" as const,
      price: undefined as number | undefined,
      guideMd: "",
      ...defaultValues,
    },
    validators: {
      onChange: ({ value }) => {
        const result = createAgentSchema.safeParse(value);
        if (!result.success) {
          const fieldErrors: Record<string, string> = {};
          for (const [key, issues] of Object.entries(
            result.error.flatten().fieldErrors,
          )) {
            if (issues.length > 0) {
              fieldErrors[key] = issues[0];
            }
          }
          return { fields: fieldErrors };
        }
        return undefined;
      },
    },
    onSubmit: async ({ value }) => {
      await onSubmit(value);
    },
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        form.handleSubmit();
      }}
      className="space-y-8"
    >
      {/* Basic Information Section */}
      <section className="space-y-4">
        <SectionHeader icon={Settings} title="Basic Information" />

        <form.Field name="name">
          {(field) => (
            <div className="space-y-1.5">
              <Label htmlFor="name" className="text-sm">
                Agent Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="name"
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
                placeholder="my-agent"
              />
              {field.state.meta.errors && (
                <p className="text-xs text-destructive">
                  {field.state.meta.errors.join(", ")}
                </p>
              )}
            </div>
          )}
        </form.Field>

        <form.Field name="displayName">
          {(field) => (
            <div className="space-y-1.5">
              <Label htmlFor="displayName" className="text-sm">
                Display Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="displayName"
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
                placeholder="My Agent"
              />
              {field.state.meta.errors && (
                <p className="text-xs text-destructive">
                  {field.state.meta.errors.join(", ")}
                </p>
              )}
            </div>
          )}
        </form.Field>

        <form.Field name="description">
          {(field) => (
            <div className="space-y-1.5">
              <Label htmlFor="description" className="text-sm">
                Description
              </Label>
              <Textarea
                id="description"
                value={field.state.value ?? ""}
                onChange={(e) => field.handleChange(e.target.value)}
                placeholder="What does your agent do?"
                rows={3}
              />
            </div>
          )}
        </form.Field>

        <form.Field name="tags">
          {(field) => (
            <div className="space-y-1.5">
              <Label className="text-sm">Tags</Label>
              <TagInput
                value={field.state.value ?? []}
                onChange={(tags) => field.handleChange(tags)}
                placeholder="Add tags..."
              />
            </div>
          )}
        </form.Field>

        <form.Field name="author">
          {(field) => (
            <div className="space-y-1.5">
              <Label htmlFor="author" className="text-sm">
                Author <span className="text-destructive">*</span>
              </Label>
              <Input
                id="author"
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
                placeholder="your-name"
              />
              {field.state.meta.errors && (
                <p className="text-xs text-destructive">
                  {field.state.meta.errors.join(", ")}
                </p>
              )}
            </div>
          )}
        </form.Field>
      </section>

      {/* Distribution Section */}
      <section className="space-y-4">
        <SectionHeader icon={FileText} title="Distribution & Legal" />

        <div className="grid grid-cols-2 gap-4">
          <form.Field name="license">
            {(field) => (
              <div className="space-y-1.5">
                <Label className="text-sm">License</Label>
                <Select
                  value={field.state.value ?? ""}
                  onValueChange={(v) => field.handleChange(v ?? "")}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select license" />
                  </SelectTrigger>
                  <SelectContent>
                    {LICENSE_OPTIONS.map((lic) => (
                      <SelectItem key={lic} value={lic}>
                        {lic}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </form.Field>

          <form.Field name="homepage">
            {(field) => (
              <div className="space-y-1.5">
                <Label htmlFor="homepage" className="text-sm">
                  Homepage URL
                </Label>
                <Input
                  id="homepage"
                  type="url"
                  value={field.state.value ?? ""}
                  onChange={(e) => field.handleChange(e.target.value)}
                  placeholder="https://github.com/..."
                />
              </div>
            )}
          </form.Field>
        </div>

        <form.Field name="guideMd">
          {(field) => (
            <div className="space-y-1.5">
              <Label htmlFor="guideMd" className="text-sm">
                User Guide (Markdown)
              </Label>
              <Textarea
                id="guideMd"
                value={field.state.value ?? ""}
                onChange={(e) => field.handleChange(e.target.value)}
                placeholder="# How to use your agent..."
                rows={6}
              />
            </div>
          )}
        </form.Field>
      </section>

      {/* Pricing Section */}
      <section className="space-y-4">
        <SectionHeader icon={CreditCard} title="Pricing" />

        <div className="grid grid-cols-2 gap-4">
          <form.Field name="pricingModel">
            {(field) => (
              <div className="space-y-1.5">
                <Label className="text-sm">
                  Pricing Model <span className="text-destructive">*</span>
                </Label>
                <Select
                  value={field.state.value}
                  onValueChange={(v) =>
                    field.handleChange(v as "purchase" | "api")
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="purchase">One-time Purchase</SelectItem>
                    <SelectItem value="api">API (Pay-per-use)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </form.Field>

          <form.Field name="price">
            {(field) => (
              <div className="space-y-1.5">
                <Label htmlFor="price" className="text-sm">
                  Price (cents)
                </Label>
                <Input
                  id="price"
                  type="number"
                  value={field.state.value ?? ""}
                  onChange={(e) =>
                    field.handleChange(
                      e.target.value
                        ? Number.parseInt(e.target.value, 10)
                        : undefined,
                    )
                  }
                  placeholder="0"
                />
              </div>
            )}
          </form.Field>
        </div>
      </section>

      {/* Submit */}
      <form.Subscribe selector={(s) => [s.canSubmit, s.isSubmitting]}>
        {([canSubmit, isSubmitting]) => (
          <div className="pt-2">
            <Button
              type="submit"
              disabled={!canSubmit || isSubmitting}
              size="sm"
            >
              {isSubmitting ? "Saving..." : submitLabel}
            </Button>
          </div>
        )}
      </form.Subscribe>
    </form>
  );
}
