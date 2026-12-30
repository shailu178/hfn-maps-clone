/* HFN Maps · Leaflet Map Engine, Basemaps, Choropleths, Overlays & Tools */
(function (global) {
  'use strict';

  const INDIA_BOUNDS = [[6.5, 67.8], [37.4, 97.6]];

  // Color scales for quantitative choropleths
  const SCALES = {
    yield: ['#FEF3C7', '#D9F99D', '#86EFAC', '#22C55E', '#15803D'],
    ph: ['#DC2626', '#F59E0B', '#A3E635', '#2A9047', '#3B82F6', '#6D28D9'],
    oc: ['#F5E8D8', '#D9B99B', '#B08968', '#6B8F4E', '#2A7A42'],
    gw: ['#38A260', '#84CC16', '#FACC15', '#F97316', '#DC2626'],
    irrigation: ['#F1F5F9', '#BAE6FD', '#38BDF8', '#0284C7', '#0369A1'],
    cropland: ['#EFECE6', '#D4E4B4', '#9BC86A', '#4EA849', '#1E7A35'],
    ndvi: ['#E7E2D8', '#C8D98B', '#7FB855', '#2A9047', '#0E5A2B'],
    smap: ['#FDE68A', '#93C5FD', '#3B82F6', '#1D4ED8', '#1E3A8A'],
    water: ['#F8FAFC', '#CBE8F6', '#76C1E8', '#228BE6', '#0B4F9E'],
    imerg: ['#F8FAFC', '#BFDBFE', '#60A5FA', '#2563EB', '#1E3A8A'],
    prices: ['#E9F6ED', '#A7F3D0', '#FDE68A', '#FDBA74', '#EA580C']
  };

  function lerpColor(hexArr, t) {
    const clamped = Math.max(0, Math.min(1, t));
    const idx = clamped * (hexArr.length - 1);
    const lo = Math.floor(idx);
    const hi = Math.min(hexArr.length - 1, lo + 1);
    const f = idx - lo;
    const c1 = parseInt(hexArr[lo].slice(1), 16);
    const c2 = parseInt(hexArr[hi].slice(1), 16);
    const r = Math.round(((c1 >> 16) & 255) * (1 - f) + ((c2 >> 16) & 255) * f);
    const g = Math.round(((c1 >> 8) & 255) * (1 - f) + ((c2 >> 8) & 255) * f);
    const b = Math.round((c1 & 255) * (1 - f) + (c2 & 255) * f);
    return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
  }

  function gwColor(pct) {
    if (pct < 70) return '#38A260';       // Safe
    if (pct < 90) return '#EAB308';       // Semi-critical
    if (pct <= 100) return '#F97316';     // Critical
    return '#DC2626';                     // Over-exploited
  }

  function phColor(ph) {
    if (ph < 5.5) return '#DC2626';
    if (ph < 6.5) return '#F59E0B';
    if (ph < 7.5) return '#2A9047';
    if (ph < 8.2) return '#3B82F6';
    return '#6D28D9';
  }

  function getDistrictStyleValue(d, state) {
    const D = global.HFN_DATA;
    const layer = state.activeChoropleth;

    if (!layer) return { color: 'transparent', opacity: 0, label: 'None' };

    if (layer === 'crops') {
      const info = D.getDistrictCropForFilter(d, state.majorCrop, state.majorSeason, state.year);
      if (!info) return { color: '#DADBCF', opacity: state.opacity, label: 'No data' };
      const g = (state.majorCrop && state.majorCrop !== 'All crops') ? info.group : info.group;
      const color = (D.CROP_GROUPS[g] || D.CROP_GROUPS['Other crops']).color;
      return { color, opacity: state.opacity, label: info.name, info };
    }

    if (layer === 'yield') {
      const cropName = state.yieldCrop || 'Rice';
      const match = d.crops.find(c => c.name === cropName || c.group === cropName);
      if (!match) return { color: '#DADBCF', opacity: state.opacity, label: 'No data' };
      const yld = +(match.yield * (0.86 + (state.year - 1997) * 0.009)).toFixed(2);
      const maxRef = cropName === 'Sugarcane' ? 95 : cropName === 'Potato' || cropName === 'Onion' || cropName === 'Tomato' ? 32 : 5.5;
      const t = Math.min(1, yld / maxRef);
      return { color: lerpColor(SCALES.yield, t), opacity: state.opacity, label: `${yld} t/ha`, val: yld };
    }

    if (layer === 'soilTypes') {
      return { color: d.soil.color, opacity: state.opacity, label: d.soil.name };
    }

    if (layer === 'soilHealth') {
      if (state.soilProp === 'ph') {
        return { color: phColor(d.soil.ph), opacity: state.opacity, label: `pH ${d.soil.ph}` };
      }
      const t = Math.min(1, (d.soil.oc - 0.2) / 1.8);
      return { color: lerpColor(SCALES.oc, t), opacity: state.opacity, label: `${d.soil.oc}% OC` };
    }

    if (layer === 'water') {
      if (state.waterMeasure === 'gw') {
        const g = +(d.water.gw * (0.78 + (state.year - 1997) * 0.008)).toFixed(1);
        return { color: gwColor(g), opacity: state.opacity, label: `${g}% extraction`, val: g };
      }
      const t = d.water.irr / 100;
      return { color: lerpColor(SCALES.irrigation, t), opacity: state.opacity, label: `${d.water.irr}% irrigated`, val: d.water.irr };
    }

    if (layer === 'eo') {
      const m = state.eoMeasure;
      if (m === 'cropland') return { color: lerpColor(SCALES.cropland, d.eo.cropland / 95), opacity: state.opacity, label: `${d.eo.cropland}% cropland` };
      if (m === 'ndvi') return { color: lerpColor(SCALES.ndvi, (d.eo.ndvi - 0.1) / 0.75), opacity: state.opacity, label: `NDVI ${d.eo.ndvi}` };
      if (m === 'smap') return { color: lerpColor(SCALES.smap, d.eo.sm / 0.5), opacity: state.opacity, label: `${d.eo.sm} m³/m³` };
      if (m === 'water') return { color: lerpColor(SCALES.water, d.eo.surfaceWater / 14), opacity: state.opacity, label: `${d.eo.surfaceWater}% surface water` };
      return { color: lerpColor(SCALES.imerg, d.eo.rainRate / 12), opacity: state.opacity, label: `${d.eo.rainRate} mm/hr` };
    }

    if (layer === 'prices') {
      const m = d.primaryMandi;
      if (!m) return { color: '#DADBCF', opacity: state.opacity, label: 'No quote' };
      const q = m.quotes.find(x => x.commodity === state.priceCommodity && x.ageDays <= state.priceAge) ||
                m.quotes.find(x => x.ageDays <= state.priceAge);
      if (!q) return { color: '#DADBCF', opacity: state.opacity, label: 'Stale / no quote' };
      const base = (D.CROP_CATALOG.find(c => c.name === q.commodity) || { price: 2500 }).price;
      const ratio = (q.modal / base - 0.85) / 0.35;
      return { color: lerpColor(SCALES.prices, ratio), opacity: state.opacity, label: `₹${D.formatIndianNumber(q.modal)}/qtl`, val: q.modal };
    }

    return { color: 'transparent', opacity: 0, label: '' };
  }

  class HfnMapController {
    constructor(state, callbacks) {
      this.state = state;
      this.cb = callbacks;
      this.map = null;
      this.canvasRenderer = null;
      this.basemapLayers = {};
      this.labelOverlay = null;
      this.districtLayer = null;
      this.stateBorderLayer = null;
      this.cityLabelLayer = null;
      this.mandiLayer = null;
      this.infraLayer = null;
      this.weatherLayer = null;
      this.pinLayer = null;
      this.radiusLayer = null;
      this.measureLayer = null;
      this.measurePoints = [];
      this.highlightedDistrictKey = null;
      this.selectedDistrictKey = null;
      this.dataset = null;
      this.districtsGeo = null;
      this.statesGeo = null;
    }

    init() {
      this.canvasRenderer = L.canvas({ padding: 0.35 });
      this.map = L.map('map', {
        center: [22.6, 80.2],
        zoom: 4.5,
        zoomSnap: 0.25,
        minZoom: 3.5,
        maxZoom: 15,
        zoomControl: false,
        attributionControl: false,
        preferCanvas: true,
        tapTolerance: 20
      });
      this.map.createPane('weatherPane').style.zIndex = 680;

      L.control.scale({ imperial: false, metric: true, position: 'bottomleft', maxWidth: 110 }).addTo(this.map);

      // Build 3 basemaps matching maps.hfn.ag (label-free Terrain base prevents duplicate city labels)
      this.basemapLayers.terrain = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Terrain_Base/MapServer/tile/{z}/{y}/{x}',
        { maxZoom: 13, crossOrigin: true }
      );
      this.basemapLayers.satellite = L.tileLayer(
        'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2020_3857/default/g/{z}/{y}/{x}.jpg',
        { maxZoom: 14, crossOrigin: true }
      );
      this.basemapLayers.recent = this.createRecentTileLayer(this.state.recentDate);

      // Subtle borders & labels overlay for Satellite/Recent
      this.labelOverlay = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
        { maxZoom: 16, opacity: 0.8 }
      );

      this.basemapLayers.terrain.addTo(this.map);

      this.cityLabelLayer = L.layerGroup().addTo(this.map);
      this.mandiLayer = L.layerGroup().addTo(this.map);
      this.infraLayer = L.layerGroup().addTo(this.map);
      this.weatherLayer = L.layerGroup().addTo(this.map);
      this.pinLayer = L.layerGroup().addTo(this.map);
      this.radiusLayer = L.layerGroup().addTo(this.map);
      this.measureLayer = L.layerGroup().addTo(this.map);

      this.renderCityLabels();

      // Map click handler for measure / correction mode
      this.map.on('click', (e) => {
        if (this.state.mode === 'measure') {
          this.addMeasurePoint(e.latlng);
        } else if (this.state.mode === 'suggest') {
          this.cb.onSuggestAt(e.latlng);
        }
      });

      this.map.on('zoomend moveend', () => {
        this.renderPointLayers();
      });
    }

    createRecentTileLayer(dateStr) {
      const url = `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_NOAA20_CorrectedReflectance_TrueColor/default/${dateStr}/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg`;
      return L.tileLayer(url, { maxZoom: 9, crossOrigin: true });
    }

    setBasemap(name, dateStr) {
      Object.values(this.basemapLayers).forEach(l => { if (this.map.hasLayer(l)) this.map.removeLayer(l); });
      if (this.map.hasLayer(this.labelOverlay)) this.map.removeLayer(this.labelOverlay);

      if (name === 'recent') {
        const dt = dateStr || this.state.recentDate;
        this.basemapLayers.recent = this.createRecentTileLayer(dt);
        this.basemapLayers.recent.addTo(this.map);
        this.labelOverlay.addTo(this.map);
      } else if (name === 'satellite') {
        this.basemapLayers.satellite.addTo(this.map);
        this.labelOverlay.addTo(this.map);
      } else {
        this.basemapLayers.terrain.addTo(this.map);
      }

      if (this.districtLayer) this.districtLayer.bringToFront();
      if (this.stateBorderLayer) this.stateBorderLayer.bringToFront();
      this.renderCityLabels();

      const attrMap = {
        terrain: '© OpenStreetMap · Survey of India · Mapzen',
        recent: `NASA VIIRS · ${dateStr || this.state.recentDate} · Survey of India`,
        satellite: 'Sentinel-2 cloudless © EOX · OpenStreetMap · Survey of India'
      };
      const attrEl = document.getElementById('attrText');
      if (attrEl) attrEl.textContent = attrMap[name] || attrMap.terrain;
    }

    renderCityLabels() {
      this.cityLabelLayer.clearLayers();
      const dark = this.state.basemap === 'satellite' || this.state.basemap === 'recent';
      if (this.state.layers.weather) return; // avoid clutter when weather pills are visible
      global.HFN_DATA.MAP_CITY_LABELS.forEach(c => {
        const icon = L.divIcon({
          className: 'city-label-marker',
          html: `<div class="city-label-text ${dark ? 'dark-bg' : ''}">${c.name}</div>`,
          iconSize: [0, 0]
        });
        L.marker([c.lat, c.lng], { icon, interactive: false, pane: 'tooltipPane' }).addTo(this.cityLabelLayer);
      });
    }

    loadData(districtsGeo, statesGeo, dataset) {
      this.districtsGeo = districtsGeo;
      this.statesGeo = statesGeo;
      this.dataset = dataset;

      // District polygons (Canvas for silky 60fps!)
      this.districtLayer = L.geoJSON(districtsGeo, {
        renderer: this.canvasRenderer,
        style: (feat) => this.featureStyle(feat),
        onEachFeature: (feat, layer) => {
          const props = feat.properties || {};
          const key = `${(props.district || '').trim()}__${(props.st_nm || '').trim()}`.toLowerCase();
          const d = this.dataset.byKey[key];
          if (!d) return;

          layer.on('mouseover', (e) => {
            if (this.state.mode !== 'normal') return;
            layer.setStyle({ weight: 2.0, color: '#1F2933' });
            const st = getDistrictStyleValue(d, this.state);
            const html = `
              <div class="tt-title">${d.name}</div>
              <div class="tt-state">${d.state}</div>
              <div class="tt-row">
                <span><span class="tt-dot" style="background:${st.color === 'transparent' ? '#2A9047' : st.color}"></span>${st.label || d.dominant}</span>
              </div>
              <div class="tt-row" style="margin-top:2px;color:#64748B">
                <span>GW: ${d.water.gw}%</span>
                <span>Risk: ${d.risk}/100</span>
              </div>`;
            layer.bindTooltip(html, { className: 'map-hover-tooltip', sticky: true, direction: 'top', offset: [0, -8] }).openTooltip(e.latlng);
          });

          layer.on('mouseout', () => {
            layer.unbindTooltip();
            this.districtLayer.resetStyle(layer);
          });

          layer.on('click', (e) => {
            if (this.state.mode === 'measure') {
              L.DomEvent.stopPropagation(e);
              this.addMeasurePoint(e.latlng);
              return;
            }
            if (this.state.mode === 'suggest') {
              L.DomEvent.stopPropagation(e);
              this.cb.onSuggestAt(e.latlng, d);
              return;
            }
            L.DomEvent.stopPropagation(e);
            this.cb.onDistrictClick(d, e.latlng);
          });
        }
      }).addTo(this.map);

      // Subtle state outlines on top (complete Survey of India borders)
      this.stateBorderLayer = L.geoJSON(statesGeo, {
        renderer: this.canvasRenderer,
        interactive: false,
        style: {
          fill: false,
          color: 'rgba(255, 255, 255, 0.72)',
          weight: 1.25
        }
      }).addTo(this.map);

      this.fitIndia(true);
    }

    featureStyle(feat) {
      const props = feat.properties || {};
      const key = `${(props.district || '').trim()}__${(props.st_nm || '').trim()}`.toLowerCase();
      const d = this.dataset && this.dataset.byKey[key];
      if (!d) return { fillOpacity: 0, weight: 0.4, color: '#fff' };

      const st = getDistrictStyleValue(d, this.state);
      const isSelected = key === this.selectedDistrictKey;
      const isDimmed = this.state.legendFilter &&
                       this.state.activeChoropleth === 'crops' &&
                       d.dominant !== this.state.legendFilter;

      const fillOpacity = st.color === 'transparent' ? 0 : (isDimmed ? 0.12 : st.opacity);

      return {
        fillColor: st.color === 'transparent' ? '#000' : st.color,
        fillOpacity,
        color: isSelected ? '#185A2B' : 'rgba(255, 255, 255, 0.58)',
        weight: isSelected ? 2.2 : 0.65
      };
    }

    restyleDistricts() {
      if (!this.districtLayer) return;
      this.districtLayer.setStyle((feat) => this.featureStyle(feat));
      if (this.stateBorderLayer) this.stateBorderLayer.bringToFront();
    }

    renderPointLayers() {
      if (!this.dataset) return;
      const z = this.map.getZoom();
      const bounds = this.map.getBounds().pad(0.15);

      // 1. Mandis layer
      this.mandiLayer.clearLayers();
      if (this.state.layers.mandis || this.state.layers.prices) {
        const showPrices = this.state.layers.prices && !this.state.layers.mandis;
        const visible = this.dataset.mandis.filter(m => bounds.contains([m.lat, m.lng]));
        if (z <= 6 && !showPrices) {
          this.addSimpleClusters(visible, this.mandiLayer, 'mandi', (m) => this.cb.onMandiClick(m));
        } else if (z <= 6 && showPrices) {
          this.addPriceClusters(visible, this.mandiLayer);
        } else {
          visible.slice(0, 140).forEach(m => {
            if (showPrices) {
              const q = m.quotes.find(x => x.commodity === this.state.priceCommodity && x.ageDays <= this.state.priceAge);
              if (!q) return;
              const icon = L.divIcon({
                className: '',
                html: `<div class="cluster-marker mandi price">₹${global.HFN_DATA.formatIndianNumber(q.modal)}</div>`,
                iconSize: [0, 0]
              });
              L.marker([m.lat, m.lng], { icon })
                .on('click', () => this.cb.onMandiClick(m))
                .bindTooltip(`${m.name} · ${q.commodity}: ₹${global.HFN_DATA.formatIndianNumber(q.modal)}/qtl`)
                .addTo(this.mandiLayer);
            } else {
              L.circleMarker([m.lat, m.lng], {
                radius: 6, fillColor: '#C95B2B', color: '#FFFFFF', weight: 2, fillOpacity: 0.95
              })
              .on('click', () => this.cb.onMandiClick(m))
              .bindTooltip(`<b>${m.name}</b><br/>${m.district}, ${m.state}`)
              .addTo(this.mandiLayer);
            }
          });
        }
      }

      // 2. Infrastructure layer
      this.infraLayer.clearLayers();
      if (this.state.layers.infra) {
        const fType = this.state.facilityType;
        const visible = this.dataset.facilities.filter(f =>
          (fType === 'All facilities' || f.type === fType) && bounds.contains([f.lat, f.lng])
        );
        if (z <= 7) {
          this.addSimpleClusters(visible, this.infraLayer, 'infra', (f) => this.cb.onFacilityClick(f));
        } else {
          visible.slice(0, 180).forEach(f => {
            L.circleMarker([f.lat, f.lng], {
              radius: 5.5, fillColor: '#465EC9', color: '#FFFFFF', weight: 1.8, fillOpacity: 0.92
            })
            .on('click', () => this.cb.onFacilityClick(f))
            .bindTooltip(`<b>${f.name}</b><br/>${f.type} · ${f.capacity}`)
            .addTo(this.infraLayer);
          });
        }
      }

      // 3. Weather city pills
      this.weatherLayer.clearLayers();
      if (this.state.layers.weather) {
        this.state.weatherCities.forEach(w => {
          const icon = L.divIcon({
            className: 'weather-pill-marker',
            html: `<div class="weather-pill"><span>${w.name}</span><span class="wp-temp">${w.temp}°</span></div>`,
            iconSize: [0, 0]
          });
          L.marker([w.lat, w.lng], { icon, pane: 'weatherPane' })
            .on('click', () => {
              const match = this.dataset.districts.find(d => d.name.toLowerCase().includes(w.name.toLowerCase().split(' ')[0])) ||
                            this.findNearestDistrict(w.lat, w.lng);
              if (match) this.cb.onDistrictClick(match, { lat: w.lat, lng: w.lng });
            })
            .addTo(this.weatherLayer);
        });
      }
      this.renderCityLabels();
    }

    addSimpleClusters(items, layerGroup, cls, onSingleClick) {
      const gridDeg = this.map.getZoom() <= 4 ? 3.2 : (this.map.getZoom() === 5 ? 2.1 : 1.3);
      const buckets = {};
      items.forEach(it => {
        const bx = Math.floor(it.lng / gridDeg);
        const by = Math.floor(it.lat / gridDeg);
        const k = `${bx}_${by}`;
        if (!buckets[k]) buckets[k] = [];
        buckets[k].push(it);
      });
      Object.values(buckets).forEach(arr => {
        const avgLat = arr.reduce((a, b) => a + b.lat, 0) / arr.length;
        const avgLng = arr.reduce((a, b) => a + b.lng, 0) / arr.length;
        const sz = arr.length === 1 ? 20 : Math.min(42, 24 + Math.round(Math.log2(arr.length) * 4));
        const icon = L.divIcon({
          className: '',
          html: `<div class="cluster-marker ${cls}" style="width:${sz}px;height:${sz}px">${arr.length === 1 ? '•' : arr.length}</div>`,
          iconSize: [sz, sz],
          iconAnchor: [sz / 2, sz / 2]
        });
        L.marker([avgLat, avgLng], { icon })
          .on('click', () => {
            if (arr.length === 1) onSingleClick(arr[0]);
            else this.map.setView([avgLat, avgLng], Math.min(10, this.map.getZoom() + 2));
          })
          .addTo(layerGroup);
      });
    }

    addPriceClusters(items, layerGroup) {
      const gridDeg = 2.6;
      const buckets = {};
      items.forEach(m => {
        const q = m.quotes.find(x => x.commodity === this.state.priceCommodity && x.ageDays <= this.state.priceAge);
        if (!q) return;
        const k = `${Math.floor(m.lng / gridDeg)}_${Math.floor(m.lat / gridDeg)}`;
        if (!buckets[k]) buckets[k] = { lats: [], lngs: [], prices: [], sample: m };
        buckets[k].lats.push(m.lat);
        buckets[k].lngs.push(m.lng);
        buckets[k].prices.push(q.modal);
      });
      Object.values(buckets).forEach(b => {
        const lat = b.lats.reduce((a, c) => a + c, 0) / b.lats.length;
        const lng = b.lngs.reduce((a, c) => a + c, 0) / b.lngs.length;
        const avg = Math.round(b.prices.reduce((a, c) => a + c, 0) / b.prices.length);
        const icon = L.divIcon({
          className: '',
          html: `<div class="cluster-marker mandi price">₹${global.HFN_DATA.formatIndianNumber(avg)}</div>`,
          iconSize: [0, 0]
        });
        L.marker([lat, lng], { icon })
          .on('click', () => this.cb.onMandiClick(b.sample))
          .addTo(layerGroup);
      });
    }

    findNearestDistrict(lat, lng) {
      let best = null, bestD = Infinity;
      for (const d of this.dataset.districts) {
        const dist = (d.lat - lat) ** 2 + (d.lng - lng) ** 2;
        if (dist < bestD) { bestD = dist; best = d; }
      }
      return best;
    }

    setSelectedPin(d, latlng) {
      this.pinLayer.clearLayers();
      this.selectedDistrictKey = d ? d.key : null;
      this.restyleDistricts();
      if (!d) return;
      const pt = latlng || [d.lat, d.lng];
      const svg = `<svg class="selected-pin-svg" width="32" height="40" viewBox="0 0 32 40" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M16 0C7.163 0 0 7.163 0 16C0 27.6 16 40 16 40C16 40 32 27.6 32 16C32 7.163 24.837 0 16 0Z" fill="#2A9047" stroke="#FFFFFF" stroke-width="2.5"/>
        <circle cx="16" cy="15.5" r="5.5" fill="#FFFFFF"/>
      </svg>`;
      const icon = L.divIcon({ className: 'selected-pin-marker', html: svg, iconSize: [32, 40], iconAnchor: [16, 40] });
      L.marker(pt, { icon }).addTo(this.pinLayer);
    }

    showRadiusCircle(lat, lng, radiusKm) {
      this.radiusLayer.clearLayers();
      if (!radiusKm) return;
      const circle = L.circle([lat, lng], {
        radius: radiusKm * 1000,
        color: '#185A2B',
        weight: 2,
        dashArray: '6 5',
        fillColor: '#2A9047',
        fillOpacity: 0.08
      }).addTo(this.radiusLayer);
      this.map.fitBounds(circle.getBounds(), { padding: [50, 50], maxZoom: 12 });
    }

    clearRadiusCircle() {
      this.radiusLayer.clearLayers();
    }

    fitIndia(instant) {
      if (window.innerWidth >= 900) {
        this.map.setView([22.2, 79.6], 4.5, { animate: !instant });
      } else {
        this.map.fitBounds(INDIA_BOUNDS, {
          paddingTopLeft: [14, 48],
          paddingBottomRight: [14, 72],
          animate: !instant
        });
      }
    }

    flyToDistrict(d, zoom) {
      this.map.flyTo([d.lat, d.lng], zoom || Math.max(7, this.map.getZoom()), { duration: 0.6 });
    }

    // Measure tool
    clearMeasure() {
      this.measurePoints = [];
      this.measureLayer.clearLayers();
      this.cb.onMeasureUpdate(0, '0 pts');
    }

    undoMeasure() {
      this.measurePoints.pop();
      this.redrawMeasure();
    }

    addMeasurePoint(latlng) {
      this.measurePoints.push(latlng);
      this.redrawMeasure();
    }

    redrawMeasure() {
      this.measureLayer.clearLayers();
      const pts = this.measurePoints;
      if (!pts.length) {
        this.cb.onMeasureUpdate(0, '0 pts');
        return;
      }
      pts.forEach(p => {
        L.circleMarker(p, { radius: 5, fillColor: '#FFFFFF', color: '#185A2B', weight: 2.5, fillOpacity: 1 }).addTo(this.measureLayer);
      });
      if (pts.length >= 2) {
        if (this.state.measureMode === 'area' && pts.length >= 3) {
          L.polygon(pts, { color: '#185A2B', weight: 2.2, fillColor: '#2A9047', fillOpacity: 0.2 }).addTo(this.measureLayer);
          const ha = this.computeAreaHectares(pts);
          const label = ha >= 100 ? `${(ha / 100).toFixed(2)} km² (${Math.round(ha)} ha)` : `${ha.toFixed(1)} ha (${(ha * 2.471).toFixed(1)} ac)`;
          this.cb.onMeasureUpdate(pts.length, label);
        } else {
          L.polyline(pts, { color: '#185A2B', weight: 2.5, dashArray: '5 4' }).addTo(this.measureLayer);
          let km = 0;
          for (let i = 1; i < pts.length; i++) {
            km += global.HFN_DATA.haversineKm(pts[i - 1].lat, pts[i - 1].lng, pts[i].lat, pts[i].lng);
          }
          this.cb.onMeasureUpdate(pts.length, `${km.toFixed(2)} km`);
        }
      } else {
        this.cb.onMeasureUpdate(1, 'Add next point');
      }
    }

    computeAreaHectares(latlngs) {
      // Spherical excess / planar projection approximation in hectares
      const R = 6378137;
      let area = 0;
      const n = latlngs.length;
      for (let i = 0; i < n; i++) {
        const p1 = latlngs[i];
        const p2 = latlngs[(i + 1) % n];
        area += ((p2.lng - p1.lng) * Math.PI / 180) *
                (2 + Math.sin(p1.lat * Math.PI / 180) + Math.sin(p2.lat * Math.PI / 180));
      }
      return Math.abs(area * R * R / 2) / 10000;
    }
  }

  global.HFN_MAP = { HfnMapController, SCALES, gwColor, phColor, getDistrictStyleValue };
})(window);
