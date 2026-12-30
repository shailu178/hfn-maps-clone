/* HFN Maps · Main Application Bootstrap & Event Wiring */
(function () {
  'use strict';

  const D = window.HFN_DATA;
  const UI = window.HFN_UI;
  const MOD = window.HFN_MODALS;
  const { HfnMapController } = window.HFN_MAP;

  const CHOROPLETH_ORDER = ['crops', 'yield', 'soilTypes', 'soilHealth', 'water', 'eo', 'prices'];

  const state = {
    basemap: 'terrain',
    recentDate: '2026-12-28',
    layers: {
      crops: true,
      yield: false,
      soilTypes: false,
      soilHealth: false,
      water: false,
      eo: false,
      prices: false,
      mandis: false,
      infra: false,
      weather: false
    },
    activeChoropleth: 'crops',
    majorCrop: 'All crops',
    majorSeason: 'All seasons',
    yieldCrop: 'Rice',
    yieldSeason: 'All seasons',
    soilProp: 'ph',
    waterMeasure: 'gw',
    eoMeasure: 'cropland',
    priceCommodity: 'Wheat',
    priceAge: 30,
    facilityType: 'All facilities',
    opacity: 0.82,
    year: 2024,
    legendFilter: null,
    selectedDistrict: null,
    drawerTab: 'overview',
    nearbyRadius: 50,
    nearbyFacilityFilter: 'All facilities',
    nearbySearch: '',
    mandiFilterCommodity: 'All',
    mandiFreshOnly: false,
    expandedMandiId: null,
    compareKeys: [],
    savedKeys: [],
    savedDocs: {}, // districtKey -> Firestore docId
    credits: 4,
    user: null,
    lang: 'en',
    lowDataMode: false,
    mode: 'normal', // normal | measure | suggest
    measureMode: 'area',
    playing: false,
    playTimer: null,
    weatherCities: D.WEATHER_CITIES.map(c => ({ ...c }))
  };

  let dataset = null;
  let mapCtrl = null;

  function syncUrlState() {
    try {
      const url = new URL(window.location.href);
      if (state.selectedDistrict) url.searchParams.set('district', state.selectedDistrict.key);
      else url.searchParams.delete('district');
      if (state.activeChoropleth) url.searchParams.set('layer', state.activeChoropleth);
      else url.searchParams.delete('layer');
      url.searchParams.set('year', String(state.year));
      window.history.replaceState({}, '', url.toString());
    } catch (_) {}
  }

  function showStandaloneSignInPrompt(url) {
    MOD.openModal({
      title: 'Sign in with Google',
      icon: 'user-circle',
      width: 'narrow',
      bodyHtml: `
        <p style="font-size:13.5px;color:#4E5D6C;margin:0 0 14px">Pop-up sign-in was blocked or opened inside an embedded preview. Open this app in its own browser tab to sign in with Google.</p>
        <a href="${UI.esc(url || window.location.href)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary" style="width:100%;text-decoration:none">Open in Browser to Sign In</a>
      `
    });
  }

  function updateAuthUi() {
    const lbl = document.getElementById('authLabel');
    const btn = document.getElementById('btnAuth');
    if (!lbl || !btn) return;
    if (state.user) {
      const short = (state.user.displayName || state.user.email || 'Account').split(' ')[0];
      lbl.textContent = short;
      btn.title = `Signed in as ${state.user.email || state.user.displayName} (click to manage)`;
    } else {
      lbl.textContent = 'Sign in';
      btn.title = 'Sign in with Google';
    }
  }

  function updateCreditsUi() {
    const ct = document.getElementById('creditsText');
    if (ct) ct.textContent = state.user ? `${state.credits} credits` : `${state.credits} free`;
    const badge = document.getElementById('savedCountBadge');
    if (badge) {
      if (state.savedKeys.length) {
        badge.textContent = String(state.savedKeys.length);
        badge.style.display = 'inline-flex';
      } else {
        badge.style.display = 'none';
      }
    }
  }

  function syncSliderFill(el) {
    const min = Number(el.min || 0);
    const max = Number(el.max || 100);
    const val = Number(el.value || 0);
    const pct = Math.max(0, Math.min(100, ((val - min) / (max - min)) * 100));
    el.style.setProperty('--fill', pct + '%');
  }

  function applyLanguage(code) {
    const L = D.LANGUAGES.find(x => x.code === code) || D.LANGUAGES[0];
    state.lang = L.code;
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const k = el.dataset.i18n;
      if (L[k]) el.textContent = L[k];
    });
    const si = document.getElementById('searchInput');
    if (si) si.placeholder = L.search;
    refreshLegend();
  }

  function populateDropdowns() {
    const mc = document.getElementById('selMajorCrop');
    mc.innerHTML = `<option value="All crops">All crops</option>` +
      Object.keys(D.CROP_GROUPS).filter(g => g !== 'No data').map(g => `<option value="${g}">${g}</option>`).join('') +
      `<optgroup label="Specific crops">${D.CROP_CATALOG.map(c => `<option value="${c.name}">${c.name}</option>`).join('')}</optgroup>`;

    const yc = document.getElementById('selYieldCrop');
    yc.innerHTML = D.CROP_CATALOG.map(c => `<option value="${c.name}" ${c.name === 'Rice' ? 'selected' : ''}>${c.name}</option>`).join('');

    const pc = document.getElementById('selPriceCommodity');
    pc.innerHTML = D.CROP_CATALOG.map(c => `<option value="${c.name}" ${c.name === 'Wheat' ? 'selected' : ''}>${c.name}</option>`).join('');

    const ft = document.getElementById('selFacilityType');
    ft.innerHTML = D.FACILITY_TYPES.map(t => `<option value="${t}">${t}</option>`).join('');

    const ys = document.getElementById('yearSelect');
    const opts = [];
    for (let y = 2025; y >= 1997; y--) {
      const src = y >= 2020 ? 'UPAg + state reports' : 'DES historical';
      opts.push(`<option value="${y}" ${y === state.year ? 'selected' : ''}>${D.formatYearLabel(y)} · ${src}</option>`);
    }
    ys.innerHTML = opts.join('');
  }

  function refreshLegend() {
    UI.renderLegend(state, state.selectedDistrict, (filterGroup) => {
      state.legendFilter = filterGroup;
      mapCtrl.restyleDistricts();
      refreshLegend();
    });
  }

  function syncLayerCheckboxes() {
    const idMap = {
      crops: 'chkLayerCrops',
      yield: 'chkLayerYield',
      soilTypes: 'chkLayerSoilTypes',
      soilHealth: 'chkLayerSoilHealth',
      water: 'chkLayerWater',
      eo: 'chkLayerEo',
      prices: 'chkLayerPrices',
      mandis: 'chkLayerMandis',
      infra: 'chkLayerInfra',
      weather: 'chkLayerWeather'
    };
    Object.entries(idMap).forEach(([k, id]) => {
      const chk = document.getElementById(id);
      if (chk) chk.checked = !!state.layers[k];
      const item = document.querySelector(`.layer-item[data-layer="${k}"]`);
      if (item) item.classList.toggle('active', !!state.layers[k]);
    });
  }

  function setLayerEnabled(key, on) {
    state.layers[key] = on;
    // Choropleth layers are mutually exclusive for clarity
    if (on && CHOROPLETH_ORDER.includes(key)) {
      CHOROPLETH_ORDER.forEach(k => { if (k !== key) state.layers[k] = false; });
      state.activeChoropleth = key;
      state.legendFilter = null;
    } else if (!on && state.activeChoropleth === key) {
      state.activeChoropleth = CHOROPLETH_ORDER.find(k => state.layers[k]) || null;
      state.legendFilter = null;
    }
    syncLayerCheckboxes();
    mapCtrl.restyleDistricts();
    mapCtrl.renderPointLayers();
    refreshLegend();
    syncUrlState();
  }

  function openDistrictDrawer(d, latlng, initialTab = 'overview', expandedMandiId = null) {
    if (!d) return;
    const isNew = !state.selectedDistrict || state.selectedDistrict.key !== d.key;
    state.selectedDistrict = d;
    state.drawerTab = initialTab;
    state.expandedMandiId = expandedMandiId;

    if (isNew && state.user && window.HFN_CLOUD) {
      window.HFN_CLOUD.consumeCredit().then(wallet => {
        if (wallet && typeof wallet.credits === 'number') {
          state.credits = wallet.credits;
          updateCreditsUi();
        }
      }).catch(() => {});
    }

    document.body.classList.add('drawer-open');
    mapCtrl.setSelectedPin(d, latlng);
    if (initialTab === 'nearby') {
      mapCtrl.showRadiusCircle(d.lat, d.lng, state.nearbyRadius);
    } else {
      mapCtrl.clearRadiusCircle();
    }

    renderCurrentDrawer();
    refreshLegend();
    syncUrlState();
  }

  function closeDrawer() {
    document.body.classList.remove('drawer-open');
    state.selectedDistrict = null;
    mapCtrl.setSelectedPin(null);
    mapCtrl.clearRadiusCircle();
    refreshLegend();
    syncUrlState();
  }

  function renderCurrentDrawer() {
    if (!state.selectedDistrict) return;
    UI.renderDrawer(state.selectedDistrict, state, dataset, {
      onTabChange: (tab) => {
        state.drawerTab = tab;
        if (tab === 'nearby') {
          mapCtrl.showRadiusCircle(state.selectedDistrict.lat, state.selectedDistrict.lng, state.nearbyRadius);
        } else {
          mapCtrl.clearRadiusCircle();
        }
        renderCurrentDrawer();
      },
      onRadiusChange: (rad) => {
        state.nearbyRadius = rad;
        mapCtrl.showRadiusCircle(state.selectedDistrict.lat, state.selectedDistrict.lng, rad);
        renderCurrentDrawer();
      },
      onOpenCard: (d) => MOD.openReportCardModal(d, state),
      onOpenProcurement: (d) => openProcurement(d),
      onOpenCalc: (d) => {
        if (window.HFN_COMMUNITY) {
          window.HFN_COMMUNITY.openProfitCalcModal(state, dataset, d);
        }
      }
    });
    if (window.lucide) window.lucide.createIcons({ root: document.getElementById('detailDrawer') });
  }

  async function toggleSaveDistrict(key) {
    if (!window.HFN_CLOUD) return;
    const d = dataset && dataset.byKey[key];
    if (!d) return;
    try {
      if (state.savedKeys.includes(key)) {
        const docId = state.savedDocs[key];
        if (docId) await window.HFN_CLOUD.removeSavedPlace(docId);
        UI.showToast('Removed from saved places');
      } else {
        await window.HFN_CLOUD.savePlace(d);
        UI.showToast(`Saved ${d.name} to your account`, 'success');
      }
    } catch (err) {
      if (err && err.needsStandalone) {
        showStandaloneSignInPrompt(err.standaloneUrl);
      } else {
        UI.showToast('Please sign in with Google to save places', 'warn');
      }
    }
  }

  function openProcurement(destDistrict) {
    MOD.openProcurementModal(state, dataset, destDistrict || state.selectedDistrict, {
      onMapPrices: (commodity) => {
        state.priceCommodity = commodity;
        document.getElementById('selPriceCommodity').value = commodity;
        setLayerEnabled('prices', true);
        UI.showToast(`Showing ${commodity} mandi prices`, 'success');
      }
    });
  }

  function setMode(mode) {
    state.mode = mode;
    const banner = document.getElementById('modeBanner');
    const txt = document.getElementById('modeBannerText');
    const mToggle = document.getElementById('measureToggle');
    const mStat = document.getElementById('measureStat');
    const mUndo = document.getElementById('btnMeasureUndo');

    document.getElementById('btnSuggestFix').classList.toggle('active', mode === 'suggest');
    document.getElementById('btnMeasure').classList.toggle('active', mode === 'measure');

    if (mode === 'normal') {
      banner.classList.remove('visible');
      mapCtrl.clearMeasure();
      return;
    }
    banner.classList.add('visible');
    if (mode === 'suggest') {
      txt.textContent = 'Tap the map to suggest a correction · Earn 1 credit';
      mToggle.style.display = 'none';
      mStat.style.display = 'none';
      mUndo.style.display = 'none';
      mapCtrl.clearMeasure();
    } else {
      txt.textContent = 'Tap the map to add boundary points';
      mToggle.style.display = 'inline-flex';
      mStat.style.display = 'inline-flex';
      mUndo.style.display = 'inline-flex';
      mStat.textContent = '0 pts';
    }
  }

  function toggleTimelinePlay() {
    const btnIcon = document.getElementById('playIcon');
    if (state.playing) {
      state.playing = false;
      clearInterval(state.playTimer);
      btnIcon.setAttribute('data-lucide', 'play');
      window.lucide.createIcons({ root: document.getElementById('btnPlayTimeline') });
      return;
    }
    state.playing = true;
    btnIcon.setAttribute('data-lucide', 'pause');
    window.lucide.createIcons({ root: document.getElementById('btnPlayTimeline') });
    if (state.year >= 2025) state.year = 1997;
    state.playTimer = setInterval(() => {
      state.year = state.year >= 2025 ? 1997 : state.year + 1;
      syncYearInputs();
      mapCtrl.restyleDistricts();
      refreshLegend();
      if (state.selectedDistrict) renderCurrentDrawer();
    }, 650);
  }

  function syncYearInputs() {
    const sl = document.getElementById('yearSlider');
    sl.value = String(state.year);
    syncSliderFill(sl);
    document.getElementById('yearSelect').value = String(state.year);
  }

  function wireEvents() {
    // Collapsible left cards (collapse both into compact pills on mobile so the map stays unobstructed)
    [['layersHeader', 'layersCard'], ['legendHeader', 'legendCard']].forEach(([hid, cid]) => {
      const hdr = document.getElementById(hid);
      const card = document.getElementById(cid);
      hdr.addEventListener('click', () => {
        const collapsed = card.classList.toggle('collapsed');
        hdr.setAttribute('aria-expanded', String(!collapsed));
        if (!collapsed && window.innerWidth <= 720) {
          const otherCid = cid === 'layersCard' ? 'legendCard' : 'layersCard';
          const otherHid = hid === 'layersHeader' ? 'legendHeader' : 'layersHeader';
          document.getElementById(otherCid).classList.add('collapsed');
          document.getElementById(otherHid).setAttribute('aria-expanded', 'false');
        }
      });
    });
    if (window.innerWidth <= 720) {
      document.getElementById('layersCard').classList.add('collapsed');
      document.getElementById('layersHeader').setAttribute('aria-expanded', 'false');
      document.getElementById('legendCard').classList.add('collapsed');
      document.getElementById('legendHeader').setAttribute('aria-expanded', 'false');
    }

    // Touch swipe-down gesture to close bottom sheet drawer on mobile
    const drawerHeaderEl = document.querySelector('.drawer-header');
    let touchStartY = 0;
    if (drawerHeaderEl) {
      drawerHeaderEl.addEventListener('touchstart', (e) => {
        if (window.innerWidth > 720 || !e.touches.length) return;
        touchStartY = e.touches[0].clientY;
      }, { passive: true });
      drawerHeaderEl.addEventListener('touchend', (e) => {
        if (window.innerWidth > 720 || !e.changedTouches.length) return;
        if (e.changedTouches[0].clientY - touchStartY > 56) {
          closeDrawer();
        }
      }, { passive: true });
    }

    // Header navigation
    document.getElementById('btnHome').addEventListener('click', () => {
      closeDrawer();
      mapCtrl.fitIndia();
    });
    const openComm = () => {
      if (window.HFN_COMMUNITY) {
        window.HFN_COMMUNITY.openCommunityModal(state, dataset, {
          onNeedsStandalone: (url) => showStandaloneSignInPrompt(url)
        });
      }
    };
    const openCalc = (dist) => {
      if (window.HFN_COMMUNITY) {
        window.HFN_COMMUNITY.openProfitCalcModal(state, dataset, dist || state.selectedDistrict);
      }
    };
    const btnNavComm = document.getElementById('btnNavCommunity');
    if (btnNavComm) btnNavComm.addEventListener('click', openComm);
    const btnCommCard = document.getElementById('btnOpenCommunityCard');
    if (btnCommCard) btnCommCard.addEventListener('click', openComm);
    const btnCalc = document.getElementById('btnOpenCalc');
    if (btnCalc) btnCalc.addEventListener('click', () => openCalc(null));

    // Voice search using active UI language (en-IN, hi-IN, pa-IN, mr-IN, ta-IN, te-IN)
    const voiceBtn = document.getElementById('btnVoiceSearch');
    if (voiceBtn) {
      voiceBtn.addEventListener('click', () => {
        const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SR) {
          UI.showToast('Voice search is not supported in this browser', 'warn');
          return;
        }
        const langObj = D.LANGUAGES.find(x => x.code === state.lang) || D.LANGUAGES[0];
        const rec = new SR();
        rec.lang = langObj.speech || 'en-IN';
        rec.interimResults = false;
        rec.maxAlternatives = 1;
        voiceBtn.style.color = '#DC2626';
        UI.showToast(`Listening (${langObj.label})… speak a district or crop`);
        rec.onresult = (e) => {
          const spoken = e.results?.[0]?.[0]?.transcript || '';
          const inp = document.getElementById('searchInput');
          if (inp && spoken) {
            inp.value = spoken;
            inp.dispatchEvent(new Event('input'));
            inp.focus();
          }
        };
        rec.onerror = () => UI.showToast('Could not hear speech — please try again', 'warn');
        rec.onend = () => { voiceBtn.style.color = '#2A9047'; };
        rec.start();
      });
    }

    document.getElementById('btnNavExplore').addEventListener('click', () => {
      MOD.openExploreModal(state, dataset, {
        onSelectDistrict: (d) => { mapCtrl.flyToDistrict(d, 8); openDistrictDrawer(d); },
        onMapCrop: (crop) => {
          state.majorCrop = crop;
          document.getElementById('selMajorCrop').value = crop;
          setLayerEnabled('crops', true);
        }
      });
    });
    document.getElementById('btnNavCompare').addEventListener('click', () => MOD.openCompareModal(state, dataset));
    document.getElementById('btnNavSaved').addEventListener('click', () => {
      MOD.openSavedModal(state, dataset, {
        onSelectDistrict: (d) => { mapCtrl.flyToDistrict(d, 8); openDistrictDrawer(d); },
        onToggleSave: (k) => toggleSaveDistrict(k)
      });
    });
    document.getElementById('btnNavData').addEventListener('click', () => MOD.openDataModal());
    document.getElementById('btnAttrInfo').addEventListener('click', () => MOD.openDataModal());
    document.getElementById('btnNavSettings').addEventListener('click', () => {
      MOD.openSettingsModal(state, {
        onLanguageChange: (code) => applyLanguage(code),
        onRunSearchExample: (ex) => {
          const inp = document.getElementById('searchInput');
          inp.value = ex;
          inp.dispatchEvent(new Event('input'));
          inp.focus();
        }
      });
    });
    const handleSignIn = async () => {
      try {
        await window.HFN_CLOUD.signIn();
        UI.showToast('Signed in with Google', 'success');
      } catch (err) {
        if (err && err.needsStandalone) showStandaloneSignInPrompt(err.standaloneUrl);
        else UI.showToast('Sign in cancelled or failed', 'warn');
      }
    };
    const handleSignOut = async () => {
      await window.HFN_CLOUD.signOut();
      state.credits = 4;
      updateCreditsUi();
      UI.showToast('Signed out');
    };
    document.getElementById('btnAuth').addEventListener('click', () => {
      if (state.user) {
        MOD.openCreditsModal(state, { onSignIn: handleSignIn, onSignOut: handleSignOut, onStartSuggest: () => setMode('suggest') });
      } else {
        handleSignIn();
      }
    });
    document.getElementById('btnCredits').addEventListener('click', () => {
      MOD.openCreditsModal(state, {
        onSignIn: handleSignIn,
        onSignOut: handleSignOut,
        onStartSuggest: () => setMode('suggest')
      });
    });
    document.getElementById('btnShare').addEventListener('click', () => MOD.openShareModal(state));

    // Left quick actions
    document.getElementById('btnOpenAnalysis').addEventListener('click', () => {
      MOD.openAnalysisModal(state, dataset, {
        onApplyLayer: (layerMeta) => {
          if (layerMeta.eo) { state.eoMeasure = layerMeta.eo; document.getElementById('selEoMeasure').value = layerMeta.eo; }
          if (layerMeta.sh) { state.soilProp = layerMeta.sh; document.getElementById('selSoilProp').value = layerMeta.sh; }
          if (layerMeta.waterMode) { state.waterMeasure = layerMeta.waterMode; document.getElementById('selWaterMeasure').value = layerMeta.waterMode; }
          setLayerEnabled(layerMeta.layer, true);
        },
        onSelectDistrict: (d) => { mapCtrl.flyToDistrict(d, 8); openDistrictDrawer(d); }
      });
    });
    document.getElementById('btnOpenProcurement').addEventListener('click', () => openProcurement(null));
    document.getElementById('btnOpenCrops').addEventListener('click', () => {
      MOD.openCropsModal(dataset, {
        onMapCrop: (crop) => {
          state.majorCrop = crop;
          document.getElementById('selMajorCrop').value = crop;
          setLayerEnabled('crops', true);
          UI.showToast(`Mapping ${crop} across India`, 'success');
        }
      });
    });
    document.getElementById('btnOpenGovEst').addEventListener('click', () => MOD.openGovEstimatesModal(state, dataset));

    // Layer toggles
    const toggleBindings = [
      ['chkLayerCrops', 'crops'], ['chkLayerYield', 'yield'], ['chkLayerSoilTypes', 'soilTypes'],
      ['chkLayerSoilHealth', 'soilHealth'], ['chkLayerWater', 'water'], ['chkLayerEo', 'eo'],
      ['chkLayerPrices', 'prices'], ['chkLayerMandis', 'mandis'], ['chkLayerInfra', 'infra'], ['chkLayerWeather', 'weather']
    ];
    toggleBindings.forEach(([id, key]) => {
      const chk = document.getElementById(id);
      chk.addEventListener('change', (e) => setLayerEnabled(key, e.target.checked));
      const row = document.querySelector(`.layer-row[data-toggle-row="${key}"]`);
      if (row) {
        row.addEventListener('click', (e) => {
          if (e.target.closest('.switch')) return;
          chk.checked = !chk.checked;
          setLayerEnabled(key, chk.checked);
        });
      }
    });

    // Sub-dropdowns
    document.getElementById('selMajorCrop').addEventListener('change', e => { state.majorCrop = e.target.value; state.legendFilter = null; mapCtrl.restyleDistricts(); refreshLegend(); });
    document.getElementById('selMajorSeason').addEventListener('change', e => { state.majorSeason = e.target.value; mapCtrl.restyleDistricts(); refreshLegend(); });
    document.getElementById('selYieldCrop').addEventListener('change', e => { state.yieldCrop = e.target.value; mapCtrl.restyleDistricts(); refreshLegend(); });
    document.getElementById('selYieldSeason').addEventListener('change', e => { state.yieldSeason = e.target.value; mapCtrl.restyleDistricts(); });
    document.getElementById('selSoilProp').addEventListener('change', e => { state.soilProp = e.target.value; mapCtrl.restyleDistricts(); refreshLegend(); });
    document.getElementById('selWaterMeasure').addEventListener('change', e => { state.waterMeasure = e.target.value; mapCtrl.restyleDistricts(); refreshLegend(); });
    document.getElementById('selEoMeasure').addEventListener('change', e => { state.eoMeasure = e.target.value; mapCtrl.restyleDistricts(); refreshLegend(); });
    document.getElementById('selPriceCommodity').addEventListener('change', e => { state.priceCommodity = e.target.value; mapCtrl.restyleDistricts(); mapCtrl.renderPointLayers(); refreshLegend(); });
    document.getElementById('selPriceAge').addEventListener('change', e => { state.priceAge = Number(e.target.value); mapCtrl.restyleDistricts(); mapCtrl.renderPointLayers(); });
    document.getElementById('selFacilityType').addEventListener('change', e => { state.facilityType = e.target.value; mapCtrl.renderPointLayers(); refreshLegend(); });

    // Opacity slider
    const opSl = document.getElementById('opacitySlider');
    opSl.addEventListener('input', e => {
      const pct = Number(e.target.value);
      state.opacity = pct / 100;
      document.getElementById('opacityVal').textContent = `${pct}%`;
      syncSliderFill(opSl);
      mapCtrl.restyleDistricts();
    });

    // Timeline slider & dropdown
    const ySl = document.getElementById('yearSlider');
    ySl.addEventListener('input', e => {
      state.year = Number(e.target.value);
      syncSliderFill(ySl);
      document.getElementById('yearSelect').value = String(state.year);
      mapCtrl.restyleDistricts();
      refreshLegend();
      if (state.selectedDistrict) renderCurrentDrawer();
    });
    document.getElementById('yearSelect').addEventListener('change', e => {
      state.year = Number(e.target.value);
      syncYearInputs();
      mapCtrl.restyleDistricts();
      refreshLegend();
      if (state.selectedDistrict) renderCurrentDrawer();
    });
    document.getElementById('btnPlayTimeline').addEventListener('click', toggleTimelinePlay);

    // Right toolbar
    document.getElementById('btnSuggestFix').addEventListener('click', () => setMode(state.mode === 'suggest' ? 'normal' : 'suggest'));
    document.getElementById('btnMeasure').addEventListener('click', () => setMode(state.mode === 'measure' ? 'normal' : 'measure'));
    document.getElementById('btnModeCancel').addEventListener('click', () => setMode('normal'));
    document.getElementById('btnMeasureUndo').addEventListener('click', () => mapCtrl.undoMeasure());
    document.querySelectorAll('#measureToggle button').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#measureToggle button').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        state.measureMode = btn.dataset.mmode;
        mapCtrl.redrawMeasure();
      });
    });

    document.getElementById('btnFullscreen').addEventListener('click', () => {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
      else document.exitFullscreen?.().catch(() => {});
    });
    document.getElementById('btnZoomIn').addEventListener('click', () => mapCtrl.map.zoomIn());
    document.getElementById('btnZoomOut').addEventListener('click', () => mapCtrl.map.zoomOut());
    document.getElementById('btnFitIndia').addEventListener('click', () => mapCtrl.fitIndia());
    document.getElementById('btnLocateMe').addEventListener('click', () => {
      if (!navigator.geolocation) { UI.showToast('Geolocation not available', 'warn'); return; }
      navigator.geolocation.getCurrentPosition(
        pos => {
          const d = mapCtrl.findNearestDistrict(pos.coords.latitude, pos.coords.longitude);
          if (d) { mapCtrl.flyToDistrict(d, 9); openDistrictDrawer(d, [pos.coords.latitude, pos.coords.longitude]); }
        },
        () => UI.showToast('Location permission declined — showing central India', 'warn')
      );
    });

    // Basemap switcher
    document.querySelectorAll('.bm-option').forEach(btn => {
      btn.addEventListener('click', () => {
        const bm = btn.dataset.basemap;
        state.basemap = bm;
        document.querySelectorAll('.bm-option').forEach(b => {
          const act = b.dataset.basemap === bm;
          b.classList.toggle('active', act);
          b.setAttribute('aria-checked', String(act));
        });
        document.getElementById('recentDateBar').classList.toggle('visible', bm === 'recent');
        mapCtrl.setBasemap(bm, state.recentDate);
      });
    });
    document.getElementById('recentDateInput').addEventListener('change', e => {
      state.recentDate = e.target.value;
      if (state.basemap === 'recent') {
        mapCtrl.setBasemap('recent', state.recentDate);
        UI.showToast(`Switched NASA VIIRS imagery to ${state.recentDate}`);
      }
    });

    // Drawer controls
    document.getElementById('btnDrawerClose').addEventListener('click', closeDrawer);
    document.getElementById('btnDrawerSave').addEventListener('click', () => {
      if (state.selectedDistrict) toggleSaveDistrict(state.selectedDistrict.key);
    });
    document.querySelectorAll('.drawer-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        state.drawerTab = tab.dataset.dtab;
        if (state.drawerTab === 'nearby' && state.selectedDistrict) {
          mapCtrl.showRadiusCircle(state.selectedDistrict.lat, state.selectedDistrict.lng, state.nearbyRadius);
        } else {
          mapCtrl.clearRadiusCircle();
        }
        renderCurrentDrawer();
      });
    });
    document.getElementById('btnDrawerCompare').addEventListener('click', () => {
      MOD.openCompareModal(state, dataset, state.selectedDistrict?.key);
    });
    document.getElementById('btnDrawerCsv').addEventListener('click', () => {
      if (state.selectedDistrict) UI.exportDistrictCsv(state.selectedDistrict, state.year);
    });
    document.getElementById('btnDrawerPdf').addEventListener('click', () => {
      if (state.selectedDistrict) MOD.openReportCardModal(state.selectedDistrict, state);
    });
    document.getElementById('btnDrawerCard').addEventListener('click', () => {
      if (state.selectedDistrict) MOD.openReportCardModal(state.selectedDistrict, state);
    });

    // Modal close handlers
    document.getElementById('btnModalClose').addEventListener('click', () => MOD.closeModal());
    document.getElementById('modalBackdrop').addEventListener('click', e => {
      if (e.target.id === 'modalBackdrop') MOD.closeModal();
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') { MOD.closeModal(); if (state.mode !== 'normal') setMode('normal'); }
    });
  }

  async function boot() {
    populateDropdowns();
    updateCreditsUi();
    syncSliderFill(document.getElementById('opacitySlider'));
    syncSliderFill(document.getElementById('yearSlider'));
    if (window.lucide) window.lucide.createIcons();

    mapCtrl = new HfnMapController(state, {
      onDistrictClick: (d, latlng) => openDistrictDrawer(d, latlng, 'overview'),
      onMandiClick: (m) => {
        const d = dataset.districts.find(x => x.name.toLowerCase() === m.district.toLowerCase()) ||
                  mapCtrl.findNearestDistrict(m.lat, m.lng);
        if (d) {
          mapCtrl.flyToDistrict(d, Math.max(8, mapCtrl.map.getZoom()));
          openDistrictDrawer(d, [m.lat, m.lng], 'mandis', m.id);
        }
      },
      onFacilityClick: (f) => {
        const d = dataset.districts.find(x => x.name.toLowerCase() === f.district.toLowerCase()) ||
                  mapCtrl.findNearestDistrict(f.lat, f.lng);
        if (d) openDistrictDrawer(d, [f.lat, f.lng], 'nearby');
      },
      onMeasureUpdate: (_count, label) => {
        const stat = document.getElementById('measureStat');
        if (stat) stat.textContent = label;
      },
      onSuggestAt: (latlng, d) => {
        setMode('normal');
        const target = d ? `${d.name}, ${d.state}` : `${latlng.lat.toFixed(3)}°N, ${latlng.lng.toFixed(3)}°E`;
        MOD.openModal({
          title: 'Suggest a map correction',
          icon: 'message-square-plus',
          width: 'narrow',
          bodyHtml: `
            <div style="font-size:13px;color:#4E5D6C;margin-bottom:10px">Location: <strong>${UI.esc(target)}</strong></div>
            <div class="field-group" style="margin-bottom:10px">
              <label>Correction category</label>
              <select class="ui-select" id="fixCat">
                <option>Crop acreage / dominant crop</option>
                <option>Mandi location or quote</option>
                <option>Irrigation / groundwater status</option>
                <option>Missing warehouse / FPO</option>
              </select>
            </div>
            <div class="field-group">
              <label>Details</label>
              <textarea id="fixNote" class="ui-input" style="height:86px;padding:8px" placeholder="Share local observation to earn +1 report credit…"></textarea>
            </div>
          `,
          footerHtml: `
            <button type="button" class="btn btn-outline" id="btnFixCancel">Cancel</button>
            <button type="button" class="btn btn-primary" id="btnFixSubmit">Submit &amp; earn +1 credit</button>
          `
        });
        document.getElementById('btnFixCancel').addEventListener('click', () => MOD.closeModal());
        document.getElementById('btnFixSubmit').addEventListener('click', async () => {
          const btn = document.getElementById('btnFixSubmit');
          const category = document.getElementById('fixCat').value;
          const note = document.getElementById('fixNote').value.trim();
          if (!note) {
            UI.showToast('Please add a short observation note', 'warn');
            return;
          }
          btn.disabled = true;
          btn.textContent = 'Submitting…';
          try {
            const res = await window.HFN_CLOUD.submitCorrection({
              districtKey: d ? d.key : '',
              locationLabel: target,
              category,
              note,
              lat: latlng.lat,
              lng: latlng.lng
            });
            if (res && res.wallet && typeof res.wallet.credits === 'number') {
              state.credits = res.wallet.credits;
              updateCreditsUi();
            }
            MOD.closeModal();
            UI.showToast('Thank you! Correction saved (+1 credit earned)', 'success');
            if (state.selectedDistrict && d && state.selectedDistrict.key === d.key) {
              renderCurrentDrawer();
            }
          } catch (err) {
            btn.disabled = false;
            btn.textContent = 'Submit & earn +1 credit';
            if (err && err.needsStandalone) {
              showStandaloneSignInPrompt(err.standaloneUrl);
            } else {
              UI.showToast('Sign in cancelled or failed — please try again', 'warn');
            }
          }
        });
      }
    });
    mapCtrl.init();

    wireEvents();

    // Initialize Google Sign-In & real-time synced bookmarks/wallet
    if (window.HFN_CLOUD) {
      window.HFN_CLOUD.init({
        onAuthChange: (user) => {
          state.user = user;
          updateAuthUi();
          updateCreditsUi();
        },
        onSavedChange: (items) => {
          state.savedKeys = items.map(i => i.districtKey);
          state.savedDocs = {};
          items.forEach(i => { state.savedDocs[i.districtKey] = i.id; });
          updateCreditsUi();
          if (state.selectedDistrict) {
            const sb = document.getElementById('btnDrawerSave');
            if (sb) sb.classList.toggle('saved', state.savedKeys.includes(state.selectedDistrict.key));
          }
        },
        onWalletChange: (wallet) => {
          if (wallet && typeof wallet.credits === 'number') {
            state.credits = wallet.credits;
            updateCreditsUi();
          }
        }
      }).catch((err) => {
        console.warn('Cloud init skipped:', err.message);
      });
    }

    // Load simplified Survey of India districts & states GeoJSON
    try {
      const [distRes, stateRes] = await Promise.all([
        fetch('./data/india_districts.geojson'),
        fetch('./data/india_states.geojson')
      ]);
      const districtsGeo = await distRes.json();
      const statesGeo = await stateRes.json();
      dataset = D.buildAgriDataset(districtsGeo);
      mapCtrl.loadData(districtsGeo, statesGeo, dataset);
      refreshLegend();

      // Restore deep-linked URL state (?layer=...&year=...&district=...)
      const params = new URLSearchParams(window.location.search);
      const qYear = Number(params.get('year'));
      if (qYear >= 1997 && qYear <= 2025) {
        state.year = qYear;
        syncYearInputs();
      }
      const qLayer = params.get('layer');
      if (qLayer && CHOROPLETH_ORDER.includes(qLayer)) {
        setLayerEnabled(qLayer, true);
      }
      const qDist = params.get('district');
      if (qDist && dataset.byKey[qDist.toLowerCase()]) {
        const d = dataset.byKey[qDist.toLowerCase()];
        mapCtrl.flyToDistrict(d, 8);
        openDistrictDrawer(d, [d.lat, d.lng], 'overview');
      }

      UI.wireSearch(dataset, {
        onPickDistrict: (d) => {
          mapCtrl.flyToDistrict(d, 8);
          openDistrictDrawer(d, [d.lat, d.lng], 'overview');
        },
        onPickMandi: (m) => {
          const d = dataset.districts.find(x => x.name.toLowerCase() === m.district.toLowerCase()) ||
                    mapCtrl.findNearestDistrict(m.lat, m.lng);
          if (d) {
            mapCtrl.flyToDistrict(d, 9);
            openDistrictDrawer(d, [m.lat, m.lng], 'mandis', m.id);
          }
        },
        onPickCrop: (cropName) => {
          state.majorCrop = cropName;
          document.getElementById('selMajorCrop').value = cropName;
          setLayerEnabled('crops', true);
          UI.showToast(`Showing ${cropName} districts`, 'success');
        }
      });
    } catch (err) {
      console.error('Failed to load India GeoJSON:', err);
      UI.showToast('Could not load map boundary data', 'warn');
    }
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
