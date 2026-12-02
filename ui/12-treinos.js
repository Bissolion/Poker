// Treinos: 10 decisões do mesmo tipo seguidas, com nota no fim
let drill = null; // { type, i, res: [], cur: { d, fb, picked }, streak }
const DRILL_N = 10;
function drillView(g) {
  const seats = g.players.map((p, i) => ({
    name: p.name, label: p.profile ? p.profile.label : '', pos: g.posOf(i), stack: p.stack, bet: p.bet, folded: p.folded, allIn: p.allIn, out: false,
    tag: p.lastAction, hole: p.hole, mode: i === 0 ? 'up' : p.folded ? 'none' : 'back', turn: g.toAct === i, win: false, eq: null,
  }));
  return { seats, board: g.board, pot: g.potCollected(), street: E.STREET_LABEL[g.street], hl: new Set(), newFrom: null, made: null };
}
function drillLevel() { return Math.min(2, Math.floor((drill.streak || 0) / 3)); }
function nextDrill() { drill.cur = { d: E.makeDrill(drill.type, drillLevel()), fb: null, picked: null, t0: Date.now() }; }
// Cola de posição: o que importa é quantos jogadores ainda falam depois de você, não o tamanho da mesa
const POS_CHEAT = [[8, '11%', 'UTG (9)'], [7, '12%', 'UTG+1 (9)'], [6, '15%', 'UTG+2 (9)'], [5, '17%', 'Lojack (9) · UTG (6)'], [4, '22%', 'Hijack (9) · Middle (6)'], [3, '26%', 'Cutoff'], [2, '44%', ''], [1, '37%', '']];
function posCheatHTML(hl) {
  return `<p class="muted">${tx`O jeito rápido: não pense no nome da posição. Conte <b>quantos jogadores ainda falam depois de você</b> (blinds incluídos). Quanto menos gente atrás, mais mãos você abre. Vale igual para 9, 6 ou 3 na mesa.`}</p>
    <div class="tscroll"><table class="stbl cheat"><thead><tr><th class="num">${tx`Falam depois`}</th><th class="num">${tx`Abra`}</th><th>${tx`Onde`}</th></tr></thead><tbody>
    ${POS_CHEAT.map(([k, p, w]) => `<tr${hl === k ? ' class="hl"' : ''}><td class="num">${k}</td><td class="num">${p}</td><td>${k === 2 ? tx`Botão (em qualquer mesa)` : k === 1 ? tx`Small blind: só o big blind falta` : w}</td></tr>`).join('')}
    </tbody></table></div>`;
}
function renderDrills() {
  const el = $('studyBody');
  if (!drill) {
    const L = E.findLeaks(reg.decs, reg.hands), sug = L.length ? E.LEAK_DRILL[L[0].id] : null;
    el.innerHTML = `${tx`<p class="muted">Séries de ${DRILL_N} decisões do mesmo tipo, montadas direto no ponto da decisão. A cada 3 acertos seguidos, as mãos ficam mais perto da borda das faixas, onde a dúvida é real.</p>`}
      ${sug ? tx`<p class="muted">Sugerido para você: <b style="color:var(--ink)">${E.DRILLS[sug].name}</b>, pelo seu maior vazamento (${L[0].title.toLowerCase()}).</p>` : ''}
      ${E.DRILL_GROUPS.map(([gk, gname]) => `<h3 class="dgroup">${gname}</h3>${gk === 'pos' ? `<details class="cheatd"><summary>${tx`Como contar rápido`}</summary>${posCheatHTML()}</details>` : gk === 'hu' ? tx`<p class="muted">Um contra um: o botão também é o small blind e age primeiro antes do flop. Quase toda mão vale abrir, e all-ins pequenos se pagam com quase tudo.</p>` : gk === 'spin' ? tx`<p class="muted">Três jogadores, 25 BB e blinds subindo rápido: quase todo o jogo acontece com menos de 15 BB, decidindo all-in ou desistir.</p>` : ''}<div class="dlist">${Object.entries(E.DRILLS).filter(([, v]) => (v.group || 'mesa') === gk).map(([k, v]) => { const st = stats.drills[k]; return `<button class="drow${k === sug ? ' sug' : ''}" type="button" data-dr="${k}"><b>${v.name}</b><span>${v.desc}</span><span class="best">${st ? st.best + '/' + DRILL_N : '–'}<small>${st ? tx`recorde` : tx`novo`}</small></span></button>`; }).join('')}</div>`).join('')}
      <p class="muted">${tx`Para jogar partidas inteiras desses formatos, use <b>Heads-up</b> ou <b>Spin & Go</b> em Jogo rápido, no Início.`}</p>`;
    el.querySelectorAll('[data-dr]').forEach(b => b.onclick = () => { navPush(); drill = { type: b.dataset.dr, i: 0, res: [], streak: 0 }; nextDrill(); renderDrills(); });
    return;
  }
  if (drill.i >= DRILL_N) return renderDrillEnd();
  const { d, fb, picked } = drill.cur, g = d.g, L = g.legal(0), pre = g.street === 'preflop';
  const push = d.type === 'pushfold' || d.type === 'hu_push' || d.type === 'spin_push' || d.type === 'spin_call';
  const prog = Array.from({ length: DRILL_N }, (_, k) => `<i class="${drill.res[k] || (k === drill.i ? 'cur' : '')}"></i>`).join('');
  const callTxt = L.canCheck ? tx`Passar` : `Pagar<small>${L.toCall}</small>`;
  const raiseTxt = push || !L.canRaise ? 'All-in' : pre ? (g.raises ? '3-bet' : tx`Aumentar`) : L.isBet ? tx`Apostar` : tx`Aumentar`;
  const ctx = pre ? '' : tx`<p class="muted">Pote ${g.pot()}${L.toCall ? tx`, para pagar ${L.toCall} (precisa de ${pct(L.toCall / (g.pot() + L.toCall))} de equity)` : ''}. Sua mão: <b style="color:var(--ink)">${E.madeHand(g.players[0].hole, g.board).name}</b>${E.heroDraws(g.players[0].hole, g.board) ? ' + ' + E.heroDraws(g.players[0].hole, g.board).name : ''}.</p>`;
  // Posição relâmpago: primeiro a contagem, depois a decisão
  if (d.type === 'posicao' && d.ans == null && !fb) {
    const prog0 = Array.from({ length: DRILL_N }, (_, k) => `<i class="${drill.res[k] || (k === drill.i ? 'cur' : '')}"></i>`).join('');
    el.innerHTML = `
      <div class="dhead"><button class="ghost" id="drBack" type="button">← Treinos</button><span><b>${E.DRILLS[drill.type].name}</b> · ${drill.i + 1}/${DRILL_N}</span></div>
      <div class="dprog" aria-hidden="true">${prog0}</div>
      <div class="table mini${d.n === 9 ? ' nine' : ''}">${tableHTML(drillView(g), 'md')}</div>
      <p class="pq">${tx`Mesa de ${d.n}. Todos desistiram até você. <b>Quantos jogadores ainda falam depois de você?</b>`}</p>
      <div class="pchips">${Array.from({ length: d.n - 1 }, (_, k) => `<button type="button" class="chip" data-pk="${k + 1}">${k + 1}</button>`).join('')}</div>`;
    $('drBack').onclick = () => navBack(() => { drill = null; renderDrills(); });
    el.querySelectorAll('[data-pk]').forEach(b => b.onclick = () => { d.ans = +b.dataset.pk; d.tAns = Date.now(); renderDrills(); });
    return;
  }
  const posLine = d.type === 'posicao' ? `<p class="pq ${d.ans === d.behind ? 'okq' : 'badq'}">${d.ans === d.behind ? tx`Isso: faltam <b>${d.behind}</b>.` : tx`Faltam <b>${d.behind}</b>, não ${d.ans}.`} ${tx`Você está no <b>${E.POS_TXT[d.pos] || d.pos}</b> e abre cerca de <b>${d.pct}%</b> das mãos.`}${fb ? '' : ' ' + tx`Abre ou larga?`}</p>` : '';
  const stackLine = push ? tx`<p class="muted">Seu stack: <b style="color:var(--ink)">${Math.round(E.effBB(g, 0) * 10) / 10} BB</b> efetivos.</p>` : '';
  el.innerHTML = `
    <div class="dhead"><button class="ghost" id="drBack" type="button">← Treinos</button><span><b>${E.DRILLS[drill.type].name}</b> · ${drill.i + 1}/${DRILL_N}</span></div>
    <div class="dprog" aria-hidden="true">${prog}</div>
    <div class="table mini${g.players.length === 9 ? ' nine' : ''}">${tableHTML(drillView(g), 'md')}</div>
    ${posLine}${stackLine}${ctx}
    ${fb ? `${fbHTML(fb)}${fb.tips ? tipsHTML(fb.tips) : ''}<button class="primary" id="drNext" type="button">${drill.i + 1 < DRILL_N ? tx`Próxima` : tx`Ver resultado`}</button>`
      : `<div class="btns"><button type="button" class="act fold" data-da="fold">Desistir</button><button type="button" class="act" data-da="call">${callTxt}</button><button type="button" class="act raise" data-da="raise" ${L.canRaise || push ? '' : 'disabled'}>${raiseTxt}</button></div>`}`;
  $('drBack').onclick = () => navBack(() => { drill = null; renderDrills(); });
  el.querySelectorAll('[data-da]').forEach(b => b.onclick = () => {
    let a = b.dataset.da; if (a === 'call' && L.canCheck) a = 'check';
    const r = E.gradeDrill(d, a);
    if (d.type === 'posicao') {
      d.secs = (Date.now() - drill.cur.t0) / 1000;
      if (d.ans !== d.behind && r.grade === 'good') { r.grade = 'ok'; r.title = tx`Decisão certa, contagem errada`; }
      r.text = `${r.text} ${tx`Tempo: ${fmtN(Math.round(d.secs * 10) / 10)} s.`}`;
      (drill.times || (drill.times = [])).push(d.secs);
    }
    const names = { fold: tx`desistiu`, check: tx`passou`, call: tx`pagou`, raise: push ? 'all-in' : tx`aumentou` };
    drill.cur.fb = Object.assign({ street: E.STREET_LABEL[g.street], act: names[a] }, r);
    drill.res[drill.i] = r.grade;
    drill.streak = r.grade === 'good' ? (drill.streak || 0) + 1 : 0;
    r.grade === 'good' ? sfx.chip() : sfx.fold();
    renderDrills();
    const n = $('drNext'); if (n) n.focus();
  });
  const n = $('drNext'); if (n) n.onclick = () => { drill.i++; if (drill.i < DRILL_N) nextDrill(); renderDrills(); };
}
function renderDrillEnd() {
  const el = $('studyBody'), good = drill.res.filter(x => x === 'good').length, ok = drill.res.filter(x => x === 'ok').length;
  const score = good + Math.floor(ok / 2), st = stats.drills[drill.type] || { best: 0, played: 0 };
  if (!drill.saved) { st.played++; st.best = Math.max(st.best, score); stats.drills[drill.type] = st; save(); drill.saved = true; }
  el.innerHTML = `
    <div class="dhead"><button class="ghost" id="drBack" type="button">← Treinos</button><span><b>${E.DRILLS[drill.type].name}</b></span></div>
    <div class="result"><div class="big huge">${score}/${DRILL_N}</div><div class="sub">${tx`${good} boas, ${ok} ok e ${DRILL_N - good - ok} erros. Recorde: <b>${st.best}/${DRILL_N}</b>.`}${drill.times && drill.times.length ? ' ' + tx`Tempo médio: <b>${fmtN(Math.round(drill.times.reduce((a, b) => a + b, 0) / drill.times.length * 10) / 10)} s</b> por mão. Na mesa real você tem uns 15 s; a meta aqui é ficar abaixo de 5.` : ''}</div></div>
    <div class="dprog" aria-hidden="true">${drill.res.map(r => `<i class="${r}"></i>`).join('')}</div>
    <button class="primary" id="drAgain" type="button">Treinar de novo</button>${drill.type === 'posicao' ? posCheatHTML() : ''}`;
  $('drBack').onclick = () => navBack(() => { drill = null; renderDrills(); });
  $('drAgain').onclick = () => { drill = { type: drill.type, i: 0, res: [], streak: drill.streak }; nextDrill(); renderDrills(); };
}
