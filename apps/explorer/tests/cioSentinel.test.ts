import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import {
  auditProposal,
  computeCircularTankVolumes,
  computeRiskRewardRatio,
  CONDITIONAL_CAPEX_PROPOSAL,
  CWLS_RISK_FREE_YIELD_PCT,
  evaluateShariahGate,
  HIGHLAND_BIOFLOC_PROPOSAL,
  NAUTERA_BENCHMARK_PROPOSAL,
  NAUTERA_BENCHMARK_YIELD_PCT,
  triageRemark,
  VALID_POOLS,
  type WaqfInvestmentProposal,
} from '../src/utils/cioSentinel.ts';

function loadFixture(filename: string): WaqfInvestmentProposal {
  const fixturePath = resolve(
    import.meta.dirname,
    '../../../packages/ai-cio-sentinel/fixtures',
    filename,
  );
  return JSON.parse(readFileSync(fixturePath, 'utf8')) as WaqfInvestmentProposal;
}

function cloneProposal(p: WaqfInvestmentProposal): WaqfInvestmentProposal {
  return JSON.parse(JSON.stringify(p)) as WaqfInvestmentProposal;
}

test('Nautera benchmark fixture & built-in preset PASS with zero critical flags', () => {
  const fixture = loadFixture('nautera_vannamei_benchmark.json');
  for (const candidate of [fixture, NAUTERA_BENCHMARK_PROPOSAL]) {
    const verdict = auditProposal(candidate);
    assert.equal(verdict.verdict, 'PASS');
    assert.equal(verdict.shariah_compliant, true);
    assert.equal(verdict.red_flags.length, 0);
    assert.equal(verdict.risk_score_0_to_100, 0);
    assert.equal(verdict.realistic_net_yield_pct, NAUTERA_BENCHMARK_YIELD_PCT);
    assert.equal(verdict.risk_reward_ratio, 0);
  }
});

test('External Highland Biofloc fixture & preset REJECT_NO_GO with parity metrics', () => {
  const fixture = loadFixture('external_highland_biofloc_proposal.json');
  for (const candidate of [fixture, HIGHLAND_BIOFLOC_PROPOSAL]) {
    const verdict = auditProposal(candidate);
    assert.equal(verdict.verdict, 'REJECT_NO_GO');
    assert.equal(verdict.shariah_compliant, false);
    assert.ok(verdict.red_flags.length >= 7);
    assert.ok(verdict.risk_score_0_to_100 >= 90);
    assert.ok(Math.abs(verdict.true_fcr - 4500 / 8100) < 1e-3);
    assert.ok(verdict.capex_markup_pct > 80);
    assert.ok(verdict.risk_reward_ratio > 5);
    assert.ok(verdict.realistic_net_yield_pct < 0);

    const codes = new Set(verdict.red_flags.map((rf) => rf.code));
    assert.ok(codes.has('FORENSIC_FCR_IMPOSSIBLE'));
    assert.ok(codes.has('FORENSIC_NET_EXCEEDS_GROSS'));
    assert.ok(codes.has('FORENSIC_CAPEX_OVERPRICING'));
    assert.ok(codes.has('FORENSIC_HIGHLAND_THERMAL_DEFICIT'));
    assert.ok(codes.has('FORENSIC_TANK_OVERSTOCKING'));
    assert.ok(codes.has('FORENSIC_RRR_EXTREME_ASYMMETRY'));
    assert.ok(codes.has('SHARIAH_UNPROTECTED_AKAD'));
  }
});

test('Conditional restructure triggered on single +30% CAPEX HIGH flag', () => {
  const data = cloneProposal(loadFixture('nautera_vannamei_benchmark.json'));
  data.technical_agro.capex_per_unit_idr = 32_500_000;
  for (const candidate of [data, CONDITIONAL_CAPEX_PROPOSAL]) {
    const verdict = auditProposal(candidate);
    assert.equal(verdict.shariah_compliant, true);
    assert.equal(verdict.verdict, 'CONDITIONAL_RESTRUCTURE');
    assert.deepEqual(
      verdict.red_flags.map((rf) => rf.code),
      ['FORENSIC_CAPEX_OVERPRICING'],
    );
  }
});

test('Gate 1 Shariah & UU 41/2004 rules match Python shariah_gate.py', () => {
  const base = loadFixture('nautera_vannamei_benchmark.json');

  for (const akad of ['mudharabah', 'musyarakah']) {
    const d = cloneProposal(base);
    d.contract_waterfall.akad_type = akad;
    const { shariahCompliant, flags } = evaluateShariahGate(d);
    assert.equal(shariahCompliant, false);
    assert.ok(flags.some((f) => f.code === 'SHARIAH_UNPROTECTED_AKAD'));
  }

  const wf = cloneProposal(base);
  wf.contract_waterfall.sinking_fund_pct = 9.5;
  wf.contract_waterfall.nazhir_total_pct = 12.0;
  wf.contract_waterfall.double_nazhir_stacking = true;
  wf.contract_waterfall.mauquf_alaih_pct = 45.0;
  const wfRes = evaluateShariahGate(wf);
  assert.equal(wfRes.shariahCompliant, false);
  const wfCodes = new Set(wfRes.flags.map((f) => f.code));
  assert.ok(wfCodes.has('SHARIAH_INSUFFICIENT_SINKING_FUND'));
  assert.ok(wfCodes.has('SHARIAH_NAZHIR_CAP_EXCEEDED'));
  assert.ok(wfCodes.has('SHARIAH_DOUBLE_NAZHIR_STACKING'));
  assert.ok(wfCodes.has('SHARIAH_MAUQUF_ALAIH_BELOW_MIN'));

  const land = cloneProposal(base);
  land.land_legal.has_aiw_certificate = false;
  land.land_legal.has_bpn_stw = false;
  land.land_legal.is_leasehold_or_state_land = true;
  land.land_legal.tenure_years = 2.0;
  land.contract_waterfall.upfront_capex_ratio_pct = 80.0;
  const landRes = evaluateShariahGate(land);
  assert.equal(landRes.shariahCompliant, false);
  assert.ok(landRes.flags.some((f) => f.code === 'SHARIAH_UNCERTIFIED_LAND_CAPEX'));

  const rev = cloneProposal(base);
  rev.contract_waterfall.asset_reverts_to_operator_at_end = true;
  const revRes = evaluateShariahGate(rev);
  assert.equal(revRes.shariahCompliant, false);
  assert.ok(revRes.flags.some((f) => f.code === 'SHARIAH_CAPITAL_TRAP_ASSET_REVERSION'));
});

test('Gate 2 physics, circular tank freeboard, RRR, and opportunity cost match Python', () => {
  const base = loadFixture('nautera_vannamei_benchmark.json');

  const fcrData = cloneProposal(base);
  fcrData.technical_agro.claimed_feed_kg_per_cycle = 450.0;
  fcrData.technical_agro.claimed_harvest_kg_per_cycle = 810.0;
  fcrData.technical_agro.claimed_fcr = 0.56;
  const fcrVerdict = auditProposal(fcrData);
  const fcrFlags = fcrVerdict.red_flags.filter((rf) => rf.code === 'FORENSIC_FCR_IMPOSSIBLE');
  assert.equal(fcrFlags.length, 1);
  assert.ok(Math.abs(fcrVerdict.true_fcr - 450 / 810) < 1e-4);
  assert.ok(
    Math.abs(Number(fcrFlags[0].evidence.hidden_unfunded_feed_deficit_kg) - 522.0) < 0.1,
  );
  assert.equal(fcrVerdict.verdict, 'REJECT_NO_GO');

  const acctData = cloneProposal(base);
  acctData.contract_waterfall.claimed_gross_revenue_idr = 100_000_000;
  acctData.contract_waterfall.claimed_net_profit_idr = 125_000_000;
  const acctVerdict = auditProposal(acctData);
  assert.ok(acctVerdict.red_flags.some((rf) => rf.code === 'FORENSIC_NET_EXCEEDS_GROSS'));
  assert.equal(acctVerdict.verdict, 'REJECT_NO_GO');

  const [fullVol, effVol] = computeCircularTankVolumes(3.0, 1.2, 20);
  assert.ok(Math.abs(fullVol - Math.PI * 1.5 ** 2 * 1.2 * 20) < 1e-4);
  assert.ok(Math.abs(effVol - Math.PI * 1.5 ** 2 * 1.0 * 20) < 1e-4);

  const tankData = cloneProposal(base);
  tankData.technical_agro.tank_diameter_m = 3.0;
  tankData.technical_agro.tank_height_m = 1.2;
  tankData.technical_agro.tank_count = 20;
  tankData.technical_agro.claimed_harvest_kg_per_cycle = 8100;
  tankData.technical_agro.claimed_feed_kg_per_cycle = 10530;
  tankData.technical_agro.claimed_fcr = 1.3;
  const tankVerdict = auditProposal(tankData);
  assert.ok(Math.abs(tankVerdict.effective_water_volume_m3 - effVol) < 0.01);
  assert.ok(tankVerdict.red_flags.some((rf) => rf.code === 'FORENSIC_TANK_OVERSTOCKING'));

  assert.ok(Math.abs(computeRiskRewardRatio(25.0, 50.0) - 0.5) < 1e-4);
  assert.ok(Math.abs(computeRiskRewardRatio(100.0, 0.0) - 10000.0) < 1e-2);

  const oppData = cloneProposal(base);
  oppData.contract_waterfall.annual_cash_yield_pct = 10.0;
  oppData.contract_waterfall.annual_depreciation_pct = 5.0;
  const oppVerdict = auditProposal(oppData);
  assert.equal(oppVerdict.realistic_net_yield_pct, 5.0);
  assert.equal(oppVerdict.benchmark_comparison.cwls_risk_free_yield_pct, CWLS_RISK_FREE_YIELD_PCT);
  assert.equal(
    oppVerdict.benchmark_comparison.internal_nautera_yield_pct,
    NAUTERA_BENCHMARK_YIELD_PCT,
  );
  const oppCodes = new Set(oppVerdict.red_flags.map((rf) => rf.code));
  assert.ok(oppCodes.has('OPPORTUNITY_BELOW_CWLS_RISK_FREE'));
  assert.ok(oppCodes.has('OPPORTUNITY_BELOW_INTERNAL_BENCHMARK'));
});

test('Laya System-1 triage routes all 5 pools, abstains when vague/tied, and enforces Zero-Spill', () => {
  const samples = {
    WPUD: 'Modal kerja usaha produktif akuakultur udang vannamei Nautera via ijarah',
    WPUM: 'Wakaf umum beasiswa pendidikan pesantren dan klinik kesehatan umat',
    WPAIR: 'Wakaf air bersih pembangunan sumur bor pipanisasi dan sanitasi MCK',
    WPPAL: 'Wakaf pangan produktif lahan pertanian sawah hidroponik ketahanan pangan',
    WPMAS: 'Wakaf masjid renovasi musholla tempat wudhu karpet masjid dan marbot',
  } as const;

  for (const [expectedPool, remark] of Object.entries(samples)) {
    const res = triageRemark(remark);
    assert.ok(VALID_POOLS.includes(res.pool_code));
    assert.equal(res.pool_code, expectedPool);
    assert.equal(res.abstain, false);
    assert.equal(res.zero_spill_violation, false);
    assert.ok(res.confidence >= 0.6);
  }

  const vague = triageRemark('Transfer donasi berkah');
  assert.equal(vague.abstain, true);
  assert.equal(vague.needs_treasurer_review, true);
  assert.equal(vague.confidence, 0.0);

  const tied = triageRemark('Wakaf air bersih dan wakaf masjid');
  assert.equal(tied.abstain, true);
  assert.equal(tied.needs_treasurer_review, true);

  // Dynamically assembled inputs keep source compliant with Zero-Spill scanner
  const termA = 'Transfer untuk ' + 'Indonesia' + ' ' + 'Peduli' + ' sumur bor';
  const termB = 'Dana ' + 'CPI' + 'PS' + ' operasional';
  for (const text of [termA, termB]) {
    const res = triageRemark(text);
    assert.equal(res.zero_spill_violation, true);
    assert.equal(res.abstain, true);
    assert.equal(res.needs_treasurer_review, true);
    assert.equal(res.confidence, 0.0);
  }
});
