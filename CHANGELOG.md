# Changelog

All notable changes to `@toanthang/vn-propfin-llm-benchmark` are documented in this file.

## [2.0.1] - 2026-12-07
### Added
- **Universal MCP Ecosystem Packaging**: Added `server.json` (`io.github.lequangtoanthang/vn-propfin`), `glama.json`, `smithery.yaml`, multi-stage production `Dockerfile`, and zero-install `npx -y github:lequangtoanthang/vn-propfin-llm-benchmark` support.
- **Automated Release & GHCR Container Pipeline (`.github/workflows/release.yml`)**: Automatically publishes official GitHub Release tarballs, `ghcr.io/lequangtoanthang/vn-propfin-mcp:latest` OCI images, and public npm packages on version tags.

## [2.0.0] - 2026-12-07
### Added
- **Executable MCP Server (`src/mcp_server.ts`)**: Full JSON-RPC 2.0 `stdio` transport exposing 6 deterministic financial, NPV, statutory tax, and bank-lookup tools for Claude Desktop and Claude Code.
- **Live Anthropic Claude SDK Evaluation Harness (`src/evaluator.ts`)**: Added `CitationEval.runLiveClaudeEvaluation` supporting `--mode zero-shot` and `--mode tool-use` multi-turn tool execution, plus multi-field numeric grading across all corpus target fields.
- **Modular 1-File-Per-PR Community Architecture**:
  - `data/cases/*.json` expanded to 12 curated legal & financial QA test cases (Land Law 2024, Housing Law 2023, Real Estate Business Law 2023, Decree 10/2022 500M stamp duty cap, VAT land deduction, cascading discounts).
  - `registry/banks/*.json` community bank mortgage lending registry seeded with 6 banks + `registry/bank.schema.json`.
  - `skills/*/SKILL.md` domain Agent Skills pack (4 skills).
- **Automated Zod Schema CI Gate (`src/registry_validator.ts`, `.github/workflows/ci.yml`)**, `CONTRIBUTING.md`, `GOOD_FIRST_ISSUES.md` (36 unclaimed 1-file PRs), `DESIGN.md`, and GitHub Issue/PR templates.
- **Research Portal v2.0 (`web-dashboard/`)**: Added Live Deterministic Cashflow & Tax Sandbox, Community Bank & Skill Registry Explorer, Zero-Code 1-Click GitHub PR Studio, and fixed mobile horizontal overflow & sticky header UX.

## [1.0.2] - 2026-11-10
### Added
- Interactive Ground-Truth Dataset Explorer in `web-dashboard/` (deployed at https://toanthang.me/research).
- Reference evaluation baselines comparing Zero-Shot, Standard Long-Context RAG, and Claude + `CashflowVerifier` tool-assisted verification.
- Expanded `CashflowVerifier.computePostGraceAmortization` for 24-month 0% HTLS + principal grace period schedules.

## [1.0.1] - 2026-11-01
### Added
- Statutory citation grounding instances for Vietnam Land Law 2024 and Real Estate Business Law 2023 (`VN-LAW-2026-006`).
- Vitest unit test suite (`tests/verifier.test.ts`) and GitHub Actions CI workflow.

## [1.0.0] - 2026-10-21
### Added
- Initial release of `VN-PropFin-Eval` JSON schema (`data/schema.json`) and curated sample dataset (`data/ground_truth_policies_sample.json`).
- Deterministic `CashflowVerifier` (`src/cashflow_verifier.ts`) and `CitationEval` (`src/evaluator.ts`).
