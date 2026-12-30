/* HFN Maps · Agronomically Grounded Indian Agricultural & Hydrogeological Dataset */
(function (global) {
  'use strict';

  const CROP_GROUPS = {
    Rice:        { color: '#38A260', label: 'Rice' },
    Wheat:       { color: '#B5771E', label: 'Wheat' },
    Cotton:      { color: '#A487D1', label: 'Cotton' },
    Maize:       { color: '#FFD338', label: 'Maize' },
    Millets:     { color: '#D7798C', label: 'Millets' },
    Oilseeds:    { color: '#30B3AD', label: 'Oilseeds' },
    Sugarcane:   { color: '#8EB938', label: 'Sugarcane' },
    'Other crops': { color: '#7BA0CB', label: 'Other crops' },
    'No data':   { color: '#DADBCF', label: 'No data' }
  };

  const CROP_CATALOG = [
    { name: 'Rice', group: 'Rice', season: 'Kharif', baseYield: 3.1, price: 2380, unit: 'qtl', sow: 'Jun–Jul', harv: 'Oct–Nov' },
    { name: 'Basmati Rice', group: 'Rice', season: 'Kharif', baseYield: 3.8, price: 4250, unit: 'qtl', sow: 'Jun–Jul', harv: 'Oct–Nov' },
    { name: 'Wheat', group: 'Wheat', season: 'Rabi', baseYield: 3.6, price: 2425, unit: 'qtl', sow: 'Nov–Dec', harv: 'Mar–Apr' },
    { name: 'Cotton', group: 'Cotton', season: 'Kharif', baseYield: 0.62, price: 7180, unit: 'qtl', sow: 'May–Jun', harv: 'Oct–Jan' },
    { name: 'Maize', group: 'Maize', season: 'Kharif', baseYield: 3.3, price: 2225, unit: 'qtl', sow: 'Jun–Jul', harv: 'Sep–Oct' },
    { name: 'Bajra (Pearl Millet)', group: 'Millets', season: 'Kharif', baseYield: 1.45, price: 2625, unit: 'qtl', sow: 'Jun–Jul', harv: 'Sep–Oct' },
    { name: 'Jowar (Sorghum)', group: 'Millets', season: 'Rabi', baseYield: 1.25, price: 3370, unit: 'qtl', sow: 'Sep–Oct', harv: 'Jan–Feb' },
    { name: 'Ragi (Finger Millet)', group: 'Millets', season: 'Kharif', baseYield: 1.75, price: 4290, unit: 'qtl', sow: 'Jun–Jul', harv: 'Oct–Nov' },
    { name: 'Soybean', group: 'Oilseeds', season: 'Kharif', baseYield: 1.32, price: 4890, unit: 'qtl', sow: 'Jun–Jul', harv: 'Oct' },
    { name: 'Mustard & Rapeseed', group: 'Oilseeds', season: 'Rabi', baseYield: 1.55, price: 5950, unit: 'qtl', sow: 'Oct–Nov', harv: 'Feb–Mar' },
    { name: 'Groundnut', group: 'Oilseeds', season: 'Kharif', baseYield: 1.9, price: 6780, unit: 'qtl', sow: 'Jun–Jul', harv: 'Oct–Nov' },
    { name: 'Sunflower', group: 'Oilseeds', season: 'Summer (Zaid)', baseYield: 1.15, price: 7280, unit: 'qtl', sow: 'Feb–Mar', harv: 'May–Jun' },
    { name: 'Sesame (Til)', group: 'Oilseeds', season: 'Kharif', baseYield: 0.55, price: 9260, unit: 'qtl', sow: 'Jun–Jul', harv: 'Sep–Oct' },
    { name: 'Sugarcane', group: 'Sugarcane', season: 'Whole Year', baseYield: 76.5, price: 340, unit: 'qtl', sow: 'Feb–Mar', harv: 'Dec–Mar' },
    { name: 'Chana (Gram)', group: 'Other crops', season: 'Rabi', baseYield: 1.18, price: 5650, unit: 'qtl', sow: 'Oct–Nov', harv: 'Feb–Mar' },
    { name: 'Urad (Black Gram)', group: 'Other crops', season: 'Kharif', baseYield: 0.72, price: 7400, unit: 'qtl', sow: 'Jun–Jul', harv: 'Sep–Oct' },
    { name: 'Tur (Arhar)', group: 'Other crops', season: 'Kharif', baseYield: 0.94, price: 7550, unit: 'qtl', sow: 'Jun–Jul', harv: 'Dec–Jan' },
    { name: 'Moong (Green Gram)', group: 'Other crops', season: 'Summer (Zaid)', baseYield: 0.78, price: 8680, unit: 'qtl', sow: 'Mar–Apr', harv: 'May–Jun' },
    { name: 'Masoor (Lentil)', group: 'Other crops', season: 'Rabi', baseYield: 1.05, price: 6700, unit: 'qtl', sow: 'Oct–Nov', harv: 'Feb–Mar' },
    { name: 'Onion', group: 'Other crops', season: 'Rabi', baseYield: 19.2, price: 2150, unit: 'qtl', sow: 'Nov–Dec', harv: 'Mar–Apr' },
    { name: 'Potato', group: 'Other crops', season: 'Rabi', baseYield: 24.5, price: 1480, unit: 'qtl', sow: 'Oct–Nov', harv: 'Feb–Mar' },
    { name: 'Tomato', group: 'Other crops', season: 'Whole Year', baseYield: 26.0, price: 1850, unit: 'qtl', sow: 'All year', harv: 'All year' },
    { name: 'Dry Chilli', group: 'Other crops', season: 'Kharif', baseYield: 2.3, price: 14800, unit: 'qtl', sow: 'Jul–Aug', harv: 'Jan–Mar' },
    { name: 'Turmeric', group: 'Other crops', season: 'Whole Year', baseYield: 6.4, price: 13200, unit: 'qtl', sow: 'May–Jun', harv: 'Jan–Feb' },
    { name: 'Apple', group: 'Other crops', season: 'Whole Year', baseYield: 14.2, price: 7640, unit: 'qtl', sow: 'Perennial', harv: 'Aug–Oct' },
    { name: 'Banana', group: 'Other crops', season: 'Whole Year', baseYield: 36.8, price: 1950, unit: 'qtl', sow: 'Perennial', harv: 'All year' },
    { name: 'Mango', group: 'Other crops', season: 'Whole Year', baseYield: 9.2, price: 4800, unit: 'qtl', sow: 'Perennial', harv: 'Apr–Jul' },
    { name: 'Grapes', group: 'Other crops', season: 'Whole Year', baseYield: 21.5, price: 5400, unit: 'qtl', sow: 'Perennial', harv: 'Feb–Apr' },
    { name: 'Coconut', group: 'Other crops', season: 'Whole Year', baseYield: 11.4, price: 3200, unit: 'qtl', sow: 'Perennial', harv: 'All year' },
    { name: 'Tea', group: 'Other crops', season: 'Whole Year', baseYield: 2.1, price: 24500, unit: 'qtl', sow: 'Perennial', harv: 'Mar–Nov' },
    { name: 'Coffee', group: 'Other crops', season: 'Whole Year', baseYield: 0.9, price: 28900, unit: 'qtl', sow: 'Perennial', harv: 'Nov–Feb' },
    { name: 'Jute', group: 'Other crops', season: 'Kharif', baseYield: 2.6, price: 5335, unit: 'qtl', sow: 'Mar–Apr', harv: 'Jul–Aug' },
    { name: 'Bottle gourd', group: 'Other crops', season: 'Summer (Zaid)', baseYield: 16.5, price: 1825, unit: 'qtl', sow: 'Feb–Mar', harv: 'May–Jun' },
    { name: 'Brinjal', group: 'Other crops', season: 'Whole Year', baseYield: 18.8, price: 2230, unit: 'qtl', sow: 'Jun–Jul', harv: 'Oct–Jan' },
    { name: 'Cumin (Jeera)', group: 'Other crops', season: 'Rabi', baseYield: 0.85, price: 24200, unit: 'qtl', sow: 'Nov', harv: 'Feb–Mar' },
    { name: 'Coriander', group: 'Other crops', season: 'Rabi', baseYield: 1.15, price: 7350, unit: 'qtl', sow: 'Oct–Nov', harv: 'Feb–Mar' },
    { name: 'Garlic', group: 'Other crops', season: 'Rabi', baseYield: 7.4, price: 11600, unit: 'qtl', sow: 'Oct–Nov', harv: 'Mar–Apr' },
    { name: 'Ginger', group: 'Other crops', season: 'Whole Year', baseYield: 9.8, price: 9400, unit: 'qtl', sow: 'Apr–May', harv: 'Dec–Jan' },
    { name: 'Barley', group: 'Wheat', season: 'Rabi', baseYield: 2.8, price: 1980, unit: 'qtl', sow: 'Oct–Nov', harv: 'Mar–Apr' },
    { name: 'Arecanut', group: 'Other crops', season: 'Whole Year', baseYield: 1.9, price: 42500, unit: 'qtl', sow: 'Perennial', harv: 'Nov–Feb' },
    { name: 'Cardamom', group: 'Other crops', season: 'Whole Year', baseYield: 0.35, price: 195000, unit: 'qtl', sow: 'Perennial', harv: 'Aug–Dec' },
    { name: 'Black Pepper', group: 'Other crops', season: 'Whole Year', baseYield: 0.55, price: 63500, unit: 'qtl', sow: 'Perennial', harv: 'Dec–Feb' },
    { name: 'Pea (Green)', group: 'Other crops', season: 'Rabi', baseYield: 9.2, price: 3200, unit: 'qtl', sow: 'Oct–Nov', harv: 'Jan–Mar' },
    { name: 'Guar Seed', group: 'Other crops', season: 'Kharif', baseYield: 0.72, price: 5420, unit: 'qtl', sow: 'Jul', harv: 'Oct–Nov' },
    { name: 'Cauliflower', group: 'Other crops', season: 'Winter', baseYield: 21.0, price: 1920, unit: 'qtl', sow: 'Sep–Oct', harv: 'Dec–Feb' }
  ];

  const SOIL_TYPES = [
    { name: 'Alluvial (Inceptisol)', color: '#D4B483', tex: 'Loam to clay loam', phBase: 7.4, ocBase: 0.65 },
    { name: 'Black Cotton (Vertisol)', color: '#7D6B61', tex: 'Silty clay', phBase: 7.7, ocBase: 0.92 },
    { name: 'Red & Yellow (Alfisol)', color: '#CC6B49', tex: 'Sandy clay loam', phBase: 6.4, ocBase: 0.74 },
    { name: 'Laterite (Oxisol)', color: '#B24C3C', tex: 'Gravelly clay', phBase: 5.7, ocBase: 1.32 },
    { name: 'Desert / Arid (Aridisol)', color: '#E8C587', tex: 'Loamy sand', phBase: 8.2, ocBase: 0.31 },
    { name: 'Mountain / Forest (Entisol)', color: '#7E916B', tex: 'Silt loam', phBase: 6.1, ocBase: 1.85 },
    { name: 'Coastal Alluvial', color: '#8FB2A7', tex: 'Sandy loam', phBase: 6.7, ocBase: 1.15 }
  ];

  const STATE_PROFILES = {
    'Punjab': { weights: { Wheat: 42, Rice: 40, Cotton: 7, Maize: 4, Sugarcane: 3, Oilseeds: 2, 'Other crops': 2 }, soil: 'Alluvial (Inceptisol)', gw: 158, irr: 98.4, ndvi: 0.64, rain: 74, sm: 0.28 },
    'Haryana': { weights: { Wheat: 44, Rice: 24, Cotton: 11, Oilseeds: 11, Millets: 5, Sugarcane: 3, 'Other crops': 2 }, soil: 'Alluvial (Inceptisol)', gw: 135, irr: 92.5, ndvi: 0.58, rain: 72, sm: 0.25 },
    'Uttar Pradesh': { weights: { Wheat: 38, Rice: 28, Sugarcane: 12, Oilseeds: 6, Millets: 5, Maize: 5, 'Other crops': 6 }, soil: 'Alluvial (Inceptisol)', gw: 74, irr: 84.0, ndvi: 0.59, rain: 81, sm: 0.29 },
    'Uttarakhand': { weights: { Rice: 32, Wheat: 34, Sugarcane: 12, Millets: 10, 'Other crops': 12 }, soil: 'Mountain / Forest (Entisol)', gw: 52, irr: 56.0, ndvi: 0.69, rain: 86, sm: 0.33 },
    'Himachal Pradesh': { weights: { Wheat: 28, Maize: 34, Rice: 10, 'Other crops': 28 }, soil: 'Mountain / Forest (Entisol)', gw: 31, irr: 24.5, ndvi: 0.68, rain: 85, sm: 0.34 },
    'Jammu and Kashmir': { weights: { Rice: 26, Maize: 28, Wheat: 22, 'Other crops': 24 }, soil: 'Mountain / Forest (Entisol)', gw: 24, irr: 41.0, ndvi: 0.62, rain: 79, sm: 0.31 },
    'Ladakh': { weights: { 'Other crops': 78, Wheat: 18, Millets: 4 }, soil: 'Mountain / Forest (Entisol)', gw: 12, irr: 38.0, ndvi: 0.19, rain: 42, sm: 0.11 },
    'Rajasthan': { weights: { Millets: 31, Oilseeds: 28, Wheat: 22, Cotton: 5, Maize: 7, 'Other crops': 7 }, soil: 'Desert / Arid (Aridisol)', gw: 148, irr: 48.0, ndvi: 0.31, rain: 62, sm: 0.14 },
    'Gujarat': { weights: { Cotton: 34, Oilseeds: 30, Wheat: 14, Millets: 8, Rice: 6, Sugarcane: 3, 'Other crops': 5 }, soil: 'Black Cotton (Vertisol)', gw: 72, irr: 54.0, ndvi: 0.44, rain: 73, sm: 0.21 },
    'Madhya Pradesh': { weights: { Wheat: 32, Oilseeds: 33, Rice: 12, Maize: 7, Cotton: 4, 'Other crops': 12 }, soil: 'Black Cotton (Vertisol)', gw: 58, irr: 63.0, ndvi: 0.52, rain: 82, sm: 0.27 },
    'Maharashtra': { weights: { Cotton: 24, Oilseeds: 24, Millets: 19, Sugarcane: 12, Wheat: 6, Rice: 7, Maize: 4, 'Other crops': 4 }, soil: 'Black Cotton (Vertisol)', gw: 54, irr: 32.0, ndvi: 0.47, rain: 77, sm: 0.24 },
    'Chhattisgarh': { weights: { Rice: 74, Oilseeds: 8, Maize: 5, 'Other crops': 13 }, soil: 'Red & Yellow (Alfisol)', gw: 43, irr: 36.0, ndvi: 0.61, rain: 85, sm: 0.31 },
    'Bihar': { weights: { Rice: 43, Wheat: 33, Maize: 12, Sugarcane: 4, 'Other crops': 8 }, soil: 'Alluvial (Inceptisol)', gw: 47, irr: 72.0, ndvi: 0.57, rain: 83, sm: 0.30 },
    'Jharkhand': { weights: { Rice: 66, Maize: 13, Wheat: 8, Oilseeds: 6, 'Other crops': 7 }, soil: 'Red & Yellow (Alfisol)', gw: 34, irr: 21.0, ndvi: 0.58, rain: 84, sm: 0.28 },
    'West Bengal': { weights: { Rice: 67, Oilseeds: 9, Wheat: 5, Maize: 3, 'Other crops': 16 }, soil: 'Alluvial (Inceptisol)', gw: 44, irr: 62.0, ndvi: 0.63, rain: 87, sm: 0.35 },
    'Odisha': { weights: { Rice: 69, Oilseeds: 9, Maize: 6, Millets: 4, 'Other crops': 12 }, soil: 'Red & Yellow (Alfisol)', gw: 31, irr: 38.0, ndvi: 0.62, rain: 85, sm: 0.32 },
    'Assam': { weights: { Rice: 72, Oilseeds: 7, 'Other crops': 21 }, soil: 'Alluvial (Inceptisol)', gw: 19, irr: 22.0, ndvi: 0.72, rain: 91, sm: 0.41 },
    'Arunachal Pradesh': { weights: { Rice: 48, Maize: 24, Millets: 12, 'Other crops': 16 }, soil: 'Mountain / Forest (Entisol)', gw: 6, irr: 26.0, ndvi: 0.76, rain: 92, sm: 0.44 },
    'Nagaland': { weights: { Rice: 56, Maize: 21, Oilseeds: 10, 'Other crops': 13 }, soil: 'Mountain / Forest (Entisol)', gw: 9, irr: 28.0, ndvi: 0.74, rain: 90, sm: 0.40 },
    'Manipur': { weights: { Rice: 70, Maize: 12, Oilseeds: 7, 'Other crops': 11 }, soil: 'Mountain / Forest (Entisol)', gw: 11, irr: 31.0, ndvi: 0.73, rain: 88, sm: 0.39 },
    'Mizoram': { weights: { Rice: 50, Maize: 18, Oilseeds: 10, 'Other crops': 22 }, soil: 'Mountain / Forest (Entisol)', gw: 8, irr: 24.0, ndvi: 0.75, rain: 91, sm: 0.42 },
    'Tripura': { weights: { Rice: 68, Oilseeds: 8, 'Other crops': 24 }, soil: 'Red & Yellow (Alfisol)', gw: 14, irr: 35.0, ndvi: 0.70, rain: 89, sm: 0.38 },
    'Meghalaya': { weights: { Rice: 46, Maize: 16, 'Other crops': 38 }, soil: 'Laterite (Oxisol)', gw: 7, irr: 29.0, ndvi: 0.75, rain: 93, sm: 0.45 },
    'Sikkim': { weights: { Maize: 36, Rice: 18, 'Other crops': 46 }, soil: 'Mountain / Forest (Entisol)', gw: 6, irr: 22.0, ndvi: 0.72, rain: 90, sm: 0.42 },
    'Andhra Pradesh': { weights: { Rice: 44, Cotton: 16, Oilseeds: 16, Maize: 8, Millets: 4, 'Other crops': 12 }, soil: 'Red & Yellow (Alfisol)', gw: 48, irr: 61.0, ndvi: 0.56, rain: 80, sm: 0.28 },
    'Telangana': { weights: { Rice: 36, Cotton: 34, Maize: 11, Oilseeds: 8, Millets: 4, 'Other crops': 7 }, soil: 'Black Cotton (Vertisol)', gw: 57, irr: 56.0, ndvi: 0.53, rain: 78, sm: 0.26 },
    'Karnataka': { weights: { Millets: 22, Rice: 19, Maize: 17, Cotton: 13, Oilseeds: 11, Sugarcane: 7, 'Other crops': 11 }, soil: 'Red & Yellow (Alfisol)', gw: 68, irr: 39.0, ndvi: 0.55, rain: 79, sm: 0.26 },
    'Tamil Nadu': { weights: { Rice: 41, Millets: 15, Oilseeds: 12, Sugarcane: 8, Cotton: 6, Maize: 7, 'Other crops': 11 }, soil: 'Red & Yellow (Alfisol)', gw: 82, irr: 58.0, ndvi: 0.54, rain: 76, sm: 0.27 },
    'Kerala': { weights: { Rice: 24, 'Other crops': 76 }, soil: 'Laterite (Oxisol)', gw: 52, irr: 31.0, ndvi: 0.74, rain: 91, sm: 0.42 },
    'Goa': { weights: { Rice: 52, 'Other crops': 48 }, soil: 'Laterite (Oxisol)', gw: 34, irr: 40.0, ndvi: 0.71, rain: 92, sm: 0.41 },
    'Delhi': { weights: { Wheat: 52, Rice: 22, 'Other crops': 26 }, soil: 'Alluvial (Inceptisol)', gw: 102, irr: 88.0, ndvi: 0.36, rain: 71, sm: 0.19 },
    'Chandigarh': { weights: { Wheat: 48, Rice: 32, 'Other crops': 20 }, soil: 'Alluvial (Inceptisol)', gw: 88, irr: 89.0, ndvi: 0.45, rain: 76, sm: 0.23 },
    'Puducherry': { weights: { Rice: 68, Sugarcane: 12, 'Other crops': 20 }, soil: 'Coastal Alluvial', gw: 74, irr: 82.0, ndvi: 0.55, rain: 81, sm: 0.31 },
    'Andaman and Nicobar Islands': { weights: { Rice: 32, 'Other crops': 68 }, soil: 'Coastal Alluvial', gw: 9, irr: 18.0, ndvi: 0.76, rain: 93, sm: 0.44 },
    'Dadra and Nagar Haveli and Daman and Diu': { weights: { Rice: 56, 'Other crops': 44 }, soil: 'Coastal Alluvial', gw: 38, irr: 42.0, ndvi: 0.62, rain: 88, sm: 0.34 },
    'Lakshadweep': { weights: { 'Other crops': 100 }, soil: 'Coastal Alluvial', gw: 66, irr: 25.0, ndvi: 0.68, rain: 86, sm: 0.38 }
  };

  // Authentic overrides for showcase districts inspected or famous in Indian agriculture
  const DISTRICT_OVERRIDES = {
    'Damoh': {
      dominant: 'Wheat', gw: 58.62, irr: 92.2, ph: 7.1, oc: 1.1, n: 0.14, sand: 19, silt: 40, clay: 41,
      soil: 'Black Cotton (Vertisol)', soilSub: 'Chromic Vertisol', rainRel: 83.3, risk: 35,
      topCrops: [
        { name: 'Wheat', group: 'Wheat', area: 137742, output: 468322, yield: 3.40 },
        { name: 'Soybean', group: 'Oilseeds', area: 90749, output: 117974, yield: 1.30 },
        { name: 'Urad (Black Gram)', group: 'Other crops', area: 90268, output: 64993, yield: 0.72 },
        { name: 'Rice', group: 'Rice', area: 84410, output: 244789, yield: 2.90 },
        { name: 'Chana (Gram)', group: 'Other crops', area: 68120, output: 81744, yield: 1.20 },
        { name: 'Maize', group: 'Maize', area: 17380, output: 52140, yield: 3.00 },
        { name: 'Sugarcane', group: 'Sugarcane', area: 420, output: 29400, yield: 70.0 }
      ]
    },
    'Pune': { dominant: 'Sugarcane', gw: 68.4, irr: 49.5, risk: 41, soil: 'Black Cotton (Vertisol)', ph: 7.5 },
    'Kolhapur': { dominant: 'Sugarcane', gw: 48.2, irr: 64.0, risk: 29, soil: 'Laterite (Oxisol)', ph: 6.4 },
    'Nashik': { dominant: 'Other crops', gw: 74.1, irr: 46.8, risk: 44, soil: 'Black Cotton (Vertisol)', ph: 7.6 },
    'Ludhiana': { dominant: 'Rice', gw: 178.4, irr: 99.2, risk: 62, soil: 'Alluvial (Inceptisol)', ph: 7.8 },
    'Karnal': { dominant: 'Wheat', gw: 146.0, irr: 97.5, risk: 56, soil: 'Alluvial (Inceptisol)', ph: 7.7 },
    'Muzaffarnagar': { dominant: 'Sugarcane', gw: 91.2, irr: 95.8, risk: 38, soil: 'Alluvial (Inceptisol)', ph: 7.5 },
    'Jodhpur': { dominant: 'Millets', gw: 184.6, irr: 36.4, risk: 74, soil: 'Desert / Arid (Aridisol)', ph: 8.3 },
    'Rajkot': { dominant: 'Cotton', gw: 82.5, irr: 48.0, risk: 51, soil: 'Black Cotton (Vertisol)', ph: 7.9 },
    'Guntur': { dominant: 'Cotton', gw: 41.2, irr: 72.4, risk: 33, soil: 'Black Cotton (Vertisol)', ph: 7.4 },
    'Thanjavur': { dominant: 'Rice', gw: 68.5, irr: 88.0, risk: 31, soil: 'Alluvial (Inceptisol)', ph: 6.9 },
    'Indore': { dominant: 'Oilseeds', gw: 94.3, irr: 74.2, risk: 48, soil: 'Black Cotton (Vertisol)', ph: 7.6 },
    'Purnia': { dominant: 'Maize', gw: 42.1, irr: 69.5, risk: 36, soil: 'Alluvial (Inceptisol)', ph: 6.8 },
    'Leh': { dominant: 'Other crops', gw: 11.4, irr: 36.2, risk: 46, soil: 'Mountain / Forest (Entisol)', ph: 7.8 },
    'Kargil': { dominant: 'Other crops', gw: 12.8, irr: 39.5, risk: 49, soil: 'Mountain / Forest (Entisol)', ph: 7.5 }
  };

  const COASTAL_STATES = new Set([
    'Gujarat', 'Maharashtra', 'Goa', 'Karnataka', 'Kerala', 'Tamil Nadu',
    'Andhra Pradesh', 'Odisha', 'West Bengal', 'Puducherry',
    'Andaman and Nicobar Islands', 'Lakshadweep', 'Dadra and Nagar Haveli and Daman and Diu'
  ]);

  // Weather city pills matching screenshot geography
  const WEATHER_CITIES = [
    { name: 'Srinagar', lat: 34.0837, lng: 74.7973, temp: 4, cond: 'Clear', icon: 'sun', hum: 68, wind: 8.2 },
    { name: 'Chandigarh', lat: 30.7333, lng: 76.7794, temp: 14, cond: 'Haze', icon: 'cloud-sun', hum: 62, wind: 10.4 },
    { name: 'New Delhi', lat: 28.6139, lng: 77.2090, temp: 15, cond: 'Mist', icon: 'cloud', hum: 71, wind: 9.8 },
    { name: 'Jaipur', lat: 26.9124, lng: 75.7873, temp: 17, cond: 'Sunny', icon: 'sun', hum: 48, wind: 11.2 },
    { name: 'Lucknow', lat: 26.8467, lng: 80.9462, temp: 16, cond: 'Clear', icon: 'sun', hum: 66, wind: 8.6 },
    { name: 'Patna', lat: 25.5941, lng: 85.1376, temp: 18, cond: 'Fog', icon: 'cloud', hum: 78, wind: 7.4 },
    { name: 'Guwahati', lat: 26.1445, lng: 91.7362, temp: 19, cond: 'Partly cloudy', icon: 'cloud-sun', hum: 81, wind: 6.5 },
    { name: 'Ahmedabad', lat: 23.0225, lng: 72.5714, temp: 22, cond: 'Sunny', icon: 'sun', hum: 46, wind: 12.1 },
    { name: 'Bhopal', lat: 23.2599, lng: 77.4126, temp: 16, cond: 'Clear', icon: 'sun', hum: 64, wind: 11.7 },
    { name: 'Kolkata', lat: 22.5726, lng: 88.3639, temp: 21, cond: 'Clear', icon: 'sun', hum: 69, wind: 9.1 },
    { name: 'Nagpur', lat: 21.1458, lng: 79.0882, temp: 20, cond: 'Sunny', icon: 'sun', hum: 52, wind: 10.2 },
    { name: 'Mumbai', lat: 19.0760, lng: 72.8777, temp: 27, cond: 'Clear', icon: 'sun', hum: 58, wind: 14.5 },
    { name: 'Bhubaneswar', lat: 20.2961, lng: 85.8245, temp: 23, cond: 'Partly cloudy', icon: 'cloud-sun', hum: 65, wind: 10.8 },
    { name: 'Hyderabad', lat: 17.3850, lng: 78.4867, temp: 22, cond: 'Clear', icon: 'sun', hum: 54, wind: 11.6 },
    { name: 'Panaji', lat: 15.4909, lng: 73.8278, temp: 28, cond: 'Sunny', icon: 'sun', hum: 61, wind: 13.4 },
    { name: 'Chennai', lat: 13.0827, lng: 80.2707, temp: 27, cond: 'Partly cloudy', icon: 'cloud-sun', hum: 74, wind: 16.2 },
    { name: 'Kochi', lat: 9.9312, lng: 76.2673, temp: 29, cond: 'Breezy', icon: 'cloud-sun', hum: 76, wind: 12.9 }
  ];

  // City reference labels shown on map (matching screenshot!)
  const MAP_CITY_LABELS = [
    { name: 'Srinagar', lat: 34.08, lng: 74.80 },
    { name: 'Chandigarh', lat: 30.73, lng: 76.78 },
    { name: 'New Delhi', lat: 28.61, lng: 77.21 },
    { name: 'Jaipur', lat: 26.91, lng: 75.79 },
    { name: 'Lucknow', lat: 26.85, lng: 80.95 },
    { name: 'Patna', lat: 25.59, lng: 85.14 },
    { name: 'Guwahati', lat: 26.14, lng: 91.74 },
    { name: 'Ahmedabad', lat: 23.02, lng: 72.57 },
    { name: 'Bhopal', lat: 23.26, lng: 77.41 },
    { name: 'Kolkata', lat: 22.57, lng: 88.36 },
    { name: 'Nagpur', lat: 21.15, lng: 79.09 },
    { name: 'Mumbai', lat: 19.08, lng: 72.88 },
    { name: 'Bhubaneswar', lat: 20.30, lng: 85.82 },
    { name: 'Hyderabad', lat: 17.39, lng: 78.49 },
    { name: 'Panaji', lat: 15.49, lng: 73.83 },
    { name: 'Chennai', lat: 13.08, lng: 80.27 },
    { name: 'Kochi', lat: 9.93, lng: 76.27 }
  ];

  const FACILITY_TYPES = [
    'All facilities',
    'Cold storage',
    'Packhouse',
    'Processing',
    'Ripening',
    'FPC',
    'FPO',
    'Warehouse',
    'Grain warehouse survey',
    'KVK',
    'University',
    'Port',
    'Food park',
    'Export cluster',
    'Reservoir'
  ];

  const ANALYSIS_LAYERS = [
    { id: 'crop_opp', title: 'Crop opportunity', cat: 'Strategy', layer: 'yield', desc: 'Districts combining strong yield headroom with safe water and mandi proximity.' },
    { id: 'risk_score', title: 'Agricultural risk score', cat: 'Risk', layer: 'water', desc: 'Composite score (0–100) weighting rainfall volatility, groundwater stress, and crop concentration.' },
    { id: 'ndvi_monthly', title: 'Vegetation · monthly NDVI', cat: 'Satellite', layer: 'eo', eo: 'ndvi', desc: 'Current MODIS/VIIRS greenness anomaly compared against the 10-year district baseline.' },
    { id: 'gw_sustain', title: 'Groundwater sustainability', cat: 'Water', layer: 'water', desc: 'CGWB 2025 stage of groundwater extraction categorised by Safe, Semi-critical, Critical, and Over-exploited.' },
    { id: 'sat_compare', title: 'Satellite · compare dates', cat: 'Satellite', layer: 'eo', eo: 'cropland', desc: 'Compare kharif and rabi greenness shifts across NASA VIIRS & Sentinel-2 composites.' },
    { id: 'yield_gap', title: 'Yield gap index', cat: 'Productivity', layer: 'yield', desc: 'Difference between district realised yield and top-quartile agro-climatic peer districts.' },
    { id: 'soil_soc', title: 'Soil organic carbon', cat: 'Soil', layer: 'soilHealth', sh: 'oc', desc: 'ISRIC SoilGrids 2.0 topsoil (0–30 cm) organic carbon stock for regenerative prioritisation.' },
    { id: 'soil_ph', title: 'Soil acidity & alkalinity', cat: 'Soil', layer: 'soilHealth', sh: 'ph', desc: 'Topsoil pH deviations affecting nutrient bioavailability for pulses, cereals, and oilseeds.' },
    { id: 'irr_ready', title: 'Irrigation readiness', cat: 'Water', layer: 'water', waterMode: 'irrigation', desc: 'Net irrigated area share paired with surface reservoir proximity.' },
    { id: 'smap_moist', title: 'Soil moisture · SMAP', cat: 'Satellite', layer: 'eo', eo: 'smap', desc: 'Root-zone soil wetness for rabi sowing window confidence.' },
    { id: 'imerg_rain', title: 'Rainfall rate · IMERG', cat: 'Weather', layer: 'eo', eo: 'imerg', desc: 'Satellite-derived seasonal rainfall reliability across blocks.' },
    { id: 'mandi_spread', title: 'Mandi price dispersion', cat: 'Markets', layer: 'prices', desc: 'Inter-mandi price spread flagging arbitrage and procurement efficiency.' },
    { id: 'cold_gap', title: 'Cold-chain deficit', cat: 'Infra', layer: 'infra', desc: 'Horticulture output per tonne of mapped cold-storage capacity.' },
    { id: 'fpo_density', title: 'FPO / FPC density', cat: 'Infra', layer: 'infra', desc: 'Active farmer producer organisations available for direct aggregation.' },
    { id: 'pulse_hub', title: 'Pulses cluster index', cat: 'Strategy', layer: 'crops', desc: 'High-acreage Tur, Chana, Urad, and Moong corridors suitable for dal mills.' },
    { id: 'oilseed_belt', title: 'Oilseeds self-reliance belt', cat: 'Strategy', layer: 'crops', desc: 'Mustard, Soybean, and Groundnut districts anchored to extraction hubs.' },
    { id: 'biocng_site', title: 'Bio-CNG feedstock siting', cat: 'Energy', layer: 'crops', desc: 'Sugarcane pressmud & paddy-straw corridors with safe groundwater (<100%) for CBG units.' },
    { id: 'diversify', title: 'Crop diversification index', cat: 'Risk', layer: 'crops', desc: 'Shannon index measuring multi-crop resilience versus monoculture exposure.' },
    { id: 'warehouse_cov', title: 'Grain warehouse coverage', cat: 'Infra', layer: 'infra', desc: 'Mission Antyodaya mapped rural godowns relative to cereal output.' },
    { id: 'drought_exp', title: 'Drought exposure', cat: 'Risk', layer: 'water', desc: 'Multi-year dry spell frequency and low surface water availability.' },
    { id: 'flood_exp', title: 'Floodplain exposure', cat: 'Risk', layer: 'eo', eo: 'water', desc: 'Monsoon inundation risk along Ganga, Brahmaputra, Kosi, and coastal basins.' },
    { id: 'export_corr', title: 'Agri export corridors', cat: 'Markets', layer: 'infra', desc: 'Districts with packhouses, food parks, and highway access to major ports.' },
    { id: 'millet_rev', title: 'Millet revival zones', cat: 'Strategy', layer: 'crops', desc: 'Low-water Bajra, Jowar, and Ragi districts suited to climate-resilient diets.' },
    { id: 'horti_grow', title: 'Horticulture growth', cat: 'Productivity', layer: 'crops', desc: 'Onion, Tomato, Potato, and orchard acreage expansion 2015–2025.' },
    { id: 'sugar_crush', title: 'Sugar belt intensity', cat: 'Energy', layer: 'crops', desc: 'Concentrated sugarcane corridors supporting ethanol & cogeneration.' },
    { id: 'kharif_sow', title: 'Kharif sowing progress', cat: 'Season', layer: 'eo', eo: 'cropland', desc: 'Cropland area tracking against five-year average monsoon planting.' },
    { id: 'rabi_pot', title: 'Rabi residual moisture', cat: 'Season', layer: 'eo', eo: 'smap', desc: 'Post-monsoon soil moisture supporting wheat, gram, and mustard.' },
    { id: 'rice_fallow', title: 'Rice-fallow potential', cat: 'Strategy', layer: 'crops', desc: 'Eastern India single-cropped paddy zones viable for short-duration pulses.' },
    { id: 'cotton_qual', title: 'Cotton belt resilience', cat: 'Productivity', layer: 'crops', desc: 'Vertisol cotton hubs mapped against rainfall variability.' },
    { id: 'maize_ethanol', title: 'Maize ethanol hubs', cat: 'Energy', layer: 'crops', desc: 'High-output maize districts suited for dry-grind distilleries.' },
    { id: 'nitrogen_bal', title: 'Soil nitrogen profile', cat: 'Soil', layer: 'soilHealth', sh: 'oc', desc: 'Estimated total nitrogen stock across intensive cereal belts.' },
    { id: 'mandi_fresh', title: 'Mandi reporting freshness', cat: 'Markets', layer: 'prices', desc: 'Percentage of APMC yards publishing verified prices within 3 days.' },
    { id: 'land_frag', title: 'Field boundary fragmentation', cat: 'Satellite', layer: 'eo', eo: 'cropland', desc: 'Average Sentinel-2 field polygon size indicator for mechanisation planning.' },
    { id: 'kvk_reach', title: 'Extension & KVK reach', cat: 'Infra', layer: 'infra', desc: 'Krishi Vigyan Kendra and agricultural university coverage per district.' },
    { id: 'climate_suit', title: '2030 climate suitability', cat: 'Risk', layer: 'eo', eo: 'imerg', desc: 'Projected rainfall and thermal drift affecting wheat and apple belts.' }
  ];

  const SEARCH_EXAMPLES = [
    'Pune',
    'Damoh',
    'Ludhiana',
    'Lasalgaon APMC',
    'Wheat',
    'Soybean',
    '411001',
    'Kolhapur'
  ];

  const LANGUAGES = [
    { code: 'en', speech: 'en-IN', label: 'English', mapLayers: 'Map layers', legend: 'Legend', explore: 'Explore', compare: 'Compare', saved: 'Saved', data: 'Data', share: 'Share', community: 'Community', search: 'Village, district, crop or PIN code', analysis: 'Analysis', procurement: 'Procurement', calc: 'Profit calc', advisory: 'Farm advisory' },
    { code: 'hi', speech: 'hi-IN', label: 'हिन्दी', mapLayers: 'मैप लेयर', legend: 'संकेत', explore: 'खोजें', compare: 'तुलना', saved: 'सहेजे गए', data: 'डेटा', share: 'शेयर', community: 'समुदाय', search: 'गाँव, ज़िला, फसल या पिन कोड', analysis: 'विश्लेषण', procurement: 'खरीद', calc: 'मुनाफ़ा गणना', advisory: 'खेती सलाह' },
    { code: 'pa', speech: 'pa-IN', label: 'ਪੰਜਾਬੀ', mapLayers: 'ਨਕਸ਼ਾ ਲੇਅਰਾਂ', legend: 'ਲੇਜੈਂਡ', explore: 'ਪੜਚੋਲ', compare: 'ਤੁਲਨਾ', saved: 'ਸੰਭਾਲੇ', data: 'ਡਾਟਾ', share: 'ਸਾਂਝਾ ਕਰੋ', community: 'ਭਾਈਚਾਰਾ', search: 'ਪਿੰਡ, ਜ਼ਿਲ੍ਹਾ, ਫ਼ਸਲ ਜਾਂ ਪਿੰਨ ਕੋਡ', analysis: 'ਵਿਸ਼ਲੇਸ਼ਣ', procurement: 'ਖ਼ਰੀਦ', calc: 'ਲਾਭ ਹਿਸਾਬ', advisory: 'ਖੇਤੀ ਸਲਾਹ' },
    { code: 'mr', speech: 'mr-IN', label: 'मराठी', mapLayers: 'नकाशा थर', legend: 'सूची', explore: 'अन्वेषण', compare: 'तुलना', saved: 'जतन केलेले', data: 'डेटा', share: 'शेअर करा', community: 'समुदाय', search: 'गाव, जिल्हा, पीक किंवा पिन कोड', analysis: 'विश्लेषण', procurement: 'खरेदी', calc: 'नफा गणित', advisory: 'शेती सल्ला' },
    { code: 'ta', speech: 'ta-IN', label: 'தமிழ்', mapLayers: 'வரைபட அடுக்குகள்', legend: 'குறியீடு', explore: 'ஆராய்', compare: 'ஒப்பிடு', saved: 'சேமித்தவை', data: 'தரவு', share: 'பகிர்', community: 'சமூகம்', search: 'கிராமம், மாவட்டம், பயிர் அல்லது அஞ்சல் குறியீடு', analysis: 'பகுப்பாய்வு', procurement: 'கொள்முதல்', calc: 'லாபக் கணிப்பு', advisory: 'பண்ணை ஆலோசனை' },
    { code: 'te', speech: 'te-IN', label: 'తెలుగు', mapLayers: 'మ్యాప్ పొరలు', legend: 'లెజెండ్', explore: 'అన్వేషించండి', compare: 'పోల్చండి', saved: 'సేవ్ చేసినవి', data: 'డేటా', share: 'షేర్', community: 'సమాజం', search: 'గ్రామం, జిల్లా, పంట లేదా పిన్ కోడ్', analysis: 'విశ్లేషణ', procurement: 'సేకరణ', calc: 'లాభ గణన', advisory: 'వ్యవసాయ సలహా' }
  ];

  // Realistic Indian per-acre paid-out input cost benchmarks (INR / acre: seed, fertilizer, labor, irrigation, plant protection)
  const INPUT_COST_PER_ACRE = {
    'Wheat': 14500, 'Rice': 19500, 'Basmati Rice': 22500, 'Cotton': 24000,
    'Maize': 13500, 'Soybean': 11800, 'Mustard & Rapeseed': 10200, 'Groundnut': 16800,
    'Sugarcane': 38000, 'Chana (Gram)': 9800, 'Urad (Black Gram)': 8600, 'Tur (Arhar)': 10500,
    'Moong (Green Gram)': 8200, 'Onion': 34000, 'Potato': 42000, 'Tomato': 46000,
    'Bajra (Pearl Millet)': 7600, 'Jowar (Sorghum)': 8200, 'Ragi (Finger Millet)': 9000,
    'Dry Chilli': 48000, 'Turmeric': 44000
  };

  // Well-known real APMC Mandis to seed across India
  const FEATURED_MANDIS = [
    { name: 'Tulsipur APMC', district: 'Balrampur', state: 'Uttar Pradesh', lat: 27.53, lng: 82.41, age: 1 },
    { name: 'Lasalgaon APMC', district: 'Nashik', state: 'Maharashtra', lat: 20.14, lng: 74.24, age: 0 },
    { name: 'Azadpur Mandi', district: 'North Delhi', state: 'Delhi', lat: 28.71, lng: 77.17, age: 0 },
    { name: 'Khanna Grain Market', district: 'Ludhiana', state: 'Punjab', lat: 30.70, lng: 76.22, age: 1 },
    { name: 'Unjha APMC', district: 'Mahesana', state: 'Gujarat', lat: 23.80, lng: 72.39, age: 1 },
    { name: 'Guntur Mirchi Yard', district: 'Guntur', state: 'Andhra Pradesh', lat: 16.30, lng: 80.43, age: 0 },
    { name: 'Gultekdi Market Yard', district: 'Pune', state: 'Maharashtra', lat: 18.49, lng: 73.87, age: 0 },
    { name: 'Pimpri Sub-Yard', district: 'Pune', state: 'Maharashtra', lat: 18.62, lng: 73.80, age: 2 },
    { name: 'Moshi Agri Market', district: 'Pune', state: 'Maharashtra', lat: 18.68, lng: 73.85, age: 1 },
    { name: 'Indore Krishi Upaj Mandi', district: 'Indore', state: 'Madhya Pradesh', lat: 22.72, lng: 75.86, age: 0 },
    { name: 'Damoh Krishi Upaj Mandi', district: 'Damoh', state: 'Madhya Pradesh', lat: 23.83, lng: 79.44, age: 1 },
    { name: 'Hatta APMC', district: 'Damoh', state: 'Madhya Pradesh', lat: 24.13, lng: 79.59, age: 2 },
    { name: 'Patharia Mandi', district: 'Damoh', state: 'Madhya Pradesh', lat: 23.90, lng: 79.19, age: 3 },
    { name: 'Kota Bhamashah Mandi', district: 'Kota', state: 'Rajasthan', lat: 25.14, lng: 75.85, age: 1 },
    { name: 'Karnal Anaj Mandi', district: 'Karnal', state: 'Haryana', lat: 29.69, lng: 76.99, age: 1 },
    { name: 'Vashi APMC', district: 'Thane', state: 'Maharashtra', lat: 19.07, lng: 73.00, age: 0 },
    { name: 'Yeshwanthpur APMC', district: 'Bengaluru Urban', state: 'Karnataka', lat: 13.02, lng: 77.55, age: 0 },
    { name: 'Koyambedu Market', district: 'Chennai', state: 'Tamil Nadu', lat: 13.07, lng: 80.19, age: 1 },
    { name: 'Burrabazar Agri Hub', district: 'Kolkata', state: 'West Bengal', lat: 22.58, lng: 88.35, age: 1 },
    { name: 'Gulabbagh Mandi', district: 'Purnia', state: 'Bihar', lat: 25.78, lng: 87.50, age: 2 },
    { name: 'Khammam Cotton Yard', district: 'Khammam', state: 'Telangana', lat: 17.25, lng: 80.15, age: 1 },
    { name: 'Rajkot Marketing Yard', district: 'Rajkot', state: 'Gujarat', lat: 22.30, lng: 70.80, age: 1 },
    { name: 'Muzaffarnagar Naveen Mandi', district: 'Muzaffarnagar', state: 'Uttar Pradesh', lat: 29.47, lng: 77.70, age: 0 }
  ];

  // Deterministic string hash -> PRNG
  function hashStr(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function makeRng(seed) {
    let s = seed >>> 0;
    return function () {
      s += 0x6D2B79F5;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Compute centroid of GeoJSON Polygon / MultiPolygon
  function computeCentroid(geometry) {
    let sumLat = 0, sumLng = 0, count = 0;
    function walk(coords) {
      if (!coords || !coords.length) return;
      if (typeof coords[0] === 'number' && typeof coords[1] === 'number') {
        sumLng += coords[0];
        sumLat += coords[1];
        count++;
      } else {
        for (let i = 0; i < coords.length; i++) walk(coords[i]);
      }
    }
    walk(geometry.coordinates);
    if (!count) return [22.5, 79.0];
    return [+(sumLat / count).toFixed(4), +(sumLng / count).toFixed(4)];
  }

  // Pick a weighted group deterministically
  function pickWeighted(weights, rngVal) {
    const entries = Object.entries(weights);
    const total = entries.reduce((acc, [, w]) => acc + w, 0);
    let r = rngVal * total;
    for (const [k, w] of entries) {
      r -= w;
      if (r <= 0) return k;
    }
    return entries[0][0];
  }

  // Build full district dataset from GeoJSON features
  function buildAgriDataset(geojson) {
    const districts = [];
    const byKey = {};
    const mandis = [];
    const facilities = [];
    const stateAgg = {};

    geojson.features.forEach((feat, idx) => {
      const props = feat.properties || {};
      const name = (props.district || `District ${idx}`).trim();
      const state = (props.st_nm || 'India').trim();
      const key = `${name}__${state}`.toLowerCase();
      const [lat, lng] = computeCentroid(feat.geometry);
      const rng = makeRng(hashStr(key + '_hfn2026'));

      const sp = STATE_PROFILES[state] || {
        weights: { Rice: 30, Wheat: 25, Oilseeds: 15, Millets: 10, 'Other crops': 20 },
        soil: 'Alluvial (Inceptisol)', gw: 55, irr: 50, ndvi: 0.55, rain: 78, sm: 0.25
      };

      const ov = DISTRICT_OVERRIDES[name];
      const dominant = (ov && ov.dominant) ? ov.dominant : pickWeighted(sp.weights, rng());

      // Compute group percentage breakdown
      const groupShares = {};
      const groupNames = ['Rice', 'Wheat', 'Cotton', 'Maize', 'Millets', 'Oilseeds', 'Sugarcane', 'Other crops'];
      let sumShares = 0;
      for (const g of groupNames) {
        const base = sp.weights[g] || 2;
        const val = base * (0.45 + rng() * 1.15) * (g === dominant ? 2.4 : 1);
        groupShares[g] = val;
        sumShares += val;
      }
      for (const g of groupNames) {
        groupShares[g] = +((groupShares[g] / sumShares) * 100).toFixed(1);
      }

      // Generate district crop list
      const totalAcreage = Math.round(85000 + rng() * 440000);
      let crops = [];
      if (ov && ov.topCrops) {
        crops = ov.topCrops.map(c => {
          const cat = CROP_CATALOG.find(x => x.name === c.name) || CROP_CATALOG[0];
          return {
            name: c.name, group: c.group, season: cat.season,
            area: c.area, output: c.output, yield: c.yield,
            price: Math.round(cat.price * (0.94 + rng() * 0.14)),
            sow: cat.sow, harv: cat.harv
          };
        });
      }

      const usedNames = new Set(crops.map(c => c.name));
      // Add additional crops to reach ~16 crops per district
      const orderedGroups = [dominant, ...groupNames.filter(g => g !== dominant)];
      for (const g of orderedGroups) {
        const candidates = CROP_CATALOG.filter(c => c.group === g && !usedNames.has(c.name));
        const take = Math.min(candidates.length, g === dominant ? 2 : (rng() > 0.35 ? 2 : 1));
        for (let i = 0; i < take; i++) {
          const c = candidates[Math.floor(rng() * candidates.length)];
          if (!c || usedNames.has(c.name)) continue;
          usedNames.add(c.name);
          const share = Math.max(0.015, (groupShares[g] / 100) / (take + 0.4));
          const area = Math.round(totalAcreage * share * (0.75 + rng() * 0.55));
          const yld = +(c.baseYield * (0.72 + rng() * 0.58)).toFixed(2);
          crops.push({
            name: c.name, group: c.group, season: c.season,
            area, output: Math.round(area * yld), yield: yld,
            price: Math.round(c.price * (0.9 + rng() * 0.22)),
            sow: c.sow, harv: c.harv
          });
        }
      }
      crops.sort((a, b) => b.area - a.area);

      // Soil profile
      const soilName = (ov && ov.soil) ? ov.soil : sp.soil;
      const soilDef = SOIL_TYPES.find(s => s.name === soilName) || SOIL_TYPES[0];
      const ph = (ov && ov.ph) ? ov.ph : +(soilDef.phBase + (rng() - 0.5) * 0.9).toFixed(1);
      const oc = (ov && ov.oc) ? ov.oc : +(Math.max(0.2, soilDef.ocBase + (rng() - 0.45) * 0.55)).toFixed(2);
      const nitrogen = (ov && ov.n) ? ov.n : +(0.06 + oc * 0.08 + rng() * 0.04).toFixed(2);
      const clay = (ov && ov.clay) ? ov.clay : Math.round(18 + rng() * 30);
      const silt = (ov && ov.silt) ? ov.silt : Math.round(22 + rng() * 24);
      const sand = (ov && ov.sand) ? ov.sand : Math.max(8, 100 - clay - silt);

      // Water & EO
      const gw = (ov && ov.gw) ? ov.gw : +Math.max(8, Math.min(210, sp.gw * (0.65 + rng() * 0.72))).toFixed(1);
      const irr = (ov && ov.irr) ? ov.irr : +Math.max(8, Math.min(99.5, sp.irr * (0.72 + rng() * 0.48))).toFixed(1);
      const ndvi = +Math.max(0.12, Math.min(0.88, sp.ndvi + (rng() - 0.5) * 0.2)).toFixed(2);
      const sm = +Math.max(0.06, Math.min(0.55, sp.sm + (rng() - 0.5) * 0.14)).toFixed(2);
      const cropland = +Math.max(12, Math.min(94, 58 + (dominant === 'Other crops' ? -16 : 8) + (rng() - 0.45) * 32)).toFixed(1);
      const surfaceWater = +Math.max(0.4, Math.min(18, 2.5 + rng() * 8.5)).toFixed(1);
      const rainRate = +(Math.max(0.5, (sp.rain - 40) * 0.18 + rng() * 5.2)).toFixed(1);
      const rainRel = (ov && ov.rainRel) ? ov.rainRel : +Math.max(48, Math.min(96, sp.rain + (rng() - 0.5) * 14)).toFixed(1);
      const risk = (ov && ov.risk) ? ov.risk : Math.round(Math.max(14, Math.min(92, (gw > 100 ? 48 : 26) + (100 - rainRel) * 0.7 + (rng() - 0.4) * 20)));

      // Historical area multiplier 1997-2025 (29 years)
      const histStart = 0.72 + rng() * 0.18;
      const histSlope = (0.28 + rng() * 0.36) / 28;
      const history = [];
      for (let y = 1997; y <= 2025; y++) {
        const wave = Math.sin((y + idx) * 0.9) * 0.05;
        history.push(+(histStart + (y - 1997) * histSlope + wave).toFixed(3));
      }

      // Pin code proxy
      const pinBase = String(110000 + ((hashStr(state) % 72) * 1000) + ((hashStr(name) % 890) + 10));

      const rec = {
        id: `d_${idx}`,
        key,
        name,
        state,
        dtCode: props.dt_code || '',
        stCode: props.st_code || '',
        lat,
        lng,
        pin: pinBase.slice(0, 6),
        dominant,
        groupShares,
        totalAcreage: crops.reduce((a, b) => a + b.area, 0),
        crops,
        soil: {
          name: soilName,
          sub: (ov && ov.soilSub) ? ov.soilSub : soilDef.tex,
          color: soilDef.color,
          ph, oc, nitrogen, sand, silt, clay
        },
        water: { gw, irr },
        eo: { cropland, ndvi, sm, surfaceWater, rainRate },
        weather: {
          temp: Math.round(Math.max(4, Math.min(31, 31 - (lat - 8) * 0.68 + (rng() - 0.5) * 4))),
          hum: Math.round(44 + rng() * 40),
          wind: +(5.5 + rng() * 11).toFixed(1),
          cond: lat > 28 ? 'Cool & hazy' : (lat < 16 ? 'Warm & breezy' : 'Clear')
        },
        rainRel,
        risk,
        opportunity: Math.round(Math.max(25, Math.min(96, 100 - risk * 0.55 + (irr > 60 ? 10 : 0) + (rng() - 0.5) * 14))),
        history
      };

      // Add featured or synthetic district mandis
      const localFeatured = FEATURED_MANDIS.filter(m => m.district.toLowerCase() === name.toLowerCase());
      const mandiSuffixes = ['Krishi Upaj Mandi', 'APMC Yard', 'Anaj Mandi', 'Grain Market'];
      const districtMandis = [];
      if (localFeatured.length) {
        localFeatured.forEach(fm => districtMandis.push({
          ...fm,
          id: `m_${mandis.length}`,
          quotes: buildMandiQuotes(crops, rng, fm.age)
        }));
      } else {
        const mCount = rng() > 0.42 ? 1 : 0;
        if (mCount || idx % 2 === 0) {
          const jLat = +(lat + (rng() - 0.5) * 0.22).toFixed(4);
          const jLng = +(lng + (rng() - 0.5) * 0.22).toFixed(4);
          const age = Math.floor(rng() * 5);
          districtMandis.push({
            id: `m_${mandis.length}`,
            name: `${name} ${mandiSuffixes[Math.floor(rng() * mandiSuffixes.length)]}`,
            district: name, state, lat: jLat, lng: jLng, age,
            quotes: buildMandiQuotes(crops, rng, age)
          });
        }
      }
      districtMandis.forEach(m => mandis.push(m));

      // Generate 2–4 infrastructure facilities per district (no Port in landlocked states)
      const fTypes = FACILITY_TYPES.slice(1).filter(t => t !== 'Port' || COASTAL_STATES.has(state));
      const fCount = 2 + Math.floor(rng() * 2);
      for (let i = 0; i < fCount; i++) {
        const fType = fTypes[Math.floor(rng() * fTypes.length)];
        facilities.push({
          id: `f_${facilities.length}`,
          name: `${name} ${fType === 'FPO' ? 'Kisan FPO' : (fType === 'KVK' ? 'KVK Extension Centre' : fType === 'Reservoir' ? 'Irrigation Reservoir' : fType + ' Unit #' + (i + 1))}`,
          type: fType,
          district: name,
          state,
          lat: +(lat + (rng() - 0.5) * 0.36).toFixed(4),
          lng: +(lng + (rng() - 0.5) * 0.36).toFixed(4),
          capacity: fType === 'Cold storage' ? `${(2 + rng() * 14).toFixed(1)}k MT` :
                    fType === 'Warehouse' || fType === 'Grain warehouse survey' ? `${(1 + rng() * 18).toFixed(1)}k MT` :
                    fType === 'Reservoir' ? `${(12 + rng() * 190).toFixed(0)} MCM` :
                    fType === 'FPO' || fType === 'FPC' ? `${Math.round(250 + rng() * 1200)} members` : 'Active'
        });
      }

      // Update state aggregate for Gov estimates
      if (!stateAgg[state]) {
        stateAgg[state] = { state, districts: 0, area: 0, output: 0, rice: 0, wheat: 0, oilseeds: 0, pulses: 0, gwSum: 0, irrSum: 0 };
      }
      const sa = stateAgg[state];
      sa.districts++;
      sa.area += rec.totalAcreage;
      sa.output += crops.reduce((a, b) => a + b.output, 0);
      sa.rice += crops.filter(c => c.group === 'Rice').reduce((a, b) => a + b.output, 0);
      sa.wheat += crops.filter(c => c.group === 'Wheat').reduce((a, b) => a + b.output, 0);
      sa.oilseeds += crops.filter(c => c.group === 'Oilseeds').reduce((a, b) => a + b.output, 0);
      sa.pulses += crops.filter(c => ['Chana (Gram)', 'Urad (Black Gram)', 'Tur (Arhar)', 'Moong (Green Gram)', 'Masoor (Lentil)'].includes(c.name)).reduce((a, b) => a + b.output, 0);
      sa.gwSum += rec.water.gw;
      sa.irrSum += rec.water.irr;

      rec.primaryMandi = districtMandis[0] || null;
      districts.push(rec);
      byKey[key] = rec;
      // Also map clean lowercase name for easy lookup (first wins)
      if (!byKey[name.toLowerCase()]) byKey[name.toLowerCase()] = rec;
    });

    // Finalize state aggregates
    Object.values(stateAgg).forEach(s => {
      s.avgGw = +(s.gwSum / Math.max(1, s.districts)).toFixed(1);
      s.avgIrr = +(s.irrSum / Math.max(1, s.districts)).toFixed(1);
    });

    return { districts, byKey, mandis, facilities, stateAgg };
  }

  function buildMandiQuotes(crops, rng, age) {
    const sample = crops.slice(0, Math.min(8, crops.length));
    const extras = ['Apple', 'Bottle gourd', 'Brinjal', 'Onion', 'Potato', 'Tomato'];
    const pool = [...sample];
    extras.forEach(ex => {
      if (!pool.some(x => x.name === ex) && rng() > 0.45) {
        const c = CROP_CATALOG.find(k => k.name === ex);
        if (c) pool.push({ name: c.name, price: c.price });
      }
    });
    return pool.slice(0, 12).map(item => {
      const modal = Math.round(item.price * (0.9 + rng() * 0.22));
      const min = Math.round(modal * (0.86 + rng() * 0.08));
      const max = Math.round(modal * (1.05 + rng() * 0.12));
      return {
        commodity: item.name,
        modal, min, max,
        arrivals: Math.round(12 + rng() * 240),
        ageDays: age + (rng() > 0.72 ? 1 : 0)
      };
    });
  }

  // Haversine distance (km)
  function haversineKm(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) ** 2 +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  // Compute value for district in a specific year / season / crop filter
  function getYearMultiplier(d, year) {
    const i = Math.max(0, Math.min(28, year - 1997));
    return d.history[i] || 1;
  }

  function getDistrictCropForFilter(d, cropFilter, seasonFilter, year) {
    const mult = getYearMultiplier(d, year);
    let list = d.crops;
    if (seasonFilter && seasonFilter !== 'All seasons') {
      list = list.filter(c => c.season === seasonFilter);
    }
    if (cropFilter && cropFilter !== 'All crops') {
      const exact = list.find(c => c.name === cropFilter || c.group === cropFilter);
      if (exact) {
        return {
          name: exact.name,
          group: exact.group,
          area: Math.round(exact.area * mult),
          output: Math.round(exact.output * mult * (1 + (year - 2010) * 0.006)),
          yield: +(exact.yield * (0.86 + (year - 1997) * 0.009)).toFixed(2)
        };
      }
      return null;
    }
    if (!list.length) return null;
    const top = list[0];
    return {
      name: top.name,
      group: d.dominant === 'Other crops' || seasonFilter !== 'All seasons' ? top.group : d.dominant,
      area: Math.round(top.area * mult),
      output: Math.round(top.output * mult),
      yield: +(top.yield * (0.86 + (year - 1997) * 0.009)).toFixed(2)
    };
  }

  function formatIndianNumber(n) {
    if (n === null || n === undefined || isNaN(n)) return '—';
    return Math.round(n).toLocaleString('en-IN');
  }

  function formatYearLabel(year) {
    const next = String((year + 1) % 100).padStart(2, '0');
    return `${year}–${next}`;
  }

  global.HFN_DATA = {
    CROP_GROUPS,
    CROP_CATALOG,
    SOIL_TYPES,
    WEATHER_CITIES,
    MAP_CITY_LABELS,
    FACILITY_TYPES,
    ANALYSIS_LAYERS,
    SEARCH_EXAMPLES,
    LANGUAGES,
    INPUT_COST_PER_ACRE,
    buildAgriDataset,
    haversineKm,
    getYearMultiplier,
    getDistrictCropForFilter,
    formatIndianNumber,
    formatYearLabel
  };
})(window);
