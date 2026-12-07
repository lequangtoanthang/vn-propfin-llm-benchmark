# 🎯 Good First Issues — 36 Unclaimed 1-File Pull Requests

Looking to make a meaningful open-source contribution in **3–5 minutes**? Pick **any unclaimed item** below and submit a single-file Pull Request (either via `git` or using our **[Zero-Code Web PR Builder](https://toanthang.me/research/#contribute)**)!

---

## 🏦 Track A: Community Bank Mortgage Presets (`registry/banks/<id>.json`)
*Look up the bank's public home-loan webpage and submit 1 JSON file matching `registry/bank.schema.json`:*

- [ ] `mbbank-vn.json` — MB Bank (Military Commercial Joint Stock Bank, Vietnam)
- [ ] `acb-vn.json` — ACB (Asia Commercial Joint Stock Bank, Vietnam)
- [ ] `vpbank-vn.json` — VPBank (Vietnam Prosperity Joint Stock Commercial Bank)
- [ ] `sacombank-vn.json` — Sacombank (Saigon Thuong Tin Commercial JSB)
- [ ] `tpbank-vn.json` — TPBank (Tien Phong Commercial JSB)
- [ ] `vib-vn.json` — VIB (Vietnam International Commercial JSB)
- [ ] `hdbank-vn.json` — HDBank (Ho Chi Minh City Development JSB)
- [ ] `agribank-vn.json` — Agribank (Vietnam Bank for Agriculture and Rural Development)
- [ ] `shinhan-vn.json` — Shinhan Bank Vietnam (Foreign Bank Home Loan)
- [ ] `hsbc-vn.json` — HSBC Bank Vietnam (Home Mortgage Preset)
- [ ] `standard-chartered-vn.json` — Standard Chartered Vietnam
- [ ] `hongleong-vn.json` — Hong Leong Bank Vietnam
- [ ] `woori-vn.json` — Woori Bank Vietnam
- [ ] `publicbank-vn.json` — Public Bank Vietnam
- [ ] `msb-vn.json` — MSB (Vietnam Maritime Commercial JSB)
- [ ] `ocb-vn.json` — OCB (Orient Commercial JSB)
- [ ] `seabank-vn.json` — SeABank (Southeast Asia Commercial JSB)
- [ ] `lpbank-vn.json` — LPBank (Loc Phat Vietnam Commercial JSB)
- [ ] `ocbc-sg.json` — OCBC Bank Singapore Home Loan
- [ ] `uob-sg.json` — UOB Singapore Home Loan
- [ ] `bangkokbank-th.json` — Bangkok Bank Thailand Residential Mortgage
- [ ] `maybank-my.json` — Maybank Malaysia Home Financing

---

## 📊 Track B: Legal & Financial Benchmark Cases (`data/cases/VN-*-2026-NNN.json`)
*Create 1 ground-truth QA test case with `required_citations` and `forbidden_hallucinations`:*

- [ ] `VN-LAW-2026-013.json` — **Land Law 2024**: Removal of the 5-year Land Price Frame (*Khung giá đất*) in favor of annual market-aligned Provincial Land Price Tables (*Bảng giá đất hàng năm*).
- [ ] `VN-LAW-2026-014.json` — **Real Estate Business Law 2023 (Art. 31)**: Mandatory bank guarantee disclosure & buyer's right to opt in/out of off-plan developer bank guarantees.
- [ ] `VN-LAW-2026-015.json` — **Real Estate Business Law 2023 (Art. 48)**: Non-cash bank transfer requirements for developer and brokerage payments.
- [ ] `VN-LAW-2026-016.json` — **Housing Law 2023**: Mini-apartment (*chung cư nhiều tầng nhiều căn hộ*) Pink Book issuance conditions for individual developers.
- [ ] `VN-FIN-2026-017.json` — **Rental Tax Threshold**: Personal Income Tax (5%) + VAT (5%) threshold rule on residential property leasing revenue in Vietnam.
- [ ] `VN-FIN-2026-018.json` — **Early Mortgage Payoff Penalty**: Computing year-2 prepayment fee (`1.5%`) on remaining principal vs. original loan principal trap.
- [ ] `VN-FIN-2026-019.json` — **Annuity (PMT) vs. Equal-Principal Amortization**: Comparing month-1 vs. month-60 installment difference at `10.5%/year`.
- [ ] `VN-LAW-2026-020.json` — **Personal Income Tax Exemption**: Sole-residence transfer PIT exemption conditions under Vietnam Personal Income Tax Law.

---

## 🧠 Track C: Claude & MCP Agent Skills (`skills/<slug>/SKILL.md`)
*Contribute a domain `SKILL.md` playbook (>= 120 chars body + YAML frontmatter):*

- [ ] `skills/rental-yield-caprate-analyzer/SKILL.md` — Gross vs. Net Rental Yield (deducting vacancy months, management fees, furnishing depreciation, and leasing tax).
- [ ] `skills/secondary-spa-transfer-auditor/SKILL.md` — Step-by-step audit for Secondary Contract Transfer (*Chuyển nhượng HĐMB chưa có sổ*) tax & bank-release workflow.
- [ ] `skills/commercial-shophouse-roi/SKILL.md` — Multi-year escalated lease cashflow & payback period calculator for podium/low-rise shophouses.
- [ ] `skills/land-comp-valuation-guard/SKILL.md` — Comparative Market Analysis (*CMA*) adjustment guardrails (frontage width, road width, legal zoning).
- [ ] `skills/asean-foreign-buyer-stamp-duty/SKILL.md` — Cross-border stamp duty & ABSD checklist across Vietnam, Singapore, and Thailand.
- [ ] `skills/amortization-excel-formula-auditor/SKILL.md` — Verifying `.xlsx` financial spreadsheets for circular references, rounding drift, and `ACT/365` consistency.
