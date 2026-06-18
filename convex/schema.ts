import { defineSchema, defineTable } from "convex/server";
import { authTables } from "@convex-dev/auth/server";
import { v } from "convex/values";

const applicationTables = {
  files: defineTable({
    userId: v.id("users"), // Required: authentication required
    storageId: v.id("_storage"),
    filename: v.string(),
    mimeType: v.string(),
    size: v.number(),
    description: v.optional(v.string()),
    uploadedAt: v.number(),
  })
    .index("by_userId_uploadedAt", ["userId", "uploadedAt"])
    .index("by_userId_storageId", ["userId", "storageId"]),

  chatThreads: defineTable({
    userId: v.id("users"), // Required: authentication required
    title: v.string(),
    systemPrompt: v.string(),
    model: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_userId", ["userId"])
    .index("by_userId_updatedAt", ["userId", "updatedAt"]),

  chatMessages: defineTable({
    threadId: v.id("chatThreads"),
    role: v.union(v.literal("user"), v.literal("assistant")),
    content: v.string(),
    createdAt: v.number(),
  })
    .index("by_threadId", ["threadId"])
    .index("by_threadId_createdAt", ["threadId", "createdAt"]),

  // New Genomic Intelligence Tables
  genomicProfiles: defineTable({
    userId: v.id("users"),
    name: v.string(),
    source: v.string(), // AncestryDNA, 23andMe, MyHeritage, FamilyTreeDNA, WGS, WES, VCF, CSV, TXT
    status: v.string(), // "parsing" | "ready" | "error"
    errorMessage: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_userId", ["userId"])
    .index("by_userId_createdAt", ["userId", "createdAt"]),

  geneticVariants: defineTable({
    profileId: v.id("genomicProfiles"),
    rsid: v.string(),
    genotype: v.string(),
    gene: v.string(),
    finding: v.string(),
    category: v.string(), // health | pharma | nutrition | fitness | longevity | cognitive | ancestry
    evidenceGrade: v.string(), // A | B | C | D | E
    confidence: v.number(), // 0 - 100
    practicalMeaning: v.string(),
    recommendations: v.array(v.string()),
    citations: v.array(
      v.object({
        title: v.string(),
        journal: v.string(),
        year: v.number(),
        url: v.optional(v.string()),
      })
    ),
    impact: v.string(), // high | moderate | low | protective | typical
    relativeRisk: v.optional(v.number()),
    populationRisk: v.optional(v.number()),
    geneticRisk: v.optional(v.number()),
    metabolizerStatus: v.optional(v.string()), // for pharmacogenomics (e.g., "Poor Metabolizer")
  })
    .index("by_profileId", ["profileId"])
    .index("by_profileId_category", ["profileId", "category"])
    .index("by_profileId_rsid", ["profileId", "rsid"]),

  prsCalculations: defineTable({
    profileId: v.id("genomicProfiles"),
    trait: v.string(), // e.g., "Cardiovascular Disease", "Type 2 Diabetes"
    score: v.number(),
    percentile: v.number(), // e.g. 84%
    relativeRisk: v.number(), // e.g. 1.8x
    confidenceInterval: v.string(), // e.g. "1.5x - 2.1x"
    evidenceGrade: v.string(), // A | B | C | D | E
  })
    .index("by_profileId", ["profileId"]),

  researchLogs: defineTable({
    userId: v.id("users"),
    title: v.string(),
    description: v.string(),
    rsid: v.string(),
    type: v.string(), // "new_discovery" | "contradictory_finding" | "variant_update"
    isRead: v.boolean(),
    createdAt: v.number(),
  })
    .index("by_userId", ["userId"])
    .index("by_userId_createdAt", ["userId", "createdAt"]),
};

export default defineSchema({
  ...authTables,
  ...applicationTables,
});
