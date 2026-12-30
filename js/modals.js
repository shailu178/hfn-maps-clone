/* HFN Maps · Modals: Analysis, Procurement, Explore, Compare, Crops, Gov Estimates, Saved, Data, Settings, Share, Credits, Card */
(function (global) {
  'use strict';

  const { esc, showToast, gwBadge } = global.HFN_UI;

  function openModal({ title, icon = 'layers', width = '', bodyHtml, footerHtml = '' }) {
    const bd = document.getElementById('modalBackdrop');
    const dlg = document.getElementById('modalDialog');
    const t = document.getElementById('modalTitle');
    const body = document.getElementById('modalBody');
    const footer = document.getElementById('modalFooter');

    dlg.className = `modal-dialog ${width}`;
    t.innerHTML = `<i data-lucide="${icon}"></i><span>${esc(title)}</span>`;
    body.innerHTML = bodyHtml;
    if (footerHtml) {
      footer.innerHTML = footerHtml;
      footer.style.display = 'flex';
    } else {
      footer.style.display = 'none';
      footer.innerHTML = '';
    }
    bd.classList.add('open');
    if (global.lucide) global.lucide.createIcons({ root: dlg });
  }

  function closeModal() {
    document.getElementById('modalBackdrop').classList.remove('open');
  }

  /* 1. ANALYSIS (35 analytical layers + ranked district list) */
  function openAnalysisModal(state, dataset, cb) {
    const D = global.HFN_DATA;
    let activeId = D.ANALYSIS_LAYERS[0].id;
    let q = '';

    function render() {
      const layerMeta = D.ANALYSIS_LAYERS.find(l => l.id === activeId) || D.ANALYSIS_LAYERS[0];
      const ranked = [...dataset.districts].map(d => {
        let score = d.opportunity;
        let metric = `${d.opportunity}/100`;
        if (layerMeta.id === 'risk_score' || layerMeta.id === 'drought_exp') { score = d.risk; metric = `${d.risk}/100`; }
        else if (layerMeta.id === 'gw_sustain') { score = d.water.gw; metric = `${d.water.gw}%`; }
        else if (layerMeta.id === 'irr_ready') { score = d.water.irr; metric = `${d.water.irr}%`; }
        else if (layerMeta.id === 'ndvi_monthly') { score = d.eo.ndvi; metric = `${d.eo.ndvi}`; }
        else if (layerMeta.id === 'smap_moist' || layerMeta.id === 'rabi_pot') { score = d.eo.sm; metric = `${d.eo.sm} m³/m³`; }
        else if (layerMeta.id === 'soil_soc') { score = d.soil.oc; metric = `${d.soil.oc}%`; }
        else if (layerMeta.id === 'soil_ph') { score = d.soil.ph; metric = `pH ${d.soil.ph}`; }
        else if (layerMeta.id === 'imerg_rain') { score = d.eo.rainRate; metric = `${d.eo.rainRate} mm/hr`; }
        return { d, score, metric };
      }).sort((a, b) => b.score - a.score);

      const filtered = q ? ranked.filter(r => r.d.name.toLowerCase().includes(q) || r.d.state.toLowerCase().includes(q)) : ranked;

      openModal({
        title: 'Analysis · 35 spatial layers',
        icon: 'bar-chart-3',
        width: 'wide',
        bodyHtml: `
          <div class="analysis-grid">
            <div>
              <div style="font-size:11.5px;font-weight:800;color:#64748B;text-transform:uppercase;margin-bottom:6px">Analytical layers (${D.ANALYSIS_LAYERS.length})</div>
              <div class="analysis-list scroll-y">
                ${D.ANALYSIS_LAYERS.map(l => `
                  <button type="button" class="analysis-item ${l.id === activeId ? 'active' : ''}" data-al="${esc(l.id)}">
                    <span>${esc(l.title)}</span>
                    <span class="pill-badge neutral" style="font-size:10px">${esc(l.cat)}</span>
                  </button>`).join('')}
              </div>
            </div>
            <div>
              <div class="d-stat-card" style="background:#F7FCF8;border-color:#BEE3C9;margin-bottom:12px">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap">
                  <div>
                    <div style="font-weight:900;font-size:17px">${esc(layerMeta.title)}</div>
                    <div style="font-size:12.5px;color:#4E5D6C;margin-top:3px">${esc(layerMeta.desc)}</div>
                  </div>
                  <button type="button" class="btn btn-primary" id="btnApplyAnalysisLayer">Apply to map</button>
                </div>
              </div>

              <div class="filter-bar" style="margin-bottom:10px">
                <input type="text" class="ui-input" id="analysisSearch" style="flex:1" placeholder="Find in ${dataset.districts.length} districts..." value="${esc(q)}" />
                <span class="pill-badge safe">Highest first</span>
              </div>

              <div class="scroll-y" style="max-height:330px;border:1px solid #E2E8E5;border-radius:10px">
                <table class="d-table">
                  <thead><tr><th>#</th><th>District</th><th>State</th><th>Dominant</th><th class="num">Metric</th></tr></thead>
                  <tbody>
                    ${filtered.slice(0, 45).map((r, i) => `
                      <tr style="cursor:pointer" data-pick-an="${esc(r.d.key)}">
                        <td>${i + 1}</td>
                        <td><b>${esc(r.d.name)}</b></td>
                        <td style="color:#64748B">${esc(r.d.state)}</td>
                        <td>${esc(r.d.dominant)}</td>
                        <td class="num"><b>${esc(r.metric)}</b></td>
                      </tr>`).join('')}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        `
      });

      const body = document.getElementById('modalBody');
      body.querySelectorAll('[data-al]').forEach(btn => {
        btn.addEventListener('click', () => { activeId = btn.dataset.al; render(); });
      });
      body.querySelector('#analysisSearch').addEventListener('input', (e) => {
        q = e.target.value.toLowerCase();
        const pos = e.target.selectionStart;
        render();
        const inp = document.getElementById('analysisSearch');
        if (inp) { inp.focus(); inp.setSelectionRange(pos, pos); }
      });
      body.querySelector('#btnApplyAnalysisLayer').addEventListener('click', () => {
        cb.onApplyLayer(layerMeta);
        closeModal();
        showToast(`Applied layer: ${layerMeta.title}`, 'success');
      });
      body.querySelectorAll('[data-pick-an]').forEach(tr => {
        tr.addEventListener('click', () => {
          const d = dataset.byKey[tr.dataset.pickAn];
          closeModal();
          if (d) cb.onSelectDistrict(d);
        });
      });
    }
    render();
  }

  /* 2. PROCUREMENT (7 tabs + real landed-cost model) */
  function openProcurementModal(state, dataset, initialDest, cb) {
    const D = global.HFN_DATA;
    let pTab = 'cost';
    let commodity = 'Wheat';
    let destKey = initialDest ? initialDest.key : (dataset.byKey['pune__maharashtra']?.key || dataset.districts[0].key);
    let qty = 100;
    let freightPerTKm = 3.8;
    let roadFactor = 1.28;
    let handling = 45;
    let maxAge = 7;

    function computeQuotes() {
      const dest = dataset.byKey[destKey] || dataset.districts[0];
      return dataset.mandis.map(m => {
        const q = m.quotes.find(x => x.commodity === commodity && x.ageDays <= maxAge);
        if (!q) return null;
        const airKm = D.haversineKm(dest.lat, dest.lng, m.lat, m.lng);
        const roadKm = Math.round(airKm * roadFactor);
        const freightPerT = Math.round(roadKm * freightPerTKm);
        const mandiCostPerT = q.modal * 10;
        const landedPerT = mandiCostPerT + freightPerT + handling;
        return { m, q, roadKm, freightPerT, mandiCostPerT, landedPerT, total: landedPerT * qty };
      }).filter(Boolean).sort((a, b) => a.landedPerT - b.landedPerT);
    }

    function render() {
      const dest = dataset.byKey[destKey] || dataset.districts[0];
      const quotes = computeQuotes();
      const best = quotes[0];
      const avgModal = quotes.length ? Math.round(quotes.reduce((a, b) => a + b.q.modal, 0) / quotes.length) : 0;

      const tabs = [
        ['cost', 'Purchase cost'], ['ranked', 'Ranked districts'], ['heatmap', 'Heatmap'],
        ['outlook', 'Outlook'], ['portfolio', 'Portfolio'], ['spread', 'Market spread'], ['returns', 'Farm returns']
      ];

      let tabContent = '';
      if (pTab === 'cost' || pTab === 'ranked' || pTab === 'spread') {
        tabContent = `
          <div class="kpi-strip">
            <div class="kpi-box"><div class="k-lbl">Lowest landed cost</div><div class="k-val" style="color:#217338">${best ? '₹' + D.formatIndianNumber(best.landedPerT) : '—'}<span style="font-size:12px;color:#64748B">/t</span></div></div>
            <div class="kpi-box"><div class="k-lbl">Avg modal price</div><div class="k-val">₹${D.formatIndianNumber(avgModal)}<span style="font-size:12px;color:#64748B">/qtl</span></div></div>
            <div class="kpi-box"><div class="k-lbl">Qualifying mandis</div><div class="k-val">${quotes.length}</div></div>
            <div class="kpi-box"><div class="k-lbl">Best lot total (${qty} t)</div><div class="k-val">${best ? '₹' + (best.total / 100000).toFixed(2) + ' L' : '—'}</div></div>
          </div>
          <div class="scroll-y" style="max-height:290px;border:1px solid #E2E8E5;border-radius:10px">
            <table class="d-table">
              <thead><tr><th>Mandi / District</th><th class="num">Road km</th><th class="num">Modal ₹/qtl</th><th class="num">Freight ₹/t</th><th class="num">Landed ₹/t</th></tr></thead>
              <tbody>
                ${quotes.slice(0, 35).map((r, idx) => `
                  <tr style="${idx === 0 ? 'background:#F0FAF3' : ''}">
                    <td><b>${esc(r.m.name)}</b><div style="font-size:11px;color:#64748B">${esc(r.m.district)}, ${esc(r.m.state)} · ${r.q.ageDays}d old</div></td>
                    <td class="num">${D.formatIndianNumber(r.roadKm)} km</td>
                    <td class="num">₹${D.formatIndianNumber(r.q.modal)}</td>
                    <td class="num">₹${D.formatIndianNumber(r.freightPerT)}</td>
                    <td class="num"><b>₹${D.formatIndianNumber(r.landedPerT)}</b></td>
                  </tr>`).join('') || '<tr><td colspan="5" style="text-align:center;color:#64748B;padding:18px">No quotes found for this commodity/age filter.</td></tr>'}
              </tbody>
            </table>
          </div>
        `;
      } else {
        const spreads = quotes.slice(0, 8);
        const maxL = Math.max(1, ...spreads.map(x => x.landedPerT));
        tabContent = `
          <div class="d-stat-card" style="margin-bottom:12px">
            <div style="font-weight:900;font-size:15px">${esc(tabs.find(t => t[0] === pTab)[1])} · ${esc(commodity)} → ${esc(dest.name)}</div>
            <p style="font-size:12.5px;color:#64748B;margin:4px 0 0">Relative landed cost comparison across top sourcing clusters factoring road distance (${roadFactor}× factor) and ₹${freightPerTKm}/t/km freight.</p>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px">
            ${spreads.map(s => `
              <div>
                <div style="display:flex;justify-content:space-between;font-size:12.5px;font-weight:800">
                  <span>${esc(s.m.district)}, ${esc(s.m.state)} (${s.roadKm} km)</span>
                  <span>₹${D.formatIndianNumber(s.landedPerT)}/t</span>
                </div>
                <div class="d-crop-bar-bg" style="height:10px">
                  <div class="d-crop-bar-fill" style="width:${Math.round((s.landedPerT / maxL) * 100)}%;background:#2A9047"></div>
                </div>
              </div>`).join('')}
          </div>
        `;
      }

      openModal({
        title: 'Procurement & landed-cost planner',
        icon: 'shopping-basket',
        width: 'wide',
        bodyHtml: `
          <div class="filter-bar">
            <div class="field-group">
              <label>Commodity</label>
              <select class="ui-select" id="procComm">${D.CROP_CATALOG.map(c => `<option value="${esc(c.name)}" ${c.name === commodity ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
            </div>
            <div class="field-group">
              <label>Delivery district</label>
              <select class="ui-select" id="procDest">${dataset.districts.slice().sort((a, b) => a.name.localeCompare(b.name)).map(d => `<option value="${esc(d.key)}" ${d.key === destKey ? 'selected' : ''}>${esc(d.name)} (${esc(d.state)})</option>`).join('')}</select>
            </div>
            <div class="field-group" style="max-width:110px">
              <label>Quantity (t)</label>
              <input type="number" class="ui-input" id="procQty" min="1" max="50000" value="${qty}" />
            </div>
            <div class="field-group" style="max-width:120px">
              <label>Freight ₹/t/km</label>
              <input type="number" step="0.1" class="ui-input" id="procFreight" min="0.5" max="20" value="${freightPerTKm}" />
            </div>
            <div class="field-group" style="max-width:125px">
              <label>Max quote age</label>
              <select class="ui-select" id="procAge">
                <option value="1" ${maxAge === 1 ? 'selected' : ''}>1 day</option>
                <option value="3" ${maxAge === 3 ? 'selected' : ''}>3 days</option>
                <option value="7" ${maxAge === 7 ? 'selected' : ''}>7 days</option>
                <option value="30" ${maxAge === 30 ? 'selected' : ''}>30 days</option>
              </select>
            </div>
          </div>

          <div class="modal-tabs">
            ${tabs.map(([k, lbl]) => `<button type="button" class="modal-tab ${k === pTab ? 'active' : ''}" data-ptab="${k}">${lbl}</button>`).join('')}
          </div>
          ${tabContent}
        `,
        footerHtml: `
          <button type="button" class="btn btn-mint" id="btnProcMapPrices">Map ${esc(commodity)} prices</button>
          <button type="button" class="btn btn-outline" id="btnProcClose">Close</button>
        `
      });

      const body = document.getElementById('modalBody');
      body.querySelector('#procComm').addEventListener('change', e => { commodity = e.target.value; render(); });
      body.querySelector('#procDest').addEventListener('change', e => { destKey = e.target.value; render(); });
      body.querySelector('#procQty').addEventListener('change', e => { qty = Math.max(1, Number(e.target.value) || 100); render(); });
      body.querySelector('#procFreight').addEventListener('change', e => { freightPerTKm = Math.max(0.5, Number(e.target.value) || 3.8); render(); });
      body.querySelector('#procAge').addEventListener('change', e => { maxAge = Number(e.target.value); render(); });
      body.querySelectorAll('[data-ptab]').forEach(t => t.addEventListener('click', () => { pTab = t.dataset.ptab; render(); }));
      document.getElementById('btnProcMapPrices').addEventListener('click', () => {
        cb.onMapPrices(commodity);
        closeModal();
      });
      document.getElementById('btnProcClose').addEventListener('click', closeModal);
    }
    render();
  }

  /* 3. EXPLORE DISTRICTS */
  function openExploreModal(state, dataset, cb) {
    const D = global.HFN_DATA;
    let crop = state.majorCrop === 'All crops' ? 'Wheat' : state.majorCrop;
    let stFilter = 'All states';
    let sortBy = 'output';
    let safeWaterOnly = false;
    const states = ['All states', ...Array.from(new Set(dataset.districts.map(d => d.state))).sort()];

    function render() {
      const mult = D.getYearMultiplier(dataset.districts[0], state.year);
      let rows = dataset.districts.map(d => {
        const c = d.crops.find(x => x.name === crop || x.group === crop);
        if (!c) return null;
        if (stFilter !== 'All states' && d.state !== stFilter) return null;
        if (safeWaterOnly && d.water.gw > 100) return null;
        return { d, area: Math.round(c.area * mult), output: Math.round(c.output * mult), yield: c.yield };
      }).filter(Boolean).sort((a, b) => b[sortBy] - a[sortBy]);

      openModal({
        title: `Explore districts · ${D.formatYearLabel(state.year)}`,
        icon: 'list-filter',
        width: 'wide',
        bodyHtml: `
          <div class="filter-bar">
            <div class="field-group">
              <label>Crop</label>
              <select class="ui-select" id="expCrop">${D.CROP_CATALOG.map(c => `<option value="${esc(c.name)}" ${c.name === crop ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
            </div>
            <div class="field-group">
              <label>State / UT</label>
              <select class="ui-select" id="expState">${states.map(s => `<option value="${esc(s)}" ${s === stFilter ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select>
            </div>
            <div class="field-group" style="max-width:140px">
              <label>Rank by</label>
              <select class="ui-select" id="expSort">
                <option value="output" ${sortBy === 'output' ? 'selected' : ''}>Output (t)</option>
                <option value="area" ${sortBy === 'area' ? 'selected' : ''}>Area (ha)</option>
                <option value="yield" ${sortBy === 'yield' ? 'selected' : ''}>Yield (t/ha)</option>
              </select>
            </div>
            <label style="display:flex;align-items:center;gap:6px;font-size:12.5px;font-weight:700;padding-bottom:7px;cursor:pointer">
              <input type="checkbox" id="expSafeGw" ${safeWaterOnly ? 'checked' : ''} />
              <span>GW extraction ≤ 100%</span>
            </label>
          </div>

          <div class="scroll-y" style="max-height:420px;border:1px solid #E2E8E5;border-radius:10px">
            <table class="d-table">
              <thead><tr><th>#</th><th>District</th><th>State</th><th class="num">Area (ha)</th><th class="num">Output (t)</th><th class="num">Yield</th><th>Water</th></tr></thead>
              <tbody>
                ${rows.slice(0, 60).map((r, i) => `
                  <tr style="cursor:pointer" data-exp-dist="${esc(r.d.key)}">
                    <td>${i + 1}</td>
                    <td><b>${esc(r.d.name)}</b></td>
                    <td style="color:#64748B">${esc(r.d.state)}</td>
                    <td class="num">${D.formatIndianNumber(r.area)}</td>
                    <td class="num"><b>${D.formatIndianNumber(r.output)}</b></td>
                    <td class="num">${r.yield} t/ha</td>
                    <td>${gwBadge(r.d.water.gw)}</td>
                  </tr>`).join('') || '<tr><td colspan="7" style="text-align:center;color:#64748B;padding:20px">No matching districts.</td></tr>'}
              </tbody>
            </table>
          </div>
        `,
        footerHtml: `
          <button type="button" class="btn btn-mint" id="btnExpMapCrop">Map ${esc(crop)}</button>
          <button type="button" class="btn btn-outline" id="btnExpClose">Close</button>
        `
      });

      const body = document.getElementById('modalBody');
      body.querySelector('#expCrop').addEventListener('change', e => { crop = e.target.value; render(); });
      body.querySelector('#expState').addEventListener('change', e => { stFilter = e.target.value; render(); });
      body.querySelector('#expSort').addEventListener('change', e => { sortBy = e.target.value; render(); });
      body.querySelector('#expSafeGw').addEventListener('change', e => { safeWaterOnly = e.target.checked; render(); });
      body.querySelectorAll('[data-exp-dist]').forEach(tr => tr.addEventListener('click', () => {
        const d = dataset.byKey[tr.dataset.expDist];
        closeModal();
        if (d) cb.onSelectDistrict(d);
      }));
      document.getElementById('btnExpMapCrop').addEventListener('click', () => {
        cb.onMapCrop(crop);
        closeModal();
      });
      document.getElementById('btnExpClose').addEventListener('click', closeModal);
    }
    render();
  }

  /* 4. COMPARE LOCATIONS (up to 5 districts) */
  function openCompareModal(state, dataset, addKey) {
    const D = global.HFN_DATA;
    if (addKey && !state.compareKeys.includes(addKey)) {
      if (state.compareKeys.length >= 5) state.compareKeys.shift();
      state.compareKeys.push(addKey);
    }
    if (!state.compareKeys.length) {
      ['damoh__madhya pradesh', 'pune__maharashtra', 'ludhiana__punjab'].forEach(k => {
        if (dataset.byKey[k]) state.compareKeys.push(k);
      });
    }

    function render() {
      const sorted = dataset.districts.slice().sort((a, b) => a.name.localeCompare(b.name));
      const picked = state.compareKeys.map(k => dataset.byKey[k]).filter(Boolean);

      openModal({
        title: 'Compare locations (up to 5 districts)',
        icon: 'git-compare',
        width: 'wide',
        bodyHtml: `
          <div class="filter-bar">
            <div class="field-group">
              <label>Add district</label>
              <select class="ui-select" id="cmpAddSel">
                <option value="">Choose a district…</option>
                ${sorted.map(d => `<option value="${esc(d.key)}">${esc(d.name)} (${esc(d.state)})</option>`).join('')}
              </select>
            </div>
            <button type="button" class="btn btn-mint" id="btnCmpAdd">Add</button>
          </div>
          <div class="compare-grid">
            ${picked.map(d => `
              <div class="compare-col">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:4px">
                  <div>
                    <h4>${esc(d.name)}</h4>
                    <div style="font-size:11.5px;color:#64748B;margin-bottom:8px">${esc(d.state)}</div>
                  </div>
                  <button type="button" class="icon-circle-btn" style="width:24px;height:24px" data-cmp-rm="${esc(d.key)}" title="Remove">
                    <i data-lucide="x" style="width:14px;height:14px"></i>
                  </button>
                </div>
                <div class="compare-kv"><span>Dominant crop</span><b>${esc(d.dominant)}</b></div>
                <div class="compare-kv"><span>Total area</span><b>${D.formatIndianNumber(d.totalAcreage)} ha</b></div>
                <div class="compare-kv"><span>Risk score</span><b>${d.risk}/100</b></div>
                <div class="compare-kv"><span>Rain reliability</span><b>${d.rainRel}%</b></div>
                <div class="compare-kv"><span>Groundwater</span><b>${d.water.gw}%</b></div>
                <div class="compare-kv"><span>Irrigated area</span><b>${d.water.irr}%</b></div>
                <div class="compare-kv"><span>Soil pH</span><b>${d.soil.ph}</b></div>
                <div class="compare-kv"><span>Organic carbon</span><b>${d.soil.oc}%</b></div>
                <div class="compare-kv"><span>NDVI</span><b>${d.eo.ndvi}</b></div>
                <div class="compare-kv"><span>SMAP moisture</span><b>${d.eo.sm}</b></div>
              </div>`).join('')}
          </div>
        `
      });

      const body = document.getElementById('modalBody');
      body.querySelector('#btnCmpAdd').addEventListener('click', () => {
        const k = body.querySelector('#cmpAddSel').value;
        if (!k || state.compareKeys.includes(k)) return;
        if (state.compareKeys.length >= 5) { showToast('Maximum 5 districts can be compared', 'warn'); return; }
        state.compareKeys.push(k);
        render();
      });
      body.querySelectorAll('[data-cmp-rm]').forEach(btn => btn.addEventListener('click', () => {
        state.compareKeys = state.compareKeys.filter(x => x !== btn.dataset.cmpRm);
        render();
      }));
    }
    render();
  }

  /* 5. EXPLORE CROPS */
  function openCropsModal(dataset, cb) {
    const D = global.HFN_DATA;
    let groupFilter = 'All';
    const groups = ['All', ...Object.keys(D.CROP_GROUPS).filter(g => g !== 'No data')];

    function render() {
      const list = groupFilter === 'All' ? D.CROP_CATALOG : D.CROP_CATALOG.filter(c => c.group === groupFilter);
      openModal({
        title: `Explore crops (${D.CROP_CATALOG.length} featured)`,
        icon: 'sprout',
        width: 'wide',
        bodyHtml: `
          <div class="radius-chips" style="margin-bottom:14px">
            ${groups.map(g => `<button type="button" class="radius-chip ${g === groupFilter ? 'active' : ''}" data-cg="${esc(g)}">${esc(g)}</button>`).join('')}
          </div>
          <div class="crop-chips-grid">
            ${list.map(c => {
              const col = (D.CROP_GROUPS[c.group] || D.CROP_GROUPS['Other crops']).color;
              return `<button type="button" class="crop-card" data-ccrop="${esc(c.name)}">
                <div style="display:flex;align-items:center;justify-content:space-between">
                  <span class="legend-swatch" style="background:${col}"></span>
                  <span style="font-size:10.5px;font-weight:700;color:#64748B">${esc(c.season)}</span>
                </div>
                <div class="crop-card-name">${esc(c.name)}</div>
                <div class="crop-card-meta">Avg ${c.baseYield} t/ha · ₹${D.formatIndianNumber(c.price)}/${c.unit}</div>
                <div class="crop-card-meta">Sow: ${esc(c.sow)}</div>
              </button>`;
            }).join('')}
          </div>
        `
      });
      const body = document.getElementById('modalBody');
      body.querySelectorAll('[data-cg]').forEach(btn => btn.addEventListener('click', () => { groupFilter = btn.dataset.cg; render(); }));
      body.querySelectorAll('[data-ccrop]').forEach(btn => btn.addEventListener('click', () => {
        cb.onMapCrop(btn.dataset.ccrop);
        closeModal();
      }));
    }
    render();
  }

  /* 6. GOV ESTIMATES (State-level production table) */
  function openGovEstimatesModal(state, dataset) {
    const D = global.HFN_DATA;
    const rows = Object.values(dataset.stateAgg).sort((a, b) => b.output - a.output);
    const totalOut = rows.reduce((a, b) => a + b.output, 0);
    const totalArea = rows.reduce((a, b) => a + b.area, 0);
    openModal({
      title: `Gov estimates · DA&FW (${D.formatYearLabel(state.year)})`,
      icon: 'map',
      width: 'wide',
      bodyHtml: `
        <div class="kpi-strip">
          <div class="kpi-box"><div class="k-lbl">All-India cropped area</div><div class="k-val">${(totalArea / 1000000).toFixed(1)} M ha</div></div>
          <div class="kpi-box"><div class="k-lbl">Total output (est.)</div><div class="k-val">${(totalOut / 1000000).toFixed(1)} M t</div></div>
          <div class="kpi-box"><div class="k-lbl">States &amp; UTs</div><div class="k-val">${rows.length}</div></div>
          <div class="kpi-box"><div class="k-lbl">Districts covered</div><div class="k-val">${dataset.districts.length}</div></div>
        </div>
        <div class="scroll-y" style="max-height:380px;border:1px solid #E2E8E5;border-radius:10px">
          <table class="d-table">
            <thead><tr><th>State / UT</th><th class="num">Districts</th><th class="num">Area (ha)</th><th class="num">Rice (t)</th><th class="num">Wheat (t)</th><th class="num">Oilseeds (t)</th><th class="num">Avg GW</th></tr></thead>
            <tbody>
              ${rows.map(r => `<tr>
                <td><b>${esc(r.state)}</b></td>
                <td class="num">${r.districts}</td>
                <td class="num">${D.formatIndianNumber(r.area)}</td>
                <td class="num">${D.formatIndianNumber(r.rice)}</td>
                <td class="num">${D.formatIndianNumber(r.wheat)}</td>
                <td class="num">${D.formatIndianNumber(r.oilseeds)}</td>
                <td class="num">${r.avgGw}%</td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>
      `
    });
  }

  /* 7. SAVED PLACES */
  function openSavedModal(state, dataset, cb) {
    const items = state.savedKeys.map(k => dataset.byKey[k]).filter(Boolean);
    openModal({
      title: `Saved places (${items.length})`,
      icon: 'bookmark',
      width: 'narrow',
      bodyHtml: items.length ? items.map(d => `
        <div class="mandi-card" style="display:flex;align-items:center;justify-content:space-between;gap:8px">
          <div style="cursor:pointer;flex:1" data-sv-go="${esc(d.key)}">
            <div class="mandi-card-title">${esc(d.name)}</div>
            <div class="mandi-card-sub">${esc(d.state)} · ${esc(d.dominant)} · GW ${d.water.gw}%</div>
          </div>
          <button type="button" class="icon-circle-btn" data-sv-rm="${esc(d.key)}" title="Remove"><i data-lucide="trash-2" style="width:15px;height:15px"></i></button>
        </div>
      `).join('') : `<div style="text-align:center;color:#64748B;padding:24px 8px">No saved places yet. Click any district on the map and press the bookmark icon to keep it here on your device.</div>`
    });
    const body = document.getElementById('modalBody');
    body.querySelectorAll('[data-sv-go]').forEach(el => el.addEventListener('click', () => {
      const d = dataset.byKey[el.dataset.svGo];
      closeModal();
      if (d) cb.onSelectDistrict(d);
    }));
    body.querySelectorAll('[data-sv-rm]').forEach(el => el.addEventListener('click', () => {
      cb.onToggleSave(el.dataset.svRm);
      openSavedModal(state, dataset, cb);
    }));
  }

  /* 8. DATA SOURCES */
  function openDataModal() {
    const sources = [
      ['Boundaries (Survey of India)', 'District and state boundaries (760 districts, 36 States/UTs) via DataMeet / udit-001 india-maps-data following complete Survey of India borders.'],
      ['Crop Acreage & Production', 'Modelled after Ministry of Agriculture DES / UPAg district reporting series (1997–98 to 2025–26).'],
      ['Soil Profiles & Soil Health', 'Reference profiles based on ISRIC SoilGrids 2.0 (0–30 cm pH, organic carbon, nitrogen, texture) and FAO/UNESCO soil orders.'],
      ['Groundwater & Irrigation', 'Central Ground Water Board (CGWB 2025) stage of groundwater extraction tiers (Safe, Semi-critical, Critical, Over-exploited).'],
      ['Earth Observation & Basemaps', 'Esri World Topo / Terrain, Sentinel-2 cloudless © EOX, NASA EOSDIS GIBS VIIRS NOAA-20 daily true-colour imagery.'],
      ['Weather Telemetry', 'Live current weather enrichment powered by Open-Meteo API with instant seasonal fallback for offline viewing.'],
      ['Markets & Infrastructure', 'Representative APMC Mandi price quotes and agricultural infrastructure (FPO/FPC, Cold storage, KVK, Warehouses, Reservoirs).'],
      ['Demo Dataset Notice', 'This clone runs 100% locally in your browser. District crop stats, prices, and facility capacities are agronomically grounded demonstration values.']
    ];
    openModal({
      title: 'Data sources & attribution',
      icon: 'database',
      bodyHtml: sources.map(([h, p]) => `<div class="source-item"><strong>${esc(h)}</strong><p>${esc(p)}</p></div>`).join('') +
        `<div style="margin-top:14px;font-size:12px;color:#64748B">Built with Leaflet, Lucide, and Nunito Sans. Zero external API keys required.</div>`
    });
  }

  /* 9. MAP SETTINGS */
  function openSettingsModal(state, cb) {
    const D = global.HFN_DATA;
    openModal({
      title: 'Map settings',
      icon: 'sliders-horizontal',
      width: 'narrow',
      bodyHtml: `
        <div class="d-section">
          <div class="d-section-title">Language</div>
          <div class="lang-grid">
            ${D.LANGUAGES.map(l => `<button type="button" class="lang-btn ${state.lang === l.code ? 'active' : ''}" data-lang="${l.code}">${esc(l.label)}</button>`).join('')}
          </div>
        </div>
        <div class="d-section">
          <label style="display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border:1px solid #E2E8E5;border-radius:10px;cursor:pointer">
            <div>
              <div style="font-weight:800;font-size:13.5px">Low data mode</div>
              <div style="font-size:12px;color:#64748B">Skip live Open-Meteo requests</div>
            </div>
            <input type="checkbox" id="chkLowData" ${state.lowDataMode ? 'checked' : ''} />
          </label>
        </div>
        <div class="d-section">
          <div class="d-section-title">Search examples</div>
          <div class="radius-chips">
            ${D.SEARCH_EXAMPLES.map(ex => `<button type="button" class="radius-chip" data-sex="${esc(ex)}">${esc(ex)}</button>`).join('')}
          </div>
        </div>
      `
    });
    const body = document.getElementById('modalBody');
    body.querySelectorAll('[data-lang]').forEach(btn => btn.addEventListener('click', () => {
      cb.onLanguageChange(btn.dataset.lang);
      openSettingsModal(state, cb);
    }));
    body.querySelector('#chkLowData').addEventListener('change', (e) => {
      state.lowDataMode = e.target.checked;
      showToast(`Low data mode ${state.lowDataMode ? 'enabled' : 'disabled'}`);
    });
    body.querySelectorAll('[data-sex]').forEach(btn => btn.addEventListener('click', () => {
      closeModal();
      cb.onRunSearchExample(btn.dataset.sex);
    }));
  }

  /* 10. SHARE MAP */
  function openShareModal(state) {
    const url = window.location.href;
    openModal({
      title: 'Share map',
      icon: 'share-2',
      width: 'narrow',
      bodyHtml: `
        <div style="font-size:13px;color:#4E5D6C;margin-bottom:10px">Share the current view, active layer, and selected district.</div>
        <div style="display:flex;gap:8px">
          <input type="text" class="ui-input" style="flex:1" id="shareUrlInput" value="${esc(url)}" readonly />
          <button type="button" class="btn btn-primary" id="btnCopyUrl">Copy</button>
        </div>
        <div class="share-grid">
          <a class="btn btn-outline" href="https://wa.me/?text=${encodeURIComponent('Explore India agriculture on HFN Maps: ' + url)}" target="_blank" rel="noopener">WhatsApp</a>
          <a class="btn btn-outline" href="https://twitter.com/intent/tweet?text=${encodeURIComponent('HFN Maps · Agriculture in India')}&url=${encodeURIComponent(url)}" target="_blank" rel="noopener">X / Twitter</a>
          <a class="btn btn-outline" href="https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}" target="_blank" rel="noopener">LinkedIn</a>
          <button type="button" class="btn btn-mint" id="btnShareNative">System share</button>
        </div>
      `
    });
    document.getElementById('btnCopyUrl').addEventListener('click', () => {
      navigator.clipboard?.writeText(url).catch(() => {});
      showToast('Map link copied to clipboard', 'success');
    });
    document.getElementById('btnShareNative').addEventListener('click', () => {
      if (navigator.share) navigator.share({ title: 'HFN Maps', url }).catch(() => {});
      else showToast('Link copied instead', 'success');
    });
  }

  /* 11. WALLET / CREDITS */
  function openCreditsModal(state, cb) {
    const signedIn = Boolean(state.user);
    const who = signedIn ? esc(state.user.displayName || state.user.email || 'Signed in') : 'Guest session';
    openModal({
      title: 'Location report credits',
      icon: 'sparkles',
      width: 'narrow',
      bodyHtml: `
        <div class="d-stat-card" style="background:#EFF8D8;border-color:#D4E8A3;text-align:center;padding:18px;margin-bottom:14px">
          <div style="font-size:32px;font-weight:900;color:#3B6B16">${state.credits}</div>
          <div style="font-size:13px;font-weight:700;color:#3B6B16">Report credits available · ${who}</div>
        </div>
        <p style="font-size:13px;color:#4E5D6C;margin:0 0 12px">Sign in with Google to sync your saved places, track report credits across devices, and earn <strong>+1 credit</strong> for each map correction or crop report you submit.</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          ${signedIn
            ? `<button type="button" class="btn btn-outline" style="flex:1" id="btnWalletSignOut">Sign out</button>`
            : `<button type="button" class="btn btn-primary" style="flex:1" id="btnWalletSignIn">Sign in with Google</button>`}
          <button type="button" class="btn btn-mint" style="flex:1" id="btnEarnCredit">Suggest a correction (+1)</button>
        </div>
      `
    });
    const si = document.getElementById('btnWalletSignIn');
    if (si) si.addEventListener('click', () => { closeModal(); cb.onSignIn(); });
    const so = document.getElementById('btnWalletSignOut');
    if (so) so.addEventListener('click', () => { closeModal(); cb.onSignOut(); });
    document.getElementById('btnEarnCredit').addEventListener('click', () => {
      closeModal();
      cb.onStartSuggest();
    });
  }

  /* 12. REPORT CARD (with WhatsApp-ready farmer summary) */
  function openReportCardModal(d, state) {
    const D = global.HFN_DATA;
    const top = d.crops[0];
    const summaryText = `🌾 *${d.name}, ${d.state}* (${D.formatYearLabel(state.year)})\nDominant crop: ${d.dominant}${top ? ' (' + D.formatIndianNumber(top.area) + ' ha)' : ''}\nGroundwater (CGWB): ${d.water.gw}% · Irrigated: ${d.water.irr}%\nSoil pH: ${d.soil.ph} · OC: ${d.soil.oc}%\nWeather: ${d.weather.temp}°C ${d.weather.cond}\nRisk score: ${d.risk}/100\nOpen map: ${window.location.href}`;
    openModal({
      title: `${d.name} · Snapshot card`,
      icon: 'image',
      width: 'narrow',
      bodyHtml: `
        <div class="report-card-preview">
          <div style="background:#2A9047;color:#FFFFFF;padding:16px 18px">
            <div style="font-size:11px;font-weight:800;opacity:0.88;text-transform:uppercase;letter-spacing:0.06em">HFN Maps · District Snapshot</div>
            <div style="font-size:24px;font-weight:900;margin-top:2px">${esc(d.name)}</div>
            <div style="font-size:13px;opacity:0.9">${esc(d.state)} · ${D.formatYearLabel(state.year)}</div>
          </div>
          <div style="padding:16px 18px">
            <div class="d-stat-grid" style="margin-bottom:10px">
              <div class="d-stat-card"><div class="d-stat-label">Dominant crop</div><div class="d-stat-value" style="font-size:16px">${esc(d.dominant)}</div><div class="d-stat-sub">${top ? D.formatIndianNumber(top.area) + ' ha' : ''}</div></div>
              <div class="d-stat-card"><div class="d-stat-label">Groundwater</div><div class="d-stat-value" style="font-size:16px">${d.water.gw}%</div><div class="d-stat-sub">Irrigated ${d.water.irr}%</div></div>
              <div class="d-stat-card"><div class="d-stat-label">Risk score</div><div class="d-stat-value" style="font-size:16px">${d.risk}/100</div><div class="d-stat-sub">Rain rel. ${d.rainRel}%</div></div>
              <div class="d-stat-card"><div class="d-stat-label">Soil profile</div><div class="d-stat-value" style="font-size:16px">pH ${d.soil.ph}</div><div class="d-stat-sub">OC ${d.soil.oc}%</div></div>
            </div>
            <div style="font-size:11.5px;color:#64748B;text-align:center">Coordinates: ${d.lat.toFixed(4)}° N, ${d.lng.toFixed(4)}° E</div>
          </div>
        </div>
      `,
      footerHtml: `
        <a class="btn btn-primary" href="https://wa.me/?text=${encodeURIComponent(summaryText)}" target="_blank" rel="noopener" style="text-decoration:none">Share on WhatsApp</a>
        <button type="button" class="btn btn-mint" id="btnCopySummaryWa">Copy text</button>
        <button type="button" class="btn btn-outline" onclick="window.print()">Print PDF</button>
      `
    });
    const cp = document.getElementById('btnCopySummaryWa');
    if (cp) cp.addEventListener('click', () => {
      navigator.clipboard?.writeText(summaryText).catch(() => {});
      showToast('WhatsApp summary copied!', 'success');
    });
  }

  global.HFN_MODALS = {
    openModal, closeModal,
    openAnalysisModal, openProcurementModal, openExploreModal,
    openCompareModal, openCropsModal, openGovEstimatesModal,
    openSavedModal, openDataModal, openSettingsModal,
    openShareModal, openCreditsModal, openReportCardModal
  };
})(window);
