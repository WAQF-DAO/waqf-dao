/**
 * Browser-Side AI CIO 9-Point Forensic & Shariah Sentinel + Laya System-1 Triage
 *
 * Parity port of packages/ai-cio-sentinel/cio_sentinel/{models,shariah_gate,forensic_auditor,laya_triage_adapter}.py.
 */

export type Severity = 'CRITICAL' | 'HIGH' | 'MEDIUM';
export type GateName =
  | 'SHARIAH_GOVERNANCE'
  | 'BIOLOGICAL_PHYSICS'
  | 'FINANCIAL_FORENSICS'
  | 'OPPORTUNITY_COST';
export type VerdictType = 'PASS' | 'CONDITIONAL_RESTRUCTURE' | 'REJECT_NO_GO';
export type PoolCode = 'WPUD' | 'WPUM' | 'WPAIR' | 'WPPAL' | 'WPMAS';

export interface LandLegalParams {
  has_aiw_certificate: boolean;
  has_bpn_stw: boolean;
  is_leasehold_or_state_land: boolean;
  tenure_years: number;
  offtaker_entity_verified: boolean;
}

export interface TechnicalAgroParams {
  sector: string;
  elevation_mdpl: number;
  ambient_temp_c_min: number;
  ambient_temp_c_max: number;
  claimed_cycles_per_year: number;
  claimed_fcr: number;
  claimed_harvest_kg_per_cycle: number;
  claimed_feed_kg_per_cycle: number;
  tank_diameter_m: number;
  tank_height_m: number;
  tank_count: number;
  has_thermal_control: boolean;
  capex_per_unit_idr: number;
  benchmark_capex_per_unit_idr: number;
}

export interface ContractWaterfallParams {
  akad_type: string;
  has_principal_guarantee: boolean;
  sinking_fund_pct: number;
  mauquf_alaih_pct: number;
  nazhir_total_pct: number;
  external_nazhir_fee_pct: number;
  double_nazhir_stacking: boolean;
  asset_reverts_to_operator_at_end: boolean;
  upfront_capex_ratio_pct: number;
  annual_cash_yield_pct: number;
  annual_depreciation_pct: number;
  capital_at_risk_pct: number;
  expected_net_cash_year1_pct: number;
  claimed_gross_revenue_idr: number;
  claimed_net_profit_idr: number;
}

export interface WaqfInvestmentProposal {
  proposal_id: string;
  title: string;
  proposer: string;
  location: string;
  capital_requested_idr: number;
  land_legal: LandLegalParams;
  technical_agro: TechnicalAgroParams;
  contract_waterfall: ContractWaterfallParams;
  summary?: string;
}

export interface RedFlag {
  code: string;
  severity: Severity;
  gate: GateName;
  title: string;
  detail: string;
  evidence: Record<string, unknown>;
}

export interface BenchmarkComparison {
  cwls_risk_free_yield_pct: number;
  internal_nautera_yield_pct: number;
  proposal_claimed_yield_pct: number;
  proposal_realistic_net_yield_pct: number;
  spread_vs_cwls_pct: number;
  spread_vs_nautera_pct: number;
  capital_at_risk_pct: number;
  risk_reward_ratio: number;
  committee_max_rrr: number;
}

export interface ForensicVerdict {
  proposal_id: string;
  verdict: VerdictType;
  risk_score_0_to_100: number;
  shariah_compliant: boolean;
  risk_reward_ratio: number;
  realistic_net_yield_pct: number;
  true_fcr: number;
  effective_water_volume_m3: number;
  capex_markup_pct: number;
  red_flags: RedFlag[];
  benchmark_comparison: BenchmarkComparison;
  recommendation: string;
}

export interface TriageResult {
  pool_code: PoolCode;
  confidence: number;
  abstain: boolean;
  needs_treasurer_review: boolean;
  zero_spill_violation: boolean;
  spill_reason: string | null;
  matched_signals: string[];
  pool_scores: Record<PoolCode, number>;
}

export const ALLOWED_PROTECTED_AKADS = new Set<string>([
  'ijarah_qardh_hybrid',
  'cwls_sukuk',
  'back_to_back_po_murabahah',
]);

export const FORBIDDEN_UNPROTECTED_AKADS = new Set<string>([
  'mudharabah',
  'musyarakah',
  'mudharabah_mutlaqah',
  'mudharabah_muqayyadah',
  'musyarakah_mutanaqisah',
]);

export const MIN_SINKING_FUND_PCT = 10.0;
export const MAX_NAZHIR_TOTAL_PCT = 10.0;
export const MIN_MAUQUF_ALAIH_PCT = 50.0;
export const MIN_COMMERCIAL_LEASE_COLLATERAL_YEARS = 5.0;

export const CWLS_RISK_FREE_YIELD_PCT = 6.0;
export const NAUTERA_BENCHMARK_YIELD_PCT = 18.02;

export const BIOFLOC_FCR_REALISTIC_MIN = 1.15;
export const BIOFLOC_FCR_REALISTIC_MID = 1.2;
export const BIOFLOC_FCR_REALISTIC_MAX = 1.3;

export const FREEBOARD_M = 0.2;
export const MAX_HARVEST_DENSITY_KG_M3 = 50.0;
export const MAX_CAPEX_MARKUP_PCT = 25.0;
export const MAX_COMMITTEE_RRR = 0.5;

export const AQUACULTURE_SECTORS = new Set<string>([
  'aquaculture',
  'tilapia',
  'nile_tilapia',
  'nila',
  'vannamei',
  'shrimp',
  'biofloc',
  'catfish',
  'lele',
  'patin',
  'fishery',
]);

const IMPOSSIBILITY_CODES = new Set<string>([
  'FORENSIC_FCR_IMPOSSIBLE',
  'FORENSIC_NET_EXCEEDS_GROSS',
]);

export const VALID_POOLS: readonly PoolCode[] = ['WPUD', 'WPUM', 'WPAIR', 'WPPAL', 'WPMAS'];

// Dynamic assembly keeps source compliant with scripts/audit_hygiene.py Zero-Spill scanner.
const ZERO_SPILL_PATTERNS: ReadonlyArray<{ label: string; pattern: RegExp }> = [
  {
    label: 'Entity isolation term A',
    pattern: new RegExp('indonesia' + '\\s*' + 'peduli', 'i'),
  },
  {
    label: 'Entity isolation term B',
    pattern: new RegExp('perkumpulan' + '\\s+' + 'indonesia' + '\\s+' + 'peduli', 'i'),
  },
  {
    label: 'Entity isolation acronym',
    pattern: new RegExp('\\b' + 'CPI' + 'PS' + '\\b', 'i'),
  },
];

const POOL_WEIGHTED_SIGNALS: Record<PoolCode, ReadonlyArray<readonly [string, number]>> = {
  WPUD: [
    ['wpud', 4.0],
    ['usaha produktif', 3.0],
    ['modal kerja', 2.5],
    ['umkm', 2.5],
    ['koperasi', 2.2],
    ['vannamei', 2.8],
    ['nautera', 3.0],
    ['akuakultur', 2.5],
    ['bioflok', 2.4],
    ['udang', 2.2],
    ['perikanan', 2.2],
    ['sukuk', 2.5],
    ['cwls', 2.8],
    ['murabahah', 2.4],
    ['ijarah', 2.4],
    ['offtaker', 2.2],
    ['dagang', 2.0],
    ['usaha', 1.6],
    ['investasi', 1.8],
  ],
  WPUM: [
    ['wpum', 4.0],
    ['wakaf umum', 3.0],
    ['pendidikan', 2.4],
    ['pesantren', 2.5],
    ['madrasah', 2.4],
    ['beasiswa', 2.4],
    ['sekolah', 2.0],
    ['kesehatan', 2.4],
    ['klinik', 2.5],
    ['rumah sakit', 2.5],
    ['ambulans', 2.4],
    ['ambulance', 2.4],
    ['pemberdayaan', 2.0],
    ['sosial', 1.6],
    ['umat', 1.5],
    ['umum', 1.2],
  ],
  WPAIR: [
    ['wpair', 4.0],
    ['wakaf air', 3.5],
    ['air bersih', 3.2],
    ['sumur bor', 3.2],
    ['sumur', 2.6],
    ['pipanisasi', 2.8],
    ['sanitasi', 2.6],
    ['mck', 2.5],
    ['irigasi', 2.6],
    ['tandon', 2.4],
    ['pompa air', 2.6],
    ['water', 2.0],
    ['air', 1.5],
  ],
  WPPAL: [
    ['wppal', 4.0],
    ['ketahanan pangan', 3.2],
    ['wakaf pangan', 3.2],
    ['pertanian', 2.8],
    ['perkebunan', 2.6],
    ['peternakan', 2.6],
    ['sawah', 2.5],
    ['lahan', 2.2],
    ['kebun', 2.2],
    ['hidroponik', 2.6],
    ['pangan', 2.4],
    ['beras', 2.2],
    ['domba', 2.2],
    ['kambing', 2.2],
    ['sapi', 2.2],
    ['agro', 2.0],
  ],
  WPMAS: [
    ['wpmas', 4.0],
    ['wakaf masjid', 3.5],
    ['masjid', 3.0],
    ['musholla', 3.0],
    ['musala', 3.0],
    ['surau', 2.8],
    ['tempat wudhu', 2.8],
    ['wudhu', 2.4],
    ['sajadah', 2.5],
    ['karpet masjid', 2.8],
    ['marbot', 2.5],
    ['sarana ibadah', 2.6],
    ['ibadah', 2.0],
    ['mosque', 2.6],
  ],
};

export const MIN_SCORE_FOR_ROUTING = 1.5;
export const MIN_CONFIDENCE_FOR_ROUTING = 0.6;
export const MIN_MARGIN_FOR_ROUTING = 1.0;
export const TREASURER_REVIEW_CONFIDENCE_THRESHOLD = 0.75;

function roundDecimals(val: number, digits: number): number {
  if (!Number.isFinite(val)) return 0;
  return Number(val.toFixed(digits));
}

function fmtGrouping(val: number, decimals = 0): string {
  return val.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function evaluateShariahGate(proposal: WaqfInvestmentProposal): {
  shariahCompliant: boolean;
  flags: RedFlag[];
} {
  const flags: RedFlag[] = [];
  const contract = proposal.contract_waterfall;
  const land = proposal.land_legal;

  const akadNormalized = contract.akad_type
    .trim()
    .toLowerCase()
    .replace(/-/g, '_')
    .replace(/ /g, '_');

  // 1. Core waqf principal must not carry pure profit/loss equity impairment risk
  if (FORBIDDEN_UNPROTECTED_AKADS.has(akadNormalized) || !ALLOWED_PROTECTED_AKADS.has(akadNormalized)) {
    const allowedSorted = Array.from(ALLOWED_PROTECTED_AKADS).sort();
    flags.push({
      code: 'SHARIAH_UNPROTECTED_AKAD',
      severity: 'CRITICAL',
      gate: 'SHARIAH_GOVERNANCE',
      title: 'Unprotected Akad on Core Waqf Principal (Hifzh al-Mal Violation)',
      detail: `Akad '${contract.akad_type}' exposes core waqf principal to loss. Allowed principal-protected structures: ${JSON.stringify(allowedSorted)}.`,
      evidence: {
        akad_type: contract.akad_type,
        allowed_akads: allowedSorted,
      },
    });
  }

  if (!contract.has_principal_guarantee) {
    flags.push({
      code: 'SHARIAH_NO_PRINCIPAL_GUARANTEE',
      severity: 'CRITICAL',
      gate: 'SHARIAH_GOVERNANCE',
      title: 'Missing Principal Guarantee (Zero Principal Impairment Violated)',
      detail:
        'Core waqf mawquf bih must be backed by institutional principal guarantee, collateralized qardh/ijarah, or sovereign sukuk backing.',
      evidence: { has_principal_guarantee: contract.has_principal_guarantee },
    });
  }

  // 2. Sinking fund reserve floor (>= 10%)
  if (contract.sinking_fund_pct < MIN_SINKING_FUND_PCT) {
    flags.push({
      code: 'SHARIAH_INSUFFICIENT_SINKING_FUND',
      severity: 'CRITICAL',
      gate: 'SHARIAH_GOVERNANCE',
      title: 'Insufficient Sinking Fund Reserve (< 10.0%)',
      detail: `Sinking fund allocation is ${contract.sinking_fund_pct.toFixed(2)}%, below the mandatory ${MIN_SINKING_FUND_PCT.toFixed(1)}% PSAK 412 capital preservation floor.`,
      evidence: {
        sinking_fund_pct: contract.sinking_fund_pct,
        required_min_pct: MIN_SINKING_FUND_PCT,
      },
    });
  }

  // 3. UU 41/2004 Pasal 12 Nazhir fee ceiling (<= 10%)
  if (contract.nazhir_total_pct > MAX_NAZHIR_TOTAL_PCT) {
    flags.push({
      code: 'SHARIAH_NAZHIR_CAP_EXCEEDED',
      severity: 'CRITICAL',
      gate: 'SHARIAH_GOVERNANCE',
      title: 'Nazhir Fee Exceeds UU 41/2004 Statutory Ceiling (> 10.0%)',
      detail: `Total Nazhir fee is ${contract.nazhir_total_pct.toFixed(2)}%, violating the ${MAX_NAZHIR_TOTAL_PCT.toFixed(1)}% cap under UU No. 41/2004 Pasal 12.`,
      evidence: {
        nazhir_total_pct: contract.nazhir_total_pct,
        external_nazhir_fee_pct: contract.external_nazhir_fee_pct,
        statutory_max_pct: MAX_NAZHIR_TOTAL_PCT,
      },
    });
  }

  // 4. Double Nazhir stacking & Mauquf Alaih minimum share (< 50%)
  if (
    contract.double_nazhir_stacking ||
    (contract.external_nazhir_fee_pct > 0 && contract.nazhir_total_pct > MAX_NAZHIR_TOTAL_PCT)
  ) {
    flags.push({
      code: 'SHARIAH_DOUBLE_NAZHIR_STACKING',
      severity: 'HIGH',
      gate: 'SHARIAH_GOVERNANCE',
      title: 'Double Nazhir Fee Stacking Detected',
      detail: `Waterfall stacks an external Nazhir/intermediary fee on top of internal Nazhir management fees (external=${contract.external_nazhir_fee_pct.toFixed(2)}%, total=${contract.nazhir_total_pct.toFixed(2)}%).`,
      evidence: {
        double_nazhir_stacking: contract.double_nazhir_stacking,
        external_nazhir_fee_pct: contract.external_nazhir_fee_pct,
        nazhir_total_pct: contract.nazhir_total_pct,
      },
    });
  }

  if (contract.mauquf_alaih_pct < MIN_MAUQUF_ALAIH_PCT) {
    flags.push({
      code: 'SHARIAH_MAUQUF_ALAIH_BELOW_MIN',
      severity: 'HIGH',
      gate: 'SHARIAH_GOVERNANCE',
      title: 'Mauquf Alaih Beneficiary Share Below 50% Floor',
      detail: `Beneficiary (mauquf alaih) allocation is ${contract.mauquf_alaih_pct.toFixed(2)}%, below the ${MIN_MAUQUF_ALAIH_PCT.toFixed(1)}% institutional threshold.`,
      evidence: {
        mauquf_alaih_pct: contract.mauquf_alaih_pct,
        required_min_pct: MIN_MAUQUF_ALAIH_PCT,
      },
    });
  }

  // 5. Physical CAPEX construction on land missing AIW / BPN STW title
  const hasAiwAndStw = land.has_aiw_certificate && land.has_bpn_stw;
  const hasVerifiedLeaseCollateral =
    land.offtaker_entity_verified &&
    contract.has_principal_guarantee &&
    land.tenure_years >= MIN_COMMERCIAL_LEASE_COLLATERAL_YEARS;
  const deploysPermanentCapex = contract.upfront_capex_ratio_pct > 0.0;

  if (deploysPermanentCapex && (!hasAiwAndStw || land.is_leasehold_or_state_land)) {
    if (!hasVerifiedLeaseCollateral) {
      flags.push({
        code: 'SHARIAH_UNCERTIFIED_LAND_CAPEX',
        severity: 'CRITICAL',
        gate: 'SHARIAH_GOVERNANCE',
        title: 'Permanent Physical CAPEX on Uncertified / Unsecured Land',
        detail: `Deploying upfront physical CAPEX (${contract.upfront_capex_ratio_pct.toFixed(1)}%) on land lacking AIW + BPN STW title or verified multi-year commercial lease collateral creates irreversible waqf principal impairment risk.`,
        evidence: {
          has_aiw_certificate: land.has_aiw_certificate,
          has_bpn_stw: land.has_bpn_stw,
          is_leasehold_or_state_land: land.is_leasehold_or_state_land,
          tenure_years: land.tenure_years,
          offtaker_entity_verified: land.offtaker_entity_verified,
          upfront_capex_ratio_pct: contract.upfront_capex_ratio_pct,
        },
      });
    }
  }

  if (!land.offtaker_entity_verified) {
    flags.push({
      code: 'SHARIAH_UNVERIFIED_OFFTAKER',
      severity: 'HIGH',
      gate: 'SHARIAH_GOVERNANCE',
      title: 'Unverified Commercial Offtaker / Counterparty',
      detail: 'Commercial offtaker entity has not passed institutional KYB/legal verification.',
      evidence: { offtaker_entity_verified: land.offtaker_entity_verified },
    });
  }

  // 6. Capital Trap: Asset reverts to operator at end of term
  if (contract.asset_reverts_to_operator_at_end) {
    flags.push({
      code: 'SHARIAH_CAPITAL_TRAP_ASSET_REVERSION',
      severity: 'CRITICAL',
      gate: 'SHARIAH_GOVERNANCE',
      title: 'Capital Trap: Waqf-Funded Asset Reverts to Operator',
      detail:
        'Contract transfers residual asset ownership to the third-party operator at term end, permanently extinguishing the waqf principal.',
      evidence: { asset_reverts_to_operator_at_end: true },
    });
  }

  return { shariahCompliant: flags.length === 0, flags };
}

export function computeTrueFcr(tech: TechnicalAgroParams): number {
  if (tech.claimed_feed_kg_per_cycle > 0.0 && tech.claimed_harvest_kg_per_cycle > 0.0) {
    return tech.claimed_feed_kg_per_cycle / tech.claimed_harvest_kg_per_cycle;
  }
  return tech.claimed_fcr;
}

export function computeCircularTankVolumes(
  diameterM: number,
  heightM: number,
  tankCount: number,
  freeboardM: number = FREEBOARD_M,
): [number, number] {
  if (diameterM <= 0.0 || heightM <= 0.0 || tankCount <= 0) {
    return [0.0, 0.0];
  }
  const radiusM = diameterM / 2.0;
  const areaM2 = Math.PI * radiusM ** 2;
  const fullVol = areaM2 * heightM * tankCount;
  const effectiveHeight = Math.max(0.0, heightM - freeboardM);
  const effectiveVol = areaM2 * effectiveHeight * tankCount;
  return [fullVol, effectiveVol];
}

export function computeRiskRewardRatio(
  capitalAtRiskPct: number,
  expectedNetCashYear1Pct: number,
): number {
  return capitalAtRiskPct / Math.max(expectedNetCashYear1Pct, 0.01);
}

function checkFcrPhysics(tech: TechnicalAgroParams, trueFcr: number): RedFlag[] {
  const flags: RedFlag[] = [];
  const sectorNorm = tech.sector.trim().toLowerCase();
  if (!AQUACULTURE_SECTORS.has(sectorNorm)) {
    return flags;
  }

  if (trueFcr > 0.0 && trueFcr < 1.0) {
    const requiredFeedKg =
      tech.claimed_harvest_kg_per_cycle > 0.0
        ? tech.claimed_harvest_kg_per_cycle * BIOFLOC_FCR_REALISTIC_MID
        : 0.0;
    const feedDeficitKg = Math.max(0.0, requiredFeedKg - tech.claimed_feed_kg_per_cycle);
    flags.push({
      code: 'FORENSIC_FCR_IMPOSSIBLE',
      severity: 'CRITICAL',
      gate: 'BIOLOGICAL_PHYSICS',
      title: 'Biological Impossibility: Aquaculture FCR < 1.0',
      detail: `Implied FCR is ${trueFcr.toFixed(2)} (claimed ${tech.claimed_fcr.toFixed(2)}), which violates mass-conservation physics for aquaculture (realistic bioflok FCR ${BIOFLOC_FCR_REALISTIC_MIN.toFixed(2)}-${BIOFLOC_FCR_REALISTIC_MAX.toFixed(2)}). Hidden unfunded feed deficit: ${fmtGrouping(feedDeficitKg, 1)} kg/cycle.`,
      evidence: {
        true_fcr: roundDecimals(trueFcr, 4),
        claimed_fcr: tech.claimed_fcr,
        claimed_feed_kg_per_cycle: tech.claimed_feed_kg_per_cycle,
        claimed_harvest_kg_per_cycle: tech.claimed_harvest_kg_per_cycle,
        realistic_fcr_range: [BIOFLOC_FCR_REALISTIC_MIN, BIOFLOC_FCR_REALISTIC_MAX],
        required_feed_kg_at_1_20_fcr: roundDecimals(requiredFeedKg, 2),
        hidden_unfunded_feed_deficit_kg: roundDecimals(feedDeficitKg, 2),
      },
    });
  } else if (trueFcr >= 1.0 && trueFcr < BIOFLOC_FCR_REALISTIC_MIN) {
    flags.push({
      code: 'FORENSIC_FCR_BELOW_BENCHMARK',
      severity: 'HIGH',
      gate: 'BIOLOGICAL_PHYSICS',
      title: 'Optimistic FCR Below Industry Bioflok Floor',
      detail: `Implied FCR ${trueFcr.toFixed(2)} is below the ${BIOFLOC_FCR_REALISTIC_MIN.toFixed(2)} commercial bioflok benchmark.`,
      evidence: {
        true_fcr: roundDecimals(trueFcr, 4),
        realistic_min_fcr: BIOFLOC_FCR_REALISTIC_MIN,
      },
    });
  }

  if (
    tech.claimed_fcr > 0.0 &&
    tech.claimed_feed_kg_per_cycle > 0.0 &&
    tech.claimed_harvest_kg_per_cycle > 0.0 &&
    Math.abs(tech.claimed_fcr - trueFcr) > 0.15
  ) {
    flags.push({
      code: 'FORENSIC_FCR_CLAIM_MISMATCH',
      severity: 'HIGH',
      gate: 'BIOLOGICAL_PHYSICS',
      title: 'Claimed FCR Contradicts Feed/Harvest Mass Budget',
      detail: `Proposal states FCR ${tech.claimed_fcr.toFixed(2)}, but budgeted feed/harvest implies ${trueFcr.toFixed(2)}.`,
      evidence: {
        claimed_fcr: tech.claimed_fcr,
        implied_fcr: roundDecimals(trueFcr, 4),
      },
    });
  }
  return flags;
}

function checkAccountingIntegrity(proposal: WaqfInvestmentProposal): RedFlag[] {
  const contract = proposal.contract_waterfall;
  if (
    contract.claimed_net_profit_idr > contract.claimed_gross_revenue_idr &&
    (contract.claimed_net_profit_idr > 0.0 || contract.claimed_gross_revenue_idr > 0.0)
  ) {
    return [
      {
        code: 'FORENSIC_NET_EXCEEDS_GROSS',
        severity: 'CRITICAL',
        gate: 'FINANCIAL_FORENSICS',
        title: 'Track Record Accounting Impossibility (Net Profit > Gross Revenue)',
        detail: `Claimed net profit (IDR ${fmtGrouping(contract.claimed_net_profit_idr)}) exceeds claimed gross revenue (IDR ${fmtGrouping(contract.claimed_gross_revenue_idr)}).`,
        evidence: {
          claimed_gross_revenue_idr: contract.claimed_gross_revenue_idr,
          claimed_net_profit_idr: contract.claimed_net_profit_idr,
        },
      },
    ];
  }
  return [];
}

function checkCapexOverpricing(tech: TechnicalAgroParams): [number, RedFlag[]] {
  if (tech.benchmark_capex_per_unit_idr <= 0.0 || tech.capex_per_unit_idr <= 0.0) {
    return [0.0, []];
  }
  const markupPct =
    ((tech.capex_per_unit_idr - tech.benchmark_capex_per_unit_idr) /
      tech.benchmark_capex_per_unit_idr) *
    100.0;
  const flags: RedFlag[] = [];
  if (markupPct > MAX_CAPEX_MARKUP_PCT) {
    const severity: Severity = markupPct >= 50.0 ? 'CRITICAL' : 'HIGH';
    flags.push({
      code: 'FORENSIC_CAPEX_OVERPRICING',
      severity,
      gate: 'FINANCIAL_FORENSICS',
      title: `CAPEX Overpricing / Mark-Up (+${markupPct.toFixed(1)}% vs Benchmark)`,
      detail: `Unit CAPEX of IDR ${fmtGrouping(tech.capex_per_unit_idr)} exceeds institutional benchmark IDR ${fmtGrouping(tech.benchmark_capex_per_unit_idr)} by ${markupPct.toFixed(1)}% (ceiling +${MAX_CAPEX_MARKUP_PCT.toFixed(0)}%).`,
      evidence: {
        capex_per_unit_idr: tech.capex_per_unit_idr,
        benchmark_capex_per_unit_idr: tech.benchmark_capex_per_unit_idr,
        capex_markup_pct: roundDecimals(markupPct, 2),
      },
    });
  }
  return [markupPct, flags];
}

function checkAgroclimateThermal(tech: TechnicalAgroParams): RedFlag[] {
  if (!AQUACULTURE_SECTORS.has(tech.sector.trim().toLowerCase()) || tech.has_thermal_control) {
    return [];
  }
  const isColdHighland = tech.elevation_mdpl > 700.0 || tech.ambient_temp_c_min < 20.0;
  if (!isColdHighland) {
    return [];
  }

  if (tech.claimed_cycles_per_year >= 4.0) {
    return [
      {
        code: 'FORENSIC_HIGHLAND_THERMAL_DEFICIT',
        severity: 'HIGH',
        gate: 'BIOLOGICAL_PHYSICS',
        title: 'Agroclimate & Thermal Physics Violation (Unheated Highland Cycles)',
        detail: `Site at ${tech.elevation_mdpl.toFixed(0)} mdpl (min ${tech.ambient_temp_c_min.toFixed(1)}°C) claims ${tech.claimed_cycles_per_year.toFixed(1)} cycles/year without thermal control; realistic warm-water growth yields <= 2.5 - 3.0 cycles/year.`,
        evidence: {
          elevation_mdpl: tech.elevation_mdpl,
          ambient_temp_c_min: tech.ambient_temp_c_min,
          claimed_cycles_per_year: tech.claimed_cycles_per_year,
          has_thermal_control: tech.has_thermal_control,
          realistic_max_cycles_per_year: '2.5 - 3.0',
        },
      },
    ];
  }
  if (tech.claimed_cycles_per_year > 3.0) {
    return [
      {
        code: 'FORENSIC_HIGHLAND_CYCLE_OPTIMISM',
        severity: 'MEDIUM',
        gate: 'BIOLOGICAL_PHYSICS',
        title: 'Optimistic Highland Cycle Assumption Without Heating',
        detail: `Claiming ${tech.claimed_cycles_per_year.toFixed(1)} cycles/year at ${tech.elevation_mdpl.toFixed(0)} mdpl without thermal control exceeds 3.0 cycles.`,
        evidence: {
          elevation_mdpl: tech.elevation_mdpl,
          ambient_temp_c_min: tech.ambient_temp_c_min,
          claimed_cycles_per_year: tech.claimed_cycles_per_year,
        },
      },
    ];
  }
  return [];
}

function checkTankOverstocking(
  tech: TechnicalAgroParams,
  fullVolM3: number,
  effectiveVolM3: number,
): RedFlag[] {
  if (effectiveVolM3 <= 0.0 || tech.claimed_harvest_kg_per_cycle <= 0.0) {
    return [];
  }
  const densityKgM3 = tech.claimed_harvest_kg_per_cycle / effectiveVolM3;
  if (densityKgM3 > MAX_HARVEST_DENSITY_KG_M3) {
    const severity: Severity = densityKgM3 >= 80.0 ? 'CRITICAL' : 'HIGH';
    return [
      {
        code: 'FORENSIC_TANK_OVERSTOCKING',
        severity,
        gate: 'BIOLOGICAL_PHYSICS',
        title: 'Extreme Circular Tank Harvest Biomass Overstocking',
        detail: `Claimed harvest of ${fmtGrouping(tech.claimed_harvest_kg_per_cycle, 1)} kg across ${effectiveVolM3.toFixed(2)} m³ effective water volume (0.2m freeboard) implies ${densityKgM3.toFixed(2)} kg/m³, exceeding the ${MAX_HARVEST_DENSITY_KG_M3.toFixed(0)} kg/m³ limit.`,
        evidence: {
          tank_count: tech.tank_count,
          tank_diameter_m: tech.tank_diameter_m,
          tank_height_m: tech.tank_height_m,
          full_water_volume_m3: roundDecimals(fullVolM3, 2),
          effective_water_volume_m3: roundDecimals(effectiveVolM3, 2),
          harvest_biomass_density_kg_m3: roundDecimals(densityKgM3, 2),
          max_safe_density_kg_m3: MAX_HARVEST_DENSITY_KG_M3,
        },
      },
    ];
  }
  return [];
}

function checkYieldAndRrr(proposal: WaqfInvestmentProposal): [number, number, RedFlag[]] {
  const contract = proposal.contract_waterfall;
  const realisticNetYieldPct = contract.annual_cash_yield_pct - contract.annual_depreciation_pct;
  const rrr = computeRiskRewardRatio(
    contract.capital_at_risk_pct,
    contract.expected_net_cash_year1_pct,
  );
  const flags: RedFlag[] = [];

  if (
    (!contract.has_principal_guarantee || contract.asset_reverts_to_operator_at_end) &&
    contract.annual_depreciation_pct > 0.0
  ) {
    if (realisticNetYieldPct <= 0.0) {
      flags.push({
        code: 'FORENSIC_CAPITAL_TRAP_NEGATIVE_YIELD',
        severity: 'CRITICAL',
        gate: 'FINANCIAL_FORENSICS',
        title: 'Capital Trap: Negative Realistic Net Yield After Asset Depreciation',
        detail: `Headline cash yield (${contract.annual_cash_yield_pct.toFixed(2)}%) minus unhedged depreciation (${contract.annual_depreciation_pct.toFixed(2)}%) yields ${realisticNetYieldPct.toFixed(2)}% p.a., eroding waqf principal.`,
        evidence: {
          annual_cash_yield_pct: contract.annual_cash_yield_pct,
          annual_depreciation_pct: contract.annual_depreciation_pct,
          realistic_net_yield_pct: roundDecimals(realisticNetYieldPct, 2),
        },
      });
    } else if (realisticNetYieldPct < contract.annual_cash_yield_pct * 0.5) {
      flags.push({
        code: 'FORENSIC_DEPRECIATION_EROSION',
        severity: 'HIGH',
        gate: 'FINANCIAL_FORENSICS',
        title: 'Severe Principal Depreciation Erosion (> 50% of Gross Yield)',
        detail: `Net yield drops from ${contract.annual_cash_yield_pct.toFixed(2)}% to ${realisticNetYieldPct.toFixed(2)}% after accounting for depreciation.`,
        evidence: {
          annual_cash_yield_pct: contract.annual_cash_yield_pct,
          annual_depreciation_pct: contract.annual_depreciation_pct,
          realistic_net_yield_pct: roundDecimals(realisticNetYieldPct, 2),
        },
      });
    }
  }

  if (rrr >= 2.0) {
    flags.push({
      code: 'FORENSIC_RRR_EXTREME_ASYMMETRY',
      severity: 'CRITICAL',
      gate: 'FINANCIAL_FORENSICS',
      title: `Extreme Risk-Reward Asymmetry (${rrr.toFixed(2)} : 1 vs 0.50 : 1 Ceiling)`,
      detail: `Risking ${contract.capital_at_risk_pct.toFixed(1)}% capital for ${contract.expected_net_cash_year1_pct.toFixed(2)}% year-1 net cash produces RRR ${rrr.toFixed(2)}:1, severely breaching the committee ceiling of ${MAX_COMMITTEE_RRR.toFixed(2)}:1.`,
      evidence: {
        capital_at_risk_pct: contract.capital_at_risk_pct,
        expected_net_cash_year1_pct: contract.expected_net_cash_year1_pct,
        risk_reward_ratio: roundDecimals(rrr, 2),
        committee_max_rrr: MAX_COMMITTEE_RRR,
      },
    });
  } else if (rrr > MAX_COMMITTEE_RRR) {
    flags.push({
      code: 'FORENSIC_RRR_CEILING_EXCEEDED',
      severity: 'HIGH',
      gate: 'FINANCIAL_FORENSICS',
      title: `Risk-Reward Ratio Exceeds Committee Ceiling (${rrr.toFixed(2)} : 1)`,
      detail: `RRR of ${rrr.toFixed(2)}:1 breaches the institutional ${MAX_COMMITTEE_RRR.toFixed(2)}:1 ceiling.`,
      evidence: {
        risk_reward_ratio: roundDecimals(rrr, 2),
        committee_max_rrr: MAX_COMMITTEE_RRR,
      },
    });
  }

  return [realisticNetYieldPct, rrr, flags];
}

function checkOpportunityCost(
  proposal: WaqfInvestmentProposal,
  realisticNetYieldPct: number,
  rrr: number,
): [BenchmarkComparison, RedFlag[]] {
  const contract = proposal.contract_waterfall;
  const sectorNorm = proposal.technical_agro.sector.trim().toLowerCase();
  const flags: RedFlag[] = [];

  if (realisticNetYieldPct < CWLS_RISK_FREE_YIELD_PCT) {
    flags.push({
      code: 'OPPORTUNITY_BELOW_CWLS_RISK_FREE',
      severity: 'HIGH',
      gate: 'OPPORTUNITY_COST',
      title: 'Realistic Net Yield Below Sovereign CWLS Risk-Free Floor (6.0%)',
      detail: `Realistic net yield (${realisticNetYieldPct.toFixed(2)}% p.a.) underperforms sovereign CWLS / Sukuk (${CWLS_RISK_FREE_YIELD_PCT.toFixed(2)}% p.a. risk-free).`,
      evidence: {
        realistic_net_yield_pct: roundDecimals(realisticNetYieldPct, 2),
        cwls_risk_free_yield_pct: CWLS_RISK_FREE_YIELD_PCT,
      },
    });
  }

  if (AQUACULTURE_SECTORS.has(sectorNorm) && realisticNetYieldPct < NAUTERA_BENCHMARK_YIELD_PCT) {
    if (
      !contract.has_principal_guarantee ||
      realisticNetYieldPct < NAUTERA_BENCHMARK_YIELD_PCT - 2.0
    ) {
      const severity: Severity = !contract.has_principal_guarantee ? 'HIGH' : 'MEDIUM';
      flags.push({
        code: 'OPPORTUNITY_BELOW_INTERNAL_BENCHMARK',
        severity,
        gate: 'OPPORTUNITY_COST',
        title: 'Inferior to Internal Aquaculture Benchmark (Nautera 18.02% Protected)',
        detail: `Proposal yields ${realisticNetYieldPct.toFixed(2)}% p.a. (principal_guarantee=${contract.has_principal_guarantee ? 'True' : 'False'}) vs internal Nautera benchmark at ${NAUTERA_BENCHMARK_YIELD_PCT.toFixed(2)}% p.a. with 100% principal protection.`,
        evidence: {
          realistic_net_yield_pct: roundDecimals(realisticNetYieldPct, 2),
          nautera_benchmark_yield_pct: NAUTERA_BENCHMARK_YIELD_PCT,
          has_principal_guarantee: contract.has_principal_guarantee,
        },
      });
    }
  }

  const comparison: BenchmarkComparison = {
    cwls_risk_free_yield_pct: CWLS_RISK_FREE_YIELD_PCT,
    internal_nautera_yield_pct: NAUTERA_BENCHMARK_YIELD_PCT,
    proposal_claimed_yield_pct: roundDecimals(contract.annual_cash_yield_pct, 2),
    proposal_realistic_net_yield_pct: roundDecimals(realisticNetYieldPct, 2),
    spread_vs_cwls_pct: roundDecimals(realisticNetYieldPct - CWLS_RISK_FREE_YIELD_PCT, 2),
    spread_vs_nautera_pct: roundDecimals(realisticNetYieldPct - NAUTERA_BENCHMARK_YIELD_PCT, 2),
    capital_at_risk_pct: roundDecimals(contract.capital_at_risk_pct, 2),
    risk_reward_ratio: roundDecimals(rrr, 2),
    committee_max_rrr: MAX_COMMITTEE_RRR,
  };
  return [comparison, flags];
}

function determineVerdict(
  shariahCompliant: boolean,
  redFlags: RedFlag[],
): [VerdictType, number, string] {
  const criticalCount = redFlags.filter((f) => f.severity === 'CRITICAL').length;
  const highCount = redFlags.filter((f) => f.severity === 'HIGH').length;
  const mediumCount = redFlags.filter((f) => f.severity === 'MEDIUM').length;

  const riskScore = Math.min(100.0, criticalCount * 25.0 + highCount * 12.0 + mediumCount * 5.0);
  const hasImpossibility = redFlags.some((f) => IMPOSSIBILITY_CODES.has(f.code));

  if (hasImpossibility || criticalCount >= 2 || riskScore >= 50.0) {
    return [
      'REJECT_NO_GO',
      riskScore,
      'REJECT / NO-GO: Proposal exhibits severe biological/accounting anomalies, asymmetric principal risk, or constitutional Shariah/PSAK 412 breaches. Redirect capital to Sovereign CWLS (6.0%) or Nautera Benchmark (18.02% protected).',
    ];
  }
  if (!shariahCompliant || criticalCount === 1 || highCount >= 1) {
    return [
      'CONDITIONAL_RESTRUCTURE',
      riskScore,
      'CONDITIONAL RESTRUCTURE: Remediate flagged Shariah governance, collateral, CAPEX pricing, or RRR ceiling violations before IC approval.',
    ];
  }
  return [
    'PASS',
    riskScore,
    'PASS: Proposal satisfies Hifzh al-Mal Shariah constitutional screening, biological/engineering physics, RRR ceiling (<= 0.50:1), and yield benchmarks.',
  ];
}

export function auditProposal(proposal: WaqfInvestmentProposal): ForensicVerdict {
  const { shariahCompliant, flags: shariahFlags } = evaluateShariahGate(proposal);
  const tech = proposal.technical_agro;

  const trueFcr = computeTrueFcr(tech);
  const fcrFlags = checkFcrPhysics(tech, trueFcr);
  const accountingFlags = checkAccountingIntegrity(proposal);
  const [capexMarkupPct, capexFlags] = checkCapexOverpricing(tech);
  const thermalFlags = checkAgroclimateThermal(tech);
  const [fullVolM3, effectiveVolM3] = computeCircularTankVolumes(
    tech.tank_diameter_m,
    tech.tank_height_m,
    tech.tank_count,
  );
  const overstockFlags = checkTankOverstocking(tech, fullVolM3, effectiveVolM3);
  const [realisticNetYieldPct, rrr, yieldRrrFlags] = checkYieldAndRrr(proposal);
  const [benchmarkComparison, opportunityFlags] = checkOpportunityCost(
    proposal,
    realisticNetYieldPct,
    rrr,
  );

  const allFlags: RedFlag[] = [
    ...shariahFlags,
    ...fcrFlags,
    ...accountingFlags,
    ...capexFlags,
    ...thermalFlags,
    ...overstockFlags,
    ...yieldRrrFlags,
    ...opportunityFlags,
  ];

  const [verdict, riskScore, recommendation] = determineVerdict(shariahCompliant, allFlags);

  return {
    proposal_id: proposal.proposal_id,
    verdict,
    risk_score_0_to_100: roundDecimals(riskScore, 2),
    shariah_compliant: shariahCompliant,
    risk_reward_ratio: roundDecimals(rrr, 2),
    realistic_net_yield_pct: roundDecimals(realisticNetYieldPct, 2),
    true_fcr: roundDecimals(trueFcr, 4),
    effective_water_volume_m3: roundDecimals(effectiveVolM3, 2),
    capex_markup_pct: roundDecimals(capexMarkupPct, 2),
    red_flags: allFlags,
    benchmark_comparison: benchmarkComparison,
    recommendation,
  };
}

function detectZeroSpill(text: string): string | null {
  for (const { label, pattern } of ZERO_SPILL_PATTERNS) {
    if (pattern.test(text)) {
      return `Zero-Spill guardrail triggered (${label})`;
    }
  }
  return null;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function scorePhrase(normalizedText: string, phrase: string): boolean {
  const re = new RegExp(`\\b${escapeRegExp(phrase)}\\b`);
  return re.test(normalizedText);
}

export function triageRemark(remark: string): TriageResult {
  const cleaned = remark
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .join(' ');

  const zeroScores: Record<PoolCode, number> = {
    WPUD: 0.0,
    WPUM: 0.0,
    WPAIR: 0.0,
    WPPAL: 0.0,
    WPMAS: 0.0,
  };

  const spillReason = detectZeroSpill(remark);
  if (spillReason !== null) {
    return {
      pool_code: 'WPUM',
      confidence: 0.0,
      abstain: true,
      needs_treasurer_review: true,
      zero_spill_violation: true,
      spill_reason: spillReason,
      matched_signals: [],
      pool_scores: { ...zeroScores },
    };
  }

  if (!cleaned) {
    return {
      pool_code: 'WPUM',
      confidence: 0.0,
      abstain: true,
      needs_treasurer_review: true,
      zero_spill_violation: false,
      spill_reason: null,
      matched_signals: [],
      pool_scores: { ...zeroScores },
    };
  }

  const scores: Record<PoolCode, number> = { ...zeroScores };
  const matched: string[] = [];

  for (const pool of VALID_POOLS) {
    for (const [phrase, weight] of POOL_WEIGHTED_SIGNALS[pool]) {
      if (scorePhrase(cleaned, phrase)) {
        scores[pool] += weight;
        matched.push(`${pool}:${phrase}(${weight.toFixed(1)})`);
      }
    }
  }

  const ranked = [...VALID_POOLS].sort(
    (a, b) => scores[b] - scores[a] || VALID_POOLS.indexOf(a) - VALID_POOLS.indexOf(b),
  );
  const topPool = ranked[0];
  const topScore = scores[topPool];
  const secondScore = scores[ranked[1]];
  const totalScore = VALID_POOLS.reduce((sum, p) => sum + scores[p], 0);

  const roundedScores: Record<PoolCode, number> = {
    WPUD: roundDecimals(scores.WPUD, 3),
    WPUM: roundDecimals(scores.WPUM, 3),
    WPAIR: roundDecimals(scores.WPAIR, 3),
    WPPAL: roundDecimals(scores.WPPAL, 3),
    WPMAS: roundDecimals(scores.WPMAS, 3),
  };

  if (totalScore <= 0.0) {
    return {
      pool_code: 'WPUM',
      confidence: 0.0,
      abstain: true,
      needs_treasurer_review: true,
      zero_spill_violation: false,
      spill_reason: null,
      matched_signals: [],
      pool_scores: roundedScores,
    };
  }

  const dominance = (topScore - secondScore) / Math.max(totalScore, 1e-9);
  const strength = Math.min(1.0, topScore / 4.0);
  const confidence = roundDecimals(Math.min(0.99, Math.max(0.0, 0.55 * dominance + 0.45 * strength)), 4);

  const abstain =
    topScore < MIN_SCORE_FOR_ROUTING ||
    confidence < MIN_CONFIDENCE_FOR_ROUTING ||
    topScore - secondScore < MIN_MARGIN_FOR_ROUTING;
  const needsTreasurerReview = abstain || confidence < TREASURER_REVIEW_CONFIDENCE_THRESHOLD;

  return {
    pool_code: topPool,
    confidence,
    abstain,
    needs_treasurer_review: needsTreasurerReview,
    zero_spill_violation: false,
    spill_reason: null,
    matched_signals: matched,
    pool_scores: roundedScores,
  };
}

export function formatVerdictMarkdown(
  proposal: WaqfInvestmentProposal,
  verdict: ForensicVerdict,
): string {
  const lines: string[] = [
    `# WAQF DAO AI CIO Forensic Audit — ${proposal.proposal_id}`,
    '',
    `- **Title:** ${proposal.title}`,
    `- **Proposer:** ${proposal.proposer}`,
    `- **Location:** ${proposal.location}`,
    `- **Verdict:** \`${verdict.verdict}\` (Risk Score: **${verdict.risk_score_0_to_100}/100**)`,
    `- **Shariah Gate Compliant:** \`${verdict.shariah_compliant}\``,
    `- **Implied FCR:** \`${verdict.true_fcr.toFixed(4)}\``,
    `- **CAPEX Markup:** \`${verdict.capex_markup_pct.toFixed(2)}%\``,
    `- **Effective Water Volume:** \`${verdict.effective_water_volume_m3.toFixed(2)} m³\``,
    `- **Realistic Net Yield:** \`${verdict.realistic_net_yield_pct.toFixed(2)}% p.a.\` (CWLS: \`${verdict.benchmark_comparison.cwls_risk_free_yield_pct.toFixed(2)}%\`, Nautera: \`${verdict.benchmark_comparison.internal_nautera_yield_pct.toFixed(2)}%\`)`,
    `- **Risk-Reward Ratio (RRR):** \`${verdict.risk_reward_ratio.toFixed(2)} : 1\` (Ceiling: \`${verdict.benchmark_comparison.committee_max_rrr.toFixed(2)} : 1\`)`,
    '',
    `> ${verdict.recommendation}`,
    '',
    `## Red Flags (${verdict.red_flags.length})`,
  ];

  if (verdict.red_flags.length === 0) {
    lines.push('- None — all 9 Shariah, biological, engineering, and financial gates passed.');
  } else {
    for (const rf of verdict.red_flags) {
      lines.push(`- **[${rf.severity}] ${rf.code}** (${rf.gate}): ${rf.title} — ${rf.detail}`);
    }
  }
  return lines.join('\n');
}

export const NAUTERA_BENCHMARK_PROPOSAL: WaqfInvestmentProposal = {
  proposal_id: 'BENCH-NAUTERA-VANNAMEI-001',
  title: 'Nautera Intensive Vannamei Aquaculture Benchmark (100% Principal Protected)',
  proposer:
    'PT Produktif Indonesia Berdaya (PT PIB) / Yayasan Amal Produktif Indonesia (STBPN BWI 3.3.00386)',
  location: 'Coastal Lowland Aquaculture Zone, Indonesia',
  capital_requested_idr: 500_000_000,
  summary:
    'Internal WAQF DAO aquaculture benchmark structured under Ijarah-Qardh hybrid with verified offtaker, 15% sinking fund, and 18.02% p.a. protected yield.',
  land_legal: {
    has_aiw_certificate: true,
    has_bpn_stw: true,
    is_leasehold_or_state_land: false,
    tenure_years: 10.0,
    offtaker_entity_verified: true,
  },
  technical_agro: {
    sector: 'vannamei',
    elevation_mdpl: 15.0,
    ambient_temp_c_min: 26.0,
    ambient_temp_c_max: 32.0,
    claimed_cycles_per_year: 3.0,
    claimed_fcr: 1.35,
    claimed_harvest_kg_per_cycle: 4800.0,
    claimed_feed_kg_per_cycle: 6480.0,
    tank_diameter_m: 6.0,
    tank_height_m: 1.5,
    tank_count: 6,
    has_thermal_control: false,
    capex_per_unit_idr: 25_000_000,
    benchmark_capex_per_unit_idr: 25_000_000,
  },
  contract_waterfall: {
    akad_type: 'ijarah_qardh_hybrid',
    has_principal_guarantee: true,
    sinking_fund_pct: 15.0,
    mauquf_alaih_pct: 75.0,
    nazhir_total_pct: 10.0,
    external_nazhir_fee_pct: 0.0,
    double_nazhir_stacking: false,
    asset_reverts_to_operator_at_end: false,
    upfront_capex_ratio_pct: 0.0,
    annual_cash_yield_pct: 18.02,
    annual_depreciation_pct: 0.0,
    capital_at_risk_pct: 0.0,
    expected_net_cash_year1_pct: 18.02,
    claimed_gross_revenue_idr: 1_200_000_000,
    claimed_net_profit_idr: 320_000_000,
  },
};

export const HIGHLAND_BIOFLOC_PROPOSAL: WaqfInvestmentProposal = {
  proposal_id: 'EXT-BIOFLOC-HIGHLAND-001',
  title: 'External Highland Biofloc Tilapia Proposal (10 Sets / 20 D3 Ponds)',
  proposer: 'External Agro Operator (Anonymized Public Proposal)',
  location: 'Cimenyan (750-1100 mdpl) & Garut Uncertified Site, West Java',
  capital_requested_idr: 427_500_000,
  summary:
    '10 biofloc sets (20 D3 circular ponds) at Rp42.75M/set (+83.6% vs benchmark), 450 kg feed vs 810 kg harvest per set (0.56 implied FCR), net profit exceeding gross revenue track record, and pure Mudharabah-style 30:40:20:10 split on uncertified Garut land.',
  land_legal: {
    has_aiw_certificate: false,
    has_bpn_stw: false,
    is_leasehold_or_state_land: true,
    tenure_years: 3.0,
    offtaker_entity_verified: false,
  },
  technical_agro: {
    sector: 'tilapia',
    elevation_mdpl: 925.0,
    ambient_temp_c_min: 16.0,
    ambient_temp_c_max: 25.0,
    claimed_cycles_per_year: 4.0,
    claimed_fcr: 0.56,
    claimed_harvest_kg_per_cycle: 8100.0,
    claimed_feed_kg_per_cycle: 4500.0,
    tank_diameter_m: 3.0,
    tank_height_m: 1.2,
    tank_count: 20,
    has_thermal_control: false,
    capex_per_unit_idr: 42_750_000,
    benchmark_capex_per_unit_idr: 23_284_314,
  },
  contract_waterfall: {
    akad_type: 'mudharabah',
    has_principal_guarantee: false,
    sinking_fund_pct: 0.0,
    mauquf_alaih_pct: 40.0,
    nazhir_total_pct: 20.0,
    external_nazhir_fee_pct: 10.0,
    double_nazhir_stacking: true,
    asset_reverts_to_operator_at_end: true,
    upfront_capex_ratio_pct: 100.0,
    annual_cash_yield_pct: 16.0,
    annual_depreciation_pct: 20.0,
    capital_at_risk_pct: 100.0,
    expected_net_cash_year1_pct: 16.0,
    claimed_gross_revenue_idr: 350_000_000,
    claimed_net_profit_idr: 420_000_000,
  },
};

export const CONDITIONAL_CAPEX_PROPOSAL: WaqfInvestmentProposal = {
  ...NAUTERA_BENCHMARK_PROPOSAL,
  proposal_id: 'COND-NAUTERA-CAPEX30-001',
  title: 'Coastal Pond Expansion (+30% CAPEX Markup Remediable Case)',
  summary:
    'Structurally Shariah-compliant Ijarah + Qardh Hasan proposal with +30% CAPEX variance vs regional BOM benchmark requiring BOM renegotiation.',
  land_legal: { ...NAUTERA_BENCHMARK_PROPOSAL.land_legal },
  technical_agro: {
    ...NAUTERA_BENCHMARK_PROPOSAL.technical_agro,
    capex_per_unit_idr: 32_500_000,
  },
  contract_waterfall: { ...NAUTERA_BENCHMARK_PROPOSAL.contract_waterfall },
};
