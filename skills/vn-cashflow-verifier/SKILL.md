---
name: vn-cashflow-verifier
description: Deterministic real-estate cashflow verification playbook for upfront discounts, ACT/365 early-payment interest discounts, deferred construction split land/structure pricing, and NPV schedule selection.
category: financial-reasoning
contributor_github: lequangtoanthang
---

# VN Cashflow Verifier Skill

Use this skill whenever an AI agent computes or audits real-estate payment schedules, early-payment discounts, or developer sales policy (*CSBH*) comparisons.

## Mandatory Guardrails
1. **Never estimate multi-step discounts in free-form prose.** Always invoke `verify_early_payment_cashflow`, `verify_deferred_construction_kpbt`, or `compare_payment_schedules_npv` via the `vn-propfin-mcp` server (or run `CashflowVerifier` programmatically).
2. **Enforce Mutually Exclusive Incentive Rules:** Never combine 0% interest-rate support (*HTLS*) with early-payment lump-sum discounts unless explicitly authorized in the same policy clause.
3. **Separate Land vs. Structure Base on Deferred Construction (*Giãn xây*):** Commercial discounts marked "on Land Price only" must never be applied to the construction tranche.
4. **Compute Maintenance Sinking Fund (*KPBT*) on Post-Discount Pre-VAT Base:**
   - High-rise apartment / podium shophouse: `2.0%`
   - Low-rise townhouse / villa / mansion: `0.5%`
5. **ACT/365 Day-Count Convention:** Early-payment cashflow bonuses use exact `Principal × AnnualRate × Days / 365`, rounded to the nearest integer VND.
