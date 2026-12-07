import { describe, it, expect } from "vitest";
import { CashflowVerifier } from "../src/cashflow_verifier.js";
import { CitationEval } from "../src/evaluator.js";
import { loadAndValidateRepository } from "../src/registry_validator.js";
import { handleMcpJsonRpc } from "../src/mcp_server.js";

describe("CashflowVerifier deterministic financial & statutory calculations", () => {
  it("computes VN-FIN-2026-001 upfront + ACT/365 early payment discount accurately", () => {
    const res = CashflowVerifier.computeEarlyPayment({
      basePriceVnd: 10_000_000_000,
      upfrontDiscountRate: 0.095,
      earlyCashflowAnnualRate: 0.11,
      earlyPaymentDays: 300,
      earlyPaymentRatio: 0.7,
    });
    expect(res.priceAfterUpfrontVnd).toBe(9_050_000_000);
    expect(res.earlyCashflowDiscountVnd).toBe(632_876_712);
    expect(res.netPayablePreVatVnd).toBe(8_417_123_288);
  });

  it("computes VN-FIN-2026-002 deferred construction land-only discount and 0.5% low-rise KPBT", () => {
    const res = CashflowVerifier.computeDeferredConstruction({
      landPricePreVatVnd: 15_000_000_000,
      constructionPricePreVatVnd: 5_000_000_000,
      landDiscountRate: 0.065,
      isLowRise: true,
    });
    expect(res.landDiscountAmountVnd).toBe(975_000_000);
    expect(res.netPricePreVatVnd).toBe(19_025_000_000);
    expect(res.kpbtAmountVnd).toBe(95_125_000);
  });

  it("computes VN-FIN-2026-004 24-month grace period, month-25 amortization, and +2% stress test", () => {
    const res = CashflowVerifier.computePostGraceAmortization({
      loanPrincipalVnd: 7_000_000_000,
      totalTermMonths: 240,
      gracePeriodMonths: 24,
      postGraceAnnualInterestRate: 0.12,
    });
    expect(res.monthlyPaymentDuringGraceVnd).toBe(0);
    expect(res.remainingTermMonths).toBe(216);
    expect(res.firstPostGraceMonthPrincipalVnd).toBe(32_407_407);
    expect(res.firstPostGraceMonthInterestVnd).toBe(70_000_000);
    expect(res.firstPostGraceMonthTotalVnd).toBe(102_407_407);
    expect(res.stressTestPlus2PctTotalVnd).toBeGreaterThan(res.firstPostGraceMonthTotalVnd);
  });

  it("compares 3 payment schedules on NPV basis deterministically", () => {
    const npv = CashflowVerifier.comparePaymentSchedulesNpv({
      listedPricePreVatVnd: 10_000_000_000,
      standardDiscountRate: 0.05,
      standardDurationMonths: 18,
      earlyUpfrontDiscountRate: 0.095,
      earlyCashflowAnnualRate: 0.11,
      earlyAverageDays: 300,
      earlyPrepaidRatio: 0.7,
      htlsEquityRatio: 0.3,
      htlsSubsidyMonths: 24,
      opportunityCostAnnualRate: 0.065,
    });
    expect(npv.rankedOptionsByLowestNpv).toHaveLength(3);
    expect(npv.optimalOptionId).toBe("EARLY_PAYMENT");
    expect(npv.npvSpreadBestVsWorstVnd).toBeGreaterThan(0);
  });

  it("enforces statutory 500M VND registration stamp duty cap and 5% deposit cap (Art. 23 Law 2023)", () => {
    const luxury = CashflowVerifier.computeStatutoryClosingTaxes({
      contractPricePreVatVnd: 150_000_000_000,
      landValueRatio: 0.4,
      isLowRise: true,
      transactionType: "PRIMARY_DEVELOPER",
      proposedDepositRatio: 0.1,
    });
    expect(luxury.registrationStampDutyVnd).toBe(500_000_000);
    expect(luxury.isDepositCompliantArt23Law2023).toBe(false);
  });
});

describe("Repository modular schema & community registry validation", () => {
  const repo = loadAndValidateRepository();

  it("passes Zod validation across all modular cases, bank presets, and SKILL.md files", () => {
    expect(repo.errors).toEqual([]);
    expect(repo.valid).toBe(true);
    expect(repo.cases.length).toBeGreaterThanOrEqual(12);
    expect(repo.banks.length).toBeGreaterThanOrEqual(6);
    expect(repo.skills.length).toBeGreaterThanOrEqual(4);
  });

  it("scores 100% across all corpus instances under deterministic oracle self-check", () => {
    const summary = CitationEval.evaluateDataset(repo.cases, [], "offline-deterministic-oracle");
    expect(summary.strictCitationPrecisionPct).toBe(100);
    expect(summary.zeroHallucinationRatePct).toBe(100);
    expect(summary.amortizationExactMatchPct).toBe(100);
  });

  it("detects multi-field numeric errors (e.g., month_25_total_payment_vnd) and forbidden hallucinations", () => {
    const case004 = repo.cases.find((c) => c.test_id === "VN-FIN-2026-004")!;
    const badScore = CitationEval.scoreInstance(case004, {
      test_id: case004.test_id,
      response_text: "Khách chia đều nợ gốc cho 240 tháng kể từ tháng thứ 25.",
      predicted_numbers: {
        month_25_total_payment_vnd: 99_166_667,
      },
    });
    expect(badScore.zeroHallucinationPassed).toBe(false);
    expect(badScore.amortizationExactMatch).toBe(false);
    expect(badScore.mismatchedNumericFields).toContain("month_25_total_payment_vnd");
  });
});

describe("MCP JSON-RPC 2.0 Server protocol compliance", () => {
  it("responds to initialize, tools/list, and tools/call accurately", () => {
    const initRes = handleMcpJsonRpc({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: { protocolVersion: "2024-11-05" },
    });
    expect(initRes).toBeTruthy();
    expect((initRes?.result as { serverInfo: { name: string } }).serverInfo.name).toBe(
      "vn-propfin-mcp"
    );

    const listRes = handleMcpJsonRpc({
      jsonrpc: "2.0",
      id: 2,
      method: "tools/list",
    });
    const tools = (listRes?.result as { tools: unknown[] }).tools;
    expect(tools.length).toBe(6);

    const callRes = handleMcpJsonRpc({
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: {
        name: "lookup_bank_mortgage_presets",
        arguments: { countryCode: "VN" },
      },
    });
    const text = (callRes?.result as { content: Array<{ text: string }> }).content[0].text;
    const parsed = JSON.parse(text);
    expect(parsed.count).toBeGreaterThanOrEqual(5);
  });
});
