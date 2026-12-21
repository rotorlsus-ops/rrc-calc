// 시험용(앱에 안 씀): 뉴스·선발 명단이 배당보다 얼마나 빨리 정보를 주는지 과거 경기로 잼.
// A: 이른 배당(Avg, 며칠 전) vs 마감 배당(AvgC, 킥오프 직전) — 뉴스를 시장만큼 빨리 알 때의 최대치
// B: EPL 선발 명단(FPL 공개 기록의 starts·선수 가격)으로 이른 배당을 고치면 나아지는지 (앞 70% 맞추고 뒤 30% 확인)
'use strict';
const fs = require('fs');
const OUT = process.argv[2] || 'probe-out/news.json';
const get = async u => { const r = await fetch(u, {headers:{'User-Agent':'toto-probe (personal research)'}}); if (!r.ok) throw new Error(u + ' ' + r.status); return r.text(); };
function parseCSV(t) { t = t.replace(/^\uFEFF/, ''); const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < t.length; i++) { const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++ } else q = false } else f += c; continue }
    if (c === '"') q = true; else if (c === ',') { row.push(f); f = '' } else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; row.push(f); f = ''; if (row.length > 1 || row[0] !== '') rows.push(row); row = [] } else f += c }
  if (f !== '' || row.length) { row.push(f); rows.push(row) }
  if (!rows.length) return []; const h = rows[0].map(x => x.trim());
  return rows.slice(1).map(r => { const o = {}; h.forEach((k, i) => o[k] = (r[i] || '').trim()); return o }) }
const num = v => { const x = parseFloat(v); return isFinite(x) ? x : null };
const LGS = ['E0','E1','E2','E3','SC0','SC1','D1','D2','I1','I2','SP1','SP2','F1','F2','N1','B1','P1','T1','G1'];
const SEAS = ['2223','2324','2425','2526'];
const fair = o => { const v = o.map(x => 1 / x), s = v[0] + v[1] + v[2]; return v.map(x => x / s) };
const res = g => +g.FTHG > +g.FTAG ? 0 : +g.FTHG === +g.FTAG ? 1 : 2;
const ll = (p, r) => -Math.log(Math.max(1e-6, p[r]));
const am = p => p.indexOf(Math.max(...p));
const pdate = s => { const m = String(s).match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/); if (!m) return null; let y = +m[3]; if (y < 100) y += 2000; return `${y}-${String(m[2]).padStart(2,'0')}-${String(m[1]).padStart(2,'0')}` };
(async () => {
  const out = {when: new Date().toISOString(), A: {}, B: {}, errs: []};
  // ---------- A ----------
  const all = [];
  for (const s of SEAS) for (const lg of LGS) { try { const rows = parseCSV(await get(`https://www.football-data.co.uk/mmz4281/${s}/${lg}.csv`));
    for (const g of rows) { const e = ['AvgH','AvgD','AvgA'].map(k => num(g[k])), c = ['AvgCH','AvgCD','AvgCA'].map(k => num(g[k]));
      if (e.some(x => !(x > 1)) || c.some(x => !(x > 1)) || num(g.FTHG) == null || num(g.FTAG) == null) continue;
      all.push({s, lg, d: pdate(g.Date), h: g.HomeTeam, a: g.AwayTeam, e, c, r: res(g)}) } } catch (e) { out.errs.push(String(e.message).slice(0, 100)) } }
  const A = {n: all.length, llE: 0, llC: 0, hitE: 0, hitC: 0, move5: 0, bets: {}};
  const TH = [0, 0.03, 0.05, 0.1];
  TH.forEach(t => A.bets[t] = {n: 0, ret: 0});
  for (const g of all) { const pe = fair(g.e), pc = fair(g.c);
    A.llE += ll(pe, g.r); A.llC += ll(pc, g.r); if (am(pe) === g.r) A.hitE++; if (am(pc) === g.r) A.hitC++;
    if (Math.max(...pe.map((x, i) => Math.abs(x - pc[i]))) >= 0.05) A.move5++;
    for (const t of TH) for (let i = 0; i < 3; i++) if (pc[i] * g.e[i] - 1 > t) { A.bets[t].n++; if (g.r === i) A.bets[t].ret += g.e[i] } }
  A.llE /= A.n; A.llC /= A.n; A.hitE /= A.n; A.hitC /= A.n; A.move5 /= A.n;
  for (const t of TH) { const b = A.bets[t]; b.roi = b.n ? b.ret / b.n - 1 : null }
  out.A = A;
  // ---------- B: EPL 선발 명단 ----------
  const FPLS = {'2223': '2022-23', '2324': '2023-24', '2425': '2024-25', '2526': '2025-26'};
  const NM = {'Man Utd': 'Man United', 'Spurs': 'Tottenham', "Nott'm Forest": "Nott'm Forest", 'Sheffield Utd': 'Sheffield United', 'Leeds': 'Leeds', 'Luton': 'Luton'};
  const B = {seasons: {}, rows: []};
  for (const [s, fs2] of Object.entries(FPLS)) { try {
    const rows = parseCSV(await get(`https://raw.githubusercontent.com/vaastav/Fantasy-Premier-League/master/data/${fs2}/gws/merged_gw.csv`));
    const cols = rows.length ? Object.keys(rows[0]) : []; B.seasons[s] = {rows: rows.length, hasStarts: cols.includes('starts'), hasTeam: cols.includes('team'), cols: cols.slice(0, 40).join('|')};
    if (!cols.includes('starts') || !cols.includes('team')) continue;
    // 경기별(날짜+팀) 선발 선수 가격 합, 팀별 이전 경기 평균과 차이
    const byFix = new Map();
    for (const r of rows) { const d = String(r.kickoff_time || '').slice(0, 10), t = NM[r.team] || r.team; if (!d || !t) continue;
      const k = d + '|' + t; if (!byFix.has(k)) byFix.set(k, {d, t, home: r.was_home === 'True' || r.was_home === 'true', start: 0, val: 0, top: []});
      const f = byFix.get(k), v = num(r.value) || 0; if (+r.starts === 1) { f.start++; f.val += v } }
    const fx = [...byFix.values()].sort((a, b) => a.d.localeCompare(b.d)), hist = new Map(), feat = new Map();
    for (const f of fx) { const H = hist.get(f.t) || []; const base = H.length >= 3 ? H.slice(-10).reduce((a, b) => a + b, 0) / Math.min(10, H.length) : null;
      feat.set(f.d + '|' + f.t, {dv: base == null ? null : (f.val - base) / 10, n: f.start}); if (f.start >= 9) { H.push(f.val); hist.set(f.t, H) } }
    B.seasons[s].fixtures = fx.length;
    for (const g of all.filter(x => x.s === s && x.lg === 'E0')) {
      // 킥오프 날짜는 UTC라 영국 날짜와 하루 다를 수 있어 앞뒤 하루도 봄
      const pick = t => { for (const dd of [0, -1, 1]) { const d = new Date(g.d + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + dd); const k = d.toISOString().slice(0, 10) + '|' + t; if (feat.has(k)) return feat.get(k) } return null };
      const fh = pick(g.h), fa = pick(g.a); if (!fh || !fa || fh.dv == null || fa.dv == null) { B.miss = (B.miss || 0) + 1; continue }
      B.rows.push({s, d: g.d, h: g.h, a: g.a, e: g.e, c: g.c, r: g.r, x: fh.dv - fa.dv}) }
  } catch (e) { out.errs.push(String(e.message).slice(0, 100)) } }
  const R = B.rows.sort((a, b) => a.d.localeCompare(b.d)), N = R.length, cut = Math.floor(N * 0.7);
  const adj = (g, k) => { const p = fair(g.e), l = p.map(Math.log); l[0] += k * g.x; l[2] -= k * g.x; const ex = l.map(Math.exp), s = ex[0] + ex[1] + ex[2]; return ex.map(x => x / s) };
  const evalK = (k, lo, hi) => { let L = 0, h = 0, bn = 0, br = 0; for (let i = lo; i < hi; i++) { const g = R[i], p = adj(g, k); L += ll(p, g.r); if (am(p) === g.r) h++;
      for (let j = 0; j < 3; j++) if (p[j] * g.e[j] - 1 > 0.03) { bn++; if (g.r === j) br += g.e[j] } } return {ll: L / (hi - lo), hit: h / (hi - lo), bets: bn, roi: bn ? br / bn - 1 : null} };
  if (N >= 200) { let best = {k: 0, ll: 1e9}; for (let k = -1; k <= 1.0001; k += 0.02) { const r = evalK(k, 0, cut); if (r.ll < best.ll) best = {k: Math.round(k * 100) / 100, ll: r.ll} }
    const te = R.slice(cut); let lc = 0, hc = 0; te.forEach(g => { const p = fair(g.c); lc += ll(p, g.r); if (am(p) === g.r) hc++ });
    out.B = {seasons: B.seasons, miss: B.miss || 0, n: N, test: N - cut, k: best.k, train: evalK(best.k, 0, cut), testEarly: evalK(0, cut, N), testLineup: evalK(best.k, cut, N), testClose: {ll: lc / te.length, hit: hc / te.length},
      sample: R.slice(-3).map(g => ({d: g.d, h: g.h, a: g.a, x: Math.round(g.x * 100) / 100}))} }
  else out.B = {seasons: B.seasons, miss: B.miss || 0, n: N};
  // 지금 받을 수 있는 무료 부상 정보(EPL FPL 공식)
  try { const j = JSON.parse(await get('https://fantasy.premierleague.com/api/bootstrap-static/')); const el = j.elements || [];
    out.fplNow = {players: el.length, flagged: el.filter(p => p.status && p.status !== 'a').length, ex: el.filter(p => p.status === 'i').slice(0, 2).map(p => ({s: p.status, c: p.chance_of_playing_next_round}))} } catch (e) { out.errs.push('fpl ' + String(e.message).slice(0, 80)) }
  fs.mkdirSync(require('path').dirname(OUT), {recursive: true}); fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out).slice(0, 3000));
})();
