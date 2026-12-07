#!/usr/bin/env node
/**
 * Model Context Protocol (MCP) JSON-RPC 2.0 Stdio Server for VN-PropFin-Eval v2.0
 * Exposes deterministic financial verification (CashflowVerifier), statutory tax & deposit checks,
 * and community bank mortgage rate presets for Claude Desktop, Claude Code, Cursor & Antigravity.
 */

import {
  CashflowVerifier,
  EarlyPaymentParams,
  DeferredConstructionParams,
  GracePeriodAmortizationParams,
  PaymentScheduleNpvParams,
  StatutoryClosingTaxParams,
} from "./cashflow_verifier.js";
import { loadAndValidateRepository } from "./registry_validator.js";

export interface McpToolDefinition {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

export const VN_PROPFIN_MCP_TOOLS: McpToolDefinition[] = [
  {
    name: "verify_early_payment_cashflow",
    description:
      "Deterministically computes upfront discount and ACT/365 early-payment cashflow discount in VND to prevent LLM arithmetic drift.",
    inputSchema: {
      type: "object",
      required: [
        "basePriceVnd",
        "upfrontDiscountRate",
        "earlyCashflowAnnualRate",
        "earlyPaymentDays",
        "earlyPaymentRatio",
      ],
      properties: {
        basePriceVnd: { type: "number", description: "Base property price before VAT & KPBT in VND" },
        upfrontDiscountRate: { type: "number", description: "Upfront early-payment discount rate (e.g., 0.095 for 9.5%)" },
        earlyCashflowAnnualRate: { type: "number", description: "Annualized cashflow discount rate (e.g., 0.11 for 11%/year)" },
        earlyPaymentDays: { type: "integer", description: "Weighted average early payment days (ACT/365)" },
        earlyPaymentRatio: { type: "number", description: "Prepaid principal ratio (e.g., 0.70)" },
      },
    },
  },
  {
    name: "verify_deferred_construction_kpbt",
    description:
      "Computes split land vs. construction discount and statutory KPBT maintenance fee (0.5% low-rise / 2.0% high-rise).",
    inputSchema: {
      type: "object",
      required: ["landPricePreVatVnd", "constructionPricePreVatVnd", "landDiscountRate", "isLowRise"],
      properties: {
        landPricePreVatVnd: { type: "number" },
        constructionPricePreVatVnd: { type: "number" },
        landDiscountRate: { type: "number" },
        isLowRise: { type: "boolean" },
      },
    },
  },
  {
    name: "verify_post_grace_amortization",
    description:
      "Computes equal-principal monthly payment immediately following a 0% interest subsidy and principal grace period (HTLS), plus a +2% interest rate shock stress test.",
    inputSchema: {
      type: "object",
      required: ["loanPrincipalVnd", "totalTermMonths", "gracePeriodMonths", "postGraceAnnualInterestRate"],
      properties: {
        loanPrincipalVnd: { type: "number" },
        totalTermMonths: { type: "integer" },
        gracePeriodMonths: { type: "integer" },
        postGraceAnnualInterestRate: { type: "number" },
      },
    },
  },
  {
    name: "compare_payment_schedules_npv",
    description:
      "Compares Early Payment (ACT/365), Standard Installment Schedule, and 0% HTLS Leveraged Loan on an exact Net Present Value (NPV) basis.",
    inputSchema: {
      type: "object",
      required: [
        "listedPricePreVatVnd",
        "standardDiscountRate",
        "standardDurationMonths",
        "earlyUpfrontDiscountRate",
        "earlyCashflowAnnualRate",
        "earlyAverageDays",
        "earlyPrepaidRatio",
        "htlsEquityRatio",
        "htlsSubsidyMonths",
        "opportunityCostAnnualRate",
      ],
      properties: {
        listedPricePreVatVnd: { type: "number" },
        standardDiscountRate: { type: "number" },
        standardDurationMonths: { type: "integer" },
        earlyUpfrontDiscountRate: { type: "number" },
        earlyCashflowAnnualRate: { type: "number" },
        earlyAverageDays: { type: "integer" },
        earlyPrepaidRatio: { type: "number" },
        htlsEquityRatio: { type: "number" },
        htlsSubsidyMonths: { type: "integer" },
        opportunityCostAnnualRate: { type: "number" },
      },
    },
  },
  {
    name: "compute_vn_closing_taxes_and_deposit_cap",
    description:
      "Computes statutory Vietnam VAT (excluding deductible land share), KPBT (0.5% / 2.0%), Registration Stamp Duty (0.5% capped at 500M VND), Resale PIT (2%), and checks Article 23(5) Real Estate Business Law 2023 deposit cap (<= 5%).",
    inputSchema: {
      type: "object",
      required: ["contractPricePreVatVnd", "transactionType"],
      properties: {
        contractPricePreVatVnd: { type: "number" },
        landValueRatio: { type: "number", description: "Deductible land value ratio (default 0.25)" },
        isLowRise: { type: "boolean", description: "True for low-rise villa/townhouse (0.5% KPBT), false for high-rise (2.0% KPBT)" },
        transactionType: { type: "string", enum: ["PRIMARY_DEVELOPER", "SECONDARY_RESALE"] },
        proposedDepositRatio: { type: "number", description: "Optional deposit ratio to check <= 5% statutory limit" },
      },
    },
  },
  {
    name: "lookup_bank_mortgage_presets",
    description:
      "Lists community-maintained bank mortgage lending rates, LTV caps, grace periods, and prepayment fees from registry/banks/*.json.",
    inputSchema: {
      type: "object",
      properties: {
        countryCode: { type: "string", description: "Optional 2-letter ISO country code (e.g. VN, SG)" },
      },
    },
  },
];

export function executeMcpToolCall(name: string, args: unknown): unknown {
  switch (name) {
    case "verify_early_payment_cashflow":
      return CashflowVerifier.computeEarlyPayment(args as EarlyPaymentParams);
    case "verify_deferred_construction_kpbt":
      return CashflowVerifier.computeDeferredConstruction(args as DeferredConstructionParams);
    case "verify_post_grace_amortization":
      return CashflowVerifier.computePostGraceAmortization(args as GracePeriodAmortizationParams);
    case "compare_payment_schedules_npv":
      return CashflowVerifier.comparePaymentSchedulesNpv(args as PaymentScheduleNpvParams);
    case "compute_vn_closing_taxes_and_deposit_cap":
      return CashflowVerifier.computeStatutoryClosingTaxes(args as StatutoryClosingTaxParams);
    case "lookup_bank_mortgage_presets": {
      const repo = loadAndValidateRepository();
      const filterCode = (args as { countryCode?: string } | undefined)?.countryCode?.toUpperCase();
      const filtered = filterCode
        ? repo.banks.filter((b) => b.country_code === filterCode)
        : repo.banks;
      return { count: filtered.length, banks: filtered };
    }
    default:
      throw new Error(`Unknown MCP tool: ${name}`);
  }
}

export interface JsonRpcRequest {
  jsonrpc?: string;
  id?: string | number | null;
  method: string;
  params?: Record<string, unknown>;
}

export function handleMcpJsonRpc(req: JsonRpcRequest): Record<string, unknown> | null {
  if (req.method === "notifications/initialized" || req.id === undefined) {
    return null;
  }

  try {
    if (req.method === "initialize") {
      return {
        jsonrpc: "2.0",
        id: req.id,
        result: {
          protocolVersion:
            (req.params?.protocolVersion as string | undefined) || "2024-11-05",
          capabilities: { tools: {} },
          serverInfo: {
            name: "vn-propfin-mcp",
            version: "2.0.0",
          },
        },
      };
    }

    if (req.method === "ping") {
      return { jsonrpc: "2.0", id: req.id, result: {} };
    }

    if (req.method === "tools/list") {
      return {
        jsonrpc: "2.0",
        id: req.id,
        result: { tools: VN_PROPFIN_MCP_TOOLS },
      };
    }

    if (req.method === "tools/call") {
      const toolName = String(req.params?.name || "");
      const toolArgs = req.params?.arguments ?? {};
      const result = executeMcpToolCall(toolName, toolArgs);
      return {
        jsonrpc: "2.0",
        id: req.id,
        result: {
          content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        },
      };
    }

    return {
      jsonrpc: "2.0",
      id: req.id,
      error: { code: -32601, message: `Method not found: ${req.method}` },
    };
  } catch (err) {
    return {
      jsonrpc: "2.0",
      id: req.id,
      error: { code: -32602, message: (err as Error).message },
    };
  }
}

const isDirectMcp =
  process.argv[1] &&
  (process.argv[1].endsWith("mcp_server.js") || process.argv[1].endsWith("mcp_server.ts"));

if (isDirectMcp) {
  let buffer = "";
  process.stdin.setEncoding("utf8");
  process.stdin.on("data", (chunk: string) => {
    buffer += chunk;
    let idx: number;
    while ((idx = buffer.indexOf("\n")) !== -1) {
      const line = buffer.slice(0, idx).trim();
      buffer = buffer.slice(idx + 1);
      if (!line || line.startsWith("Content-Length:")) continue;
      try {
        const parsed = JSON.parse(line) as JsonRpcRequest;
        const response = handleMcpJsonRpc(parsed);
        if (response) {
          process.stdout.write(JSON.stringify(response) + "\n");
        }
      } catch {
        // Ignore framing headers
      }
    }
  });
}
