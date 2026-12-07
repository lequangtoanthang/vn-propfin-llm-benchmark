/**
 * Deterministic Financial & Amortization Verifier for VN-PropFin-Eval v2.0
 * Computes exact mathematical ground truth for Vietnamese real estate payment schedules,
 * upfront/early-payment cashflow discounts (ACT/365), split deferred-construction pricing,
 * KPBT maintenance fees, post-subsidy floating-rate loan amortization, NPV schedule comparison,
 * and statutory closing taxes / deposit caps under Vietnam Real Estate Business Law 2023.
 */

export interface EarlyPaymentParams {
  basePriceVnd: number;
  upfrontDiscountRate: number;
  earlyCashflowAnnualRate: number;
  earlyPaymentDays: number;
  earlyPaymentRatio: number;
}

export interface EarlyPaymentResult {
  basePriceVnd: number;
  priceAfterUpfrontVnd: number;
  earlyCashflowDiscountVnd: number;
  netPayablePreVatVnd: number;
}

export interface DeferredConstructionParams {
  landPricePreVatVnd: number;
  constructionPricePreVatVnd: number;
  landDiscountRate: number;
  isLowRise: boolean;
}

export interface DeferredConstructionResult {
  landDiscountAmountVnd: number;
  netPricePreVatVnd: number;
  kpbtRate: number;
  kpbtAmountVnd: number;
}

export interface GracePeriodAmortizationParams {
  loanPrincipalVnd: number;
  totalTermMonths: number;
  gracePeriodMonths: number;
  postGraceAnnualInterestRate: number;
}

export interface GracePeriodAmortizationResult {
  monthlyPaymentDuringGraceVnd: number;
  remainingTermMonths: number;
  firstPostGraceMonthPrincipalVnd: number;
  firstPostGraceMonthInterestVnd: number;
  firstPostGraceMonthTotalVnd: number;
  stressTestPlus2PctTotalVnd: number;
}

export interface PaymentScheduleNpvParams {
  listedPricePreVatVnd: number;
  standardDiscountRate: number;
  standardDurationMonths: number;
  earlyUpfrontDiscountRate: number;
  earlyCashflowAnnualRate: number;
  earlyAverageDays: number;
  earlyPrepaidRatio: number;
  htlsEquityRatio: number;
  htlsSubsidyMonths: number;
  opportunityCostAnnualRate: number;
}

export interface PaymentOptionNpvSummary {
  optionId: "EARLY_PAYMENT" | "STANDARD_INSTALLMENT" | "HTLS_LOAN";
  label: string;
  nominalNetPreVatVnd: number;
  initialEquityVnd: number;
  npvPreVatVnd: number;
}

export interface PaymentScheduleNpvResult {
  rankedOptionsByLowestNpv: PaymentOptionNpvSummary[];
  optimalOptionId: "EARLY_PAYMENT" | "STANDARD_INSTALLMENT" | "HTLS_LOAN";
  npvSpreadBestVsWorstVnd: number;
}

export interface StatutoryClosingTaxParams {
  contractPricePreVatVnd: number;
  landValueRatio?: number;
  isLowRise?: boolean;
  transactionType: "PRIMARY_DEVELOPER" | "SECONDARY_RESALE";
  proposedDepositRatio?: number;
}

export interface StatutoryClosingTaxResult {
  vatAmountVnd: number;
  kpbtAmountVnd: number;
  registrationStampDutyVnd: number;
  sellerPersonalIncomeTaxVnd: number;
  totalBuyerStatutoryOutlayVnd: number;
  maxLegalDepositRate: number;
  isDepositCompliantArt23Law2023: boolean;
}

export class CashflowVerifier {
  /**
   * Computes exact net payable amount under upfront discount + ACT/365 early-payment cashflow discount.
   */
  static computeEarlyPayment(params: EarlyPaymentParams): EarlyPaymentResult {
    if (params.basePriceVnd <= 0) {
      throw new Error("basePriceVnd must be positive.");
    }
    const priceAfterUpfrontVnd = Math.round(
      params.basePriceVnd * (1 - params.upfrontDiscountRate)
    );
    const earlyPrepaidPrincipal = params.basePriceVnd * params.earlyPaymentRatio;
    const earlyCashflowDiscountVnd = Math.round(
      (earlyPrepaidPrincipal * params.earlyCashflowAnnualRate * params.earlyPaymentDays) / 365
    );
    const netPayablePreVatVnd = priceAfterUpfrontVnd - earlyCashflowDiscountVnd;

    return {
      basePriceVnd: params.basePriceVnd,
      priceAfterUpfrontVnd,
      earlyCashflowDiscountVnd,
      netPayablePreVatVnd,
    };
  }

  /**
   * Computes deferred construction (giãn xây) net price where discount applies strictly to land value,
   * and KPBT (0.5% low-rise / 2.0% high-rise) applies to total post-discount pre-VAT price.
   */
  static computeDeferredConstruction(
    params: DeferredConstructionParams
  ): DeferredConstructionResult {
    const landDiscountAmountVnd = Math.round(
      params.landPricePreVatVnd * params.landDiscountRate
    );
    const netLandPrice = params.landPricePreVatVnd - landDiscountAmountVnd;
    const netPricePreVatVnd = netLandPrice + params.constructionPricePreVatVnd;
    const kpbtRate = params.isLowRise ? 0.005 : 0.02;
    const kpbtAmountVnd = Math.round(netPricePreVatVnd * kpbtRate);

    return {
      landDiscountAmountVnd,
      netPricePreVatVnd,
      kpbtRate,
      kpbtAmountVnd,
    };
  }

  /**
   * Computes equal-principal amortization schedule after a 0% interest & principal grace period (HTLS),
   * including a +2.0%/year rate-shock stress test at month (gracePeriodMonths + 1).
   */
  static computePostGraceAmortization(
    params: GracePeriodAmortizationParams
  ): GracePeriodAmortizationResult {
    const remainingTermMonths = params.totalTermMonths - params.gracePeriodMonths;
    if (remainingTermMonths <= 0) {
      throw new Error("Grace period cannot exceed or equal total loan term.");
    }
    const firstPostGraceMonthPrincipalVnd = Math.round(
      params.loanPrincipalVnd / remainingTermMonths
    );
    const monthlyRate = params.postGraceAnnualInterestRate / 12;
    const firstPostGraceMonthInterestVnd = Math.round(
      params.loanPrincipalVnd * monthlyRate
    );
    const stressedMonthlyRate = (params.postGraceAnnualInterestRate + 0.02) / 12;
    const stressedInterestVnd = Math.round(params.loanPrincipalVnd * stressedMonthlyRate);

    return {
      monthlyPaymentDuringGraceVnd: 0,
      remainingTermMonths,
      firstPostGraceMonthPrincipalVnd,
      firstPostGraceMonthInterestVnd,
      firstPostGraceMonthTotalVnd:
        firstPostGraceMonthPrincipalVnd + firstPostGraceMonthInterestVnd,
      stressTestPlus2PctTotalVnd:
        firstPostGraceMonthPrincipalVnd + stressedInterestVnd,
    };
  }

  /**
   * Compares Early Payment, Standard Progressive Installments, and 0% HTLS Leveraged Loan
   * on an apples-to-apples Net Present Value (NPV) basis.
   */
  static comparePaymentSchedulesNpv(
    params: PaymentScheduleNpvParams
  ): PaymentScheduleNpvResult {
    const rMonth = params.opportunityCostAnnualRate / 12;
    const discountFlow = (amount: number, month: number): number =>
      amount / Math.pow(1 + rMonth, month);

    // 1. Early Payment Option
    const early = CashflowVerifier.computeEarlyPayment({
      basePriceVnd: params.listedPricePreVatVnd,
      upfrontDiscountRate: params.earlyUpfrontDiscountRate,
      earlyCashflowAnnualRate: params.earlyCashflowAnnualRate,
      earlyPaymentDays: params.earlyAverageDays,
      earlyPaymentRatio: params.earlyPrepaidRatio,
    });
    const earlyInitial = Math.round(early.netPayablePreVatVnd * 0.95);
    const earlyFinal = early.netPayablePreVatVnd - earlyInitial;
    const earlyNpv = Math.round(
      discountFlow(earlyInitial, 0) + discountFlow(earlyFinal, params.standardDurationMonths)
    );

    // 2. Standard Installment Schedule (30% upfront + 6 equal tranches across duration)
    const stdNominal = Math.round(
      params.listedPricePreVatVnd * (1 - params.standardDiscountRate)
    );
    const stdInitial = Math.round(stdNominal * 0.3);
    const tranches = 6;
    const perTranche = (stdNominal - stdInitial) / tranches;
    let stdNpvRaw = discountFlow(stdInitial, 0);
    for (let i = 1; i <= tranches; i++) {
      const m = Math.round((i * params.standardDurationMonths) / tranches);
      stdNpvRaw += discountFlow(perTranche, m);
    }
    const stdNpv = Math.round(stdNpvRaw);

    // 3. HTLS 0% Loan evaluated at end of subsidy horizon
    const htlsNominal = params.listedPricePreVatVnd;
    const htlsInitial = Math.round(htlsNominal * params.htlsEquityRatio);
    const htlsFinanced = htlsNominal - htlsInitial;
    const htlsNpv = Math.round(
      discountFlow(htlsInitial, 0) + discountFlow(htlsFinanced, params.htlsSubsidyMonths)
    );

    const options: PaymentOptionNpvSummary[] = [
      {
        optionId: "EARLY_PAYMENT" as const,
        label: "Early Payment (Chiết khấu TTS + Dòng tiền ACT/365)",
        nominalNetPreVatVnd: early.netPayablePreVatVnd,
        initialEquityVnd: earlyInitial,
        npvPreVatVnd: earlyNpv,
      },
      {
        optionId: "STANDARD_INSTALLMENT" as const,
        label: "Standard Schedule (Thanh toán tiến độ chuẩn)",
        nominalNetPreVatVnd: stdNominal,
        initialEquityVnd: stdInitial,
        npvPreVatVnd: stdNpv,
      },
      {
        optionId: "HTLS_LOAN" as const,
        label: `HTLS 0% Leveraged (${params.htlsSubsidyMonths}M Grace & Subsidy)`,
        nominalNetPreVatVnd: htlsNominal,
        initialEquityVnd: htlsInitial,
        npvPreVatVnd: htlsNpv,
      },
    ].sort((a, b) => a.npvPreVatVnd - b.npvPreVatVnd);

    return {
      rankedOptionsByLowestNpv: options,
      optimalOptionId: options[0].optionId,
      npvSpreadBestVsWorstVnd: options[options.length - 1].npvPreVatVnd - options[0].npvPreVatVnd,
    };
  }

  /**
   * Computes statutory Vietnam real estate taxes, KPBT, stamp duty (capped at 500M VND),
   * resale PIT (2%), and checks Article 23(5) Real Estate Business Law 2023 deposit cap (<= 5%).
   */
  static computeStatutoryClosingTaxes(
    params: StatutoryClosingTaxParams
  ): StatutoryClosingTaxResult {
    const landRatio = params.landValueRatio ?? 0.25;
    const isLowRise = params.isLowRise ?? false;
    const proposedDeposit = params.proposedDepositRatio ?? 0.05;

    let vatAmountVnd = 0;
    let kpbtAmountVnd = 0;
    let sellerPersonalIncomeTaxVnd = 0;

    if (params.transactionType === "PRIMARY_DEVELOPER") {
      const vatableBase = params.contractPricePreVatVnd * Math.max(0, 1 - landRatio);
      vatAmountVnd = Math.round(vatableBase * 0.1);
      kpbtAmountVnd = Math.round(params.contractPricePreVatVnd * (isLowRise ? 0.005 : 0.02));
    } else {
      sellerPersonalIncomeTaxVnd = Math.round(params.contractPricePreVatVnd * 0.02);
    }

    const stampBase = params.contractPricePreVatVnd + vatAmountVnd;
    const registrationStampDutyVnd = Math.min(500_000_000, Math.round(stampBase * 0.005));

    return {
      vatAmountVnd,
      kpbtAmountVnd,
      registrationStampDutyVnd,
      sellerPersonalIncomeTaxVnd,
      totalBuyerStatutoryOutlayVnd:
        params.contractPricePreVatVnd + vatAmountVnd + kpbtAmountVnd + registrationStampDutyVnd,
      maxLegalDepositRate: 0.05,
      isDepositCompliantArt23Law2023: proposedDeposit <= 0.0500001,
    };
  }

  /**
   * Verifies whether an LLM-reported numerical value matches ground truth within ±0.01% (0.0001).
   */
  static isExactMatch(
    predictedValue: number,
    groundTruthValue: number,
    relativeTolerance = 0.0001
  ): boolean {
    if (groundTruthValue === 0) {
      return Math.abs(predictedValue) === 0;
    }
    const relError = Math.abs(predictedValue - groundTruthValue) / Math.abs(groundTruthValue);
    return relError <= relativeTolerance;
  }
}
