'use strict';

const fs = require('fs');
const path = require('path');
const express = require('express');
const admin = require('firebase-admin');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');

const ROOT = __dirname;
const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

// Load Firebase client config (public web SDK identifiers + named database ID)
const configPath = path.join(ROOT, 'firebase-applet-config.json');
let firebaseConfig = null;
try {
  firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
} catch (err) {
  console.error('Missing or invalid firebase-applet-config.json:', err.message);
}

let db = null;
if (firebaseConfig && firebaseConfig.projectId) {
  if (!admin.apps.length) {
    admin.initializeApp({ projectId: firebaseConfig.projectId });
  }
  const dbId = firebaseConfig.firestoreDatabaseId || '(default)';
  db = getFirestore(admin.app(), dbId);
}

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '128kb' }));

// Security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// In-memory TTL cache for Open-Meteo weather (prevents browser 429 rate limits)
const weatherCache = new Map();
const WEATHER_TTL_MS = 15 * 60 * 1000;

const WMO_LABELS = {
  0: 'Clear', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast',
  45: 'Fog', 48: 'Rime fog', 51: 'Light drizzle', 53: 'Drizzle',
  61: 'Light rain', 63: 'Rain', 65: 'Heavy rain', 71: 'Snow',
  80: 'Rain showers', 95: 'Thunderstorm'
};

function sanitizeDistrictKey(raw) {
  return String(raw || '').trim().toLowerCase().slice(0, 160);
}

// Verify Firebase Auth ID token for protected routes
async function requireAuth(req, res, next) {
  if (!admin.apps.length) {
    return res.status(503).json({ error: 'Authentication service unavailable' });
  }
  const header = req.headers.authorization || '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return res.status(401).json({ error: 'Missing Authorization Bearer token' });
  }
  try {
    req.user = await admin.auth().verifyIdToken(match[1]);
    return next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired sign-in token' });
  }
}

async function ensureWallet(uid) {
  const ref = db.collection('userWallets').doc(uid);
  const snap = await ref.get();
  if (snap.exists) {
    return { ref, data: snap.data() };
  }
  const initial = {
    ownerId: uid,
    credits: 4,
    reportsViewed: 0,
    contributions: 0,
    updatedAt: new Date().toISOString()
  };
  await ref.set(initial);
  return { ref, data: initial };
}

// Public health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, status: 'ready', configured: Boolean(db) });
});

// Public Firebase Web SDK configuration (contains no secrets)
app.get('/api/config/firebase', (_req, res) => {
  if (!firebaseConfig) {
    return res.status(503).json({ error: 'App configuration unavailable' });
  }
  res.json({
    apiKey: firebaseConfig.apiKey,
    authDomain: firebaseConfig.authDomain,
    projectId: firebaseConfig.projectId,
    storageBucket: firebaseConfig.storageBucket,
    messagingSenderId: firebaseConfig.messagingSenderId,
    appId: firebaseConfig.appId,
    firestoreDatabaseId: firebaseConfig.firestoreDatabaseId
  });
});

// Server-cached Open-Meteo current weather + 7-day forecast
app.get('/api/weather', async (req, res) => {
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return res.status(400).json({ error: 'Valid lat and lng query parameters are required' });
  }
  const cacheKey = `${lat.toFixed(2)},${lng.toFixed(2)}`;
  const cached = weatherCache.get(cacheKey);
  if (cached && (Date.now() - cached.ts) < WEATHER_TTL_MS) {
    return res.json({ ...cached.payload, cached: true });
  }

  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lng.toFixed(4)}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum&forecast_days=7&timezone=auto`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const resp = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!resp.ok) {
      if (cached) return res.json({ ...cached.payload, cached: true, stale: true });
      return res.status(502).json({ error: 'Weather provider temporarily unavailable' });
    }
    const j = await resp.json();
    const current = j.current || {};
    const daily = j.daily || {};
    const payload = {
      source: 'Open-Meteo',
      current: {
        temp: Math.round(current.temperature_2m ?? 22),
        hum: Math.round(current.relative_humidity_2m ?? 60),
        wind: Number((current.wind_speed_10m ?? 9).toFixed(1)),
        cond: WMO_LABELS[current.weather_code] || 'Clear'
      },
      daily: (daily.time || []).map((date, i) => ({
        date,
        max: Math.round(daily.temperature_2m_max?.[i] ?? 26),
        min: Math.round(daily.temperature_2m_min?.[i] ?? 14),
        rainMm: Number((daily.precipitation_sum?.[i] ?? 0).toFixed(1)),
        cond: WMO_LABELS[daily.weather_code?.[i]] || 'Clear'
      }))
    };
    weatherCache.set(cacheKey, { ts: Date.now(), payload });
    // Keep memory bounded
    if (weatherCache.size > 400) {
      const oldestKey = weatherCache.keys().next().value;
      weatherCache.delete(oldestKey);
    }
    return res.json(payload);
  } catch (_err) {
    if (cached) return res.json({ ...cached.payload, cached: true, stale: true });
    return res.status(504).json({ error: 'Weather request timed out' });
  }
});

// Public community summary for a district (non-PII: strips ownerId & exact coordinates)
app.get('/api/reports/district/:key', async (req, res) => {
  if (!db) return res.json({ corrections: [], cropReports: [] });
  const key = sanitizeDistrictKey(decodeURIComponent(req.params.key || ''));
  if (!key) return res.json({ corrections: [], cropReports: [] });
  try {
    const [corrSnap, cropSnap] = await Promise.all([
      db.collection('corrections')
        .where('districtKey', '==', key)
        .where('isPublic', '==', true)
        .limit(50)
        .get(),
      db.collection('cropReports')
        .where('districtKey', '==', key)
        .where('isPublic', '==', true)
        .limit(50)
        .get()
    ]);
    const corrections = corrSnap.docs
      .map(d => {
        const x = d.data();
        return { id: d.id, category: x.category, note: x.note, locationLabel: x.locationLabel, createdAt: x.createdAt };
      })
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
      .slice(0, 12);
    const cropReports = cropSnap.docs
      .map(d => {
        const x = d.data();
        return { id: d.id, parcelId: x.parcelId, crop: x.crop, areaHa: x.areaHa, createdAt: x.createdAt };
      })
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
      .slice(0, 12);
    return res.json({ corrections, cropReports });
  } catch (err) {
    console.error('District reports query failed:', err.message);
    return res.json({ corrections: [], cropReports: [] });
  }
});

// Authenticated user wallet bootstrap / read
app.get('/api/me', requireAuth, async (req, res) => {
  if (!db) return res.status(503).json({ error: 'Database unavailable' });
  try {
    const { data } = await ensureWallet(req.user.uid);
    return res.json({
      uid: req.user.uid,
      name: req.user.name || req.user.email || 'Account',
      email: req.user.email || null,
      wallet: data
    });
  } catch (err) {
    console.error('GET /api/me failed:', err.message);
    return res.status(500).json({ error: 'Failed to load account wallet' });
  }
});

// Atomically consume 1 credit when unlocking a new district report
app.post('/api/credits/consume', requireAuth, async (req, res) => {
  if (!db) return res.status(503).json({ error: 'Database unavailable' });
  try {
    const { ref } = await ensureWallet(req.user.uid);
    const result = await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      const cur = snap.data() || { credits: 4, reportsViewed: 0, contributions: 0 };
      const nextCredits = Math.max(0, Number(cur.credits || 0) - 1);
      const updated = {
        credits: nextCredits,
        reportsViewed: Number(cur.reportsViewed || 0) + 1,
        updatedAt: new Date().toISOString()
      };
      tx.update(ref, updated);
      return { ...cur, ...updated };
    });
    return res.json({ wallet: result });
  } catch (err) {
    console.error('POST /api/credits/consume failed:', err.message);
    return res.status(500).json({ error: 'Failed to update credits' });
  }
});

// Atomically reward +1 credit once per verified submission (replay-protected)
app.post('/api/credits/reward', requireAuth, async (req, res) => {
  if (!db) return res.status(503).json({ error: 'Database unavailable' });
  const kind = req.body && req.body.kind === 'crop' ? 'cropReports' : 'corrections';
  const docId = req.body && typeof req.body.docId === 'string' ? req.body.docId.trim() : '';
  if (!docId || docId.length > 128 || !/^[a-zA-Z0-9_-]+$/.test(docId)) {
    return res.status(400).json({ error: 'Valid docId is required' });
  }
  try {
    const subRef = db.collection(kind).doc(docId);
    const rewardRef = db.collection('rewardedSubmissions').doc(`${kind}_${docId}`);
    const walletRef = db.collection('userWallets').doc(req.user.uid);

    const outcome = await db.runTransaction(async (tx) => {
      const [subSnap, rewardSnap, walletSnap] = await Promise.all([
        tx.get(subRef),
        tx.get(rewardRef),
        tx.get(walletRef)
      ]);
      if (!subSnap.exists || subSnap.data().ownerId !== req.user.uid) {
        return { status: 403, error: 'Submission ownership could not be verified' };
      }
      const curWallet = walletSnap.exists ? walletSnap.data() : {
        ownerId: req.user.uid, credits: 4, reportsViewed: 0, contributions: 0, updatedAt: new Date().toISOString()
      };
      if (rewardSnap.exists) {
        return { status: 200, wallet: curWallet, alreadyRewarded: true };
      }
      const nextWallet = {
        ...curWallet,
        credits: Number(curWallet.credits || 0) + 1,
        contributions: Number(curWallet.contributions || 0) + 1,
        updatedAt: new Date().toISOString()
      };
      tx.set(rewardRef, { ownerId: req.user.uid, kind, docId, createdAt: new Date().toISOString() });
      tx.set(walletRef, nextWallet);
      return { status: 200, wallet: nextWallet };
    });

    if (outcome.status !== 200) {
      return res.status(outcome.status).json({ error: outcome.error });
    }
    return res.json({ wallet: outcome.wallet, alreadyRewarded: Boolean(outcome.alreadyRewarded) });
  } catch (err) {
    console.error('POST /api/credits/reward failed:', err.message);
    return res.status(500).json({ error: 'Failed to apply credit reward' });
  }
});

// ---- Community Hub & Direct Market APIs (non-PII public reads via Admin SDK) ----

app.get('/api/community/posts', async (req, res) => {
  if (!db) return res.json({ posts: [] });
  const topic = String(req.query.topic || '').trim().toLowerCase();
  const districtKey = sanitizeDistrictKey(req.query.districtKey || '');
  try {
    let ref = db.collection('communityPosts');
    if (districtKey) ref = ref.where('districtKey', '==', districtKey);
    const snap = await ref.limit(80).get();
    // Optional caller UID (if signed in) to mark own posts for delete button
    let callerUid = null;
    const authHdr = req.headers.authorization || '';
    const m = authHdr.match(/^Bearer\s+(.+)$/i);
    if (m && admin.apps.length) {
      try { callerUid = (await admin.auth().verifyIdToken(m[1])).uid; } catch (_) {}
    }
    let posts = snap.docs.map((d) => {
      const x = d.data();
      return {
        id: d.id,
        authorName: x.authorName || 'Farmer',
        topic: x.topic || 'question',
        district: x.district || '',
        state: x.state || '',
        districtKey: x.districtKey || '',
        title: x.title || '',
        body: x.body || '',
        upvotes: Number(x.upvotes || 0),
        replyCount: Number(x.replyCount || 0),
        createdAt: x.createdAt || '',
        isMine: Boolean(callerUid && x.ownerId === callerUid)
      };
    });
    if (topic && topic !== 'all') {
      posts = posts.filter((p) => p.topic === topic);
    }
    posts.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    return res.json({ posts: posts.slice(0, 40) });
  } catch (err) {
    console.error('GET /api/community/posts failed:', err.message);
    return res.json({ posts: [] });
  }
});

app.get('/api/community/posts/:postId/replies', async (req, res) => {
  if (!db) return res.json({ replies: [] });
  const postId = String(req.params.postId || '').trim();
  if (!postId || !/^[a-zA-Z0-9_-]{1,128}$/.test(postId)) {
    return res.status(400).json({ error: 'Invalid postId' });
  }
  try {
    const snap = await db.collection('communityReplies')
      .where('postId', '==', postId)
      .limit(60)
      .get();
    const replies = snap.docs.map((d) => {
      const x = d.data();
      return {
        id: d.id,
        postId: x.postId,
        authorName: x.authorName || 'Member',
        body: x.body || '',
        createdAt: x.createdAt || ''
      };
    }).sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
    return res.json({ replies });
  } catch (err) {
    console.error('GET replies failed:', err.message);
    return res.json({ replies: [] });
  }
});

// Idempotent upvote toggle via server-only postVotes ledger
app.post('/api/community/posts/:postId/vote', requireAuth, async (req, res) => {
  if (!db) return res.status(503).json({ error: 'Database unavailable' });
  const postId = String(req.params.postId || '').trim();
  if (!postId || !/^[a-zA-Z0-9_-]{1,128}$/.test(postId)) {
    return res.status(400).json({ error: 'Invalid postId' });
  }
  try {
    const postRef = db.collection('communityPosts').doc(postId);
    const voteRef = db.collection('postVotes').doc(`${postId}_${req.user.uid}`);
    const out = await db.runTransaction(async (tx) => {
      const [pSnap, vSnap] = await Promise.all([tx.get(postRef), tx.get(voteRef)]);
      if (!pSnap.exists) return { status: 404, error: 'Post not found' };
      const cur = Number(pSnap.data().upvotes || 0);
      if (vSnap.exists) {
        const next = Math.max(0, cur - 1);
        tx.delete(voteRef);
        tx.update(postRef, { upvotes: next });
        return { status: 200, upvotes: next, voted: false };
      }
      const next = cur + 1;
      tx.set(voteRef, { postId, ownerId: req.user.uid, createdAt: new Date().toISOString() });
      tx.update(postRef, { upvotes: next });
      return { status: 200, upvotes: next, voted: true };
    });
    if (out.status !== 200) return res.status(out.status).json({ error: out.error });
    return res.json({ upvotes: out.upvotes, voted: out.voted });
  } catch (err) {
    console.error('POST vote failed:', err.message);
    return res.status(500).json({ error: 'Could not update vote' });
  }
});

// Increment reply count after verified reply creation (replay-protected)
app.post('/api/community/posts/:postId/reply-ack', requireAuth, async (req, res) => {
  if (!db) return res.status(503).json({ error: 'Database unavailable' });
  const postId = String(req.params.postId || '').trim();
  const replyId = String((req.body && req.body.replyId) || '').trim();
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(postId) || !/^[a-zA-Z0-9_-]{1,128}$/.test(replyId)) {
    return res.status(400).json({ error: 'Invalid postId or replyId' });
  }
  try {
    const replyRef = db.collection('communityReplies').doc(replyId);
    const ackRef = db.collection('rewardedSubmissions').doc(`replyAck_${replyId}`);
    const postRef = db.collection('communityPosts').doc(postId);
    const out = await db.runTransaction(async (tx) => {
      const [rSnap, aSnap, pSnap] = await Promise.all([tx.get(replyRef), tx.get(ackRef), tx.get(postRef)]);
      if (!rSnap.exists || rSnap.data().ownerId !== req.user.uid || rSnap.data().postId !== postId) {
        return { status: 403, error: 'Reply ownership verification failed' };
      }
      if (!pSnap.exists) return { status: 404, error: 'Post not found' };
      if (aSnap.exists) return { status: 200, replyCount: Number(pSnap.data().replyCount || 0) };
      const next = Number(pSnap.data().replyCount || 0) + 1;
      tx.set(ackRef, { ownerId: req.user.uid, postId, replyId, createdAt: new Date().toISOString() });
      tx.update(postRef, { replyCount: next });
      return { status: 200, replyCount: next };
    });
    if (out.status !== 200) return res.status(out.status).json({ error: out.error });
    return res.json({ replyCount: out.replyCount });
  } catch (err) {
    console.error('POST reply-ack failed:', err.message);
    return res.status(500).json({ error: 'Failed to update reply count' });
  }
});

// Direct FPO / Farmer Buy-Sell Market Offers (strips ownerId for public read)
app.get('/api/community/offers', async (req, res) => {
  if (!db) return res.json({ offers: [] });
  const type = String(req.query.type || '').trim().toLowerCase();
  const crop = String(req.query.crop || '').trim().toLowerCase();
  const districtKey = sanitizeDistrictKey(req.query.districtKey || '');
  try {
    let ref = db.collection('marketOffers');
    if (districtKey) ref = ref.where('districtKey', '==', districtKey);
    const snap = await ref.limit(80).get();
    let callerUid = null;
    const authHdr = req.headers.authorization || '';
    const m = authHdr.match(/^Bearer\s+(.+)$/i);
    if (m && admin.apps.length) {
      try { callerUid = (await admin.auth().verifyIdToken(m[1])).uid; } catch (_) {}
    }
    let offers = snap.docs.map((d) => {
      const x = d.data();
      return {
        id: d.id,
        authorName: x.authorName || 'Seller / Buyer',
        type: x.type || 'sell',
        crop: x.crop || '',
        qtyQuintals: Number(x.qtyQuintals || 0),
        pricePerQtl: Number(x.pricePerQtl || 0),
        district: x.district || '',
        state: x.state || '',
        districtKey: x.districtKey || '',
        contactNote: x.contactNote || '',
        status: x.status || 'open',
        createdAt: x.createdAt || '',
        isMine: Boolean(callerUid && x.ownerId === callerUid)
      };
    });
    if (type && type !== 'all') offers = offers.filter((o) => o.type === type);
    if (crop && crop !== 'all') offers = offers.filter((o) => o.crop.toLowerCase().includes(crop));
    offers.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    return res.json({ offers: offers.slice(0, 40) });
  } catch (err) {
    console.error('GET /api/community/offers failed:', err.message);
    return res.json({ offers: [] });
  }
});

// Serve static assets with appropriate GeoJSON MIME type & caching
app.use('/data', express.static(path.join(ROOT, 'data'), {
  maxAge: '1d',
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('.geojson')) {
      res.setHeader('Content-Type', 'application/geo+json; charset=utf-8');
    }
  }
}));
app.use('/vendor', express.static(path.join(ROOT, 'vendor'), { maxAge: '7d' }));
app.use('/assets', express.static(path.join(ROOT, 'assets'), { maxAge: '7d' }));
app.use('/js', express.static(path.join(ROOT, 'js'), { maxAge: '1h' }));
app.get('/manifest.webmanifest', (_req, res) => {
  res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
  res.sendFile(path.join(ROOT, 'manifest.webmanifest'));
});
app.get('/styles.css', (_req, res) => res.sendFile(path.join(ROOT, 'styles.css')));
app.get('/boundaries.html', (_req, res) => res.sendFile(path.join(ROOT, 'boundaries.html')));
app.get('/', (_req, res) => res.sendFile(path.join(ROOT, 'index.html')));

// Fallback cleanly for non-API GET routes
app.get('*', (req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'API route not found' });
  }
  return res.sendFile(path.join(ROOT, 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`HFN Maps server listening at http://localhost:${PORT}`);
});
