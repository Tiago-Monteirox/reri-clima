/* ReriClima — app (router, login, conta, simulador, render das páginas) */
(function () {
  const E = window.Engine, I = window.ICON;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  const STATE = { role: 'produtor', todayIdx: 0, page: 'hoje' };

  const PROFILES = {
    produtor: { nome: 'Seu João', inicial: 'J', papel: 'Produtor', email: 'joao@fazendaboavista.com.br', prop: 'Fazenda Boa Vista · Araguari/MG', cor: 'var(--green)' },
    agronomo: { nome: 'Vithória', inicial: 'V', papel: 'Agrônoma · Coocacer', email: 'vithoria@coocacer.com.br', prop: '12 fazendas assistidas · Cerrado Mineiro', cor: 'var(--blue)' }
  };

  const NAV = [
    { id: 'hoje', icon: 'sol', label: 'Hoje', short: 'Hoje', sub: 'o que fazer agora' },
    { id: 'lavoura', icon: 'mapa', label: 'Minha Lavoura', short: 'Lavoura', sub: 'talhões por satélite' },
    { id: 'agua', icon: 'gota', label: 'Água & Economia', short: 'Água', sub: 'litros e R$' },
    { id: 'ciclo', icon: 'ciclo', label: 'Ciclo do Café', short: 'Ciclo', sub: 'a janela jun–ago' },
    { id: 'hist', icon: 'grafico', label: 'Histórico', short: 'Histórico', sub: 'gráficos do passado' }
  ];

  const FASES = [
    { key: 'Pré-estresse', when: 'até 15/jun', t: 'Irrigação normal', d: 'Rega pelo balanço hídrico. A planta vive bem servida de água.' },
    { key: 'Estresse em formação', when: '15/jun em diante', t: 'Suspende a água', d: 'Para de irrigar. A planta começa a sentir sede de propósito.' },
    { key: 'Alvo atingido — segurando', when: 'jul–ago', t: 'Segura o ponto', d: 'Atingiu o estresse ideal. Aguarda a hora certa de florar.' },
    { key: 'Hora de religar', when: 'fim de agosto', t: 'Religa a água', d: 'Volta a irrigar e dispara a florada — tudo de uma vez só.' },
    { key: 'Pós-florada', when: 'set em diante', t: 'Irrigação plena', d: 'Mantém o solo ideal para o pegamento e o enchimento dos grãos.' }
  ];

  /* ---------- ícones ---------- */
  function paintIcons(root = document) {
    $$('[data-icon]', root).forEach(el => { if (!el.dataset.painted) { el.innerHTML = I[el.dataset.icon] || ''; el.dataset.painted = '1'; } });
  }

  /* ---------- LOGIN ---------- */
  function setupLogin() {
    $$('#rolePick .role').forEach(b => b.onclick = () => {
      $$('#rolePick .role').forEach(x => x.classList.remove('active'));
      b.classList.add('active'); STATE.role = b.dataset.role;
    });
    $('#loginForm').onsubmit = e => { e.preventDefault(); enterApp(); };
    $('#waLogin').onclick = () => { STATE.role = $('#rolePick .role.active').dataset.role; enterApp(); };
  }
  function enterApp() {
    applyProfile();
    $('#login').classList.add('hidden');
    setTimeout(() => { if (geoMap) geoMap.invalidateSize(); }, 200);
  }
  function applyProfile() {
    const p = PROFILES[STATE.role];
    $('#acctName').textContent = p.nome; $('#acctName2').textContent = p.nome;
    $('#acctRole').textContent = p.papel; $('#acctEmail').textContent = p.email;
    $('#acctAv').textContent = p.inicial; $('#acctAv2').textContent = p.inicial;
    $('#acctAv').style.background = p.cor; $('#acctAv2').style.background = p.cor;
    $('#propName').textContent = p.prop;
    $('#cfName').value = p.nome;
  }

  /* ---------- conta / menu ---------- */
  function setupAccount() {
    const menu = $('#acctMenu');
    $('#acctBtn').onclick = e => { e.stopPropagation(); menu.classList.toggle('open'); };
    document.addEventListener('click', () => menu.classList.remove('open'));
    menu.onclick = e => e.stopPropagation();
    $('#miSair').onclick = () => { menu.classList.remove('open'); logout(); };
    $('#miConta').onclick = () => { menu.classList.remove('open'); $('#acctModal').classList.add('open'); };
    $('#miProp').onclick = () => { menu.classList.remove('open'); $('#acctModal').classList.add('open'); };
    $('#miTec').onclick = () => { menu.classList.remove('open'); showPage('tecnico'); };
    $$('#acctModal [data-close]').forEach(b => b.onclick = () => $('#acctModal').classList.remove('open'));
    $('#acctModal').onclick = e => { if (e.target.id === 'acctModal') $('#acctModal').classList.remove('open'); };
  }
  function logout() {
    $('#login').classList.remove('hidden');
    $('#lgUser').value = ''; $('#lgPass').value = '';
    showPage('hoje'); window.scrollTo(0, 0);
  }

  /* ---------- navegação ---------- */
  function buildNav() {
    const side = $('#navSide'), bot = $('#navBottom');
    side.innerHTML = '<div class="nlabel">Categorias</div>';
    NAV.forEach(n => {
      const b = document.createElement('button');
      b.className = 'nitem'; b.dataset.page = n.id;
      b.innerHTML = `<span class="ic" data-icon="${n.icon}"></span><span class="lbl"><span>${n.label}</span><span class="sub">${n.sub}</span></span>`;
      b.onclick = () => showPage(n.id); side.appendChild(b);
    });
    // link discreto p/ detalhes técnicos (escondido do menu principal)
    const div = document.createElement('div'); div.className = 'divider'; div.style.margin = '14px 10px'; side.appendChild(div);
    const tec = document.createElement('button');
    tec.className = 'nitem'; tec.dataset.page = 'tecnico'; tec.style.fontSize = '14px';
    tec.innerHTML = `<span class="ic" data-icon="satelite"></span><span class="lbl"><span>Detalhes técnicos</span><span class="sub">para técnicos</span></span>`;
    tec.onclick = () => showPage('tecnico'); side.appendChild(tec);

    bot.innerHTML = '';
    NAV.forEach(n => {
      const b = document.createElement('button');
      b.className = 'bnav'; b.dataset.page = n.id;
      b.innerHTML = `<span data-icon="${n.icon}"></span><span>${n.short}</span>`;
      b.onclick = () => showPage(n.id); bot.appendChild(b);
    });
    paintIcons(side); paintIcons(bot);
  }
  function showPage(id) {
    STATE.page = id;
    $$('.page').forEach(p => p.classList.toggle('on', p.id === 'page-' + id));
    $$('.nitem').forEach(b => b.classList.toggle('active', b.dataset.page === id));
    $$('.bnav').forEach(b => b.classList.toggle('active', b.dataset.page === id));
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (id === 'lavoura') setTimeout(() => { if (geoMap) geoMap.invalidateSize(); }, 180);
    if (id === 'hist') drawHistorico();
  }

  /* ---------- "ver mais" ---------- */
  function setupMore() {
    $$('[data-more]').forEach(btn => {
      btn.dataset.base = btn.lastChild.textContent.trim();
      btn.onclick = () => {
        const body = $('#' + btn.dataset.more);
        const open = body.classList.toggle('on'); btn.classList.toggle('open', open);
        btn.lastChild.textContent = open ? ' Esconder detalhes' : ' ' + btn.dataset.base;
      };
    });
    $$('[data-goto]').forEach(b => b.onclick = () => showPage(b.dataset.goto));
  }

  /* ---------- simulador (linha do tempo) ---------- */
  function setupSim() {
    const sl = $('#simSlider'); sl.max = E.timeline.length - 1;
    const presets = [
      { t: 'Hoje', d: new Date(E.CONFIG.ano, 4, 30) },
      { t: 'Início (15/jun)', d: new Date(E.CONFIG.ano, 5, 15) },
      { t: 'Meio (20/jul)', d: new Date(E.CONFIG.ano, 6, 20) },
      { t: 'No ponto (20/ago)', d: new Date(E.CONFIG.ano, 7, 20) },
      { t: 'Pós-florada (10/set)', d: new Date(E.CONFIG.ano, 8, 10) }
    ];
    const pc = $('#simPresets'); pc.innerHTML = '';
    presets.forEach((p, k) => {
      const idx = E.idxFromDate(p.d); if (idx < 0) return;
      const c = document.createElement('button'); c.className = 'chip'; c.textContent = p.t; c.dataset.idx = idx;
      c.onclick = () => { setDay(idx); markChip(k); }; pc.appendChild(c);
    });
    function markChip(k) { $$('#simPresets .chip').forEach((c, i) => c.classList.toggle('active', i === k)); }
    sl.oninput = () => { setDay(+sl.value); markChip(-1); };
    window.__markChip = markChip;
  }
  function setDay(idx) {
    STATE.todayIdx = idx;
    $('#simSlider').value = idx;
    renderAll();
  }

  /* ============ RENDER ============ */
  function renderAll() {
    const c = E.compute(STATE.todayIdx);
    const r = E.recomendacao(c);
    const dt = E.timeline[STATE.todayIdx].date;
    $('#simDate').textContent = dt.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' });
    renderHoje(c, r, dt);
    renderAgua(c);
    renderCiclo(c, r);
    renderTecnico(c);
    renderMapa(c);
    renderTalhoes(c);
  }

  function setSemaforo(s) {
    $('#lt-r').classList.toggle('on', s === 'vermelho');
    $('#lt-y').classList.toggle('on', s === 'amarelo');
    $('#lt-g').classList.toggle('on', s === 'verde');
  }

  function renderHoje(c, r, dt) {
    setSemaforo(r.semaforo);
    $('#sfBig').textContent = r.acaoCurta;
    $('#sfSmall').textContent = r.fase;
    const ft = $('#faseTag'); ft.textContent = r.fase; ft.style.background = r.cor + '22'; ft.style.color = r.cor;
    $('#waAcao').textContent = r.acao;
    $('#waDet').textContent = r.det;
    $('#waTime').textContent = dt.toLocaleDateString('pt-BR') + ' ✓✓';
    // números (ver mais)
    let chuva7 = 0; for (let i = Math.max(0, c.todayIdx - 6); i <= c.todayIdx; i++) chuva7 += E.timeline[i].rain;
    const etcHoje = (E.timeline[c.todayIdx].et0 * E.CONFIG.Kc);
    const def = c.series[c.todayIdx].deficit;
    $('#hbChuva').textContent = chuva7.toFixed(0) + ' mm';
    $('#hbEtc').textContent = etcHoje.toFixed(1) + ' mm';
    $('#hbDef').textContent = def.toFixed(0) + ' mm';
    renderPrev7(c);
    renderOndeCiclo(c, r);
  }

  function renderPrev7(c) {
    const box = $('#prev7'); box.innerHTML = '';
    $('#prevFonte').textContent = E.live ? 'Open-Meteo · ao vivo' : 'demonstração';
    for (let i = c.todayIdx + 1; i <= Math.min(c.todayIdx + 7, E.timeline.length - 1); i++) {
      const d = E.timeline[i], chuva = d.rain >= 8, leve = d.rain > 0 && d.rain < 8;
      const ic = chuva ? 'nuvem' : 'sol', cor = chuva ? 'var(--water)' : 'var(--sun)';
      const txt = chuva ? `${d.rain.toFixed(0)} mm de chuva` : (leve ? `garoa (${d.rain.toFixed(0)} mm)` : 'sem chuva');
      const row = document.createElement('div');
      row.style.cssText = 'display:flex;align-items:center;gap:13px;padding:11px 2px;border-bottom:1px solid var(--line-soft)';
      row.innerHTML = `<span style="width:34px;height:34px;border-radius:10px;display:grid;place-items:center;background:var(--surface-2);color:${cor}">${I[ic]}</span>
        <div style="flex:1"><div style="font-weight:700;text-transform:capitalize">${d.date.toLocaleDateString('pt-BR',{weekday:'long'})}</div>
        <div style="font-size:13px;color:var(--ink-soft)">${d.date.toLocaleDateString('pt-BR',{day:'2-digit',month:'short'})}</div></div>
        <div style="font-weight:700;color:${cor}">${txt}</div>`;
      box.appendChild(row);
    }
    box.lastChild && (box.lastChild.style.borderBottom = 'none');
  }

  function renderOndeCiclo(c, r) {
    const box = $('#ondeCiclo');
    const idx = Math.max(0, FASES.findIndex(f => f.key === r.fase));
    const pct = (idx + 0.5) / FASES.length * 100;
    box.innerHTML = `
      <div style="position:relative;height:10px;border-radius:6px;background:var(--bg-2);margin:6px 0 30px">
        <div style="position:absolute;left:33%;width:34%;top:0;bottom:0;background:var(--warn-l);border-radius:0"></div>
        <div style="position:absolute;left:${pct}%;top:-6px;transform:translateX(-50%);width:22px;height:22px;border-radius:50%;background:${r.cor};border:3px solid #fff;box-shadow:var(--sh-2)"></div>
        <div style="position:absolute;left:${pct}%;top:24px;transform:translateX(-50%);font-size:12px;font-weight:800;white-space:nowrap;color:${r.cor}">você está aqui</div>
      </div>
      <div style="display:flex;align-items:center;gap:12px">
        <span style="width:44px;height:44px;border-radius:12px;display:grid;place-items:center;background:${r.cor}1a;color:${r.cor}">${I[r.icone === 'pausa' ? 'pausa' : 'gota']}</span>
        <div><div style="font-weight:800;font-size:17px">${FASES[idx].t}</div><div style="font-size:13.5px;color:var(--ink-soft)">${FASES[idx].d}</div></div>
      </div>`;
  }

  function renderAgua(c) {
    const aguaL = c.aguaEcon * 10 * E.CONFIG.area_ha / 1000;
    $('#kAgua').textContent = (c.aguaEcon > 0 ? aguaL.toFixed(0) + ' mil L' : '—');
    $('#kEnergia').textContent = 'R$ ' + (c.aguaEcon * E.CONFIG.custoEnergiaPorMm_ha * E.CONFIG.area_ha).toLocaleString('pt-BR', { maximumFractionDigits: 0 });
    const prod = E.CONFIG.prodBase + E.CONFIG.ganhoEHC, sacas = prod * E.CONFIG.area_ha;
    const comm = sacas * E.CONFIG.precoCommodity;
    const esp = sacas * ((1 - E.CONFIG.fracaoEspecial) * E.CONFIG.precoCommodity + E.CONFIG.fracaoEspecial * E.CONFIG.precoEspecial);
    const f = v => 'R$ ' + (v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 0 }) + ' mil';
    $('#mComm').textContent = f(comm); $('#mEsp').textContent = f(esp); $('#mDelta').textContent = '+' + f(esp - comm);
    $('#kSacas').textContent = '+' + E.CONFIG.ganhoEHC;
    $('#moneyNote').textContent = `Base: ${E.CONFIG.prodBase} sc/ha +${E.CONFIG.ganhoEHC} (estresse controlado) em ${E.CONFIG.area_ha} ha = ${sacas} sc. ` +
      `Cenário: ${(E.CONFIG.fracaoEspecial * 100).toFixed(0)}% da safra sobe para especial (R$ ${E.CONFIG.precoCommodity}→${E.CONFIG.precoEspecial}/saca). Ajuste com a agrônoma.`;
  }

  function renderCiclo(c, r) {
    const box = $('#fases'); box.innerHTML = '';
    const nowIdx = Math.max(0, FASES.findIndex(f => f.key === r.fase));
    FASES.forEach((f, i) => {
      const el = document.createElement('div');
      el.className = 'fase' + (i === nowIdx ? ' now' : '');
      el.innerHTML = `${i === nowIdx ? '<div class="nowtag">AGORA</div>' : ''}<div class="num">${i + 1}</div>
        <div class="when">${f.when}</div><div class="ft">${f.t}</div><div class="fd">${f.d}</div>`;
      box.appendChild(el);
    });
    const frac = Math.min(c.stressMM / E.CONFIG.stressTargetMM, 1.15), si = E.stressInfo(frac);
    const pct = Math.min(c.stressMM / E.CONFIG.stressTargetMM, 1.25) / 1.25 * 100;
    $('#stressMark').style.left = pct + '%';
    const ptr = $('#stressPtr'); ptr.style.left = pct + '%'; ptr.textContent = c.diaJanela > 0 ? si.band : 'fora da janela';
    $('#kDia').textContent = c.diaJanela > 0 ? c.diaJanela : '—';
    $('#kMpa').textContent = c.diaJanela > 0 ? '~' + si.mpa.toFixed(1) + ' MPa' : '—';
  }

  function renderTecnico(c) {
    const s = E.sinaisSatelite(c);
    $('#snNdvi').textContent = s.ndvi.toFixed(2);
    $('#snKc').textContent = s.kc.toFixed(2);
    $('#snEtc').textContent = s.etc.toFixed(1) + ' mm';
    $('#snCwsi').textContent = s.si.cwsi.toFixed(2);
    $('#snFus').textContent = s.si.band + ' (~' + s.si.mpa.toFixed(1) + ' MPa)';
    drawChart(c);
  }

  /* ---------- balanço (chart) ---------- */
  function drawChart(c) {
    const svg = $('#chart'); if (!svg) return;
    const W = 700, H = 220, pad = 24;
    const start = Math.max(0, c.todayIdx - 60), end = Math.min(E.timeline.length - 1, c.todayIdx + 16);
    const slice = c.series.slice(start, end + 1), n = slice.length;
    const maxBar = Math.max(10, ...slice.map(s => Math.max(s.rain, s.etc)));
    const maxDef = Math.max(20, ...slice.map(s => s.deficit));
    const x = i => pad + (i * (W - 2 * pad) / (n - 1));
    const yBar = v => H - 18 - (v / maxBar) * (H - 50);
    const yDef = v => H - 18 - (v / maxDef) * (H - 50);
    let bars = '', defLine = '';
    slice.forEach((s, i) => {
      const bx = x(i), bw = Math.max(2, (W - 2 * pad) / n * 0.36);
      bars += `<rect x="${bx - bw}" y="${yBar(s.rain)}" width="${bw}" height="${H - 18 - yBar(s.rain)}" fill="#2C7FB8"/>`;
      bars += `<rect x="${bx + 1}" y="${yBar(s.etc)}" width="${bw}" height="${H - 18 - yBar(s.etc)}" fill="#D1481F" opacity=".85"/>`;
      defLine += `${i === 0 ? 'M' : 'L'}${bx},${yDef(s.deficit)} `;
    });
    const tx = x(c.todayIdx - start);
    let winRect = '';
    const wi = Math.max(0, c.ini - start), wf = Math.min(n - 1, c.fim - start);
    if (c.fim >= start && c.ini <= end) winRect = `<rect x="${x(wi)}" y="6" width="${x(wf) - x(wi)}" height="${H - 24}" fill="#FBEFCD" opacity=".6"/>`;
    svg.innerHTML = `${winRect}<path d="${defLine}" fill="none" stroke="#1F8A3C" stroke-width="2.5"/>${bars}
      <line x1="${tx}" y1="6" x2="${tx}" y2="${H - 18}" stroke="#5A6A60" stroke-dasharray="4 3" stroke-width="1.5"/>
      <text x="${tx}" y="14" font-size="10" fill="#444" text-anchor="middle">hoje</text>`;
  }

  /* ---------- mapa ---------- */
  let geoMap = null, geoPolys = [];
  function setupMapa() {
    if (typeof L === 'undefined') return;
    const el = $('#mapaGeo'); if (!el) return;
    $('#mapa').style.display = 'none'; el.style.display = 'block';
    geoMap = L.map(el, { zoomControl: true, attributionControl: false }).setView(E.GEO_CENTER, 15);
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19 }).addTo(geoMap);
    geoPolys = [];
    E.buildGeoPolys().forEach(p => {
      const layer = L.polygon(p.coords, { color: '#fff', weight: 2, fillOpacity: 0.55, fillColor: '#cfe8c9' }).addTo(geoMap);
      layer.bindTooltip(p.t.n, { permanent: true, direction: 'center', className: 'talhao-lbl' });
      geoPolys.push({ off: p.t.off, valida: p.t.valida, name: p.t.n, layer });
    });
    try { geoMap.fitBounds(L.featureGroup(geoPolys.map(g => g.layer)).getBounds().pad(0.25)); } catch (e) {}
    setTimeout(() => { try { geoMap.invalidateSize(); } catch (e) {} }, 250);
  }
  function renderMapa(c) {
    const g = E.estresseGeral(c);
    if (geoMap && geoPolys.length) {
      geoPolys.forEach(gp => {
        const s = Math.max(0, Math.min(1, g * gp.off)), info = E.stressInfo(s);
        gp.layer.setStyle({ fillColor: E.stressColor(s) });
        gp.layer.setTooltipContent(gp.name + (gp.valida ? ' 📍' : '') + ' · ' + info.band);
      });
      return;
    }
    const svg = $('#mapa'); if (!svg) return;
    const cols = 3, W = 600, H = 300, pad = 12, cw = (W - pad * (cols + 1)) / cols, ch = (H - pad * 3) / 2;
    let html = '';
    E.TALHOES.forEach((t, i) => {
      const cx = pad + (i % cols) * (cw + pad), cy = pad + Math.floor(i / cols) * (ch + pad);
      const s = Math.max(0, Math.min(1, g * t.off)), col = E.stressColor(s), txt = (s > 0.62) ? '#fff' : '#1d2b22';
      html += `<rect x="${cx}" y="${cy}" width="${cw}" height="${ch}" rx="10" fill="${col}" stroke="#fff" stroke-width="2"/>`;
      html += `<text x="${cx + 12}" y="${cy + 24}" font-size="14" font-weight="700" fill="${txt}">${t.n}</text>`;
      html += `<text x="${cx + 12}" y="${cy + ch - 14}" font-size="15" font-weight="800" fill="${txt}">${E.stressInfo(s).band}</text>`;
      if (t.valida) html += `<text x="${cx + cw - 28}" y="${cy + 27}" font-size="17">📍</text>`;
    });
    svg.innerHTML = html;
  }
  function renderTalhoes(c) {
    const g = E.estresseGeral(c), box = $('#talhaoList'); box.innerHTML = '';
    E.TALHOES.forEach((t, i) => {
      const s = Math.max(0, Math.min(1, g * t.off)), info = E.stressInfo(s);
      const row = document.createElement('div'); row.className = 'talhao-row';
      row.innerHTML = `<span class="sf" style="background:${E.stressColor(s)}"></span>
        <div><div class="tn">${t.n}</div><div class="ts">${info.band} · ~${info.mpa.toFixed(1)} MPa</div></div>
        ${t.valida ? '<span class="pin">📍 validado</span>' : ''}`;
      row.onclick = () => {
        showPage('lavoura');
        if (geoMap && geoPolys[i]) { geoMap.fitBounds(geoPolys[i].layer.getBounds().pad(1.2)); geoPolys[i].layer.openTooltip(); }
      };
      box.appendChild(row);
    });
  }

  /* ---------- histórico ---------- */
  function drawHistorico() {
    const svg = $('#histChart'); if (!svg) return;
    const serie = E.computeStressSerie();
    const ki = $('#histIni').value, kf = $('#histFim').value;
    const sel = serie.filter(p => p.key >= ki && p.key <= kf);
    const W = 700, H = 220, pad = 26;
    if (sel.length < 2) { svg.innerHTML = `<text x="${W / 2}" y="${H / 2}" text-anchor="middle" font-size="13" fill="#5A6A60">Selecione um período válido</text>`; $('#histStats').textContent = ''; return; }
    const x = i => pad + (i * (W - 2 * pad) / (sel.length - 1));
    const y = v => H - 22 - (Math.min(v, 1.2) / 1.2) * (H - 44);
    const inW = p => { const m = p.date.getMonth() + 1, d = p.date.getDate(); return (m === 6 && d >= 15) || m === 7 || m === 8; };
    let firstW = -1, lastW = -1; sel.forEach((p, idx) => { if (inW(p)) { if (firstW < 0) firstW = idx; lastW = idx; } });
    const winRect = firstW >= 0 ? `<rect x="${x(firstW)}" y="14" width="${Math.max(2, x(lastW) - x(firstW))}" height="${H - 38}" fill="#FBEFCD" opacity=".7"/>` : '';
    let line = ''; sel.forEach((p, idx) => { line += `${idx ? 'L' : 'M'}${x(idx).toFixed(1)},${y(p.frac).toFixed(1)} `; });
    const area = `M${x(0)},${y(0)} ` + sel.map((p, idx) => `L${x(idx).toFixed(1)},${y(p.frac).toFixed(1)}`).join(' ') + ` L${x(sel.length - 1)},${y(0)} Z`;
    const ty = y(1.0);
    const thr = `<line x1="${pad}" y1="${ty}" x2="${W - pad}" y2="${ty}" stroke="#D1481F" stroke-dasharray="4 3" stroke-width="1"/><text x="${W - pad}" y="${ty - 4}" text-anchor="end" font-size="10" fill="#D1481F">ponto ideal (−2 MPa)</text>`;
    const lbl = `<text x="${pad}" y="${H - 6}" font-size="10" fill="#5A6A60">${E.fmtBR(sel[0].date)}</text><text x="${W - pad}" y="${H - 6}" text-anchor="end" font-size="10" fill="#5A6A60">${E.fmtBR(sel[sel.length - 1].date)}</text>`;
    svg.innerHTML = winRect + `<path d="${area}" fill="#1F8A3C" opacity=".14"/><path d="${line}" fill="none" stroke="#1F8A3C" stroke-width="2.5"/>` + thr + lbl;
    const fracs = sel.map(p => p.frac), avg = fracs.reduce((a, b) => a + b, 0) / fracs.length, max = Math.max(...fracs), diasPonto = fracs.filter(f => E.stressInfo(f).mpa <= -1.2).length;
    $('#histStats').textContent = `média ~${E.stressInfo(avg).mpa.toFixed(1)} MPa · pico ~${E.stressInfo(max).mpa.toFixed(1)} MPa · ${diasPonto} dias no ponto`;
  }
  function setupHistorico() {
    const ini = $('#histIni'), fim = $('#histFim');
    const minK = E.timeline[0].key, maxK = E.timeline[E.timeline.length - 1].key;
    ini.min = fim.min = minK; ini.max = fim.max = maxK;
    const wIni = E.ymd(new Date(E.CONFIG.ano, 5, 15)), wFim = E.ymd(new Date(E.CONFIG.ano, 7, 31));
    ini.value = wIni; fim.value = wFim;
    ini.onchange = fim.onchange = () => { drawHistorico(); $$('#histPresets .chip').forEach(c => c.classList.remove('active')); };
    const pc = $('#histPresets'); pc.innerHTML = '';
    const presets = [
      { t: 'Janela do estresse', a: wIni, b: wFim },
      { t: 'Últimos 30 dias', a: E.ymd(E.addDays(E.HOJE_REAL, -30)), b: E.ymd(E.HOJE_REAL) },
      { t: 'Safra toda', a: minK, b: maxK }
    ];
    presets.forEach((p, k) => {
      const b = document.createElement('button'); b.className = 'chip' + (k === 0 ? ' active' : ''); b.textContent = p.t;
      b.onclick = () => { ini.value = p.a; fim.value = p.b; drawHistorico(); $$('#histPresets .chip').forEach((c, i) => c.classList.toggle('active', i === k)); };
      pc.appendChild(b);
    });
    drawHistorico();
  }

  /* ---------- init ---------- */
  function startEngine() {
    E.buildTimeline({});
    buildNav(); setupSim(); setupHistorico(); setupMapa();
    const idxHoje = Math.max(0, E.idxFromDate(E.HOJE_REAL));
    setDay(idxHoje); window.__markChip && window.__markChip(0);
    showPage('hoje');
    E.fetchClimate().then(map => {
      const pill = $('#statusPill'), tx = $('#statusTxt');
      if (E.live && map && Object.keys(map).length) {
        E.buildTimeline(map); setupSim(); setupHistorico();
        const ih = Math.max(0, E.idxFromDate(E.HOJE_REAL)); setDay(ih); window.__markChip && window.__markChip(0);
        tx.textContent = 'Clima real · Araguari';
      } else { pill.classList.add('err'); tx.textContent = 'Demonstração (sem conexão)'; }
    }).catch(() => { $('#statusPill').classList.add('err'); $('#statusTxt').textContent = 'Demonstração (sem conexão)'; });
  }

  function init() {
    paintIcons();
    setupLogin(); setupAccount(); setupMore();
    $('#app').classList.add('on');
    applyProfile();
    startEngine();
  }
  if (document.readyState !== 'loading') init();
  else document.addEventListener('DOMContentLoaded', init);
})();
