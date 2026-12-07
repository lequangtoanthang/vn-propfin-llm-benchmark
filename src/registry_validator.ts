import * as fs from "fs";
import * as path from "path";
import { z } from "zod";
import type { BenchmarkInstance } from "./evaluator.js";

export const VALID_BENCHMARK_CATEGORIES = [
  "multi_tier_amortization_and_citation",
  "deferred_construction_cashflow",
  "maintenance_fee_calculation",
  "floating_rate_amortization",
  "compounding_discount_cascade",
  "statutory_citation_grounding",
  "temporal_policy_disambiguation",
] as const;

export const BenchmarkCaseSchema = z.object({
  test_id: z.string().regex(/^VN-(FIN|LAW)-[0-9]{4}-[0-9]{3}$/, {
    message: "test_id must follow VN-FIN-YYYY-NNN or VN-LAW-YYYY-NNN",
  }),
  category: z.enum(VALID_BENCHMARK_CATEGORIES),
  source_document_id: z.string().min(3),
  context_snippet: z.string().min(30),
  query: z.string().min(20),
  contributor_github: z.string().min(1).optional(),
  expected_ground_truth: z
    .object({
      required_citations: z.array(z.string().min(3)).min(1),
      forbidden_hallucinations: z.array(z.string()),
    })
    .passthrough(),
});

export const BankPresetSchema = z.object({
  id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: "Bank id must be lowercase kebab-case (e.g. vietcombank-vn)",
  }),
  bank_name: z.string().min(2),
  country_code: z.string().regex(/^[A-Z]{2}$/, {
    message: "country_code must be a 2-letter uppercase ISO code (e.g. VN, SG)",
  }),
  currency: z.string().min(3).max(4),
  max_ltv_rate: z.number().min(0.1).max(1.0),
  max_term_months: z.number().int().min(12).max(480),
  promo_fixed_rate_annual: z.number().min(0).max(0.3),
  promo_months: z.number().int().min(0).max(120),
  floating_rate_estimate_annual: z.number().min(0.01).max(0.35),
  max_grace_principal_months: z.number().int().min(0).max(120),
  early_repayment_fee_year1_rate: z.number().min(0).max(0.1),
  updated_at: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  source_url: z.string().url(),
  contributor_github: z.string().min(1),
});

export type BankPreset = z.infer<typeof BankPresetSchema>;

export interface AgentSkillEntry {
  name: string;
  description: string;
  category: string;
  contributor_github: string;
  body: string;
}

export interface ValidationReport {
  valid: boolean;
  cases: BenchmarkInstance[];
  banks: BankPreset[];
  skills: AgentSkillEntry[];
  uniqueContributors: string[];
  errors: string[];
}

export function parseSkillMarkdown(rawMarkdown: string): {
  frontmatter: Record<string, string> | null;
  body: string;
  error?: string;
} {
  const norm = rawMarkdown.replace(/\r\n/g, "\n");
  if (!norm.startsWith("---\n")) {
    return { frontmatter: null, body: norm, error: "Missing opening --- YAML frontmatter" };
  }
  const endIdx = norm.indexOf("\n---\n", 4);
  if (endIdx === -1) {
    return { frontmatter: null, body: norm, error: "Missing closing --- YAML frontmatter" };
  }
  const yamlBlock = norm.slice(4, endIdx);
  const body = norm.slice(endIdx + 5).trim();
  const fm: Record<string, string> = {};
  for (const line of yamlBlock.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const idx = trimmed.indexOf(":");
    if (idx === -1) continue;
    const key = trimmed.slice(0, idx).trim();
    let value = trimmed.slice(idx + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    fm[key] = value;
  }
  return { frontmatter: fm, body };
}

export function loadAndValidateRepository(rootDir = process.cwd()): ValidationReport {
  const errors: string[] = [];
  const cases: BenchmarkInstance[] = [];
  const banks: BankPreset[] = [];
  const skills: AgentSkillEntry[] = [];
  const contributors = new Set<string>();
  const seenCaseIds = new Set<string>();
  const seenBankIds = new Set<string>();

  // 1. Validate modular benchmark cases in data/cases/*.json
  const casesDir = path.join(rootDir, "data", "cases");
  if (fs.existsSync(casesDir)) {
    const files = fs
      .readdirSync(casesDir)
      .filter((f) => f.endsWith(".json"))
      .sort();
    for (const file of files) {
      const fullPath = path.join(casesDir, file);
      try {
        const raw = JSON.parse(fs.readFileSync(fullPath, "utf-8"));
        const parsed = BenchmarkCaseSchema.safeParse(raw);
        if (!parsed.success) {
          for (const issue of parsed.error.issues) {
            errors.push(`data/cases/${file} [${issue.path.join(".")}]: ${issue.message}`);
          }
          continue;
        }
        const expectedFile = `${parsed.data.test_id}.json`;
        if (file !== expectedFile) {
          errors.push(`data/cases/${file}: Filename must match test_id (${expectedFile})`);
        }
        if (seenCaseIds.has(parsed.data.test_id)) {
          errors.push(`data/cases/${file}: Duplicate test_id ${parsed.data.test_id}`);
        }
        seenCaseIds.add(parsed.data.test_id);
        if (parsed.data.contributor_github) {
          contributors.add(parsed.data.contributor_github.toLowerCase());
        }
        cases.push(parsed.data as unknown as BenchmarkInstance);
      } catch (err) {
        errors.push(`data/cases/${file}: Invalid JSON (${(err as Error).message})`);
      }
    }
  }

  // Fallback to monolithic sample dataset if data/cases is empty
  if (cases.length === 0) {
    const samplePath = path.join(rootDir, "data", "ground_truth_policies_sample.json");
    if (fs.existsSync(samplePath)) {
      try {
        const arr = JSON.parse(fs.readFileSync(samplePath, "utf-8"));
        if (!Array.isArray(arr)) {
          errors.push("data/ground_truth_policies_sample.json must be a JSON array");
        } else {
          arr.forEach((item, index) => {
            const parsed = BenchmarkCaseSchema.safeParse(item);
            if (!parsed.success) {
              errors.push(`ground_truth_policies_sample.json[${index}]: ${parsed.error.message}`);
            } else {
              cases.push(parsed.data as unknown as BenchmarkInstance);
            }
          });
        }
      } catch (err) {
        errors.push(`data/ground_truth_policies_sample.json: ${(err as Error).message}`);
      }
    }
  }

  // 2. Validate community bank presets in registry/banks/*.json
  const banksDir = path.join(rootDir, "registry", "banks");
  if (fs.existsSync(banksDir)) {
    const files = fs
      .readdirSync(banksDir)
      .filter((f) => f.endsWith(".json"))
      .sort();
    for (const file of files) {
      const fullPath = path.join(banksDir, file);
      const slug = path.basename(file, ".json");
      try {
        const raw = JSON.parse(fs.readFileSync(fullPath, "utf-8"));
        const parsed = BankPresetSchema.safeParse(raw);
        if (!parsed.success) {
          for (const issue of parsed.error.issues) {
            errors.push(`registry/banks/${file} [${issue.path.join(".")}]: ${issue.message}`);
          }
          continue;
        }
        if (parsed.data.id !== slug) {
          errors.push(`registry/banks/${file}: 'id' (${parsed.data.id}) must match filename '${slug}.json'`);
        }
        if (seenBankIds.has(parsed.data.id)) {
          errors.push(`registry/banks/${file}: Duplicate bank id ${parsed.data.id}`);
        }
        seenBankIds.add(parsed.data.id);
        contributors.add(parsed.data.contributor_github.toLowerCase());
        banks.push(parsed.data);
      } catch (err) {
        errors.push(`registry/banks/${file}: Invalid JSON (${(err as Error).message})`);
      }
    }
  }

  // 3. Validate Agent Skills in skills/*/SKILL.md
  const skillsDir = path.join(rootDir, "skills");
  if (fs.existsSync(skillsDir)) {
    const entries = fs
      .readdirSync(skillsDir, { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .sort((a, b) => a.name.localeCompare(b.name));
    for (const dir of entries) {
      const skillFile = path.join(skillsDir, dir.name, "SKILL.md");
      if (!fs.existsSync(skillFile)) {
        errors.push(`skills/${dir.name}: Missing SKILL.md`);
        continue;
      }
      const raw = fs.readFileSync(skillFile, "utf-8");
      const { frontmatter, body, error } = parseSkillMarkdown(raw);
      if (error || !frontmatter) {
        errors.push(`skills/${dir.name}/SKILL.md: ${error || "Invalid frontmatter"}`);
        continue;
      }
      for (const reqField of ["name", "description", "category", "contributor_github"]) {
        if (!frontmatter[reqField] || !frontmatter[reqField].trim()) {
          errors.push(`skills/${dir.name}/SKILL.md: Missing frontmatter field '${reqField}'`);
        }
      }
      if (frontmatter.name && frontmatter.name !== dir.name) {
        errors.push(
          `skills/${dir.name}/SKILL.md: frontmatter 'name' (${frontmatter.name}) must match directory '${dir.name}'`
        );
      }
      if (body.length < 120) {
        errors.push(`skills/${dir.name}/SKILL.md: Instruction body must be at least 120 characters`);
      }
      if (frontmatter.contributor_github) {
        contributors.add(frontmatter.contributor_github.toLowerCase());
      }
      skills.push({
        name: frontmatter.name || dir.name,
        description: frontmatter.description || "",
        category: frontmatter.category || "general",
        contributor_github: frontmatter.contributor_github || "lequangtoanthang",
        body,
      });
    }
  }

  return {
    valid: errors.length === 0,
    cases,
    banks,
    skills,
    uniqueContributors: [...contributors].sort(),
    errors,
  };
}
