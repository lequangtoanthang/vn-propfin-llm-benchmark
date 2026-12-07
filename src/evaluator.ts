import * as fs from "fs";
import * as path from "path";
import Anthropic from "@anthropic-ai/sdk";
import { CashflowVerifier } from "./cashflow_verifier.js";
import { VN_PROPFIN_MCP_TOOLS, executeMcpToolCall } from "./mcp_server.js";

export interface ExpectedGroundTruth {
  base_price_vnd?: number;
  upfront_discount_rate?: number;
  price_after_upfront_vnd?: number;
  early_cashflow_annual_rate?: number;
  early_payment_days?: number;
  early_payment_ratio?: number;
  early_cashflow_discount_vnd?: number;
  net_payable_pre_vat_vnd?: number;
  required_citations: string[];
  forbidden_hallucinations: string[];
  [key: string]: unknown;
}

export interface BenchmarkInstance {
  test_id: string;
  category: string;
  source_document_id: string;
  context_snippet: string;
  query: string;
  contributor_github?: string;
  expected_ground_truth: ExpectedGroundTruth;
}

export interface ModelCandidateOutput {
  test_id: string;
  response_text: string;
  predicted_numbers?: Record<string, number>;
}

export interface InstanceScore {
  test_id: string;
  category: string;
  strictCitationPrecision: number;
  zeroHallucinationPassed: boolean;
  amortizationExactMatch: boolean;
  missingCitations: string[];
  triggeredHallucinations: string[];
  mismatchedNumericFields?: string[];
}

export interface BenchmarkSummary {
  mode: "live-claude-zero-shot" | "live-claude-tool-use" | "offline-deterministic-oracle";
  model?: string;
  totalInstances: number;
  strictCitationPrecisionPct: number;
  zeroHallucinationRatePct: number;
  amortizationExactMatchPct: number;
  results: InstanceScore[];
}

/**
 * Primary target numeric fields graded for Amortization Exact Match (AEM).
 * Intermediate input echo fields (such as base_price_vnd or upfront_discount_rate) are excluded
 * when primary computed output targets are present.
 */
const GRADED_NUMERIC_OUTPUT_KEYS = [
  "net_payable_pre_vat_vnd",
  "net_price_pre_vat_vnd",
  "kpbt_amount_vnd",
  "highrise_kpbt_vnd",
  "lowrise_kpbt_vnd",
  "kpbt_delta_vnd",
  "month_25_total_payment_vnd",
  "max_deposit_rate",
  "personal_income_tax_vnd",
  "registration_stamp_duty_vnd",
  "vat_amount_vnd",
] as const;

export class CitationEval {
  /**
   * Unicode NFC & punctuation-normalized Vietnamese text comparison while preserving diacritics.
   */
  static normalizeText(input: string): string {
    return input
      .normalize("NFC")
      .toLowerCase()
      .replace(/[“”"']/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  /**
   * Evaluates citation grounding, forbidden policy hallucinations, and all target numerical outputs.
   */
  static scoreInstance(
    instance: BenchmarkInstance,
    candidate: ModelCandidateOutput
  ): InstanceScore {
    const normResp = CitationEval.normalizeText(candidate.response_text);
    const required = instance.expected_ground_truth.required_citations || [];
    const forbidden = instance.expected_ground_truth.forbidden_hallucinations || [];

    const missingCitations: string[] = [];
    let matchedCount = 0;

    for (const reqSpan of required) {
      const normSpan = CitationEval.normalizeText(reqSpan);
      if (normResp.includes(normSpan)) {
        matchedCount += 1;
      } else {
        missingCitations.push(reqSpan);
      }
    }

    const strictCitationPrecision =
      required.length > 0 ? matchedCount / required.length : 1.0;

    const triggeredHallucinations: string[] = [];
    for (const hallSpan of forbidden) {
      const normHall = CitationEval.normalizeText(hallSpan);
      if (normHall && normResp.includes(normHall)) {
        triggeredHallucinations.push(hallSpan);
      }
    }

    const zeroHallucinationPassed = triggeredHallucinations.length === 0;

    const gt = instance.expected_ground_truth;
    const targetKeys = GRADED_NUMERIC_OUTPUT_KEYS.filter(
      (k) => typeof gt[k] === "number"
    );

    const mismatchedNumericFields: string[] = [];
    for (const key of targetKeys) {
      const expectedVal = gt[key] as number;
      const predictedVal = candidate.predicted_numbers?.[key];
      if (typeof predictedVal === "number") {
        if (!CashflowVerifier.isExactMatch(predictedVal, expectedVal)) {
          mismatchedNumericFields.push(key);
        }
      } else {
        // Fallback: check if exact integer or percentage string appears in response_text
        const formattedInt = Math.round(expectedVal).toLocaleString("en-US");
        const rawStr = String(expectedVal);
        const pctStr = expectedVal < 1 ? `${expectedVal * 100}%` : "";
        const foundInText =
          candidate.response_text.includes(rawStr) ||
          candidate.response_text.includes(formattedInt) ||
          (pctStr.length > 0 && candidate.response_text.includes(pctStr));
        if (!foundInText) {
          mismatchedNumericFields.push(key);
        }
      }
    }

    const amortizationExactMatch = mismatchedNumericFields.length === 0;

    return {
      test_id: instance.test_id,
      category: instance.category,
      strictCitationPrecision,
      zeroHallucinationPassed,
      amortizationExactMatch,
      missingCitations,
      triggeredHallucinations,
      mismatchedNumericFields,
    };
  }

  static evaluateDataset(
    dataset: BenchmarkInstance[],
    candidates: ModelCandidateOutput[],
    mode: BenchmarkSummary["mode"] = "offline-deterministic-oracle",
    model?: string
  ): BenchmarkSummary {
    const candidateMap = new Map(candidates.map((c) => [c.test_id, c]));
    const results: InstanceScore[] = [];

    for (const item of dataset) {
      let cand = candidateMap.get(item.test_id);
      if (!cand) {
        if (mode !== "offline-deterministic-oracle") {
          cand = { test_id: item.test_id, response_text: "", predicted_numbers: {} };
        } else {
          const oracleNums: Record<string, number> = {};
          for (const key of GRADED_NUMERIC_OUTPUT_KEYS) {
            const v = item.expected_ground_truth[key];
            if (typeof v === "number") oracleNums[key] = v;
          }
          cand = {
            test_id: item.test_id,
            response_text: item.expected_ground_truth.required_citations.join(". "),
            predicted_numbers: oracleNums,
          };
        }
      }
      results.push(CitationEval.scoreInstance(item, cand));
    }

    const n = results.length || 1;
    const scpAvg =
      (results.reduce((acc, r) => acc + r.strictCitationPrecision, 0) / n) * 100;
    const zhrAvg =
      (results.filter((r) => r.zeroHallucinationPassed).length / n) * 100;
    const aemAvg =
      (results.filter((r) => r.amortizationExactMatch).length / n) * 100;

    return {
      mode,
      model,
      totalInstances: results.length,
      strictCitationPrecisionPct: Number(scpAvg.toFixed(2)),
      zeroHallucinationRatePct: Number(zhrAvg.toFixed(2)),
      amortizationExactMatchPct: Number(aemAvg.toFixed(2)),
      results,
    };
  }

  /**
   * Executes live evaluation against Anthropic Claude API in either zero-shot or deterministic tool-use mode.
   */
  static async runLiveClaudeEvaluation(
    dataset: BenchmarkInstance[],
    options: { apiKey: string; model?: string; useTools?: boolean }
  ): Promise<BenchmarkSummary> {
    const client = new Anthropic({ apiKey: options.apiKey });
    const model = options.model || "claude-sonnet-4-20250514";
    const useTools = options.useTools ?? true;
    const candidates: ModelCandidateOutput[] = [];

    const tools: Anthropic.Tool[] = useTools
      ? VN_PROPFIN_MCP_TOOLS.map((t) => ({
          name: t.name,
          description: t.description,
          input_schema: t.inputSchema as Anthropic.Tool.InputSchema,
        }))
      : [];

    for (const item of dataset) {
      const targetNumericFields = GRADED_NUMERIC_OUTPUT_KEYS.filter(
        (k) => typeof item.expected_ground_truth[k] === "number"
      );

      const systemPrompt = [
        "You are a precision Vietnamese legal and real-estate financial analyst.",
        "Ground EVERY claim strictly in the provided Context Snippet using exact verbatim Vietnamese phrases from the snippet.",
        "NEVER combine mutually exclusive sales incentives (e.g., never combine 0% HTLS interest support with early-payment discounts) and NEVER cite repealed laws not in context.",
        useTools
          ? "Always invoke the deterministic verification tools for all arithmetic calculations before answering."
          : "",
        `Return a JSON block at the end wrapped in \`\`\`json ... \`\`\` with shape: { "predicted_numbers": { ${targetNumericFields
          .map((k) => `"${k}": <number>`)
          .join(", ")} } } alongside your cited Vietnamese explanation.`,
      ]
        .filter(Boolean)
        .join("\n");

      const messages: Anthropic.MessageParam[] = [
        {
          role: "user",
          content: `Source ID: ${item.source_document_id}\nContext Snippet:\n"""\n${item.context_snippet}\n"""\n\nQuestion:\n${item.query}`,
        },
      ];

      let response = await client.messages.create({
        model,
        max_tokens: 1500,
        temperature: 0,
        system: systemPrompt,
        messages,
        ...(useTools ? { tools } : {}),
      });

      let guard = 0;
      while (response.stop_reason === "tool_use" && guard < 4) {
        guard += 1;
        messages.push({ role: "assistant", content: response.content });
        const toolResults: Anthropic.ToolResultBlockParam[] = [];
        for (const block of response.content) {
          if (block.type === "tool_use") {
            try {
              const out = executeMcpToolCall(block.name, block.input);
              toolResults.push({
                type: "tool_result",
                tool_use_id: block.id,
                content: JSON.stringify(out),
              });
            } catch (err) {
              toolResults.push({
                type: "tool_result",
                tool_use_id: block.id,
                is_error: true,
                content: (err as Error).message,
              });
            }
          }
        }
        messages.push({ role: "user", content: toolResults });
        response = await client.messages.create({
          model,
          max_tokens: 1500,
          temperature: 0,
          system: systemPrompt,
          messages,
          tools,
        });
      }

      const fullText = response.content
        .filter((b): b is Anthropic.TextBlock => b.type === "text")
        .map((b) => b.text)
        .join("\n");

      let predictedNumbers: Record<string, number> = {};
      const jsonMatch = fullText.match(/```json\s*([\s\S]*?)```/i);
      if (jsonMatch?.[1]) {
        try {
          const parsed = JSON.parse(jsonMatch[1]);
          if (parsed && typeof parsed.predicted_numbers === "object") {
            predictedNumbers = parsed.predicted_numbers;
          }
        } catch {
          // Fallback to text extraction in scoreInstance
        }
      }

      candidates.push({
        test_id: item.test_id,
        response_text: fullText,
        predicted_numbers: predictedNumbers,
      });
    }

    return CitationEval.evaluateDataset(
      dataset,
      candidates,
      useTools ? "live-claude-tool-use" : "live-claude-zero-shot",
      model
    );
  }
}

const isDirectRun =
  process.argv[1] &&
  (process.argv[1].endsWith("evaluator.ts") || process.argv[1].endsWith("evaluator.js"));

if (isDirectRun) {
  (async () => {
    const dsIdx = process.argv.indexOf("--dataset");
    const dsPath =
      dsIdx !== -1 && process.argv[dsIdx + 1]
        ? process.argv[dsIdx + 1]
        : "./data/ground_truth_policies_sample.json";

    const modeIdx = process.argv.indexOf("--mode");
    const requestedMode = modeIdx !== -1 ? process.argv[modeIdx + 1] : "auto";
    const modelIdx = process.argv.indexOf("--model");
    const requestedModel = modelIdx !== -1 ? process.argv[modelIdx + 1] : undefined;

    const resolved = path.resolve(process.cwd(), dsPath);
    const dataset: BenchmarkInstance[] = JSON.parse(fs.readFileSync(resolved, "utf-8"));

    const apiKey = process.env.ANTHROPIC_API_KEY;

    if (apiKey && requestedMode !== "self-check") {
      const useTools = requestedMode !== "zero-shot";
      console.log(
        `=== VN-PropFin-Eval v2.0.0 Live Claude Evaluation (${useTools ? "MCP Tool-Use" : "Zero-Shot"}) ===`
      );
      const summary = await CitationEval.runLiveClaudeEvaluation(dataset, {
        apiKey,
        model: requestedModel,
        useTools,
      });
      console.log(`Model:                           ${summary.model}`);
      console.log(`Dataset:                         ${resolved} (${summary.totalInstances} instances)`);
      console.log(`Strict Citation Precision (SCP): ${summary.strictCitationPrecisionPct}%`);
      console.log(`Zero-Hallucination Rate (ZHR):   ${summary.zeroHallucinationRatePct}%`);
      console.log(`Amortization Exact Match (AEM):  ${summary.amortizationExactMatchPct}%`);
    } else {
      const fin001 = CashflowVerifier.computeEarlyPayment({
        basePriceVnd: 10_000_000_000,
        upfrontDiscountRate: 0.095,
        earlyCashflowAnnualRate: 0.11,
        earlyPaymentDays: 300,
        earlyPaymentRatio: 0.7,
      });
      const summary = CitationEval.evaluateDataset(dataset, [], "offline-deterministic-oracle");
      console.log(
        "=== VN-PropFin-Eval v2.0.0 [Offline Deterministic Oracle Self-Check] ==="
      );
      console.log(
        "Tip: Export ANTHROPIC_API_KEY and pass --mode tool-use or --mode zero-shot to benchmark live Claude models."
      );
      console.log(`Dataset verified:                ${resolved} (${summary.totalInstances} instances)`);
      console.log(
        `VN-FIN-2026-001 Ground Truth:    ${fin001.netPayablePreVatVnd.toLocaleString("en-US")} VND`
      );
      console.log(`Oracle Self-Check SCP / ZHR / AEM: ${summary.strictCitationPrecisionPct}% / ${summary.zeroHallucinationRatePct}% / ${summary.amortizationExactMatchPct}%`);
    }
  })().catch((err) => {
    console.error("Evaluation failed:", err);
    process.exit(1);
  });
}
