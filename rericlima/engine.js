/* ReriClima — motor de cálculo (clima real, EHC, estresse, talhões, histórico)
   Lógica portada do protótipo original, organizada e exposta em window.Engine. */
(function () {
  const CONFIG = {
    lat: -18.6469, lon: -48.1873, ano: 2026,
    janelaIni: { m: 6, d: 15 }, janelaFim: { m: 8, d: 31 },   // 15/jun a 31/ago
    Kc: 1.0,                                        // café adulto (refinável)
    TAW: 60, RAW: 24,                               // água disponível total / prontamente disponível (mm)
    stressTargetMM: 120,                            // déficit acumulado ~ -2 MPa (heurístico, calibrável)
    custoEnergiaPorMm_ha: 8.0,                       // R$/mm/ha de bombeamento (ilustrativo)
    area_ha: 10,
    precoCommodity: 2300,                            // R$/saca
    precoEspecial: 3450,                             // R$/saca (prêmio conservador ~+50%)
    fracaoEspecial: 0.45,                            // fração da safra que sobe p/ especial
    prodBase: 32, ganhoEHC: 13                       // sc/ha base + ganho EHC
  };

  const HOJE_REAL = new Date(CONFIG.ano, 4, 30); // 30/05/2026 (data do evento)
  let timeline = [];
  let live = false;

  // Estresse → potencial foliar (MPa) + CWSI + faixa para o produtor.
  function stressInfo(frac) {
    frac = Math.max(0, Math.min(frac, 1.15));
    const mpa = -0.3 - frac * 1.7;
    const cwsi = Math.max(0, Math.min(1, 0.08 + frac * 0.8));
    let band, color;
    if (mpa > -0.6) { band = 'Sem estresse'; color = '#2E9E6B'; }
    else if (mpa > -1.2) { band = 'Leve'; color = '#E0A21A'; }
    else if (mpa > -2.0) { band = 'Moderado'; color = '#D1481F'; }
    else { band = 'Alto'; color = '#7a1f0a'; }
    return { mpa, cwsi, band, color };
  }

  function ymd(dt) { const m = String(dt.getMonth() + 1).padStart(2, '0'), d = String(dt.getDate()).padStart(2, '0'); return `${dt.getFullYear()}-${m}-${d}`; }
  function addDays(dt, n) { const d = new Date(dt); d.setDate(d.getDate() + n); return d; }
  function fmtBR(dt) { return dt.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }); }
  function rngSeed(i) { let x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); }

  // dia sintético de inverno seco do Cerrado (quando não há dado real)
  function synthDay(dt) {
    const m = dt.getMonth() + 1, doy = Math.floor((dt - new Date(dt.getFullYear(), 0, 0)) / 864e5);
    let et0 = (m >= 5 && m <= 8) ? 3.2 + rngSeed(doy) * 1.4 : 4.0 + rngSeed(doy) * 1.8;
    let rain = 0; const r = rngSeed(doy * 7.7);
    if (m >= 10 || m <= 3) { if (r > 0.45) rain = r * 18; }
    else if (m === 4 || m === 9) { if (r > 0.8) rain = r * 9; }
    else { if (r > 0.96) rain = r * 5; }
    return { rain: +rain.toFixed(1), et0: +et0.toFixed(2) };
  }

  function buildTimeline(realMap) {
    timeline = [];
    let d = new Date(CONFIG.ano, 2, 1);            // 01/mar
    const fim = new Date(CONFIG.ano, 8, 30);       // 30/set
    while (d <= fim) {
      const key = ymd(d), r = realMap[key];
      const day = r ? { rain: r.rain, et0: r.et0 } : synthDay(d);
      timeline.push({ date: new Date(d), key, ...day, real: !!r });
      d = addDays(d, 1);
    }
    return timeline;
  }

  async function fetchClimate() {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${CONFIG.lat}&longitude=${CONFIG.lon}` +
      `&daily=precipitation_sum,et0_fao_evapotranspiration&timezone=America%2FSao_Paulo&past_days=92&forecast_days=16`;
    try {
      const ctrl = new AbortController(); const to = setTimeout(() => ctrl.abort(), 5000);
      const res = await fetch(url, { signal: ctrl.signal }); clearTimeout(to); if (!res.ok) throw 0;
      const j = await res.json(); const t = j.daily.time, p = j.daily.precipitation_sum, e = j.daily.et0_fao_evapotranspiration;
      const map = {};
      for (let i = 0; i < t.length; i++) map[t[i]] = { rain: p[i] ?? 0, et0: e[i] ?? 3.5 };
      live = true; return map;
    } catch (err) { live = false; return {}; }
  }

  // séries até "todayIdx"
  function compute(todayIdx) {
    const ini = timeline.findIndex(x => { const dt = x.date; return dt.getMonth() + 1 === CONFIG.janelaIni.m && dt.getDate() === CONFIG.janelaIni.d; });
    const fim = timeline.findIndex(x => { const dt = x.date; return dt.getMonth() + 1 === CONFIG.janelaFim.m && dt.getDate() === CONFIG.janelaFim.d; });
    let deficit = 0, series = [], stressMM = 0, diaJanela = 0, aguaEcon = 0;
    for (let i = 0; i < timeline.length; i++) {
      const day = timeline[i], etc = day.et0 * CONFIG.Kc, ef = Math.min(day.rain, etc + CONFIG.RAW);
      const inWindow = i >= ini && i <= fim;
      deficit += etc - ef;
      if (!inWindow && deficit > CONFIG.RAW) deficit = CONFIG.RAW * 0.4;
      if (deficit < 0) deficit = 0;
      if (inWindow && i <= todayIdx) { diaJanela++; const net = etc - ef; if (net > 0) { stressMM += net; aguaEcon += etc; } }
      series.push({ ...day, etc, deficit, inWindow });
    }
    const psi = -0.3 - 1.9 * Math.min(stressMM / CONFIG.stressTargetMM, 1.25);
    return { series, ini, fim, stressMM, psi, diaJanela, aguaEcon, todayIdx };
  }

  function recomendacao(c) {
    const dt = timeline[c.todayIdx].date, antesIni = c.todayIdx < c.ini, depoisFim = c.todayIdx > c.fim;
    let chuva7 = 0, diasChuva = [];
    for (let i = c.todayIdx + 1; i <= Math.min(c.todayIdx + 7, timeline.length - 1); i++) { if (timeline[i].rain >= 8) { chuva7 += timeline[i].rain; diasChuva.push(i); } }
    const pctAlvo = Math.min(c.stressMM / CONFIG.stressTargetMM, 1.3);
    const si = stressInfo(Math.min(pctAlvo, 1.15));

    if (antesIni) {
      const faltam = c.ini - c.todayIdx;
      return {
        fase: 'Pré-estresse', cor: '#2C7FB8', cls: 'aviso', semaforo: 'verde', icone: 'gota',
        acaoCurta: 'Pode irrigar normalmente',
        acao: `Faltam ${faltam} dias para a janela de estresse`,
        det: `Mantenha a irrigação normal pelo balanço hídrico. A partir de ${fmtBR(timeline[c.ini].date)} suspenda a irrigação para iniciar o estresse controlado e uniformizar a florada.`
      };
    }
    if (depoisFim) {
      return {
        fase: 'Pós-florada', cor: '#2E9E6B', cls: 'ok', semaforo: 'verde', icone: 'gota',
        acaoCurta: 'Irrigue normalmente',
        acao: `Florada disparada — retome a irrigação plena`,
        det: `Janela de estresse encerrada. Mantenha o solo na faixa ideal para o pegamento e o enchimento dos grãos. Colheita projetada com alta uniformidade.`
      };
    }
    if (pctAlvo < 1) {
      const det = chuva7 > 0
        ? `⚠️ Previsão de ${chuva7.toFixed(0)} mm de chuva em ${fmtBR(timeline[diasChuva[0]].date)} pode interromper o estresse parcialmente — acompanhe.`
        : `Sem chuva relevante à vista. Siga sem irrigar.`;
      return {
        fase: 'Estresse em formação', cor: '#E0A21A', cls: 'aviso', semaforo: 'amarelo', icone: 'pausa',
        acaoCurta: 'NÃO irrigue ainda',
        acao: `Mantenha a suspensão — potencial estimado ~${si.mpa.toFixed(1)} MPa (${si.band})`,
        det: `O estresse estimado ainda não chegou ao alvo (~−2 MPa de referência). NÃO irrigue. ${det}`
      };
    }
    const cedo = (dt.getMonth() + 1 < 8) || (dt.getMonth() + 1 === 8 && dt.getDate() < 15);
    if (cedo) {
      return {
        fase: 'Alvo atingido — segurando', cor: '#2C7FB8', cls: 'aviso', semaforo: 'amarelo', icone: 'pausa',
        acaoCurta: 'Continue sem irrigar',
        acao: `Estresse no ponto (~${si.mpa.toFixed(1)} MPa est.) — MANTENHA a suspensão`,
        det: `A planta já atingiu o alvo, mas é cedo para florar: florada antecipada reduz produtividade e expõe os grãos a veranicos. Segure o estresse e religue por volta do fim de agosto. Continue sem irrigar.`
      };
    }
    if (chuva7 > 0) {
      return {
        fase: 'Hora de religar', cor: '#D1481F', cls: 'alerta', semaforo: 'vermelho', icone: 'gota',
        acaoCurta: 'Religue agora (atenção à chuva)',
        acao: `Religue agora — mas controle a chuva que vem`,
        det: `O estresse estimado chegou ao alvo e é hora de disparar a florada. ⚠️ Vêm ${chuva7.toFixed(0)} mm em ${fmtBR(timeline[diasChuva[0]].date)}: uma molhada parcial gera florada desuniforme. Aplique a lâmina cheia de pegamento de forma controlada para florar tudo de uma vez, não dependa da chuva.`
      };
    }
    return {
      fase: 'Hora de religar', cor: '#2E9E6B', cls: 'ok', semaforo: 'vermelho', icone: 'gota',
      acaoCurta: 'Religue a irrigação agora',
      acao: `Religue a irrigação agora para florada uniforme`,
      det: `O estresse estimado atingiu o alvo (~−2 MPa de referência), é fim da janela e não há chuva à vista. Aplique a lâmina de pegamento para disparar a florada sincronizada — base dos 85% de cereja na colheita.`
    };
  }

  // Sinais por satélite (simulado) derivados do estado do modelo
  function sinaisSatelite(c) {
    let frac;
    if (c.todayIdx < c.ini) frac = 0.08;
    else if (c.todayIdx > c.fim) frac = 0.12;
    else frac = Math.min(c.stressMM / CONFIG.stressTargetMM, 1.1);
    const ndvi = Math.max(0.35, 0.80 - frac * 0.32);
    const kc = Math.max(0.20, 1.457 * ndvi - 0.1725);
    const et0 = (timeline[c.todayIdx] && timeline[c.todayIdx].et0) || 3.5;
    const etc = kc * et0;
    const si = stressInfo(frac);
    return { frac, ndvi, kc, et0, etc, si };
  }

  // Talhões
  const TALHOES = [
    { n: 'Talhão 1', off: 1.15, valida: true },
    { n: 'Talhão 2', off: 1.00, valida: true },
    { n: 'Talhão 3', off: 0.90, valida: false },
    { n: 'Talhão 4', off: 1.05, valida: false },
    { n: 'Talhão 5', off: 0.82, valida: true },
    { n: 'Talhão 6', off: 1.10, valida: false },
  ];
  function stressColor(s) {
    s = Math.max(0, Math.min(1, s));
    const stops = [[0.0, [207, 232, 201]], [0.5, [245, 210, 138]], [0.8, [232, 160, 106]], [1.0, [212, 106, 63]]];
    let a = stops[0], b = stops[stops.length - 1];
    for (let i = 0; i < stops.length - 1; i++) { if (s >= stops[i][0] && s <= stops[i + 1][0]) { a = stops[i]; b = stops[i + 1]; break; } }
    const t = (s - a[0]) / ((b[0] - a[0]) || 1), col = a[1].map((v, i) => Math.round(v + (b[1][i] - v) * t));
    return `rgb(${col[0]},${col[1]},${col[2]})`;
  }
  const GEO_CENTER = [-18.6469, -48.1873];
  function buildGeoPolys() {
    const polys = [], dlat = 0.0026, dlon = 0.0028, gap = 0.0005;
    TALHOES.forEach((t, i) => {
      const r = Math.floor(i / 3), col = i % 3;
      const lat0 = GEO_CENTER[0] + 0.0045 - r * (dlat + gap);
      const lon0 = GEO_CENTER[1] - 0.0045 + col * (dlon + gap);
      polys.push({ t, coords: [[lat0, lon0], [lat0, lon0 + dlon], [lat0 - dlat, lon0 + dlon], [lat0 - dlat, lon0]] });
    });
    return polys;
  }
  // estresse geral (0..1) do dia
  function estresseGeral(c) {
    if (c.todayIdx < c.ini) return 0.08;
    if (c.todayIdx > c.fim) return 0.12;
    return Math.min(c.stressMM / CONFIG.stressTargetMM, 1.05);
  }

  // Série de estresse (para histórico)
  function computeStressSerie() {
    const ini = timeline.findIndex(x => x.date.getMonth() + 1 === 6 && x.date.getDate() === 15);
    const fim = timeline.findIndex(x => x.date.getMonth() + 1 === 8 && x.date.getDate() === 31);
    let stressMM = 0, out = [];
    for (let i = 0; i < timeline.length; i++) {
      let frac;
      if (i < ini) frac = 0.08;
      else if (i > fim) frac = 0.12;
      else { const d = timeline[i], etc = d.et0 * CONFIG.Kc, ef = Math.min(d.rain, etc + CONFIG.RAW), net = etc - ef; if (net > 0) stressMM += net; frac = Math.min(stressMM / CONFIG.stressTargetMM, 1.1); }
      out.push({ i, key: timeline[i].key, date: timeline[i].date, frac });
    }
    return out;
  }

  function idxFromDate(dt) { return timeline.findIndex(x => ymd(x.date) === ymd(dt)); }

  window.Engine = {
    CONFIG, HOJE_REAL,
    get timeline() { return timeline; },
    get live() { return live; },
    stressInfo, ymd, addDays, fmtBR,
    buildTimeline, fetchClimate, compute, recomendacao,
    sinaisSatelite, TALHOES, stressColor, GEO_CENTER, buildGeoPolys,
    estresseGeral, computeStressSerie, idxFromDate
  };
})();
