---
name: mortgage-htls-stress-tester
description: Evaluates borrower payment shock immediately after a 0% interest subsidy and principal grace period (HTLS) expires, testing floating rates and +2% rate stress scenarios.
category: risk-analysis
contributor_github: lequangtoanthang
---

# Mortgage & HTLS Post-Grace Stress Tester Skill

Use this skill when advising homebuyers or investors leveraging 18–36 month 0% interest-rate support (*HTLS*) and principal grace periods (*ân hạn nợ gốc*).

## Deterministic Amortization Workflow
1. **Remaining Term Compression Rule:**
   - When principal is graced for `G` months out of a total term `T` months, equal-principal amortization starting in Month `G + 1` divides the **entire original principal** by `(T - G)` remaining months—**never** by `T`.
   - Call `verify_post_grace_amortization` to obtain the exact Month `G + 1` principal + floating interest payment.
2. **Mandatory +2.0% Rate Shock Disclosure:**
   - Always report both the baseline estimated floating-rate payment (e.g., `10.5%`–`12.0%/year`) and the `+2.0%/year` stressed monthly obligation so borrowers assess Debt-to-Income (*DTI*) sustainability before signing.
3. **Prepayment Penalty Check:**
   - Cross-reference `lookup_bank_mortgage_presets` from `registry/banks/*.json` to disclose early repayment fees if the buyer plans to refinance or exit at the end of the subsidy window.
