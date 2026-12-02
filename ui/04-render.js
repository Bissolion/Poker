// ---- render principal ----
function render() {
  if (!game) return;
  renderStatus();
  renderTable();
  renderActions(); renderLive(); renderFb(); renderLog(); renderStrip();
}
function renderTable() { const v = waitingDeal ? lobbyView() : liveView(); $('table').classList.toggle('nine', v.seats.length === 9); $('table').innerHTML = tableHTML(v, 'lg'); $('strBar').innerHTML = waitingDeal ? '' : strengthHTML(); const d = $('dealBtn'); if (d) d.onclick = startDeal; }
const fmtN = x => String(x).replace('.', DEC).replace('-', '−');
