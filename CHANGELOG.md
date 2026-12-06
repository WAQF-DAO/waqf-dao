# Changelog

All notable changes to the **WAQF DAO** protocol monorepo are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-12-05

Genesis *Ta'sis* release establishing the five-layer **WAQF DAO** institutional protocol stack grounded in **AAOIFI SS 60 / GS 13**, **PSAK 412**, **UU No. 41/2004**, **UU PDP (`Law No. 27/2022`)**, and four consecutive unqualified **KAP WTP** audit cycles (`FY 2022–2025`) of **Yayasan Amal Produktif Indonesia (`STBPN BWI 3.3.00386`)** and operating SPV **PT Produktif Indonesia Berdaya (`PT PIB`)**.

### Added
- **Smart Contracts (`packages/contracts/`):**
  - `WaqfPrincipalVault.sol`: Ownerless smart custody (`AAOIFI SS 60 Cl. 2/4/2`, no admin `sweep()`), strict segregation of perpetual *Mu'abbad* vs. refundable temporary *Mu'aqqat* cash *waqf* (`PSAK 412 Par. 23`), and *Istibdal* `>= 102%` appraisal parity checks across the five Genesis pools (`WPUD`, `WPUM`, `WPAIR`, `WPPAL`, `WPMAS`).
  - `PSAK412WaterfallSplitter.sol`: Statutory cash-basis waterfall enforcing `Nazhir <= 10.00%` (`1000 bps`), `Sinking Fund >= 10.00%`, and `Mauquf 'Alaih >= 50.00%` gated by verified `BAST` field attestations (`UU No. 41/2004`).
  - `WaqfIdentitySBT.sol` & `DigitalHisbahGovernor.sol`: Non-transferable **ERC-5192** Soulbound DIDs with quadratic anti-whale voting (`MAX_VOTING_WEIGHT = 100`) paired with Chamber 2 Shariah Supervisory Board (`SSB`) 21-day veto review and Zero-Burn deposit capture into permanent principal.
  - `ShariahOracle.sol` & `WaqfAuditRegistry.sol`: On-chain KJPP valuation registry and append-only `SHA-256` Merkle notarization registry (`0x00` leaf / `0x01` sorted-pair internal nodes), verified by `29` Foundry unit & fuzz tests across `4` suites.
- **ERP Merkle Oracle Bridge (`packages/oracle-bridge/`) & Odoo Addon (`odoo-addons/waqf_dao_oracle/`):**
  - Pure Python `3.12` stdlib Merkle generator, 5-component **PSAK 412** balance-sheet validator (`diff == Rp 0` for `Epoch 2026-11`: `IDR 1,404,880,000` assets, `10` canonical leaves, root `0x8847ae1a98d62b44dbbfe44900cce0620b7e13914d9bd509d3d694f8fb3921cc`), `UU PDP` salted PII commitment shield, and EVM L2 relayer verified by `16` unit tests.
  - Federated **Odoo `20.0` / `19.0` (`LGPL-3`)** module with monthly `ir.cron` draft generation and bit-for-bit Merkle parity with Solidity and TypeScript.
- **AI CIO 9-Point Forensic & Shariah Sentinel (`packages/ai-cio-sentinel/`):**
  - Deterministic forensic underwriting engine screening Shariah contract structures, biological/agroclimate physics (`FCR`, stocking density, thermal ceilings), `CAPEX` markups, accounting integrity, and `RRR <= 0.50:1` (`Nautera PASS 14/100` vs. `Highland Biofloc REJECT_NO_GO 92/100`), plus deterministic **Laya** pool triage verified by `17` unit tests.
- **Web3 Explorer & Brand Kit (`apps/explorer/` & `brand/`):**
  - Bilingual (`EN`/`ID`) React `19` + TypeScript + Vite portal deployed on Cloudflare Pages (`https://waqf-dao-explorer.pages.dev`) with Genesis Pool explorer, PSAK 412 Waterfall Simulator, Dual-Chamber Digital Hisbah visualizer, client-side **WebCrypto SHA-256 Merkle Verifier**, Forensic Console, and full SVG/PNG **Medina Hisbah Seal** Brand Kit & print-ready A4 collateral.
- **Documentation & Governance Suite (`docs/` & `WAQF-DAO/.github`):**
  - Bilingual Whitepapers (`docs/WHITEPAPER_EN.md`, `docs/WHITEPAPER_ID.md`), *Fiqh of Code* matrix (`docs/FIQH_OF_CODE.md`), Dual-Nexus Legal Blueprint (`docs/LEGAL_DUAL_NEXUS_BLUEPRINT.md`), and Federated Nazhir Onboarding Guide (`docs/FEDERATED_NAZHIR_ONBOARDING.md`).
  - Organization-wide GitHub Issue Forms (`HIP` proposal, Federated Nazhir onboarding, bug report, enhancement request), Pull Request template, community health standards, and `Zero-Spill` hygiene scanner (`scripts/audit_hygiene.py`).

### Fixed
- Replaced legacy local `file://` document links and hardcoded `PYTHONPATH` paths in `docs/WHITEPAPER_EN.md` and `docs/FEDERATED_NAZHIR_ONBOARDING.md` with portable repository-relative paths.
- Updated `CITATION.cff` to reference the canonical `https://github.com/WAQF-DAO/waqf-dao` repository and live Cloudflare Pages Explorer URL.

### Notes
- **Base Sepolia L2 Deployment:** `deployments/base-sepolia.json` currently holds status `awaiting_testnet_eth` for deployer address `0x4d95C86b6D5619D8097BE64ae3EEbdCbdF28E365` (Chain ID `84532`). On-chain broadcast and Genesis Epoch `2026-11` notarization via `scripts/deploy_base_sepolia.sh` are scheduled once testnet ETH is funded.
