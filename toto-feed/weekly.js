// 매주 자동 다시 시험: 지난 시즌들 + 이번 시즌 경기로, 배당보다 잘 맞는 조건이 새로 생겼는지 확인 → toto/check.json
// 기준: 앞 70%로 고르고 뒤 30%에서도 플러스. 통과 수가 우연 기대치의 2배를 넘을 때만 "찾음"으로 표시.
'use strict';
const fs = require('fs');
const {csv, get, num, odd, parseDate, LG, BASE, code} = require('./build.js');
const OUT = process.argv[2] || 'toto/check.json';
const pw = o => { const v = o.map(x => 1 / x); let lo = .3, hi = 3; for (let i = 0; i < 50; i++) { const k = (lo + hi) / 2, q = v.reduce((a, x) => a + Math.pow(x, k), 0); if (q > 1) lo = k; else hi = k; } const k = (lo + hi) / 2, u = v.map(x => Math.pow(x, k)), z = u[0] + u[1] + u[2]; return u.map(x => x / z); };
(async () => {
  const now = new Date(), y0 = now.getUTCMonth() >= 6 ? now.getUTCFullYear() : now.getUTCFullYear() - 1, P = [];
  for (let y = y0 - 4; y <= y0; y++) for (const dv of Object.keys(LG)) {
    let rows; try { rows = csv(await get(`${BASE}mmz4281/${code(y)}/${dv}.csv`)); } catch (e) { continue; }
    for (const g of rows) { const d = parseDate(g.Date, g.Time), hg = num(g.FTHG), ag = num(g.FTAG); if (!d || hg == null || ag == null) continue;
      const o = [odd(g.AvgH) || odd(g.B365H), odd(g.AvgD) || odd(g.B365D), odd(g.AvgA) || odd(g.B365A)]; if (o.some(x => !x)) continue;
      P.push({l: LG[dv], t: d.getTime(), o, r: hg > ag ? 0 : hg === ag ? 1 : 2}); }
  }
  P.sort((a, b) => a.t - b.t); const N = P.length, cut = Math.floor(N * 0.7);
  const bands = [[.5, .6], [.6, .7], [.7, .8], [.8, 1]], lgs = [...new Set(P.map(e => e.l))], passed = []; let tested = 0;
  const st = (f, lo, hi) => { let n = 0, h = 0, ret = 0; for (let i = lo; i < hi; i++) { const e = P[i], k = f(e); if (k < 0) continue; n++; if (k === e.r) { h++; ret += e.o[k]; } } return {n, h: n ? h / n : 0, roi: n ? ret / n - 1 : 0}; };
  for (const lg of [...lgs, '전체']) for (const [a, b] of bands) for (const side of ['홈', '원정', '아무 쪽']) {
    tested++;
    const f = e => { if (lg !== '전체' && e.l !== lg) return -1; const p = pw(e.o), k = p.indexOf(Math.max(...p)); if (p[k] < a || p[k] >= b) return -1; if (side === '홈' && k !== 0) return -1; if (side === '원정' && k !== 2) return -1; return k; };
    const tr = st(f, 0, cut), te = st(f, cut, N);
    if (tr.n >= 60 && te.n >= 30 && tr.roi > 0.02 && te.roi > 0) passed.push({c: `${lg} ${a * 100}~${b * 100}% ${side}`, tn: tr.n, troi: +(tr.roi * 100).toFixed(1), n: te.n, hit: +(te.h * 100).toFixed(1), roi: +(te.roi * 100).toFixed(1)});
  }
  for (const lg of lgs) { tested++; const f = e => e.l === lg ? 1 : -1; const tr = st(f, 0, cut), te = st(f, cut, N);
    if (tr.n >= 60 && te.n >= 30 && tr.roi > 0.02 && te.roi > 0) passed.push({c: `${lg} 무승부`, tn: tr.n, troi: +(tr.roi * 100).toFixed(1), n: te.n, hit: +(te.h * 100).toFixed(1), roi: +(te.roi * 100).toFixed(1)}); }
  const h70 = st(e => { const p = pw(e.o), k = p.indexOf(Math.max(...p)); return p[k] >= 0.7 ? k : -1; }, cut, N);
  // 2경기 묶음: 사흘(한국 날짜 기준) 안에서 70% 넘는 경기 중 가장 높은 2개를 묶음
  // 2경기 이상 묶음: 사흘(한국 날짜 기준) 안에서 70% 넘는 경기 중 가장 높은 N개를 묶음
  const cN = N => { const W = {}; for (const e of P) { const p = pw(e.o), k = p.indexOf(Math.max(...p)); if (p[k] < 0.7) continue; const w = Math.floor((e.t + 9 * 36e5) / 864e5 / 3); (W[w] = W[w] || []).push({p: p[k], hit: k === e.r, o: e.o[k]}); }
    let n = 0, h = 0, pl = 0; for (const w in W) { const g = W[w].sort((a, b) => b.p - a.p); if (g.length < N) continue; const s = g.slice(0, N); n++; if (s.every(x => x.hit)) { h++; pl += s.reduce((a, x) => a * x.o, 1) - 1; } else pl -= 1; }
    return {n, hit: n ? +(h / n * 100).toFixed(1) : 0, roi: n ? +(pl / n * 100).toFixed(1) : 0}; };
  const c2 = cN(2), c3 = cN(3), c4 = cN(4), c5 = cN(5);
  const chance = Math.round(tested * 0.1), found = passed.length > chance * 2;
  passed.sort((a, b) => b.roi - a.roi);
  const J = {updated: now.toISOString(), n: N, tested, passed: passed.length, chance, found, top: passed.slice(0, 8), h70: {n: h70.n, hit: +(h70.h * 100).toFixed(1), roi: +(h70.roi * 100).toFixed(1)}, c2, c3, c4, c5};
  fs.writeFileSync(OUT, JSON.stringify(J)); console.log(JSON.stringify(J).slice(0, 1500));
})();
