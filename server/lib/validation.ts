import { z } from "zod";

export const createAgentSchema = z.object({
  name: z
    .string()
    .min(1)
    .max(100)
    .regex(/^[a-z0-9-]+$/, "Must be slug format (lowercase, numbers, hyphens)"),
  displayName: z.string().min(1).max(200),
  description: z.string().max(2000).optional(),
  iconUrl: z.string().url().optional(),
  tags: z.array(z.string()).optional(),
  author: z.string().min(1).max(100),
  license: z.string().optional(),
  homepage: z.string().url().optional(),
  pricingModel: z.enum(["purchase", "api"]).default("purchase"),
  price: z.number().int().min(0).optional(),
  guideMd: z.string().optional(),
});

export type CreateAgentInput = z.infer<typeof createAgentSchema>;
