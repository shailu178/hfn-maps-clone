/* HFN Maps · UI Rendering: Search, Dynamic Legend, Location Drawer (5 tabs), Exports */
(function (global) {
  'use strict';

  function esc(str) {
    return String(str ?? '').replace(/[&<>"']/g, s => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[s]));
  }

  function showToast(msg, type = '') {
    const c = document.getElementById('toastContainer');
    if (!c) return;
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = msg;
    c.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, 2800);
  }

  function renderLegend(state, selectedDistrict, onLegendClick) {
    const D = global.HFN_DATA;
    const titleEl = document.getElementById('legendTitleText');
    const contentEl = document.getElementById('legendContent');
    const active = state.activeChoropleth;

    if (!active) {
      titleEl.textContent = 'Legend · Overlays';
      contentEl.innerHTML = `<div class="legend-grid single">
        ${state.layers.mandis ? '<div class="legend-btn"><span class="legend-swatch" style="background:#C95B2B;border-radius:50%"></span><span class="legend-label-text">APMC Mandis</span></div>' : ''}
        ${state.layers.infra ? `<div class="legend-btn"><span class="legend-swatch" style="background:#465EC9;border-radius:50%"></span><span class="legend-label-text">${esc(state.facilityType)}</span></div>` : ''}
        ${state.layers.weather ? '<div class="legend-btn"><span class="legend-swatch" style="background:#0284C7;border-radius:50%"></span><span class="legend-label-text">City weather (°C)</span></div>' : ''}
        ${(!state.layers.mandis && !state.layers.infra && !state.layers.weather) ? '<div style="font-size:12px;color:#64748B">Toggle a map layer to display its legend.</div>' : ''}
      </div>`;
      return;
    }

    if (active === 'crops') {
      const label = state.majorCrop === 'All crops' ? 'Dominant crop' : state.majorCrop;
      titleEl.textContent = `Legend · ${label}`;
      const order = ['Rice', 'Wheat', 'Cotton', 'Maize', 'Millets', 'Oilseeds', 'Sugarcane', 'Other crops', 'No data'];
      const html = order.map(g => {
        const meta = D.CROP_GROUPS[g];
        const share = (selectedDistrict && g !== 'No data') ? selectedDistrict.groupShares[g] : null;
        const txt = share !== null && share !== undefined ? `${g} · ${share}%` : g;
        const isActive = state.legendFilter === g;
        const underlined = g === 'Rice' || g === 'Wheat' || g === 'Sugarcane';
        return `<button type="button" class="legend-btn ${isActive ? 'active' : ''}" data-leg-group="${esc(g)}">
          <span class="legend-swatch" style="background:${meta.color}"></span>
          <span class="legend-label-text ${underlined ? 'underlined' : ''}">${esc(txt)}</span>
        </button>`;
      }).join('');
      contentEl.innerHTML = `<div class="legend-grid">${html}</div>`;
      contentEl.querySelectorAll('[data-leg-group]').forEach(btn => {
        btn.addEventListener('click', () => {
          const g = btn.dataset.legGroup;
          if (g === 'No data') return;
          onLegendClick(state.legendFilter === g ? null : g);
        });
      });
      return;
    }

    if (active === 'yield') {
      const c = state.yieldCrop || 'Rice';
      titleEl.textContent = `Legend · ${c} yield (t/ha)`;
      const maxRef = c === 'Sugarcane' ? '95+' : (c === 'Potato' || c === 'Onion' || c === 'Tomato' ? '32+' : '5.5+');
      contentEl.innerHTML = `
        <div class="legend-gradient-bar" style="background:linear-gradient(to right,#FEF3C7,#D9F99D,#86EFAC,#22C55E,#15803D)"></div>
        <div class="legend-gradient-labels"><span>Low</span><span>Mid</span><span>${maxRef} t/ha</span></div>`;
      return;
    }

    if (active === 'soilTypes') {
      titleEl.textContent = 'Legend · FAO soil orders';
      contentEl.innerHTML = `<div class="legend-grid single">${D.SOIL_TYPES.map(s =>
        `<div class="legend-btn"><span class="legend-swatch" style="background:${s.color}"></span><span class="legend-label-text">${esc(s.name)}</span></div>`
      ).join('')}</div>`;
      return;
    }

    if (active === 'soilHealth') {
      if (state.soilProp === 'ph') {
        titleEl.textContent = 'Legend · Topsoil pH';
        contentEl.innerHTML = `<div class="legend-grid">
          <div class="legend-btn"><span class="legend-swatch" style="background:#DC2626"></span><span class="legend-label-text">&lt; 5.5 Acidic</span></div>
          <div class="legend-btn"><span class="legend-swatch" style="background:#F59E0B"></span><span class="legend-label-text">5.5–6.5 Mild acid</span></div>
          <div class="legend-btn"><span class="legend-swatch" style="background:#2A9047"></span><span class="legend-label-text">6.5–7.5 Neutral</span></div>
          <div class="legend-btn"><span class="legend-swatch" style="background:#3B82F6"></span><span class="legend-label-text">7.5–8.2 Alkaline</span></div>
          <div class="legend-btn"><span class="legend-swatch" style="background:#6D28D9"></span><span class="legend-label-text">&gt; 8.2 Strongly alk.</span></div>
        </div>`;
      } else {
        titleEl.textContent = 'Legend · Organic carbon (%)';
        contentEl.innerHTML = `
          <div class="legend-gradient-bar" style="background:linear-gradient(to right,#F5E8D8,#D9B99B,#B08968,#6B8F4E,#2A7A42)"></div>
          <div class="legend-gradient-labels"><span>0.2%</span><span>1.0%</span><span>2.0%+</span></div>`;
      }
      return;
    }

    if (active === 'water') {
      if (state.waterMeasure === 'gw') {
        titleEl.textContent = `Legend · Extraction · ${state.year}`;
        contentEl.innerHTML = `<div class="legend-grid">
          <div class="legend-btn"><span class="legend-swatch" style="background:#38A260"></span><span class="legend-label-text">&lt;70% Safe</span></div>
          <div class="legend-btn"><span class="legend-swatch" style="background:#EAB308"></span><span class="legend-label-text">70–90% Semi-crit</span></div>
          <div class="legend-btn"><span class="legend-swatch" style="background:#F97316"></span><span class="legend-label-text">90–100% Critical</span></div>
          <div class="legend-btn"><span class="legend-swatch" style="background:#DC2626"></span><span class="legend-label-text">&gt;100% Over-exp.</span></div>
        </div>`;
      } else {
        titleEl.textContent = 'Legend · Irrigation coverage';
        contentEl.innerHTML = `
          <div class="legend-gradient-bar" style="background:linear-gradient(to right,#F1F5F9,#BAE6FD,#38BDF8,#0284C7,#0369A1)"></div>
          <div class="legend-gradient-labels"><span>0%</span><span>50%</span><span>100%</span></div>`;
      }
      return;
    }

    if (active === 'eo') {
      const titles = {
        cropland: ['Cropland · 2024', '#EFECE6,#9BC86A,#1E7A35', '10%', '55%', '95%'],
        ndvi: ['NDVI · Vegetation', '#E7E2D8,#7FB855,#0E5A2B', '0.1', '0.45', '0.85'],
        smap: ['SMAP · Soil moisture', '#FDE68A,#3B82F6,#1E3A8A', '0.05', '0.28', '0.5+'],
        water: ['Surface water %', '#F8FAFC,#76C1E8,#0B4F9E', '0%', '7%', '14%+'],
        imerg: ['IMERG · Rain rate', '#F8FAFC,#60A5FA,#1E3A8A', '0', '6', '12 mm/hr']
      };
      const [t, g, l1, l2, l3] = titles[state.eoMeasure] || titles.cropland;
      titleEl.textContent = `Legend · ${t}`;
      contentEl.innerHTML = `
        <div class="legend-gradient-bar" style="background:linear-gradient(to right,${g})"></div>
        <div class="legend-gradient-labels"><span>${l1}</span><span>${l2}</span><span>${l3}</span></div>`;
      return;
    }

    if (active === 'prices') {
      titleEl.textContent = `Legend · ${state.priceCommodity} (₹/qtl)`;
      contentEl.innerHTML = `
        <div class="legend-gradient-bar" style="background:linear-gradient(to right,#E9F6ED,#A7F3D0,#FDE68A,#FDBA74,#EA580C)"></div>
        <div class="legend-gradient-labels"><span>Below avg</span><span>Modal</span><span>Premium</span></div>`;
    }
  }

  function gwBadge(gw) {
    if (gw < 70) return `<span class="pill-badge safe">${gw}% · Safe</span>`;
    if (gw < 90) return `<span class="pill-badge warn">${gw}% · Semi-critical</span>`;
    if (gw <= 100) return `<span class="pill-badge warn">${gw}% · Critical</span>`;
    return `<span class="pill-badge crit">${gw}% · Over-exploited</span>`;
  }

  function renderDrawer(d, state, dataset, handlers) {
    const D = global.HFN_DATA;
    const isSaved = state.savedKeys.includes(d.key);
    document.getElementById('drawerKicker').textContent = `${d.state} · PIN ${d.pin}`;
    document.getElementById('drawerTitle').textContent = d.name;
    document.getElementById('drawerSub').textContent = `${d.lat.toFixed(4)}° N, ${d.lng.toFixed(4)}° E`;

    const saveBtn = document.getElementById('btnDrawerSave');
    saveBtn.classList.toggle('saved', isSaved);
    saveBtn.title = isSaved ? 'Remove from saved places' : 'Save place';

    document.querySelectorAll('.drawer-tab').forEach(t => {
      t.classList.toggle('active', t.dataset.dtab === state.drawerTab);
    });

    const body = document.getElementById('drawerContent');
    const tab = state.drawerTab;

    if (tab === 'overview') {
      const top3 = d.crops.slice(0, 3);
      const maxArea = Math.max(1, top3[0]?.area || 1);
      const nearestMandi = d.primaryMandi;
      body.innerHTML = `
        <button type="button" class="d-report-cta" id="btnInstantReport">
          <span>Instant location report · ${D.formatYearLabel(state.year)}</span>
          <span>→</span>
        </button>

        <div class="d-weather-card" id="drawerWeatherCard">
          <div>
            <div class="d-temp">${d.weather.temp}°C</div>
            <div class="d-wdesc">${esc(d.weather.cond)}</div>
          </div>
          <div class="d-wmeta">
            <div>Humidity ${d.weather.hum}%</div>
            <div>Wind ${d.weather.wind} km/h</div>
            <div style="color:#2A9047;font-weight:800;font-size:10.5px">Open-Meteo weather</div>
          </div>
        </div>

        <div class="d-stat-grid">
          <div class="d-stat-card">
            <div class="d-stat-label">Risk score</div>
            <div class="d-stat-value">${d.risk}<span style="font-size:13px;color:#64748B">/100</span></div>
            <div class="d-stat-sub">${d.risk < 40 ? 'Low exposure' : d.risk < 65 ? 'Moderate exposure' : 'High exposure'}</div>
          </div>
          <div class="d-stat-card">
            <div class="d-stat-label">Rainfall reliability</div>
            <div class="d-stat-value">${d.rainRel}%</div>
            <div class="d-stat-sub">10-year monsoon index</div>
          </div>
          <div class="d-stat-card">
            <div class="d-stat-label">Groundwater (CGWB)</div>
            <div class="d-stat-value">${d.water.gw}%</div>
            <div class="d-stat-sub">${d.water.gw < 70 ? 'Safe block' : d.water.gw < 90 ? 'Semi-critical' : d.water.gw <= 100 ? 'Critical' : 'Over-exploited'}</div>
          </div>
          <div class="d-stat-card">
            <div class="d-stat-label">Irrigated area</div>
            <div class="d-stat-value">${d.water.irr}%</div>
            <div class="d-stat-sub">Soil pH ${d.soil.ph} · ${d.soil.oc}% OC</div>
          </div>
        </div>

        <div class="d-section">
          <div class="d-section-title">
            <span>Top 3 crops (${D.formatYearLabel(state.year)})</span>
            <button type="button" class="d-inline-link-btn" id="btnJumpCrops">All ${d.crops.length}</button>
          </div>
          ${top3.map(c => {
            const col = (D.CROP_GROUPS[c.group] || D.CROP_GROUPS['Other crops']).color;
            const mult = D.getYearMultiplier(d, state.year);
            const area = Math.round(c.area * mult);
            return `<div class="d-crop-row">
              <div style="flex:1;min-width:0">
                <div style="display:flex;justify-content:space-between;font-weight:800;font-size:13px">
                  <span>${esc(c.name)}</span>
                  <span style="font-variant-numeric:tabular-nums">${D.formatIndianNumber(area)} ha</span>
                </div>
                <div class="d-crop-bar-bg"><div class="d-crop-bar-fill" style="width:${Math.round((c.area / maxArea) * 100)}%;background:${col}"></div></div>
                <div style="font-size:11px;color:#64748B;margin-top:2px">${c.season} · ${c.yield} t/ha · ₹${D.formatIndianNumber(c.price)}/qtl</div>
              </div>
            </div>`;
          }).join('')}
        </div>

        <div class="d-section">
          <div class="d-section-title">Soil &amp; water summary</div>
          <div class="d-stat-card" style="padding:10px 12px">
            <div style="font-weight:800;font-size:13px">${esc(d.soil.name)} · ${esc(d.soil.sub)}</div>
            <div style="font-size:12px;color:#64748B;margin-top:3px">Sand ${d.soil.sand}% · Silt ${d.soil.silt}% · Clay ${d.soil.clay}% · N ${d.soil.nitrogen}%</div>
            <div style="margin-top:6px">${gwBadge(d.water.gw)}</div>
          </div>
        </div>

        ${nearestMandi ? `
        <div class="d-section">
          <div class="d-section-title">Nearest reporting mandi</div>
          <div class="mandi-card">
            <div class="mandi-card-head" id="btnJumpMandis">
              <div>
                <div class="mandi-card-title">${esc(nearestMandi.name)}</div>
                <div class="mandi-card-sub">${nearestMandi.quotes.length} commodities · ${nearestMandi.age === 0 ? 'Today' : nearestMandi.age + 'd ago'}</div>
              </div>
              <span class="pill-badge info">View prices</span>
            </div>
          </div>
        </div>` : ''}

        <button type="button" class="btn btn-mint" style="width:100%" id="btnJumpNearby">
          Explore a ${state.nearbyRadius} km radius →
        </button>
      `;
      body.querySelector('#btnInstantReport').addEventListener('click', () => handlers.onOpenCard(d));
      body.querySelector('#btnJumpCrops').addEventListener('click', () => handlers.onTabChange('crops'));
      body.querySelector('#btnJumpNearby').addEventListener('click', () => handlers.onTabChange('nearby'));
      const jm = body.querySelector('#btnJumpMandis');
      if (jm) jm.addEventListener('click', () => handlers.onTabChange('mandis'));

      // Cached 7-day weather forecast from server /api/weather (prevents browser 429 limits)
      const forecastHost = document.createElement('div');
      forecastHost.id = 'drawerForecastBox';
      forecastHost.style.cssText = 'margin:-4px 0 12px;display:none';
      const wCard = body.querySelector('#drawerWeatherCard');
      if (wCard && wCard.parentNode) wCard.parentNode.insertBefore(forecastHost, wCard.nextSibling);

      const commBox = document.createElement('div');
      commBox.id = 'drawerCommunityBox';
      commBox.className = 'd-section';
      commBox.style.display = 'none';
      body.appendChild(commBox);

      if (!state.lowDataMode) {
        fetch(`/api/weather?lat=${d.lat}&lng=${d.lng}`)
          .then(r => r.ok ? r.json() : null)
          .then(j => {
            if (!j || !j.current) return;
            d.weather.temp = j.current.temp;
            d.weather.hum = j.current.hum;
            d.weather.wind = j.current.wind;
            d.weather.cond = j.current.cond || d.weather.cond;
            const card = document.getElementById('drawerWeatherCard');
            if (card && state.selectedDistrict?.key === d.key && state.drawerTab === 'overview') {
              card.querySelector('.d-temp').textContent = `${d.weather.temp}°C`;
              card.querySelector('.d-wdesc').textContent = d.weather.cond;
              card.querySelector('.d-wmeta').innerHTML = `<div>Humidity ${d.weather.hum}%</div><div>Wind ${d.weather.wind} km/h</div><div style="color:#2A9047;font-weight:800;font-size:10.5px">Live · Open-Meteo</div>`;
            }
            const fBox = document.getElementById('drawerForecastBox');
            if (fBox && Array.isArray(j.daily) && j.daily.length && state.selectedDistrict?.key === d.key && state.drawerTab === 'overview') {
              fBox.style.display = 'block';
              const advHtml = (global.HFN_COMMUNITY && global.HFN_COMMUNITY.renderAdvisoryHtml)
                ? global.HFN_COMMUNITY.renderAdvisoryHtml(global.HFN_COMMUNITY.computeFarmAdvisory(j.daily, j.current, d.water.gw))
                : '';
              fBox.innerHTML = `<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px">
                ${j.daily.slice(0, 7).map(day => {
                  const lbl = new Date(day.date + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short' }).slice(0, 2);
                  return `<div style="text-align:center;padding:5px 2px;border-radius:8px;background:#F7F9F8;border:1px solid #E2E8E5">
                    <div style="font-size:10px;font-weight:800;color:#64748B">${lbl}</div>
                    <div style="font-size:11.5px;font-weight:900;margin-top:2px">${day.max}°</div>
                    <div style="font-size:10px;color:#64748B">${day.min}°</div>
                    ${day.rainMm > 0 ? `<div style="font-size:9px;color:#0284C7;font-weight:700">${day.rainMm}mm</div>` : ''}
                  </div>`;
                }).join('')}
              </div>${advHtml}`;
            }
          }).catch(() => {});
      }

      // Public community observations for this district
      fetch(`/api/reports/district/${encodeURIComponent(d.key)}`)
        .then(r => r.ok ? r.json() : null)
        .then(rep => {
          const box = document.getElementById('drawerCommunityBox');
          if (!box || !rep || state.selectedDistrict?.key !== d.key || state.drawerTab !== 'overview') return;
          const total = (rep.corrections?.length || 0) + (rep.cropReports?.length || 0);
          if (!total) return;
          box.style.display = 'block';
          box.innerHTML = `<div class="d-section-title" style="margin-top:12px">Community reports (${total})</div>` +
            (rep.cropReports || []).slice(0, 3).map(cr => `<div class="mandi-card" style="padding:8px 10px">
              <div style="font-weight:800;font-size:12.5px">Field ${esc(cr.parcelId)} · ${esc(cr.crop)}</div>
              <div style="font-size:11px;color:#64748B">${cr.areaHa} ha · ${String(cr.createdAt || '').slice(0, 10)}</div>
            </div>`).join('') +
            (rep.corrections || []).slice(0, 3).map(co => `<div class="mandi-card" style="padding:8px 10px">
              <div style="font-weight:800;font-size:12.5px">${esc(co.category)}</div>
              <div style="font-size:11.5px;color:#4E5D6C">${esc(co.note)}</div>
            </div>`).join('');
        }).catch(() => {});
      return;
    }

    if (tab === 'crops') {
      const mult = D.getYearMultiplier(d, state.year);
      const histYears = [2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025];
      const histVals = histYears.map(y => Math.round(d.totalAcreage * D.getYearMultiplier(d, y)));
      const maxH = Math.max(...histVals);
      body.innerHTML = `
        <div class="d-section">
          <div class="d-section-title">Area over time (2015–2025)</div>
          <div class="mini-bars">
            ${histYears.map((y, i) => `
              <div class="mini-bar-col" title="${y}: ${D.formatIndianNumber(histVals[i])} ha">
                <div class="mini-bar" style="height:${Math.max(10, Math.round((histVals[i] / maxH) * 100))}%;background:${y === state.year ? '#185A2B' : '#38A260'}"></div>
                <span class="mini-bar-lbl">${String(y).slice(2)}</span>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="d-section">
          <div class="d-section-title">Reported crops (${d.crops.length}) · ${D.formatYearLabel(state.year)}</div>
          <table class="d-table">
            <thead>
              <tr><th>Crop</th><th class="num">Area (ha)</th><th class="num">Output (t)</th><th class="num">t/ha</th></tr>
            </thead>
            <tbody>
              ${d.crops.map(c => {
                const area = Math.round(c.area * mult);
                const out = Math.round(c.output * mult);
                return `<tr>
                  <td><b>${esc(c.name)}</b><div style="font-size:10.5px;color:#64748B">${esc(c.season)}</div></td>
                  <td class="num">${D.formatIndianNumber(area)}</td>
                  <td class="num">${D.formatIndianNumber(out)}</td>
                  <td class="num">${c.yield}</td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>

        <div class="d-section">
          <div class="d-section-title">${esc(d.state)} crop calendar</div>
          <table class="d-table">
            <thead><tr><th>Crop</th><th>Sowing</th><th>Harvest</th></tr></thead>
            <tbody>
              ${d.crops.slice(0, 6).map(c => `<tr><td><b>${esc(c.name)}</b></td><td>${esc(c.sow)}</td><td>${esc(c.harv)}</td></tr>`).join('')}
            </tbody>
          </table>
        </div>

        <button type="button" class="btn btn-primary" style="width:100%" id="btnOpenCalcFromCrops">
          Open Crop Profit Calculator →
        </button>
      `;
      const cb = body.querySelector('#btnOpenCalcFromCrops');
      if (cb && handlers.onOpenCalc) cb.addEventListener('click', () => handlers.onOpenCalc(d));
      return;
    }

    if (tab === 'soil') {
      body.innerHTML = `
        <div class="d-section">
          <div class="d-section-title">ISRIC SoilGrids 2.0 profile (0–30 cm)</div>
          <div class="d-stat-card" style="margin-bottom:10px">
            <div style="display:flex;align-items:center;gap:8px">
              <span class="legend-swatch" style="width:16px;height:16px;background:${d.soil.color}"></span>
              <div>
                <div style="font-weight:900;font-size:14px">${esc(d.soil.name)}</div>
                <div style="font-size:12px;color:#64748B">${esc(d.soil.sub)}</div>
              </div>
            </div>
          </div>
          <div class="d-stat-grid">
            <div class="d-stat-card">
              <div class="d-stat-label">Topsoil pH</div>
              <div class="d-stat-value">${d.soil.ph}</div>
              <div class="d-stat-sub">${d.soil.ph < 6.5 ? 'Acidic' : d.soil.ph > 7.5 ? 'Alkaline' : 'Neutral'}</div>
            </div>
            <div class="d-stat-card">
              <div class="d-stat-label">Organic carbon</div>
              <div class="d-stat-value">${d.soil.oc}%</div>
              <div class="d-stat-sub">Nitrogen ${d.soil.nitrogen}%</div>
            </div>
          </div>
          <div style="margin-top:6px">
            <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;margin-bottom:4px">
              <span>Sand ${d.soil.sand}%</span><span>Silt ${d.soil.silt}%</span><span>Clay ${d.soil.clay}%</span>
            </div>
            <div style="display:flex;height:12px;border-radius:999px;overflow:hidden;border:1px solid #E2E8E5">
              <div style="width:${d.soil.sand}%;background:#E8C587"></div>
              <div style="width:${d.soil.silt}%;background:#B8A89A"></div>
              <div style="width:${d.soil.clay}%;background:#7D6B61"></div>
            </div>
          </div>
        </div>

        <div class="d-section">
          <div class="d-section-title">Water &amp; CGWB 2025 assessment</div>
          <div class="d-stat-card">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <span style="font-weight:800;font-size:13px">Groundwater extraction</span>
              ${gwBadge(d.water.gw)}
            </div>
            <div style="font-size:12px;color:#64748B;margin-top:6px">
              ${d.water.gw < 70 ? 'Safe block (<70%): permits generally available for sustainable agri-processing.' :
                d.water.gw < 90 ? 'Semi-critical (70–90%): closed-loop water recycling recommended.' :
                'Critical / over-exploited (>90%): strict CGWB extraction compliance required.'}
            </div>
            <div style="margin-top:10px;display:flex;justify-content:space-between;font-size:12.5px;font-weight:700">
              <span>Net irrigated area</span><span>${d.water.irr}%</span>
            </div>
          </div>
        </div>

        <div class="d-section">
          <div class="d-section-title">Earth observation snapshot</div>
          <div class="d-stat-grid">
            <div class="d-stat-card"><div class="d-stat-label">MODIS / VIIRS NDVI</div><div class="d-stat-value">${d.eo.ndvi}</div><div class="d-stat-sub">Canopy greenness</div></div>
            <div class="d-stat-card"><div class="d-stat-label">SMAP soil moisture</div><div class="d-stat-value">${d.eo.sm}</div><div class="d-stat-sub">m³/m³ root zone</div></div>
            <div class="d-stat-card"><div class="d-stat-label">Cropland share</div><div class="d-stat-value">${d.eo.cropland}%</div><div class="d-stat-sub">2024 mask</div></div>
            <div class="d-stat-card"><div class="d-stat-label">IMERG rain rate</div><div class="d-stat-value">${d.eo.rainRate}</div><div class="d-stat-sub">mm/hr peak</div></div>
          </div>
        </div>
      `;
      return;
    }

    if (tab === 'mandis') {
      const nearbyMandis = dataset.mandis
        .map(m => ({ ...m, dist: D.haversineKm(d.lat, d.lng, m.lat, m.lng) }))
        .sort((a, b) => a.dist - b.dist)
        .slice(0, 6);

      const filterAge = state.mandiFreshOnly ? 3 : 30;
      const selComm = state.mandiFilterCommodity || 'All';
      const activeMandiId = state.expandedMandiId || nearbyMandis[0]?.id;

      body.innerHTML = `
        <div class="filter-bar" style="margin-bottom:10px">
          <div class="field-group">
            <label for="mandiCommSel">Commodity</label>
            <select class="ui-select" id="mandiCommSel">
              <option value="All">All commodities</option>
              ${D.CROP_CATALOG.map(c => `<option value="${esc(c.name)}" ${selComm === c.name ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
            </select>
          </div>
        </div>
        <label style="display:flex;align-items:center;gap:7px;font-size:12.5px;font-weight:700;margin-bottom:12px;cursor:pointer">
          <input type="checkbox" id="chkMandiFresh" ${state.mandiFreshOnly ? 'checked' : ''} />
          <span>Only reports up to 3 days old</span>
        </label>

        ${nearbyMandis.map(m => {
          const quotes = m.quotes.filter(q => q.ageDays <= filterAge && (selComm === 'All' || q.commodity === selComm));
          const expanded = m.id === activeMandiId;
          return `<div class="mandi-card">
            <div class="mandi-card-head" data-toggle-mandi="${esc(m.id)}">
              <div>
                <div class="mandi-card-title">${esc(m.name)}</div>
                <div class="mandi-card-sub">${esc(m.district)} · ${m.dist.toFixed(1)} km · ${quotes.length} quotes</div>
              </div>
              <span class="pill-badge ${m.age <= 1 ? 'safe' : 'neutral'}">${m.age === 0 ? 'Today' : m.age + 'd ago'}</span>
            </div>
            ${expanded ? `
              <div style="margin-top:8px">
                ${quotes.length ? `
                  <table class="d-table">
                    <thead><tr><th>Commodity</th><th class="num">Min–Max</th><th class="num">Modal ₹/qtl</th></tr></thead>
                    <tbody>
                      ${quotes.map(q => `<tr>
                        <td><b>${esc(q.commodity)}</b><div style="font-size:10px;color:#64748B">${q.ageDays === 0 ? 'Today' : q.ageDays + 'd old'} · ${q.arrivals} t</div></td>
                        <td class="num" style="color:#64748B">₹${D.formatIndianNumber(q.min)}–${D.formatIndianNumber(q.max)}</td>
                        <td class="num"><b>₹${D.formatIndianNumber(q.modal)}</b></td>
                      </tr>`).join('')}
                    </tbody>
                  </table>
                ` : '<div style="font-size:12px;color:#64748B;padding:6px 0">No matching quotes within the selected age/commodity filter.</div>'}
              </div>
            ` : ''}
          </div>`;
        }).join('')}

        <button type="button" class="btn btn-primary" style="width:100%;margin-top:6px" id="btnOpenProcFromMandi">
          Compare mandis &amp; transport costs
        </button>
      `;

      body.querySelector('#mandiCommSel').addEventListener('change', (e) => {
        state.mandiFilterCommodity = e.target.value;
        renderDrawer(d, state, dataset, handlers);
      });
      body.querySelector('#chkMandiFresh').addEventListener('change', (e) => {
        state.mandiFreshOnly = e.target.checked;
        renderDrawer(d, state, dataset, handlers);
      });
      body.querySelectorAll('[data-toggle-mandi]').forEach(el => {
        el.addEventListener('click', () => {
          state.expandedMandiId = state.expandedMandiId === el.dataset.toggleMandi ? null : el.dataset.toggleMandi;
          renderDrawer(d, state, dataset, handlers);
        });
      });
      body.querySelector('#btnOpenProcFromMandi').addEventListener('click', () => handlers.onOpenProcurement(d));
      return;
    }

    if (tab === 'nearby') {
      const rKm = state.nearbyRadius;
      const nm = dataset.mandis.filter(m => D.haversineKm(d.lat, d.lng, m.lat, m.lng) <= rKm);
      const nf = dataset.facilities.filter(f => D.haversineKm(d.lat, d.lng, f.lat, f.lng) <= rKm);
      const fpoCount = nf.filter(f => f.type === 'FPO' || f.type === 'FPC').length;
      const ft = state.nearbyFacilityFilter || 'All facilities';
      const q = (state.nearbySearch || '').toLowerCase();
      const filteredF = nf.filter(f =>
        (ft === 'All facilities' || f.type === ft) &&
        (!q || f.name.toLowerCase().includes(q) || f.type.toLowerCase().includes(q))
      ).sort((a, b) => D.haversineKm(d.lat, d.lng, a.lat, a.lng) - D.haversineKm(d.lat, d.lng, b.lat, b.lng));

      body.innerHTML = `
        <div class="d-section-title">Search radius</div>
        <div class="radius-chips">
          ${[1, 5, 10, 25, 50, 100].map(r => `<button type="button" class="radius-chip ${r === rKm ? 'active' : ''}" data-rad="${r}">${r} km</button>`).join('')}
        </div>

        <div class="d-stat-grid" style="grid-template-columns:repeat(3,1fr)">
          <div class="d-stat-card"><div class="d-stat-label">Mandis</div><div class="d-stat-value">${nm.length}</div></div>
          <div class="d-stat-card"><div class="d-stat-label">Sites</div><div class="d-stat-value">${nf.length}</div></div>
          <div class="d-stat-card"><div class="d-stat-label">FPO / FPC</div><div class="d-stat-value">${fpoCount}</div></div>
        </div>

        <div class="filter-bar" style="margin-bottom:10px">
          <div class="field-group">
            <select class="ui-select" id="nearbyTypeSel">
              ${D.FACILITY_TYPES.map(t => `<option value="${esc(t)}" ${ft === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}
            </select>
          </div>
          <div class="field-group">
            <input type="text" class="ui-input" id="nearbySearchInput" placeholder="Filter facilities..." value="${esc(state.nearbySearch || '')}" />
          </div>
        </div>

        <div id="nearbyList">
          ${filteredF.length ? filteredF.slice(0, 25).map(f => {
            const dist = D.haversineKm(d.lat, d.lng, f.lat, f.lng).toFixed(1);
            return `<div class="facility-card">
              <div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start">
                <div>
                  <div class="mandi-card-title">${esc(f.name)}</div>
                  <div class="mandi-card-sub">${esc(f.type)} · ${esc(f.district)}</div>
                </div>
                <span class="pill-badge neutral">${dist} km</span>
              </div>
              <div style="font-size:11.5px;color:#217338;font-weight:700;margin-top:4px">Capacity: ${esc(f.capacity)}</div>
            </div>`;
          }).join('') : '<div style="text-align:center;color:#64748B;font-size:12.5px;padding:18px 0">No mapped facilities inside this radius. Try widening to 50 km or 100 km.</div>'}
        </div>
      `;

      body.querySelectorAll('[data-rad]').forEach(btn => {
        btn.addEventListener('click', () => {
          handlers.onRadiusChange(Number(btn.dataset.rad));
        });
      });
      body.querySelector('#nearbyTypeSel').addEventListener('change', (e) => {
        state.nearbyFacilityFilter = e.target.value;
        renderDrawer(d, state, dataset, handlers);
      });
      body.querySelector('#nearbySearchInput').addEventListener('input', (e) => {
        state.nearbySearch = e.target.value;
        const pos = e.target.selectionStart;
        renderDrawer(d, state, dataset, handlers);
        const inp = document.getElementById('nearbySearchInput');
        if (inp) { inp.focus(); inp.setSelectionRange(pos, pos); }
      });
    }
  }

  function exportDistrictCsv(d, year) {
    const D = global.HFN_DATA;
    const mult = D.getYearMultiplier(d, year);
    const rows = [
      ['District', 'State', 'Year', 'Crop', 'Season', 'Area (ha)', 'Output (t)', 'Yield (t/ha)', 'Modal Price (INR/qtl)', 'CGWB GW Extraction (%)', 'Soil pH']
    ];
    d.crops.forEach(c => {
      rows.push([
        d.name, d.state, D.formatYearLabel(year), c.name, c.season,
        Math.round(c.area * mult), Math.round(c.output * mult), c.yield, c.price, d.water.gw, d.soil.ph
      ]);
    });
    const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hfn-maps-${d.name.toLowerCase().replace(/\s+/g, '-')}-${year}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${d.name} CSV report`, 'success');
  }

  function wireSearch(dataset, handlers) {
    const input = document.getElementById('searchInput');
    const dropdown = document.getElementById('searchDropdown');
    const clearBtn = document.getElementById('searchClear');
    const kbd = document.getElementById('searchKbd');

    function renderResults(qRaw) {
      const q = qRaw.trim().toLowerCase();
      if (!q) {
        // Show quick examples
        dropdown.innerHTML = `<div class="search-group-label">Try searching</div>` +
          global.HFN_DATA.SEARCH_EXAMPLES.map(ex => `
            <button type="button" class="search-item" data-ex="${esc(ex)}">
              <span class="search-item-icon"><i data-lucide="sparkles"></i></span>
              <span class="search-item-body"><span class="search-item-title">${esc(ex)}</span></span>
              <span class="search-item-tag">Example</span>
            </button>`).join('');
        dropdown.classList.add('open');
        if (global.lucide) global.lucide.createIcons({ root: dropdown });
        dropdown.querySelectorAll('[data-ex]').forEach(btn => {
          btn.addEventListener('click', () => {
            input.value = btn.dataset.ex;
            clearBtn.classList.add('visible');
            kbd.style.display = 'none';
            renderResults(btn.dataset.ex);
          });
        });
        return;
      }

      const dHits = dataset.districts.filter(d =>
        d.name.toLowerCase().includes(q) || d.state.toLowerCase().includes(q) || d.pin.includes(q)
      ).slice(0, 6);
      const mHits = dataset.mandis.filter(m =>
        m.name.toLowerCase().includes(q) || m.district.toLowerCase().includes(q)
      ).slice(0, 4);
      const cHits = global.HFN_DATA.CROP_CATALOG.filter(c =>
        c.name.toLowerCase().includes(q) || c.group.toLowerCase().includes(q)
      ).slice(0, 4);

      let html = '';
      if (dHits.length) {
        html += `<div class="search-group-label">Districts &amp; PIN codes</div>` + dHits.map(d => `
          <button type="button" class="search-item" data-pick-dist="${esc(d.key)}">
            <span class="search-item-icon"><i data-lucide="map-pin"></i></span>
            <span class="search-item-body">
              <div class="search-item-title">${esc(d.name)}</div>
              <div class="search-item-sub">${esc(d.state)} · PIN ${d.pin} · ${esc(d.dominant)}</div>
            </span>
            <span class="search-item-tag">District</span>
          </button>`).join('');
      }
      if (mHits.length) {
        html += `<div class="search-group-label">APMC Mandis</div>` + mHits.map(m => `
          <button type="button" class="search-item" data-pick-mandi="${esc(m.id)}">
            <span class="search-item-icon" style="color:#C95B2B"><i data-lucide="store"></i></span>
            <span class="search-item-body">
              <div class="search-item-title">${esc(m.name)}</div>
              <div class="search-item-sub">${esc(m.district)}, ${esc(m.state)}</div>
            </span>
            <span class="search-item-tag">Mandi</span>
          </button>`).join('');
      }
      if (cHits.length) {
        html += `<div class="search-group-label">Crops (map layer)</div>` + cHits.map(c => `
          <button type="button" class="search-item" data-pick-crop="${esc(c.name)}">
            <span class="search-item-icon"><i data-lucide="wheat"></i></span>
            <span class="search-item-body">
              <div class="search-item-title">${esc(c.name)}</div>
              <div class="search-item-sub">${esc(c.group)} · ${esc(c.season)}</div>
            </span>
            <span class="search-item-tag">Crop</span>
          </button>`).join('');
      }

      dropdown.innerHTML = html || `<div class="search-empty">No matching districts, mandis, crops, or PIN codes for "${esc(qRaw)}".</div>`;
      dropdown.classList.add('open');
      if (global.lucide) global.lucide.createIcons({ root: dropdown });

      dropdown.querySelectorAll('[data-pick-dist]').forEach(btn => {
        btn.addEventListener('click', () => {
          const d = dataset.byKey[btn.dataset.pickDist];
          dropdown.classList.remove('open');
          if (d) handlers.onPickDistrict(d);
        });
      });
      dropdown.querySelectorAll('[data-pick-mandi]').forEach(btn => {
        btn.addEventListener('click', () => {
          const m = dataset.mandis.find(x => x.id === btn.dataset.pickMandi);
          dropdown.classList.remove('open');
          if (m) handlers.onPickMandi(m);
        });
      });
      dropdown.querySelectorAll('[data-pick-crop]').forEach(btn => {
        btn.addEventListener('click', () => {
          dropdown.classList.remove('open');
          handlers.onPickCrop(btn.dataset.pickCrop);
        });
      });
    }

    input.addEventListener('focus', () => renderResults(input.value));
    input.addEventListener('input', () => {
      const has = input.value.length > 0;
      clearBtn.classList.toggle('visible', has);
      kbd.style.display = has ? 'none' : 'inline-flex';
      renderResults(input.value);
    });
    clearBtn.addEventListener('click', () => {
      input.value = '';
      clearBtn.classList.remove('visible');
      kbd.style.display = 'inline-flex';
      input.focus();
      renderResults('');
    });
    document.addEventListener('click', (e) => {
      if (!document.getElementById('searchWrap').contains(e.target)) {
        dropdown.classList.remove('open');
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === '/' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
        e.preventDefault();
        input.focus();
      } else if (e.key === 'Escape') {
        dropdown.classList.remove('open');
      }
    });
  }

  global.HFN_UI = { esc, showToast, renderLegend, renderDrawer, exportDistrictCsv, wireSearch, gwBadge };
})(window);
