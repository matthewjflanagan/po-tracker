import { useState, useMemo, useEffect } from 'react'

// ─── Date helpers (no external deps) ────────────────────────────────────────
const TODAY = new Date()
TODAY.setHours(0, 0, 0, 0)

function addDays(date, n) {
  const d = new Date(date)
  d.setDate(d.getDate() + n)
  return d
}
function diffDays(a, b) {
  const A = new Date(a); A.setHours(0,0,0,0)
  const B = new Date(b); B.setHours(0,0,0,0)
  return Math.round((B - A) / 86400000)
}
function isoDate(d) { return new Date(d).toISOString().split('T')[0] }
function fmtDate(s) {
  if (!s) return '—'
  const d = new Date(s)
  return isNaN(d) ? '—' : d.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: '2-digit' })
}
function fmtLong(s) {
  if (!s) return ''
  const d = new Date(s)
  return isNaN(d) ? '' : d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
}
const d = (n) => isoDate(addDays(TODAY, n))

// ─── Business logic ──────────────────────────────────────────────────────────
function calcExpected(issueDate, leadDays) {
  if (!issueDate || !leadDays) return ''
  return isoDate(addDays(new Date(issueDate), +leadDays))
}

// Status is always derived fresh — never stale even after localStorage reload
function deriveStatus(po) {
  if (po.actualDelivery) return 'Delivered'
  const exp = new Date(po.expectedDelivery)
  const ms  = new Date(po.milestoneDate)
  if (isNaN(exp) || isNaN(ms)) return 'On Track'
  if (exp > ms) return 'Late'
  if (TODAY > ms) return 'Late'
  return diffDays(exp, ms) <= 14 ? 'At Risk' : 'On Track'
}

function daysToMilestone(po) {
  if (!po.milestoneDate) return null
  return diffDays(TODAY, new Date(po.milestoneDate))
}

// ─── Seed data ───────────────────────────────────────────────────────────────
// 12 nuclear structural procurement POs covering raw materials and components.
// Dates are relative to today so the dashboard always looks live.
// Commodities are source materials — steel sections, plate, conduit, fasteners, etc.
const RAW_SEED = [
  { id:'po-001', poNumber:'NUC-STL-0441', commodity:'W14x90 Wide Flange Sections — Nuclear Island Steel',       supplier:'POSCO',             wbsCode:'NUC-STRUCT-2.3.1', wbsDescription:'Nuclear Island Structural Steel Supply',       milestoneDate:d(45),  poIssueDate:d(-112), supplierLeadTimeDays:140, actualDelivery:null,  notes:'Mill certs received. Vessel en route — ETA on schedule.' },
  { id:'po-002', poNumber:'NUC-STL-0442', commodity:'HSS 8x8x1/2 Columns & HSS Bracing — Turbine Bldg',        supplier:'POSCO',             wbsCode:'NUC-STRUCT-2.4.2', wbsDescription:'Turbine Building Structural Frame',            milestoneDate:d(10),  poIssueDate:d(-105), supplierLeadTimeDays:112, actualDelivery:null,  notes:'Customs clearance delayed at Port of Savannah — escalated to freight broker.' },
  { id:'po-003', poNumber:'NUC-STL-0465', commodity:'A36 Steel Bar Grating & Structural Handrail Tube',         supplier:'POSCO',             wbsCode:'NUC-STRUCT-2.3.4', wbsDescription:'Nuclear Island Platform & Access Steel',       milestoneDate:d(60),  poIssueDate:d(-70),  supplierLeadTimeDays:112, actualDelivery:null,  notes:'Fabrication complete. Export documentation submitted.' },
  { id:'po-004', poNumber:'NUC-PLA-0112', commodity:'SA-516 Gr.70 Pressure Vessel Quality Plate — 3" thk',     supplier:'POSCO',             wbsCode:'NUC-STRUCT-3.1.1', wbsDescription:'Nuclear Island Heavy Plate Supply',            milestoneDate:d(90),  poIssueDate:d(-78),  supplierLeadTimeDays:168, actualDelivery:null,  notes:'ASME mill certification review in progress. No deviations.' },
  { id:'po-005', poNumber:'NUC-STL-0113', commodity:'W36x210 Transfer Beam Stock — High Bay Structure',         supplier:'Nucor Yamato',      wbsCode:'NUC-STRUCT-2.5.1', wbsDescription:'High Bay Structural Steel — Transfer Level',   milestoneDate:d(30),  poIssueDate:d(-140), supplierLeadTimeDays:168, actualDelivery:null,  notes:'Delivery window tightening. Mill rolling schedule confirmed.' },
  { id:'po-006', poNumber:'NUC-PLA-0088', commodity:'SA-240 316L Stainless Plate 1/4" — Liner Panels',         supplier:'Japan Steel Works', wbsCode:'NUC-STRUCT-3.2.1', wbsDescription:'Stainless Steel Liner Plate Supply',           milestoneDate:d(120), poIssueDate:d(-48),  supplierLeadTimeDays:168, actualDelivery:null,  notes:'UT and surface inspection complete. Awaiting ASME compliance submittal.' },
  { id:'po-007', poNumber:'NUC-PLA-0089', commodity:'SA-508 Gr.3 Cl.1 Low-Alloy Steel Plate — 6" thk',         supplier:'Japan Steel Works', wbsCode:'NUC-STRUCT-3.3.1', wbsDescription:'Heavy Alloy Plate — Shielding Structure',      milestoneDate:d(-5),  poIssueDate:d(-175), supplierLeadTimeDays:168, actualDelivery:null,  notes:'LATE — UT rejection on heat lot 4B. Re-pour authorized. New ETA +45 days.' },
  { id:'po-008', poNumber:'NUC-BLT-0331', commodity:'SA-193 B7 Stud Bolts & SA-194 2H Nuts — 1"-8 UNC',        supplier:'Haydon Bolts',      wbsCode:'NUC-STRUCT-4.1.1', wbsDescription:'Structural Bolting Package — Nuclear Island',   milestoneDate:d(75),  poIssueDate:d(-42),  supplierLeadTimeDays:98,  actualDelivery:null,  notes:'Headed bolt stock in production. 62% complete per last weekly report.' },
  { id:'po-009', poNumber:'NUC-BLT-0332', commodity:'F1554 Gr.105 Headed Anchor Rods — Mat Slab Pkg A',        supplier:'Haydon Bolts',      wbsCode:'NUC-STRUCT-4.2.1', wbsDescription:'Mat Slab Anchor Rod Package — Zone A',         milestoneDate:d(55),  poIssueDate:d(-28),  supplierLeadTimeDays:84,  actualDelivery:d(-3), notes:'Delivered ahead of schedule. CMT inspection accepted.' },
  { id:'po-010', poNumber:'NUC-EMB-0210', commodity:'Cast-In-Place Embed Plates — 3/4" A36 w/ Headed Studs',   supplier:'Halfen',            wbsCode:'NUC-FOUND-5.1.2', wbsDescription:'Nuclear Island Foundation — Embed Plates',     milestoneDate:d(20),  poIssueDate:d(-56),  supplierLeadTimeDays:70,  actualDelivery:null,  notes:'Seismic qualification docs submitted for owner review.' },
  { id:'po-011', poNumber:'NUC-EMB-0211', commodity:'Conduit Sleeves, Box-Outs & PVC Blockouts — Pkg B',       supplier:'Halfen',            wbsCode:'NUC-FOUND-5.2.1', wbsDescription:'Foundation — Electrical Blockout Hardware',    milestoneDate:d(35),  poIssueDate:d(-28),  supplierLeadTimeDays:56,  actualDelivery:null,  notes:'Standard product line — seismic category II, no special QA.' },
  { id:'po-012', poNumber:'NUC-ELC-0502', commodity:'RGS Rigid Galvanized Steel Conduit 2" & 4" — Seismic I',  supplier:'Atkore',            wbsCode:'NUC-ELEC-6.3.1',  wbsDescription:'Safety-Related Electrical Raceway Conduit',    milestoneDate:d(50),  poIssueDate:d(-35),  supplierLeadTimeDays:70,  actualDelivery:null,  notes:'10 CFR 50 App B QA program confirmed. First article test scheduled.' },
]
const SEED = RAW_SEED.map(p => {
  const expectedDelivery = calcExpected(p.poIssueDate, p.supplierLeadTimeDays)
  return { ...p, expectedDelivery, status: deriveStatus({ ...p, expectedDelivery }) }
})

// ─── Persistence ─────────────────────────────────────────────────────────────
const STORAGE_KEY = 'po_tracker_v1'
function loadPOs() {
  try {
    const s = localStorage.getItem(STORAGE_KEY)
    if (s) return JSON.parse(s).map(p => ({ ...p, status: deriveStatus(p) }))
  } catch {}
  return SEED
}
function savePOs(pos) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(pos)) } catch {}
}

// ─── Report generator ─────────────────────────────────────────────────────────
function generateReport(pos) {
  const wkStart = new Date(TODAY)
  wkStart.setDate(TODAY.getDate() - ((TODAY.getDay() + 6) % 7)) // Monday
  const wkEnd   = addDays(wkStart, 7)

  const deliveredThisWeek = pos.filter(p => {
    if (!p.actualDelivery) return false
    const dd = new Date(p.actualDelivery)
    return dd >= wkStart && dd <= wkEnd
  })
  const onTrack = pos.filter(p => p.status === 'On Track')
  const atRisk  = pos.filter(p => p.status === 'At Risk')
  const late    = pos.filter(p => p.status === 'Late')

  const highlights = [
    ...deliveredThisWeek.map(p => `${p.poNumber} — ${p.commodity} (${p.supplier}) delivered ${fmtDate(p.actualDelivery)}, on time per WBS ${p.wbsCode}.`),
    ...onTrack.map(p => { const buf = diffDays(new Date(p.expectedDelivery), new Date(p.milestoneDate)); return `${p.poNumber} — ${p.commodity} (${p.supplier}) tracking on schedule. ${buf} days buffer to milestone ${fmtDate(p.milestoneDate)}.` }),
  ]
  if (!highlights.length) highlights.push('No highlights to report this week.')

  const watches = atRisk.map(p => {
    const buf = diffDays(new Date(p.expectedDelivery), new Date(p.milestoneDate))
    const dtm = daysToMilestone(p)
    return `${p.poNumber} — ${p.commodity} (${p.supplier}): Only ${buf} days buffer to WBS milestone ${fmtDate(p.milestoneDate)}. ${dtm} calendar days remaining. Confirm delivery commitment this week.`
  })
  if (!watches.length) watches.push('No items in the watch window this week.')

  const lows = late.map(p => {
    const dtm = daysToMilestone(p)
    const over = dtm < 0 ? Math.abs(dtm) : 0
    return `${p.poNumber} — ${p.commodity} (${p.supplier}): ${over > 0 ? over + ' days past WBS milestone' : 'Milestone imminent'}. Notes: ${p.notes || 'No corrective action documented.'}`
  })
  if (!lows.length) lows.push('No late POs this week. Excellent execution.')

  // Supplier OTD summary
  const sm = {}
  pos.forEach(p => {
    if (!sm[p.supplier]) sm[p.supplier] = { total: 0, delivered: 0, late: 0 }
    sm[p.supplier].total++
    if (p.status === 'Delivered') sm[p.supplier].delivered++
    if (p.status === 'Late') sm[p.supplier].late++
  })
  const suppLines = Object.entries(sm).map(([name, s]) => {
    const closed = s.delivered + s.late
    const otd = closed > 0 ? Math.round(s.delivered / closed * 100) : null
    return { name, ...s, otd, text: `${name}: ${s.total} active POs | ${s.delivered} delivered | ${s.late} late | OTD: ${otd !== null ? otd + '%' : 'N/A'}${otd !== null && otd < 85 ? ' ⚠ BELOW THRESHOLD' : ''}` }
  })

  const actions = []
  late.forEach(p => actions.push(`Issue Cure Notice / Recovery Plan to ${p.supplier} for PO ${p.poNumber} — ${p.commodity}.`))
  atRisk.forEach(p => { const buf = diffDays(new Date(p.expectedDelivery), new Date(p.milestoneDate)); actions.push(`Confirm firm delivery commitment from ${p.supplier} for PO ${p.poNumber} (${buf}-day buffer remains). Escalate to Category Manager if not confirmed by EOW.`) })
  suppLines.forEach(s => { if (s.otd !== null && s.otd < 85) actions.push(`Schedule Supplier Performance Review with ${s.name} — OTD ${s.otd}% is below the 85% threshold. Consider AVL status review.`) })
  if (!actions.length) actions.push('No immediate actions required. Continue standard weekly check-ins.')

  const wkLabel = `Week of ${wkStart.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}`
  const generatedAt = new Date().toLocaleString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })

  return { wkLabel, generatedAt, openPOs: pos.filter(p => p.status !== 'Delivered').length, highlights, watches, lows, suppLines, actions }
}

function reportToPlainText(r) {
  const hr = '─'.repeat(58)
  return [
    'WEEKLY PROCUREMENT HIGH / LOW LIGHTS',
    'Nuclear Structural Category | Rock Hill, SC',
    r.wkLabel, `Generated: ${r.generatedAt}`, hr,
    '', 'HIGHLIGHTS (Green):', ...r.highlights.map(x => '  • ' + x),
    '', 'WATCH ITEMS (Amber):', ...r.watches.map(x => '  • ' + x),
    '', 'LOWLIGHTS (Red):', ...r.lows.map(x => '  • ' + x),
    '', 'SUPPLIER PERFORMANCE:', ...r.suppLines.map(x => '  • ' + x.text),
    '', 'ACTIONS REQUIRED:', ...r.actions.map((x, i) => `  ${i + 1}. ${x}`),
    '', hr, 'Nuclear Structural Sourcing Toolkit | Built by Matthew Flanagan, CPSM',
  ].join('\n')
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const css = `
  @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans+Condensed:wght@600;700&family=IBM+Plex+Sans:wght@300;400;500;600&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root {
    --navy: #1F3864;
    --navy-dark: #162d54;
    --navy-light: #2d4f8a;
    --gold: #C8A84B;
    --gold-light: #dfc06a;
    --green: #15803d;
    --green-bg: #f0fdf4;
    --green-border: #bbf7d0;
    --amber: #b45309;
    --amber-bg: #fffbeb;
    --amber-border: #fde68a;
    --red: #b91c1c;
    --red-bg: #fff1f2;
    --red-border: #fecdd3;
    --blue: #1d4ed8;
    --blue-bg: #eff6ff;
    --blue-border: #bfdbfe;
  }

  body {
    font-family: 'IBM Plex Sans', system-ui, sans-serif;
    background: #f1f3f7;
    color: #1a1a2e;
    min-height: 100vh;
    font-size: 13px;
  }

  /* ── Header ── */
  .app-header {
    background: var(--navy);
    border-bottom: 3px solid var(--gold);
    padding: 14px 20px;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .header-left { display: flex; align-items: center; gap: 12px; }
  .header-accent { width: 3px; height: 42px; background: var(--gold); border-radius: 2px; flex-shrink: 0; }
  .header-title { color: #fff; font-family: 'IBM Plex Sans Condensed', sans-serif; font-size: 18px; font-weight: 700; letter-spacing: .3px; line-height: 1.1; }
  .header-sub { color: var(--gold); font-size: 11px; letter-spacing: .8px; font-weight: 500; margin-top: 2px; }
  .header-meta { color: #7a9cc8; font-family: 'IBM Plex Mono', monospace; font-size: 10px; margin-top: 3px; }
  .reset-btn { background: rgba(255,255,255,.08); border: .5px solid rgba(255,255,255,.2); color: #a0b8d8; padding: 5px 12px; border-radius: 6px; cursor: pointer; font-size: 11px; font-family: 'IBM Plex Sans', sans-serif; transition: .15s; }
  .reset-btn:hover { background: rgba(255,255,255,.15); color: #fff; }

  /* ── Nav tabs ── */
  .nav-tabs { background: var(--navy-dark); display: flex; gap: 2px; padding: 8px 20px; }
  .nav-tab { padding: 6px 16px; font-size: 11px; font-weight: 500; color: #7a9cc8; border-radius: 6px; cursor: pointer; transition: .15s; letter-spacing: .5px; text-transform: uppercase; border: none; background: transparent; font-family: 'IBM Plex Sans', sans-serif; }
  .nav-tab:hover { background: var(--navy); color: #c8d8ee; }
  .nav-tab.active { background: var(--gold); color: var(--navy); font-weight: 600; }

  /* ── KPI cards ── */
  .kpi-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; padding: 16px 20px; }
  .kpi-card { background: #fff; border-radius: 8px; padding: 14px 16px; display: flex; align-items: center; gap: 14px; border-left: 4px solid #ccc; box-shadow: 0 1px 3px rgba(0,0,0,.06); }
  .kpi-card.navy  { border-color: var(--navy); }
  .kpi-card.green { border-color: #16a34a; }
  .kpi-card.amber { border-color: #d97706; }
  .kpi-card.red   { border-color: #dc2626; }
  .kpi-icon { width: 36px; height: 36px; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 16px; flex-shrink: 0; }
  .kpi-card.navy  .kpi-icon { background: #e8eef7; }
  .kpi-card.green .kpi-icon { background: #dcfce7; }
  .kpi-card.amber .kpi-icon { background: #fef3c7; }
  .kpi-card.red   .kpi-icon { background: #fee2e2; }
  .kpi-val { font-family: 'IBM Plex Mono', monospace; font-size: 28px; font-weight: 500; line-height: 1; }
  .kpi-card.navy  .kpi-val { color: var(--navy); }
  .kpi-card.green .kpi-val { color: #16a34a; }
  .kpi-card.amber .kpi-val { color: #d97706; }
  .kpi-card.red   .kpi-val { color: #dc2626; }
  .kpi-label { font-size: 10px; color: #6b7280; text-transform: uppercase; letter-spacing: .7px; margin-top: 3px; }

  /* ── Main content ── */
  .main-content { padding: 0 20px 20px; }
  .panel { background: #fff; border-radius: 8px; border: .5px solid #e0e4ec; overflow: hidden; box-shadow: 0 1px 4px rgba(0,0,0,.05); }
  .panel-header { display: flex; align-items: center; justify-content: space-between; padding: 12px 16px; border-bottom: .5px solid #e8ecf2; }
  .panel-title { font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: .7px; color: var(--navy); }
  .panel-count { font-size: 11px; font-weight: 400; color: #9ca3af; text-transform: none; letter-spacing: 0; margin-left: 6px; }

  /* ── Buttons ── */
  .btn { padding: 6px 14px; font-size: 11px; font-weight: 600; border-radius: 6px; cursor: pointer; border: none; font-family: 'IBM Plex Sans', sans-serif; transition: .15s; }
  .btn-navy   { background: var(--navy); color: #fff; }
  .btn-navy:hover   { background: var(--navy-dark); }
  .btn-gold   { background: var(--gold); color: var(--navy); }
  .btn-gold:hover   { background: var(--gold-light); }
  .btn-outline { background: transparent; color: #6b7280; border: .5px solid #d1d5db; }
  .btn-outline:hover { border-color: var(--navy); color: var(--navy); }
  .btn-sm { padding: 4px 10px; font-size: 10px; }

  /* ── Toolbar / filters ── */
  .toolbar { display: flex; align-items: center; gap: 8px; padding: 10px 16px; border-bottom: .5px solid #e8ecf2; flex-wrap: wrap; }
  .search-input { padding: 5px 10px 5px 28px; font-size: 12px; border: .5px solid #d1d5db; border-radius: 6px; background: #fff; color: #1a1a2e; font-family: 'IBM Plex Sans', sans-serif; width: 200px; }
  .search-input:focus { outline: none; border-color: var(--navy); }
  .search-wrap { position: relative; }
  .search-wrap::before { content: '🔍'; font-size: 10px; position: absolute; left: 8px; top: 50%; transform: translateY(-50%); pointer-events: none; }
  .filter-select { padding: 5px 8px; font-size: 11px; border: .5px solid #d1d5db; border-radius: 6px; background: #fff; color: #6b7280; font-family: 'IBM Plex Sans', sans-serif; }
  .filter-select:focus { outline: none; border-color: var(--navy); }

  /* ── Table ── */
  .table-wrap { overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; min-width: 820px; }
  th { background: var(--navy); color: #b8cce0; font-size: 10px; font-weight: 600; text-transform: uppercase; letter-spacing: .5px; padding: 9px 11px; text-align: left; white-space: nowrap; cursor: pointer; user-select: none; }
  th:hover { background: var(--navy-dark); }
  td { padding: 8px 11px; border-bottom: .5px solid #f0f2f6; vertical-align: middle; }
  tr:last-child td { border-bottom: none; }
  tr:hover td { background: rgba(31,56,100,.02); }

  tr.row-on-track { border-left: 3px solid #16a34a; }
  tr.row-at-risk  { border-left: 3px solid #d97706; background: rgba(217,119,6,.02); }
  tr.row-late     { border-left: 3px solid #dc2626; background: rgba(220,38,38,.03); }
  tr.row-delivered { border-left: 3px solid #2563eb; background: rgba(37,99,235,.02); }

  /* ── Badges ── */
  .badge { display: inline-flex; align-items: center; gap: 5px; padding: 2px 9px; border-radius: 12px; font-size: 10px; font-weight: 600; white-space: nowrap; }
  .badge-green { background: #dcfce7; color: #166534; }
  .badge-amber { background: #fef3c7; color: #92400e; }
  .badge-red   { background: #fee2e2; color: #991b1b; }
  .badge-blue  { background: #dbeafe; color: #1e40af; }
  .badge-dot   { width: 5px; height: 5px; border-radius: 50%; flex-shrink: 0; }
  .dot-green { background: #16a34a; }
  .dot-amber { background: #d97706; }
  .dot-red   { background: #dc2626; }
  .dot-blue  { background: #2563eb; }

  /* ── Days chip ── */
  .chip { display: inline-block; padding: 2px 8px; border-radius: 4px; font-family: 'IBM Plex Mono', monospace; font-size: 11px; font-weight: 500; }
  .chip-green { background: #dcfce7; color: #166534; }
  .chip-amber { background: #fef3c7; color: #92400e; }
  .chip-red   { background: #fee2e2; color: #991b1b; }

  /* ── Table cell helpers ── */
  .po-num { font-family: 'IBM Plex Mono', monospace; font-size: 11px; font-weight: 500; color: var(--navy); }
  .wbs-code { font-family: 'IBM Plex Mono', monospace; font-size: 10px; color: #6b7280; }
  .commodity-cell { font-size: 12px; font-weight: 500; max-width: 170px; }
  .notes-cell { font-size: 10px; color: #9ca3af; max-width: 170px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; margin-top: 2px; }
  .action-btns { display: flex; gap: 4px; justify-content: flex-end; }
  .icon-btn { width: 26px; height: 26px; border-radius: 6px; border: none; cursor: pointer; display: flex; align-items: center; justify-content: center; background: transparent; font-size: 13px; transition: .15s; color: #6b7280; }
  .icon-btn:hover { background: #f3f4f6; }
  .icon-btn.del:hover { background: #fee2e2; color: #dc2626; }

  /* ── Supplier panel ── */
  .otd-bar-wrap { display: flex; align-items: center; gap: 8px; min-width: 130px; }
  .otd-bar-bg { flex: 1; height: 6px; background: #e5e7eb; border-radius: 3px; overflow: hidden; }
  .otd-bar-fill { height: 100%; border-radius: 3px; }
  .otd-pct { font-family: 'IBM Plex Mono', monospace; font-size: 11px; font-weight: 500; width: 36px; text-align: right; }

  /* ── Report panel ── */
  .report-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 60px 20px; gap: 10px; text-align: center; }
  .report-meta-bar { background: var(--navy); border-radius: 8px; padding: 14px 18px; margin: 14px 14px 10px; }
  .report-meta-bar h3 { color: #fff; font-family: 'IBM Plex Sans Condensed', sans-serif; font-size: 15px; font-weight: 700; letter-spacing: .3px; }
  .report-meta-info { color: #7a9cc8; font-size: 11px; margin-top: 5px; display: flex; gap: 14px; flex-wrap: wrap; }
  .report-sections { padding: 0 14px 14px; display: flex; flex-direction: column; gap: 8px; }
  .report-section { border-radius: 6px; overflow: hidden; border-width: 1px; border-style: solid; }
  .sect-header { padding: 8px 14px; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: .6px; cursor: pointer; display: flex; align-items: center; justify-content: space-between; }
  .sect-body { padding: 10px 14px; display: flex; flex-direction: column; gap: 6px; }
  .sect-item { display: flex; gap: 7px; font-size: 12px; line-height: 1.55; }
  .sect-item-bullet { flex-shrink: 0; margin-top: 6px; width: 4px; height: 4px; border-radius: 50%; background: currentColor; opacity: .5; }
  .s-green { background: #f0fdf4; border-color: #bbf7d0; }
  .s-green .sect-header { background: #dcfce7; color: #166534; }
  .s-amber { background: #fffbeb; border-color: #fde68a; }
  .s-amber .sect-header { background: #fef3c7; color: #92400e; }
  .s-red { background: #fff1f2; border-color: #fecdd3; }
  .s-red .sect-header { background: #fee2e2; color: #991b1b; }
  .s-navy { background: rgba(31,56,100,.04); border-color: rgba(31,56,100,.15); }
  .s-navy .sect-header { background: rgba(31,56,100,.1); color: var(--navy); }
  .s-gold { background: #fffbeb; border-color: rgba(200,168,75,.4); }
  .s-gold .sect-header { background: var(--gold); color: var(--navy); }

  /* ── Modal ── */
  .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,.5); z-index: 1000; display: flex; align-items: center; justify-content: center; padding: 20px; }
  .modal { background: #fff; border-radius: 12px; width: 100%; max-width: 600px; max-height: 90vh; overflow-y: auto; box-shadow: 0 20px 60px rgba(0,0,0,.25); }
  .modal-head { background: var(--navy); padding: 14px 18px; border-radius: 12px 12px 0 0; display: flex; align-items: center; justify-content: space-between; position: sticky; top: 0; z-index: 1; }
  .modal-head h3 { color: #fff; font-size: 14px; font-weight: 600; }
  .modal-close { width: 28px; height: 28px; border-radius: 6px; border: none; cursor: pointer; background: rgba(255,255,255,.1); color: #fff; font-size: 16px; transition: .15s; }
  .modal-close:hover { background: rgba(255,255,255,.2); }
  .modal-body { padding: 20px; }
  .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 14px; }
  .form-row.full { grid-template-columns: 1fr; }
  .form-group label { display: block; font-size: 10px; font-weight: 600; text-transform: uppercase; letter-spacing: .6px; color: #6b7280; margin-bottom: 5px; }
  .form-group input, .form-group select, .form-group textarea { width: 100%; padding: 7px 11px; font-size: 13px; border: .5px solid #d1d5db; border-radius: 6px; background: #fff; color: #1a1a2e; font-family: 'IBM Plex Sans', sans-serif; }
  .form-group input:focus, .form-group select:focus, .form-group textarea:focus { outline: none; border-color: var(--navy); box-shadow: 0 0 0 2px rgba(31,56,100,.1); }
  .form-group input.error { border-color: #dc2626; }
  .form-hint { font-size: 10px; color: #9ca3af; margin-top: 3px; }
  .calc-hint { background: rgba(31,56,100,.06); border: 1px solid rgba(31,56,100,.15); border-radius: 6px; padding: 8px 12px; font-size: 12px; color: var(--navy); margin-bottom: 14px; display: flex; align-items: center; gap: 6px; }
  .modal-foot { padding: 14px 18px; border-top: .5px solid #e8ecf2; background: #f9fafb; border-radius: 0 0 12px 12px; display: flex; align-items: center; justify-content: space-between; }
  .modal-foot-note { font-size: 10px; color: #9ca3af; }
  .modal-btns { display: flex; gap: 8px; }

  /* ── Toast ── */
  .toast { position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%); background: var(--navy); color: #fff; padding: 9px 22px; border-radius: 20px; font-size: 12px; font-weight: 500; z-index: 9999; pointer-events: none; box-shadow: 0 4px 16px rgba(0,0,0,.2); }

  /* ── Footer ── */
  .app-footer { padding: 12px 20px; display: flex; justify-content: space-between; font-size: 10px; color: #9ca3af; border-top: .5px solid #e0e4ec; margin-top: 8px; }

  /* ── Empty state ── */
  .empty-row td { text-align: center; padding: 40px; color: #9ca3af; }

  @media (max-width: 640px) {
    .kpi-row { grid-template-columns: repeat(2, 1fr); }
    .form-row { grid-template-columns: 1fr; }
  }
`

// ─── Status config ────────────────────────────────────────────────────────────
const STATUS = {
  'On Track':  { row: 'row-on-track',  badge: 'badge-green', dot: 'dot-green' },
  'At Risk':   { row: 'row-at-risk',   badge: 'badge-amber', dot: 'dot-amber' },
  'Late':      { row: 'row-late',      badge: 'badge-red',   dot: 'dot-red'   },
  'Delivered': { row: 'row-delivered', badge: 'badge-blue',  dot: 'dot-blue'  },
}

// ─── App ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [pos,        setPOs]        = useState(loadPOs)
  const [tab,        setTab]        = useState('pos')
  const [sortField,  setSortField]  = useState('milestoneDate')
  const [sortDir,    setSortDir]    = useState('asc')
  const [fStatus,    setFStatus]    = useState('')
  const [fSupplier,  setFSupplier]  = useState('')
  const [search,     setSearch]     = useState('')
  const [modal,      setModal]      = useState(null)   // null | 'new' | poObject
  const [report,     setReport]     = useState(null)
  const [sectOpen,   setSectOpen]   = useState({ green: true, amber: true, red: true, supp: true, actions: true })
  const [toast,      setToast]      = useState(null)
  const [formErr,    setFormErr]    = useState({})
  const [form,       setForm]       = useState({})

  useEffect(() => { savePOs(pos) }, [pos])

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(null), 2200) }

  // Stats
  const stats = useMemo(() => ({
    open:      pos.filter(p => p.status !== 'Delivered').length,
    onTrack:   pos.filter(p => p.status === 'On Track').length,
    atRisk:    pos.filter(p => p.status === 'At Risk').length,
    late:      pos.filter(p => p.status === 'Late').length,
  }), [pos])

  // Supplier stats
  const supplierStats = useMemo(() => {
    const m = {}
    pos.forEach(p => {
      if (!m[p.supplier]) m[p.supplier] = { supplier: p.supplier, total: 0, delivered: 0, late: 0, atRisk: 0, onTrack: 0 }
      m[p.supplier].total++
      if (p.status === 'Delivered') m[p.supplier].delivered++
      else if (p.status === 'Late')    m[p.supplier].late++
      else if (p.status === 'At Risk') m[p.supplier].atRisk++
      else m[p.supplier].onTrack++
    })
    return Object.values(m).map(s => {
      const closed = s.delivered + s.late
      return { ...s, otd: closed > 0 ? Math.round(s.delivered / closed * 100) : null }
    })
  }, [pos])

  // Filtered + sorted POs
  const displayPOs = useMemo(() => {
    let r = pos.filter(p => {
      if (fStatus   && p.status   !== fStatus)   return false
      if (fSupplier && p.supplier !== fSupplier) return false
      if (search) {
        const q = search.toLowerCase()
        return p.poNumber.toLowerCase().includes(q) || p.commodity.toLowerCase().includes(q) ||
               p.supplier.toLowerCase().includes(q) || p.wbsCode.toLowerCase().includes(q)
      }
      return true
    })
    return r.sort((a, b) => {
      let av = a[sortField] ?? '', bv = b[sortField] ?? ''
      if (typeof av === 'string') av = av.toLowerCase()
      if (typeof bv === 'string') bv = bv.toLowerCase()
      return sortDir === 'asc' ? (av < bv ? -1 : av > bv ? 1 : 0) : (av > bv ? -1 : av < bv ? 1 : 0)
    })
  }, [pos, fStatus, fSupplier, search, sortField, sortDir])

  const suppliers = useMemo(() => [...new Set(pos.map(p => p.supplier))].sort(), [pos])

  function toggleSort(field) {
    if (sortField === field) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortField(field); setSortDir('asc') }
  }

  // ── PO CRUD ──
  function openAdd() {
    setForm({ poNumber:'', commodity:'', supplier:'', wbsCode:'', wbsDescription:'', milestoneDate:'', poIssueDate:'', supplierLeadTimeDays:'', actualDelivery:'', notes:'' })
    setFormErr({})
    setModal('new')
  }
  function openEdit(po) {
    setForm({ ...po, actualDelivery: po.actualDelivery || '', supplierLeadTimeDays: String(po.supplierLeadTimeDays) })
    setFormErr({})
    setModal(po)
  }
  function closeModal() { setModal(null) }

  function setField(k, v) {
    setForm(f => {
      const next = { ...f, [k]: v }
      if (k === 'poIssueDate' || k === 'supplierLeadTimeDays') {
        next.expectedDelivery = calcExpected(next.poIssueDate, next.supplierLeadTimeDays)
      }
      return next
    })
    setFormErr(e => ({ ...e, [k]: undefined }))
  }

  function savePO() {
    const errs = {}
    if (!form.poNumber?.trim())             errs.poNumber             = true
    if (!form.commodity?.trim())            errs.commodity            = true
    if (!form.supplier?.trim())             errs.supplier             = true
    if (!form.wbsCode?.trim())              errs.wbsCode              = true
    if (!form.milestoneDate)                errs.milestoneDate        = true
    if (!form.poIssueDate)                  errs.poIssueDate          = true
    if (!form.supplierLeadTimeDays || isNaN(+form.supplierLeadTimeDays)) errs.supplierLeadTimeDays = true
    if (Object.keys(errs).length) { setFormErr(errs); return }

    const expected = calcExpected(form.poIssueDate, form.supplierLeadTimeDays)
    const po = {
      ...form,
      supplierLeadTimeDays: +form.supplierLeadTimeDays,
      actualDelivery: form.actualDelivery || null,
      expectedDelivery: expected,
    }
    po.status = deriveStatus(po)

    if (modal === 'new') {
      setPOs(prev => [{ ...po, id: 'po-' + Date.now() }, ...prev])
    } else {
      setPOs(prev => prev.map(p => p.id === modal.id ? { ...p, ...po } : p))
    }
    setReport(null)
    closeModal()
  }

  function deletePO(id) {
    if (!confirm('Delete this PO? This cannot be undone.')) return
    setPOs(prev => prev.filter(p => p.id !== id))
    setReport(null)
  }

  function resetData() {
    if (!confirm('Reset all data to the seed dataset?')) return
    setPOs(SEED)
    setReport(null)
  }

  // ── Report ──
  function genReport() { setReport(generateReport(pos)) }
  function copyReport() {
    if (!report) return
    navigator.clipboard.writeText(reportToPlainText(report))
      .then(() => showToast('Report copied to clipboard!'))
      .catch(() => showToast('Copy failed'))
  }
  function toggleSect(k) { setSectOpen(s => ({ ...s, [k]: !s[k] })) }

  // ── Helpers ──
  const sortIcon = (f) => sortField === f ? (sortDir === 'asc' ? ' ↑' : ' ↓') : ' ↕'
  const daysChip = (po) => {
    if (po.status === 'Delivered') return <span style={{ color: '#9ca3af' }}>—</span>
    const n = daysToMilestone(po)
    if (n === null) return '—'
    const cls = n < 0 ? 'chip-red' : n <= 14 ? 'chip-amber' : 'chip-green'
    return <span className={`chip ${cls}`}>{n}d</span>
  }

  const now = new Date().toLocaleString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })

  // ── Render sections ──
  function ReportSection({ id, cls, title, items, ordered }) {
    const open = sectOpen[id]
    const realItems = items.filter(x => !['No highlights to report this week.','No items in the watch window this week.','No late POs this week. Excellent execution.','No immediate actions required. Continue standard weekly check-ins.'].includes(x))
    return (
      <div className={`report-section ${cls}`}>
        <div className="sect-header" onClick={() => toggleSect(id)}>
          <span>{title}</span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {realItems.length > 0 && <span style={{ fontSize: 11, fontWeight: 600 }}>{realItems.length} item{realItems.length !== 1 ? 's' : ''}</span>}
            <span>{open ? '▲' : '▼'}</span>
          </span>
        </div>
        {open && (
          <div className="sect-body">
            {items.map((item, i) => (
              <div key={i} className="sect-item">
                <span className="sect-item-bullet" />
                <span>{ordered && <strong>{i + 1}.&nbsp;</strong>}{item}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    )
  }

  return (
    <>
      <style>{css}</style>

      {/* Header */}
      <header className="app-header">
        <div className="header-left">
          <div className="header-accent" />
          <div>
            <div className="header-title">Nuclear Structural — Rock Hill SC</div>
            <div className="header-sub">PO Tracker — WBS Schedule Risk Monitor</div>
            <div className="header-meta">Structural Category | Updated {now}</div>
          </div>
        </div>
        <button className="reset-btn" onClick={resetData}>↺ Reset Data</button>
      </header>

      {/* Nav */}
      <nav className="nav-tabs">
        {[['pos','PO Register'],['suppliers','Supplier Performance'],['report','High/Low Lights']].map(([id, label]) => (
          <button key={id} className={`nav-tab ${tab === id ? 'active' : ''}`} onClick={() => setTab(id)}>{label}</button>
        ))}
      </nav>

      {/* KPIs */}
      <div className="kpi-row">
        <div className="kpi-card navy">  <div className="kpi-icon">📦</div><div><div className="kpi-val">{stats.open}</div>   <div className="kpi-label">Total Open POs</div></div></div>
        <div className="kpi-card green"> <div className="kpi-icon">✅</div><div><div className="kpi-val">{stats.onTrack}</div><div className="kpi-label">On Track</div></div></div>
        <div className="kpi-card amber"> <div className="kpi-icon">⚠️</div><div><div className="kpi-val">{stats.atRisk}</div> <div className="kpi-label">At Risk</div></div></div>
        <div className="kpi-card red">   <div className="kpi-icon">🚨</div><div><div className="kpi-val">{stats.late}</div>   <div className="kpi-label">Late</div></div></div>
      </div>

      {/* Main content */}
      <div className="main-content">

        {/* ── PO Table ── */}
        {tab === 'pos' && (
          <div className="panel">
            <div className="panel-header">
              <span className="panel-title">Purchase Orders <span className="panel-count">{displayPOs.length} of {pos.length}</span></span>
              <button className="btn btn-gold" onClick={openAdd}>+ Add PO</button>
            </div>
            <div className="toolbar">
              <div className="search-wrap">
                <input className="search-input" type="text" placeholder="Search POs, suppliers, WBS…" value={search} onChange={e => setSearch(e.target.value)} />
              </div>
              <select className="filter-select" value={fStatus} onChange={e => setFStatus(e.target.value)}>
                <option value="">All Statuses</option>
                {['On Track','At Risk','Late','Delivered'].map(s => <option key={s}>{s}</option>)}
              </select>
              <select className="filter-select" value={fSupplier} onChange={e => setFSupplier(e.target.value)}>
                <option value="">All Suppliers</option>
                {suppliers.map(s => <option key={s}>{s}</option>)}
              </select>
              {(fStatus || fSupplier || search) && (
                <button className="btn btn-outline btn-sm" onClick={() => { setFStatus(''); setFSupplier(''); setSearch('') }}>Clear</button>
              )}
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    {[['poNumber','PO #'],['commodity','Commodity'],['supplier','Supplier'],['wbsCode','WBS'],['milestoneDate','Milestone'],['expectedDelivery','Exp. Delivery']].map(([f,l]) => (
                      <th key={f} onClick={() => toggleSort(f)}>{l}{sortIcon(f)}</th>
                    ))}
                    <th>Days to MS</th>
                    <th onClick={() => toggleSort('status')}>Status{sortIcon('status')}</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {displayPOs.length === 0 ? (
                    <tr className="empty-row"><td colSpan={9}>No purchase orders match the current filters.</td></tr>
                  ) : displayPOs.map(po => {
                    const cfg = STATUS[po.status] || STATUS['On Track']
                    return (
                      <tr key={po.id} className={cfg.row}>
                        <td><span className="po-num">{po.poNumber}</span></td>
                        <td>
                          <div className="commodity-cell">{po.commodity}</div>
                          {po.notes && <div className="notes-cell" title={po.notes}>{po.notes}</div>}
                        </td>
                        <td style={{ fontSize: 12 }}>{po.supplier}</td>
                        <td>
                          <span className="wbs-code">{po.wbsCode}</span>
                          <div style={{ fontSize: 10, color: '#9ca3af', maxWidth: 130, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{po.wbsDescription}</div>
                        </td>
                        <td style={{ whiteSpace: 'nowrap', fontSize: 12 }}>{fmtDate(po.milestoneDate)}</td>
                        <td style={{ whiteSpace: 'nowrap', fontSize: 12 }}>
                          {po.actualDelivery
                            ? <span style={{ color: '#2563eb' }}>{fmtDate(po.actualDelivery)} ✓</span>
                            : fmtDate(po.expectedDelivery)
                          }
                        </td>
                        <td style={{ textAlign: 'center' }}>{daysChip(po)}</td>
                        <td>
                          <span className={`badge ${cfg.badge}`}>
                            <span className={`badge-dot ${cfg.dot}`} />
                            {po.status}
                          </span>
                        </td>
                        <td>
                          <div className="action-btns">
                            <button className="icon-btn" onClick={() => openEdit(po)} title="Edit">✎</button>
                            <button className="icon-btn del" onClick={() => deletePO(po.id)} title="Delete">✕</button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── Supplier Panel ── */}
        {tab === 'suppliers' && (
          <div className="panel">
            <div className="panel-header">
              <span className="panel-title">Supplier Performance</span>
              {supplierStats.some(s => s.otd !== null && s.otd < 85) && (
                <span className="badge badge-red">
                  <span className="badge-dot dot-red" />
                  {supplierStats.filter(s => s.otd !== null && s.otd < 85).length} below 85% OTD
                </span>
              )}
            </div>
            <div className="table-wrap">
              <table style={{ minWidth: 0 }}>
                <thead>
                  <tr>
                    <th>Supplier</th>
                    <th style={{ textAlign: 'center' }}>Total</th>
                    <th style={{ textAlign: 'center' }}>On Track</th>
                    <th style={{ textAlign: 'center' }}>At Risk</th>
                    <th style={{ textAlign: 'center' }}>Late</th>
                    <th style={{ textAlign: 'center' }}>Delivered</th>
                    <th>OTD Rate</th>
                  </tr>
                </thead>
                <tbody>
                  {supplierStats.map(s => {
                    const below = s.otd !== null && s.otd < 85
                    return (
                      <tr key={s.supplier} style={below ? { background: 'rgba(220,38,38,.04)' } : {}}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span style={{ fontSize: 14 }}>{below ? '↘' : '↗'}</span>
                            <div>
                              <div style={{ fontWeight: 600, fontSize: 13, color: below ? '#991b1b' : '#1a1a2e' }}>{s.supplier}</div>
                              {below && <div style={{ fontSize: 10, color: '#dc2626', fontWeight: 500 }}>⚠ Below OTD threshold</div>}
                            </div>
                          </div>
                        </td>
                        {[
                          [s.total,     '#1F3864'],
                          [s.onTrack,   s.onTrack   > 0 ? '#16a34a' : '#9ca3af'],
                          [s.atRisk,    s.atRisk    > 0 ? '#d97706' : '#9ca3af'],
                          [s.late,      s.late      > 0 ? '#dc2626' : '#9ca3af'],
                          [s.delivered, s.delivered > 0 ? '#2563eb' : '#9ca3af'],
                        ].map(([val, color], i) => (
                          <td key={i} style={{ textAlign: 'center', fontWeight: 600, color, fontFamily: "'IBM Plex Mono', monospace", fontSize: 13 }}>{val}</td>
                        ))}
                        <td>
                          <div className="otd-bar-wrap">
                            <div className="otd-bar-bg">
                              <div className="otd-bar-fill" style={{ width: `${s.otd ?? 0}%`, background: s.otd === null ? '#e5e7eb' : s.otd < 85 ? '#dc2626' : s.otd < 95 ? '#d97706' : '#16a34a' }} />
                            </div>
                            <span className="otd-pct" style={{ color: s.otd === null ? '#9ca3af' : s.otd < 85 ? '#dc2626' : '#16a34a' }}>
                              {s.otd !== null ? `${s.otd}%` : 'N/A'}
                            </span>
                          </div>
                          {s.otd === null && <div style={{ fontSize: 10, color: '#9ca3af' }}>No closed POs</div>}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <div style={{ padding: '8px 16px', background: '#f9fafb', borderTop: '.5px solid #e8ecf2', fontSize: 10, color: '#9ca3af' }}>
              OTD calculated from closed POs only (Delivered + Late). Open POs excluded. Threshold: 85%.
            </div>
          </div>
        )}

        {/* ── Report ── */}
        {tab === 'report' && (
          <div className="panel">
            <div className="panel-header">
              <span className="panel-title">Weekly High / Low Lights</span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-navy" onClick={genReport}>↺ Generate This Week's Report</button>
                {report && <button className="btn btn-outline" onClick={copyReport}>⎘ Copy Text</button>}
              </div>
            </div>
            {!report ? (
              <div className="report-empty">
                <div style={{ fontSize: 40, opacity: .2 }}>📋</div>
                <div style={{ fontSize: 14, fontWeight: 500, color: '#6b7280' }}>No report generated yet</div>
                <div style={{ fontSize: 12, color: '#9ca3af', maxWidth: 300, textAlign: 'center' }}>
                  Click "Generate This Week's Report" to auto-populate from your current PO data.
                </div>
              </div>
            ) : (
              <>
                <div className="report-meta-bar">
                  <h3>WEEKLY PROCUREMENT HIGH / LOW LIGHTS</h3>
                  <div className="report-meta-info">
                    <span>Nuclear Structural Category | Rock Hill, SC</span>
                    <span>{report.wkLabel}</span>
                    <span>Generated {report.generatedAt}</span>
                    <span>{report.openPOs} open POs</span>
                  </div>
                </div>
                <div className="report-sections">
                  <ReportSection id="green"   cls="s-green" title="✅ Highlights (Green)"        items={report.highlights} />
                  <ReportSection id="amber"   cls="s-amber" title="⚠ Watch Items (Amber)"        items={report.watches} />
                  <ReportSection id="red"     cls="s-red"   title="🔴 Lowlights (Red)"           items={report.lows} />
                  <ReportSection id="supp"    cls="s-navy"  title="📊 Supplier Performance"      items={report.suppLines.map(s => s.text)} />
                  <ReportSection id="actions" cls="s-gold"  title="⚡ Actions Required"          items={report.actions} ordered />
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="app-footer">
        <span>Nuclear Structural Sourcing Toolkit | Built by Matthew Flanagan, CPSM</span>
        <span>Rock Hill, SC | Structural Procurement Category</span>
      </footer>

      {/* ── Modal ── */}
      {modal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && closeModal()}>
          <div className="modal">
            <div className="modal-head">
              <h3>{modal === 'new' ? 'Add New Purchase Order' : 'Edit Purchase Order'}</h3>
              <button className="modal-close" onClick={closeModal}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label>PO Number *</label>
                  <input className={formErr.poNumber ? 'error' : ''} value={form.poNumber} onChange={e => setField('poNumber', e.target.value)} placeholder="AP1K-STL-0441" />
                </div>
                <div className="form-group">
                  <label>Supplier *</label>
                  <select className={formErr.supplier ? 'error' : ''} value={form.supplier} onChange={e => setField('supplier', e.target.value)}>
                    <option value="">Select supplier…</option>
                    {['POSCO','Nucor Yamato','Japan Steel Works','Haydon Bolts','Halfen','Atkore'].map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row full">
                <div className="form-group">
                  <label>Commodity Description *</label>
                  <input className={formErr.commodity ? 'error' : ''} value={form.commodity} onChange={e => setField('commodity', e.target.value)} placeholder="W14x90 Wide Flange Sections — Nuclear Island Steel" />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>WBS Code *</label>
                  <input className={formErr.wbsCode ? 'error' : ''} value={form.wbsCode} onChange={e => setField('wbsCode', e.target.value)} placeholder="NUC-STRUCT-2.3.1" style={{ fontFamily: "'IBM Plex Mono', monospace" }} />
                </div>
                <div className="form-group">
                  <label>WBS Description</label>
                  <input value={form.wbsDescription} onChange={e => setField('wbsDescription', e.target.value)} placeholder="Nuclear Island Structural Steel Supply" />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>PO Issue Date *</label>
                  <input type="date" className={formErr.poIssueDate ? 'error' : ''} value={form.poIssueDate} onChange={e => setField('poIssueDate', e.target.value)} />
                </div>
                <div className="form-group">
                  <label>Lead Time (Days) *</label>
                  <input type="number" className={formErr.supplierLeadTimeDays ? 'error' : ''} value={form.supplierLeadTimeDays} onChange={e => setField('supplierLeadTimeDays', e.target.value)} placeholder="140" min="1" max="500" />
                  <div className="form-hint">Intl: 112–168d | Domestic: 56–98d</div>
                </div>
              </div>
              {form.expectedDelivery && (
                <div className="calc-hint">
                  📅 <strong>Expected Delivery:</strong>&nbsp;{fmtLong(form.expectedDelivery)}&nbsp;<span style={{ color: '#7a9cc8' }}>(issue date + lead time)</span>
                </div>
              )}
              <div className="form-row">
                <div className="form-group">
                  <label>WBS Milestone Date *</label>
                  <input type="date" className={formErr.milestoneDate ? 'error' : ''} value={form.milestoneDate} onChange={e => setField('milestoneDate', e.target.value)} />
                  <div className="form-hint">Latest need-by date per critical path</div>
                </div>
                <div className="form-group">
                  <label>Actual Delivery Date</label>
                  <input type="date" value={form.actualDelivery || ''} onChange={e => setField('actualDelivery', e.target.value)} />
                  <div className="form-hint">Leave blank if not yet delivered</div>
                </div>
              </div>
              <div className="form-row full">
                <div className="form-group">
                  <label>Notes / Corrective Actions</label>
                  <textarea rows={3} value={form.notes} onChange={e => setField('notes', e.target.value)} placeholder="Supply chain status, corrective actions, escalation notes…" style={{ resize: 'none' }} />
                </div>
              </div>
            </div>
            <div className="modal-foot">
              <span className="modal-foot-note">Status auto-derived from dates on save.</span>
              <div className="modal-btns">
                <button className="btn btn-outline" onClick={closeModal}>Cancel</button>
                <button className="btn btn-navy" onClick={savePO}>💾 {modal === 'new' ? 'Add PO' : 'Save Changes'}</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && <div className="toast">{toast}</div>}
    </>
  )
}