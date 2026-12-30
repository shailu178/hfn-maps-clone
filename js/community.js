/* HFN Maps · Agricultural Community Hub, Direct FPO Buy/Sell, Smart Farm Advisory & Profit Calculator */
(function (global) {
  'use strict';

  const { esc, showToast } = global.HFN_UI;
  const MOD = global.HFN_MODALS;

  const TOPIC_META = {
    question: { label: 'Question', cls: 'info' },
    pest:     { label: 'Pest Alert', cls: 'crit' },
    water:    { label: 'Water Update', cls: 'warn' },
    tip:      { label: 'Crop Tip', cls: 'safe' }
  };

  /* 1. SMART SPRAY, IRRIGATION & HARVEST ADVISORY (from 7-day forecast + CGWB groundwater) */
  function computeFarmAdvisory(daily, current, gwPct) {
    const days = Array.isArray(daily) ? daily.slice(0, 7) : [];
    const next3Rain = days.slice(0, 3).reduce((a, d) => a + Number(d.rainMm || 0), 0);
    const totalRain = days.reduce((a, d) => a + Number(d.rainMm || 0), 0);
    const wind = Number(current && current.wind != null ? current.wind : 9);
    const minT = days.length ? Math.min(...days.map(d => Number(d.min ?? 15))) : Number(current?.temp ?? 18) - 5;
    const maxT = days.length ? Math.max(...days.map(d => Number(d.max ?? 28))) : Number(current?.temp ?? 22) + 5;

    const sprayGood = next3Rain < 2 && wind < 15;
    const spray = sprayGood
      ? { title: 'Spray window', status: 'Good', cls: 'safe', note: `Calm wind (${wind} km/h) & dry next 3 days.` }
      : { title: 'Spray window', status: 'Hold', cls: 'warn', note: next3Rain >= 2 ? `${next3Rain.toFixed(1)} mm rain expected in 3 days.` : `High wind (${wind} km/h) risks drift.` };

    const irrNote = totalRain >= 12
      ? `Pause heavy irrigation — ${totalRain.toFixed(1)} mm rain forecast.`
      : gwPct > 95
        ? 'Use drip/mulch to conserve stressed groundwater.'
        : 'Light morning irrigation advised if topsoil is dry.';
    const irrigation = {
      title: 'Irrigation',
      status: totalRain >= 12 ? 'Save water' : (gwPct > 95 ? 'Drip only' : 'Schedule'),
      cls: totalRain >= 12 ? 'safe' : (gwPct > 95 ? 'crit' : 'info'),
      note: irrNote
    };

    const dryStreak = days.slice(0, 4).every(d => Number(d.rainMm || 0) < 1);
    const harvest = dryStreak
      ? { title: 'Harvest / threshing', status: 'Favourable', cls: 'safe', note: 'Dry 4-day spell suitable for cutting & drying.' }
      : { title: 'Harvest / threshing', status: 'Cover grain', cls: 'warn', note: 'Keep tarps ready — showers forecast this week.' };

    const thermal = minT <= 5
      ? { title: 'Frost watch', status: `${minT}°C low`, cls: 'crit', note: 'Light evening irrigation helps shield tender crops.' }
      : maxT >= 38
        ? { title: 'Heat stress', status: `${maxT}°C high`, cls: 'crit', note: 'Avoid midday spraying; irrigate in cool hours.' }
        : { title: 'Temperature', status: `${minT}–${maxT}°C`, cls: 'safe', note: 'Comfortable band for standing rabi/kharif crops.' };

    return [spray, irrigation, harvest, thermal];
  }

  function renderAdvisoryHtml(cards) {
    return `<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:8px">
      ${cards.map(c => `
        <div style="padding:8px 9px;border-radius:10px;border:1px solid #E2E8E5;background:#FAFBFB">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:4px">
            <span style="font-size:11px;font-weight:800;color:#4E5D6C">${esc(c.title)}</span>
            <span class="pill-badge ${c.cls}" style="font-size:10px;padding:1px 6px">${esc(c.status)}</span>
          </div>
          <div style="font-size:11px;color:#64748B;margin-top:3px;line-height:1.3">${esc(c.note)}</div>
        </div>
      `).join('')}
    </div>`;
  }

  /* 2. CROP PROFIT & INPUT CALCULATOR */
  function openProfitCalcModal(state, dataset, initialDistrict) {
    const D = global.HFN_DATA;
    const d = initialDistrict || state.selectedDistrict || dataset.districts[0];
    let unit = 'acre'; // acre | ha
    let area = 5;
    let selectedCrop = d.crops[0]?.name || 'Wheat';
    const lookupCrop = (name) => d.crops.find(c => c.name === name) || D.CROP_CATALOG.find(c => c.name === name) || D.CROP_CATALOG[0];
    const defaultYieldTHa = (name) => {
      const c = lookupCrop(name);
      return Number(c.yield || c.baseYield || 2.5);
    };
    const defaultPriceQtl = (name) => {
      const c = lookupCrop(name);
      return Number(c.price || 2400);
    };
    const defaultCostAcre = (name) => Number(D.INPUT_COST_PER_ACRE[name] || 15000);

    let yieldTHa = defaultYieldTHa(selectedCrop);
    let priceQtl = defaultPriceQtl(selectedCrop);
    let costPerAcre = defaultCostAcre(selectedCrop);

    function render() {
      const acres = unit === 'ha' ? area * 2.47105 : area;
      const ha = unit === 'ha' ? area : area / 2.47105;
      const totalQtl = +(ha * yieldTHa * 10).toFixed(1);
      const gross = Math.round(totalQtl * priceQtl);
      const totalCost = Math.round(acres * costPerAcre);
      const net = gross - totalCost;
      const breakeven = totalQtl > 0 ? Math.round(totalCost / totalQtl) : 0;
      const roi = totalCost > 0 ? ((net / totalCost) * 100).toFixed(1) : '0.0';
      const cropNames = Array.from(new Set([...d.crops.map(c => c.name), ...D.CROP_CATALOG.map(c => c.name)]));

      const scen = [
        ['-10% Price', Math.round(totalQtl * priceQtl * 0.9) - totalCost],
        ['Current Price', net],
        ['+10% Price', Math.round(totalQtl * priceQtl * 1.1) - totalCost]
      ];

      MOD.openModal({
        title: `Crop Profit Calculator · ${d.name}`,
        icon: 'calculator',
        width: 'wide',
        bodyHtml: `
          <div class="filter-bar">
            <div class="field-group">
              <label for="calcCrop">Crop</label>
              <select class="ui-select" id="calcCrop">
                ${cropNames.map(c => `<option value="${esc(c)}" ${c === selectedCrop ? 'selected' : ''}>${esc(c)}</option>`).join('')}
              </select>
            </div>
            <div class="field-group" style="max-width:120px">
              <label for="calcArea">Farm size</label>
              <input type="number" step="0.5" min="0.25" max="1000" class="ui-input" id="calcArea" value="${area}" />
            </div>
            <div class="field-group" style="max-width:120px">
              <label for="calcUnit">Unit</label>
              <select class="ui-select" id="calcUnit">
                <option value="acre" ${unit === 'acre' ? 'selected' : ''}>Acres</option>
                <option value="ha" ${unit === 'ha' ? 'selected' : ''}>Hectares</option>
              </select>
            </div>
          </div>

          <div class="filter-bar">
            <div class="field-group">
              <label for="calcYield">Expected yield (t/ha)</label>
              <input type="number" step="0.1" min="0.1" max="150" class="ui-input" id="calcYield" value="${yieldTHa}" />
            </div>
            <div class="field-group">
              <label for="calcPrice">Expected mandi price (₹/qtl)</label>
              <input type="number" step="25" min="100" max="300000" class="ui-input" id="calcPrice" value="${priceQtl}" />
            </div>
            <div class="field-group">
              <label for="calcCost">Input cost (₹/acre)</label>
              <input type="number" step="250" min="1000" max="200000" class="ui-input" id="calcCost" value="${costPerAcre}" />
            </div>
          </div>

          <div class="kpi-strip">
            <div class="kpi-box">
              <div class="k-lbl">Expected harvest</div>
              <div class="k-val">${D.formatIndianNumber(totalQtl)} <span style="font-size:12px;color:#64748B">qtl</span></div>
            </div>
            <div class="kpi-box">
              <div class="k-lbl">Gross revenue</div>
              <div class="k-val">₹${D.formatIndianNumber(gross)}</div>
            </div>
            <div class="kpi-box">
              <div class="k-lbl">Total input cost</div>
              <div class="k-val">₹${D.formatIndianNumber(totalCost)}</div>
            </div>
            <div class="kpi-box" style="background:${net >= 0 ? '#E9F6ED' : '#FEE2E2'};border-color:${net >= 0 ? '#BEE3C9' : '#FECACA'}">
              <div class="k-lbl" style="color:${net >= 0 ? '#217338' : '#991B1B'}">Est. net ${net >= 0 ? 'profit' : 'loss'} (${roi}%)</div>
              <div class="k-val" style="color:${net >= 0 ? '#185A2B' : '#991B1B'}">₹${D.formatIndianNumber(net)}</div>
            </div>
          </div>

          <div class="d-stat-card" style="margin-bottom:12px">
            <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;font-size:13px">
              <span><strong>Break-even mandi price:</strong> ₹${D.formatIndianNumber(breakeven)}/qtl</span>
              <span><strong>Profit per acre:</strong> ₹${D.formatIndianNumber(net / Math.max(0.1, acres))}</span>
            </div>
          </div>

          <div class="d-section-title">Price sensitivity</div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">
            ${scen.map(([lbl, val], idx) => `
              <div class="d-stat-card" style="text-align:center;${idx === 1 ? 'border-color:#2A9047;background:#F7FCF8' : ''}">
                <div class="d-stat-label">${lbl}</div>
                <div style="font-size:16px;font-weight:900;color:${val >= 0 ? '#185A2B' : '#991B1B'};margin-top:2px">₹${D.formatIndianNumber(val)}</div>
              </div>
            `).join('')}
          </div>
          <p style="font-size:11.5px;color:#64748B;margin:10px 0 0">Pre-filled using ${esc(d.name)} benchmark yield and mandi modal price. Adjust input costs to match local seed, fertilizer, labor, and irrigation rates.</p>
        `,
        footerHtml: `
          <button type="button" class="btn btn-mint" id="btnShareCalcWa">Copy WhatsApp summary</button>
          <button type="button" class="btn btn-outline" id="btnCalcClose">Close</button>
        `
      });

      const body = document.getElementById('modalBody');
      body.querySelector('#calcCrop').addEventListener('change', (e) => {
        selectedCrop = e.target.value;
        yieldTHa = defaultYieldTHa(selectedCrop);
        priceQtl = defaultPriceQtl(selectedCrop);
        costPerAcre = defaultCostAcre(selectedCrop);
        render();
      });
      body.querySelector('#calcArea').addEventListener('change', (e) => { area = Math.max(0.25, Number(e.target.value) || 1); render(); });
      body.querySelector('#calcUnit').addEventListener('change', (e) => { unit = e.target.value; render(); });
      body.querySelector('#calcYield').addEventListener('change', (e) => { yieldTHa = Math.max(0.1, Number(e.target.value) || 1); render(); });
      body.querySelector('#calcPrice').addEventListener('change', (e) => { priceQtl = Math.max(100, Number(e.target.value) || 1000); render(); });
      body.querySelector('#calcCost').addEventListener('change', (e) => { costPerAcre = Math.max(500, Number(e.target.value) || 10000); render(); });
      document.getElementById('btnShareCalcWa').addEventListener('click', () => {
        const txt = `🌾 *${selectedCrop} Profit Plan — ${d.name}, ${d.state}*\nSize: ${area} ${unit}\nEst. Harvest: ${totalQtl} qtl\nGross Revenue: ₹${D.formatIndianNumber(gross)}\nInput Cost: ₹${D.formatIndianNumber(totalCost)}\nNet Profit: ₹${D.formatIndianNumber(net)} (Break-even: ₹${D.formatIndianNumber(breakeven)}/qtl)\nExplore: ${window.location.href}`;
        navigator.clipboard?.writeText(txt).catch(() => {});
        showToast('Copied WhatsApp profit summary', 'success');
      });
      document.getElementById('btnCalcClose').addEventListener('click', () => MOD.closeModal());
    }
    render();
  }

  /* 3. COMMUNITY HUB (Q&A / Pest / Water / Tips + Direct Buy & Sell + District Advisories) */
  function openCommunityModal(state, dataset, handlers) {
    const D = global.HFN_DATA;
    let cTab = 'board'; // board | market | advisory
    let topicFilter = 'all';
    let offerTypeFilter = 'all';
    let scopeDistrictOnly = false;
    let posts = [];
    let offers = [];
    let loading = true;
    let expandedPostId = null;
    let repliesMap = {};
    let showNewPostForm = false;
    let showNewOfferForm = false;

    const focusDistrict = state.selectedDistrict || dataset.byKey['damoh__madhya pradesh'] || dataset.districts[0];

    async function authHeaders() {
      const token = (window.HFN_CLOUD && await window.HFN_CLOUD.getIdToken()) || null;
      return token ? { Authorization: `Bearer ${token}` } : {};
    }

    async function loadBoard() {
      loading = true;
      render();
      try {
        const dk = scopeDistrictOnly && focusDistrict ? `&districtKey=${encodeURIComponent(focusDistrict.key)}` : '';
        const hdrs = await authHeaders();
        if (cTab === 'board') {
          const r = await fetch(`/api/community/posts?topic=${encodeURIComponent(topicFilter)}${dk}`, { headers: hdrs });
          posts = r.ok ? ((await r.json()).posts || []) : [];
        } else if (cTab === 'market') {
          const r = await fetch(`/api/community/offers?type=${encodeURIComponent(offerTypeFilter)}${dk}`, { headers: hdrs });
          offers = r.ok ? ((await r.json()).offers || []) : [];
        }
      } catch (_) {}
      loading = false;
      render();
    }

    async function loadReplies(postId) {
      try {
        const r = await fetch(`/api/community/posts/${encodeURIComponent(postId)}/replies`);
        repliesMap[postId] = r.ok ? ((await r.json()).replies || []) : [];
      } catch (_) {
        repliesMap[postId] = [];
      }
      render();
    }

    function renderBoardTab() {
      const topics = [['all', 'All'], ['question', 'Questions'], ['pest', 'Pest alerts'], ['water', 'Water'], ['tip', 'Tips']];
      return `
        <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:space-between;margin-bottom:10px">
          <div class="radius-chips" style="margin:0">
            ${topics.map(([k, lbl]) => `<button type="button" class="radius-chip ${topicFilter === k ? 'active' : ''}" data-ctopic="${k}">${lbl}</button>`).join('')}
          </div>
          <div style="display:flex;gap:6px;align-items:center">
            <label style="font-size:12px;font-weight:700;display:flex;align-items:center;gap:4px;cursor:pointer">
              <input type="checkbox" id="chkScopeDist" ${scopeDistrictOnly ? 'checked' : ''} />
              <span>${esc(focusDistrict.name)} only</span>
            </label>
            <button type="button" class="btn btn-primary" id="btnToggleNewPost" style="height:32px;padding:0 12px;font-size:12px">${showNewPostForm ? 'Cancel' : '+ New post'}</button>
          </div>
        </div>

        ${showNewPostForm ? `
          <div class="d-stat-card" style="background:#F7FCF8;border-color:#BEE3C9;margin-bottom:12px">
            <div class="filter-bar" style="margin-bottom:8px">
              <div class="field-group" style="max-width:150px">
                <label>Topic</label>
                <select class="ui-select" id="npTopic">
                  <option value="question">Question</option>
                  <option value="pest">Pest Alert</option>
                  <option value="water">Water Update</option>
                  <option value="tip">Crop Tip</option>
                </select>
              </div>
              <div class="field-group">
                <label>District</label>
                <select class="ui-select" id="npDist">
                  ${dataset.districts.slice().sort((a, b) => a.name.localeCompare(b.name)).map(d =>
                    `<option value="${esc(d.key)}" ${d.key === focusDistrict.key ? 'selected' : ''}>${esc(d.name)} (${esc(d.state)})</option>`
                  ).join('')}
                </select>
              </div>
            </div>
            <div class="field-group" style="margin-bottom:8px">
              <label>Title</label>
              <input type="text" class="ui-input" id="npTitle" maxlength="140" placeholder="e.g. Yellow rust spotted on early-sown wheat" />
            </div>
            <div class="field-group" style="margin-bottom:8px">
              <label>Details</label>
              <textarea class="ui-input" id="npBody" maxlength="1500" style="height:74px;padding:8px" placeholder="Share crop stage, local remedy, or question for nearby growers…"></textarea>
            </div>
            <button type="button" class="btn btn-primary" id="btnSubmitPost">Post to community</button>
          </div>
        ` : ''}

        ${loading ? '<div style="text-align:center;color:#64748B;padding:24px">Loading community discussions…</div>' :
          posts.length ? posts.map(p => {
            const tm = TOPIC_META[p.topic] || TOPIC_META.question;
            const expanded = expandedPostId === p.id;
            const reps = repliesMap[p.id] || [];
            return `<div class="mandi-card" style="padding:11px 12px">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
                <div style="display:flex;align-items:center;gap:6px">
                  <span class="pill-badge ${tm.cls}">${tm.label}</span>
                  <span style="font-size:11.5px;color:#64748B;font-weight:700">${esc(p.district)}, ${esc(p.state)}</span>
                </div>
                <span style="font-size:11px;color:#94A3B8">${esc(String(p.createdAt || '').slice(0, 10))} · ${esc(p.authorName)}</span>
              </div>
              <div style="font-weight:900;font-size:14.5px;margin-top:5px">${esc(p.title)}</div>
              <div style="font-size:12.5px;color:#4E5D6C;margin-top:3px;white-space:pre-line">${esc(p.body)}</div>
              <div style="display:flex;align-items:center;gap:8px;margin-top:9px;flex-wrap:wrap">
                <button type="button" class="d-inline-link-btn" data-vote="${esc(p.id)}">▲ Helpful (${p.upvotes})</button>
                <button type="button" class="d-inline-link-btn" style="background:#F1F4F2;color:#334155" data-replies="${esc(p.id)}">Replies (${p.replyCount})</button>
                ${p.isMine ? `<button type="button" class="d-inline-link-btn" style="background:#FEE2E2;color:#991B1B;margin-left:auto" data-del-post="${esc(p.id)}">Delete</button>` : ''}
              </div>
              ${expanded ? `
                <div style="margin-top:10px;padding-top:10px;border-top:1px solid #E2E8E5">
                  ${reps.map(r => `<div style="padding:6px 9px;background:#F7F9F8;border-radius:8px;margin-bottom:6px;font-size:12px">
                    <div style="font-weight:800;color:#1F2933">${esc(r.authorName)} <span style="font-weight:600;color:#94A3B8">${esc(String(r.createdAt || '').slice(0, 10))}</span></div>
                    <div style="color:#4E5D6C;margin-top:2px">${esc(r.body)}</div>
                  </div>`).join('') || '<div style="font-size:12px;color:#64748B;margin-bottom:8px">No replies yet — share your experience below.</div>'}
                  <div style="display:flex;gap:6px">
                    <input type="text" class="ui-input" style="flex:1" id="replyInput_${esc(p.id)}" maxlength="1000" placeholder="Write a helpful reply…" />
                    <button type="button" class="btn btn-primary" data-send-reply="${esc(p.id)}" style="height:34px;padding:0 12px">Reply</button>
                  </div>
                </div>
              ` : ''}
            </div>`;
          }).join('') : `<div style="text-align:center;color:#64748B;padding:28px 12px">No community posts yet for this filter. Be the first grower to ask a question or share a local pest/water update!</div>`
        }
      `;
    }

    function renderMarketTab() {
      const crops = Array.from(new Set(D.CROP_CATALOG.map(c => c.name)));
      return `
        <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:space-between;margin-bottom:10px">
          <div class="radius-chips" style="margin:0">
            ${[['all', 'All'], ['sell', 'Farmers Selling'], ['buy', 'Buyers Seeking']].map(([k, lbl]) =>
              `<button type="button" class="radius-chip ${offerTypeFilter === k ? 'active' : ''}" data-otype="${k}">${lbl}</button>`
            ).join('')}
          </div>
          <div style="display:flex;gap:6px;align-items:center">
            <label style="font-size:12px;font-weight:700;display:flex;align-items:center;gap:4px;cursor:pointer">
              <input type="checkbox" id="chkScopeDistMkt" ${scopeDistrictOnly ? 'checked' : ''} />
              <span>${esc(focusDistrict.name)} only</span>
            </label>
            <button type="button" class="btn btn-primary" id="btnToggleNewOffer" style="height:32px;padding:0 12px;font-size:12px">${showNewOfferForm ? 'Cancel' : '+ Post listing'}</button>
          </div>
        </div>

        ${showNewOfferForm ? `
          <div class="d-stat-card" style="background:#F7FCF8;border-color:#BEE3C9;margin-bottom:12px">
            <div class="filter-bar" style="margin-bottom:8px">
              <div class="field-group" style="max-width:130px">
                <label>Listing type</label>
                <select class="ui-select" id="noType">
                  <option value="sell">Sell harvest</option>
                  <option value="buy">Buy / procure</option>
                </select>
              </div>
              <div class="field-group">
                <label>Crop</label>
                <select class="ui-select" id="noCrop">${crops.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}</select>
              </div>
              <div class="field-group">
                <label>District</label>
                <select class="ui-select" id="noDist">
                  ${dataset.districts.slice().sort((a, b) => a.name.localeCompare(b.name)).map(d =>
                    `<option value="${esc(d.key)}" ${d.key === focusDistrict.key ? 'selected' : ''}>${esc(d.name)} (${esc(d.state)})</option>`
                  ).join('')}
                </select>
              </div>
            </div>
            <div class="filter-bar" style="margin-bottom:8px">
              <div class="field-group">
                <label>Quantity (quintals)</label>
                <input type="number" min="1" max="50000" class="ui-input" id="noQty" value="50" />
              </div>
              <div class="field-group">
                <label>Target price (₹/qtl)</label>
                <input type="number" min="100" max="300000" class="ui-input" id="noPrice" value="2500" />
              </div>
            </div>
            <div class="field-group" style="margin-bottom:8px">
              <label>Pickup / grade / contact instructions</label>
              <input type="text" class="ui-input" id="noContact" maxlength="240" placeholder="e.g. FAQ grade, moisture 11%, farm-gate pickup near mandi road" />
            </div>
            <button type="button" class="btn btn-primary" id="btnSubmitOffer">Publish listing</button>
          </div>
        ` : ''}

        ${loading ? '<div style="text-align:center;color:#64748B;padding:24px">Loading direct market listings…</div>' :
          offers.length ? offers.map(o => `
            <div class="mandi-card" style="opacity:${o.status === 'closed' ? 0.65 : 1}">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                <div style="display:flex;align-items:center;gap:6px">
                  <span class="pill-badge ${o.type === 'sell' ? 'safe' : 'info'}">${o.type === 'sell' ? 'SELLING' : 'BUYING'}</span>
                  <span style="font-weight:900;font-size:14px">${esc(o.crop)}</span>
                  <span class="pill-badge ${o.status === 'open' ? 'safe' : 'neutral'}">${o.status}</span>
                </div>
                <div style="font-weight:900;font-size:15px;color:#185A2B">₹${D.formatIndianNumber(o.pricePerQtl)}/qtl</div>
              </div>
              <div style="font-size:12.5px;color:#4E5D6C;margin-top:4px">
                <strong>${D.formatIndianNumber(o.qtyQuintals)} qtl</strong> · ${esc(o.district)}, ${esc(o.state)} · by ${esc(o.authorName)}
              </div>
              <div style="font-size:12px;color:#64748B;margin-top:3px">${esc(o.contactNote)}</div>
              ${o.isMine ? `
                <div style="display:flex;gap:6px;margin-top:8px">
                  <button type="button" class="d-inline-link-btn" data-toggle-offer="${esc(o.id)}" data-next-status="${o.status === 'open' ? 'closed' : 'open'}">${o.status === 'open' ? 'Mark closed' : 'Re-open'}</button>
                  <button type="button" class="d-inline-link-btn" style="background:#FEE2E2;color:#991B1B" data-del-offer="${esc(o.id)}">Delete</button>
                </div>
              ` : ''}
            </div>
          `).join('') : `<div style="text-align:center;color:#64748B;padding:28px 12px">No direct buy/sell offers yet. List your harvest or procurement requirement to connect directly with FPOs and buyers!</div>`
        }
      `;
    }

    function renderAdvisoryTab() {
      const cards = computeFarmAdvisory([], focusDistrict.weather, focusDistrict.water.gw);
      return `
        <div class="d-stat-card" style="background:#F0FAF3;border-color:#BEE3C9;margin-bottom:12px">
          <div style="font-weight:900;font-size:15px">${esc(focusDistrict.name)}, ${esc(focusDistrict.state)}</div>
          <div style="font-size:12px;color:#4E5D6C;margin-top:2px">Groundwater: ${focusDistrict.water.gw}% · Irrigated: ${focusDistrict.water.irr}% · Soil pH: ${focusDistrict.soil.ph} · Dominant: ${esc(focusDistrict.dominant)}</div>
        </div>
        <div id="commAdvHost">${renderAdvisoryHtml(cards)}</div>
        <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap">
          <button type="button" class="btn btn-primary" id="btnAdvOpenCalc">Open Profit Calculator</button>
          <a href="./boundaries.html" class="btn btn-mint" style="text-decoration:none">Report standing crop →</a>
        </div>
      `;
    }

    function render() {
      MOD.openModal({
        title: 'Agricultural Community Hub',
        icon: 'users',
        width: 'wide',
        bodyHtml: `
          <div class="modal-tabs">
            <button type="button" class="modal-tab ${cTab === 'board' ? 'active' : ''}" data-ctab="board">Q&amp;A &amp; Field Alerts</button>
            <button type="button" class="modal-tab ${cTab === 'market' ? 'active' : ''}" data-ctab="market">Direct Buy &amp; Sell</button>
            <button type="button" class="modal-tab ${cTab === 'advisory' ? 'active' : ''}" data-ctab="advisory">Farm Advisory</button>
          </div>
          ${cTab === 'board' ? renderBoardTab() : (cTab === 'market' ? renderMarketTab() : renderAdvisoryTab())}
        `
      });

      const body = document.getElementById('modalBody');
      body.querySelectorAll('[data-ctab]').forEach(b => b.addEventListener('click', () => {
        cTab = b.dataset.ctab;
        if (cTab === 'advisory') {
          render();
          fetch(`/api/weather?lat=${focusDistrict.lat}&lng=${focusDistrict.lng}`)
            .then(r => r.ok ? r.json() : null)
            .then(j => {
              const host = document.getElementById('commAdvHost');
              if (host && j && j.daily && cTab === 'advisory') {
                host.innerHTML = renderAdvisoryHtml(computeFarmAdvisory(j.daily, j.current, focusDistrict.water.gw));
              }
            }).catch(() => {});
        } else {
          loadBoard();
        }
      }));

      // Board events
      body.querySelectorAll('[data-ctopic]').forEach(b => b.addEventListener('click', () => { topicFilter = b.dataset.ctopic; loadBoard(); }));
      const sd = body.querySelector('#chkScopeDist');
      if (sd) sd.addEventListener('change', (e) => { scopeDistrictOnly = e.target.checked; loadBoard(); });
      const tnp = body.querySelector('#btnToggleNewPost');
      if (tnp) tnp.addEventListener('click', () => { showNewPostForm = !showNewPostForm; render(); });
      const sp = body.querySelector('#btnSubmitPost');
      if (sp) sp.addEventListener('click', async () => {
        const topic = body.querySelector('#npTopic').value;
        const dKey = body.querySelector('#npDist').value;
        const dist = dataset.byKey[dKey] || focusDistrict;
        const title = body.querySelector('#npTitle').value.trim();
        const text = body.querySelector('#npBody').value.trim();
        if (!title || !text) { showToast('Please enter a title and details', 'warn'); return; }
        sp.disabled = true;
        try {
          await window.HFN_CLOUD.createCommunityPost({ topic, district: dist.name, state: dist.state, districtKey: dist.key, title, body: text });
          showNewPostForm = false;
          showToast('Posted to the community board!', 'success');
          loadBoard();
        } catch (err) {
          sp.disabled = false;
          if (err && err.needsStandalone) handlers.onNeedsStandalone(err.standaloneUrl);
          else showToast('Please sign in with Google to post', 'warn');
        }
      });

      body.querySelectorAll('[data-vote]').forEach(b => b.addEventListener('click', async () => {
        try {
          const res = await window.HFN_CLOUD.togglePostVote(b.dataset.vote);
          const p = posts.find(x => x.id === b.dataset.vote);
          if (p) p.upvotes = res.upvotes;
          render();
        } catch (err) {
          if (err && err.needsStandalone) handlers.onNeedsStandalone(err.standaloneUrl);
          else showToast('Sign in with Google to mark helpful', 'warn');
        }
      }));
      body.querySelectorAll('[data-replies]').forEach(b => b.addEventListener('click', () => {
        const id = b.dataset.replies;
        if (expandedPostId === id) { expandedPostId = null; render(); }
        else { expandedPostId = id; loadReplies(id); }
      }));
      body.querySelectorAll('[data-send-reply]').forEach(b => b.addEventListener('click', async () => {
        const pid = b.dataset.sendReply;
        const inp = body.querySelector(`#replyInput_${CSS.escape(pid)}`);
        const text = inp ? inp.value.trim() : '';
        if (!text) return;
        try {
          await window.HFN_CLOUD.createCommunityReply({ postId: pid, body: text });
          const p = posts.find(x => x.id === pid);
          if (p) p.replyCount++;
          showToast('Reply added!', 'success');
          loadReplies(pid);
        } catch (err) {
          if (err && err.needsStandalone) handlers.onNeedsStandalone(err.standaloneUrl);
          else showToast('Please sign in with Google to reply', 'warn');
        }
      }));
      body.querySelectorAll('[data-del-post]').forEach(b => b.addEventListener('click', async () => {
        try {
          await window.HFN_CLOUD.deleteCommunityPost(b.dataset.delPost);
          showToast('Post deleted');
          loadBoard();
        } catch (_) { showToast('Could not delete post', 'warn'); }
      }));

      // Market events
      body.querySelectorAll('[data-otype]').forEach(b => b.addEventListener('click', () => { offerTypeFilter = b.dataset.otype; loadBoard(); }));
      const sdm = body.querySelector('#chkScopeDistMkt');
      if (sdm) sdm.addEventListener('change', (e) => { scopeDistrictOnly = e.target.checked; loadBoard(); });
      const tno = body.querySelector('#btnToggleNewOffer');
      if (tno) tno.addEventListener('click', () => { showNewOfferForm = !showNewOfferForm; render(); });
      const so = body.querySelector('#btnSubmitOffer');
      if (so) so.addEventListener('click', async () => {
        const type = body.querySelector('#noType').value;
        const crop = body.querySelector('#noCrop').value;
        const dKey = body.querySelector('#noDist').value;
        const dist = dataset.byKey[dKey] || focusDistrict;
        const qtyQuintals = Number(body.querySelector('#noQty').value || 0);
        const pricePerQtl = Number(body.querySelector('#noPrice').value || 0);
        const contactNote = body.querySelector('#noContact').value.trim();
        if (qtyQuintals <= 0 || pricePerQtl <= 0 || !contactNote) {
          showToast('Please enter valid quantity, price, and pickup note', 'warn');
          return;
        }
        so.disabled = true;
        try {
          await window.HFN_CLOUD.createMarketOffer({ type, crop, qtyQuintals, pricePerQtl, district: dist.name, state: dist.state, districtKey: dist.key, contactNote });
          showNewOfferForm = false;
          showToast('Listing published!', 'success');
          loadBoard();
        } catch (err) {
          so.disabled = false;
          if (err && err.needsStandalone) handlers.onNeedsStandalone(err.standaloneUrl);
          else showToast('Please sign in with Google to publish a listing', 'warn');
        }
      });
      body.querySelectorAll('[data-toggle-offer]').forEach(b => b.addEventListener('click', async () => {
        try {
          await window.HFN_CLOUD.setOfferStatus(b.dataset.toggleOffer, b.dataset.nextStatus);
          loadBoard();
        } catch (_) { showToast('Could not update listing', 'warn'); }
      }));
      body.querySelectorAll('[data-del-offer]').forEach(b => b.addEventListener('click', async () => {
        try {
          await window.HFN_CLOUD.deleteMarketOffer(b.dataset.delOffer);
          showToast('Listing removed');
          loadBoard();
        } catch (_) { showToast('Could not delete listing', 'warn'); }
      }));

      // Advisory shortcut
      const advCalc = body.querySelector('#btnAdvOpenCalc');
      if (advCalc) advCalc.addEventListener('click', () => openProfitCalcModal(state, dataset, focusDistrict));
    }

    loadBoard();
  }

  global.HFN_COMMUNITY = { computeFarmAdvisory, renderAdvisoryHtml, openProfitCalcModal, openCommunityModal };
})(window);
