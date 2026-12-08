# VN-PropFin-Eval v2.0: LLM Factuality Benchmark, MCP Verification Server & Community PropFin Registry

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![npm version](https://img.shields.io/npm/v/vn-propfin-llm-benchmark.svg)](https://www.npmjs.com/package/vn-propfin-llm-benchmark)
[![Official MCP Registry](https://img.shields.io/badge/MCP_Registry-io.github.lequangtoanthang%2Fvn--propfin-63e6be)](https://registry.modelcontextprotocol.io/v0/servers?search=vn-propfin)
[![vn-propfin-llm-benchmark MCP server](https://glama.ai/mcp/servers/lequangtoanthang/vn-propfin-llm-benchmark/badges/score.svg)](https://glama.ai/mcp/servers/lequangtoanthang/vn-propfin-llm-benchmark)
[![GHCR Docker](https://img.shields.io/badge/GHCR-ghcr.io%2Flequangtoanthang%2Fvn--propfin--mcp-2496ED)](https://github.com/lequangtoanthang?tab=packages)
[![Live Portal & PR Studio](https://img.shields.io/badge/Live_Portal_%26_PR_Builder-toanthang.me%2Fresearch-orange)](https://toanthang.me/research)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome_(36_Good_First_Issues)-brightgreen.svg)](./GOOD_FIRST_ISSUES.md)

**VN-PropFin-Eval** is an open-source evaluation framework, **Model Context Protocol (MCP) deterministic verification server**, **Agent Skills (`SKILL.md`) pack**, and **community-curated Bank & Statutory Policy Registry** built to eliminate LLM citation hallucination and multi-step financial arithmetic drift in emerging-market legal and real-estate ecosystems.

🌐 **Interactive Research Portal, Cashflow Sandbox & Zero-Code PR Studio:** **[https://toanthang.me/research](https://toanthang.me/research)**

---

## 🎯 Why This Project Exists

Frontier LLMs excel at general benchmarks yet exhibit severe **citation hallucination** and **numerical drift** on contract-heavy Southeast Asian property law (Vietnam Land Law 2024, Housing Law 2023, Real Estate Business Law 2023), multi-tier sales policies (*CSBH*), `ACT/365` early-payment discounts, principal grace periods (*ân hạn nợ gốc*), and statutory maintenance/tax caps (*KPBT*, 500M VND stamp duty cap).

**VN-PropFin-Eval v2.0** both **measures** and **solves** these failure modes:
1. **Modular Ground-Truth Benchmark (`data/cases/*.json`):** 12+ adversarial QA instances with verbatim `required_citations`, `forbidden_hallucinations`, and exact VND outputs.
2. **Executable MCP Server (`vn-propfin-mcp`):** 6 deterministic financial & statutory verification tools for **Claude Desktop**, **Claude Code**, **Cursor**, and **Antigravity**.
3. **Community Bank Mortgage Registry (`registry/banks/*.json`):** Open JSON registry of bank LTV caps, promotional/HTLS periods, floating rates, and early-repayment fees.
4. **Domain Agent Skills (`skills/*/SKILL.md`):** Drop-in `SKILL.md` instruction playbooks enforcing statutory and financial guardrails.

---

## 🔌 Connect to Claude Desktop & Claude Code (Zero-Install MCP Server)

Add `vn-propfin` directly via `npx` (auto-builds from GitHub or npm) or via official GHCR Docker container in `claude_desktop_config.json` / `.mcp.json`:

```json
{
  "mcpServers": {
    "vn-propfin": {
      "command": "npx",
      "args": ["-y", "vn-propfin-llm-benchmark"]
    }
  }
}
```

Or run via **GitHub Container Registry (Docker)**:
```json
{
  "mcpServers": {
    "vn-propfin": {
      "command": "docker",
      "args": ["run", "-i", "--rm", "ghcr.io/lequangtoanthang/vn-propfin-mcp:latest"]
    }
  }
}
```

Or inspect the server's 6 tools, check its quality score, and test it online on **[Glama MCP Directory](https://glama.ai/mcp/servers/lequangtoanthang/vn-propfin-llm-benchmark)** using **[MCP Inspector](https://glama.ai/mcp/inspector)**.

### Exposed MCP Verification Tools (`tools/list`)
| Tool Name | Purpose |
| :--- | :--- |
| `verify_early_payment_cashflow` | Upfront discount + `ACT/365` daily early-payment cashflow discount in VND |
| `verify_deferred_construction_kpbt` | Split land vs. structure discount (*giãn xây*) & `0.5%` / `2.0%` KPBT |
| `verify_post_grace_amortization` | Month `(G+1)` equal-principal + floating interest & `+2%` rate shock stress test |
| `compare_payment_schedules_npv` | Apples-to-apples NPV ranking across Early Payment, Standard Schedule & 0% HTLS |
| `compute_vn_closing_taxes_and_deposit_cap` | VAT (excluding land deduction), KPBT, 500M-capped Stamp Duty, Resale PIT & 5% Deposit Cap |
| `lookup_bank_mortgage_presets` | Queries community-verified bank lending parameters from `registry/banks/*.json` |

---

## 🤝 Contribute a Pull Request in 2 Minutes (Zero-Conflict Architecture)

Every benchmark case, bank preset, and agent skill lives in its **own isolated file**—meaning **zero Git merge conflicts**!

- **No-Code Browser Flow:** Visit **[https://toanthang.me/research/#contribute](https://toanthang.me/research/#contribute)** -> fill the guided form -> click **"Open Pre-Filled Pull Request on GitHub"**.
- **36 Unclaimed Tasks Ready for Contributors:** Pick any bank, legal clause, or skill in **[GOOD_FIRST_ISSUES.md](./GOOD_FIRST_ISSUES.md)**!
- Full bilingual instructions (English & Tiếng Việt): **[CONTRIBUTING.md](./CONTRIBUTING.md)**.

---

## 📂 Repository Structure

```text
vn-propfin-llm-benchmark/
├── data/
│   ├── cases/                              # Modular 1-file-per-case ground-truth QA instances (zero merge conflict)
│   ├── ground_truth_policies_sample.json   # Auto-compiled consolidated dataset
│   └── schema.json                         # JSON Schema Draft 2020-12 specification
├── registry/
│   ├── banks/                              # Community bank mortgage presets (Vietcombank, Techcombank, BIDV, DBS...)
│   └── bank.schema.json                    # Bank preset JSON Schema
├── skills/                                 # Claude Code / Cursor / Antigravity SKILL.md playbooks
│   ├── vn-cashflow-verifier/SKILL.md
│   ├── vn-proptech-legal-auditor/SKILL.md
│   ├── mortgage-htls-stress-tester/SKILL.md
│   └── luxury-proptech-ui-architect/SKILL.md
├── src/
│   ├── cashflow_verifier.ts                # Deterministic financial, NPV & statutory tax math engine
│   ├── evaluator.ts                        # CitationEval scorer + Live Anthropic Claude SDK harness
│   ├── mcp_server.ts                       # JSON-RPC 2.0 stdio MCP server (6 tools)
│   ├── registry_validator.ts               # Zod schema gate for cases, bank presets & SKILL.md files
│   └── cli.ts                              # CLI: validate | bundle | stats
├── tests/
│   └── verifier.test.ts                    # Vitest suite covering financial math, Zod schemas & MCP JSON-RPC
├── web-dashboard/                          # Research portal, Live Sandbox & 1-Click PR Studio (toanthang.me/research)
├── CONTRIBUTING.md                         # Bilingual EN/VI contributor guide
├── GOOD_FIRST_ISSUES.md                    # 36 unclaimed 1-file PR tasks for community contributors
├── DESIGN.md                               # Visual & tabular typography specification
└── LICENSE                                 # MIT License (OSI Approved)
```

---

## 🚀 Quick Start & CLI Commands

```bash
git clone https://github.com/lequangtoanthang/vn-propfin-llm-benchmark.git
cd vn-propfin-llm-benchmark
npm install

# 1. Build TypeScript & validate all modular cases, banks, and SKILL.md files
npm run validate

# 2. Run unit tests (financial engine + schema gate + MCP JSON-RPC protocol)
npm test

# 3. Run offline deterministic oracle check (or export ANTHROPIC_API_KEY for live Claude eval)
npm run eval:sample

# 4. Benchmark live Claude in Zero-Shot vs. MCP Tool-Use mode
export ANTHROPIC_API_KEY="sk-ant-..."
npm run eval:claude:zeroshot
npm run eval:claude:tools
```

---

## 📄 License & Citation

Released under the **MIT License**. Maintainer: **Lê Quang Toàn Thắng** ([toanthang.me](https://toanthang.me) · `info@toanthang.me`).

```bibtex
@software{le2026vnpropfineval,
  author = {Le, Quang Toan Thang},
  title = {VN-PropFin-Eval: Benchmarking LLM Factuality, Citation Reliability, and Deterministic Financial Reasoning in Emerging Markets},
  year = {2026},
  version = {2.0.0},
  url = {https://toanthang.me/research},
  repository = {https://github.com/lequangtoanthang/vn-propfin-llm-benchmark}
}
```
