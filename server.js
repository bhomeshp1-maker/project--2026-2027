/**
 * Navodaya Tuition Classes - Live Sync Local Server (Node.js)
 * Teacher: Shri Chander Prakash Sir (श्री चंदर प्रकाश सर)
 * Zero external dependencies (native http, fs, path)
 *
 * API Endpoints:
 *   GET  /api/health          -> server status check
 *   GET  /api/store           -> load shared class database (data/store.json)
 *   PUT  /api/store           -> save/seed full database
 *   POST /api/sync            -> update a single collection atomically
 *   POST /api/students/login  -> atomic register/login by name & phone
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

let PORT = parseInt(process.env.PORT, 10) || 3000;
const PUBLIC_DIR = __dirname;
const DATA_DIR = path.join(PUBLIC_DIR, 'data');
const STORE_FILE = path.join(DATA_DIR, 'store.json');
const MAX_BODY_BYTES = 25 * 1024 * 1024; // 25 MB for notebook photo uploads
const ALLOWED_KEYS = ['students', 'homework', 'submissions', 'notices', 'notes', 'chat', 'teachers', 'adminPin'];

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.pdf': 'application/pdf',
  '.txt': 'text/plain; charset=utf-8'
};

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readStore() {
  ensureDataDir();
  if (!fs.existsSync(STORE_FILE)) {
    return null;
  }
  try {
    const raw = fs.readFileSync(STORE_FILE, 'utf8');
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
}

function writeStore(store) {
  ensureDataDir();
  store.updatedAt = new Date().toISOString();
  const tmpFile = STORE_FILE + '.tmp';
  fs.writeFileSync(tmpFile, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpFile, STORE_FILE);
  return store;
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(payload));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8');
        resolve(text ? JSON.parse(text) : {});
      } catch (e) {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function normalizePhone(phone) {
  let digits = String(phone || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  return digits;
}

async function handleApi(req, res, pathname) {
  if (req.method === 'OPTIONS') {
    sendJson(res, 200, { ok: true });
    return;
  }

  if (pathname === '/api/health' && req.method === 'GET') {
    sendJson(res, 200, {
      ok: true,
      mode: 'server',
      teacher: 'Shri Chander Prakash',
      hasStore: fs.existsSync(STORE_FILE),
      timestamp: new Date().toISOString()
    });
    return;
  }

  if (pathname === '/api/store' && req.method === 'GET') {
    const store = readStore();
    if (!store) {
      sendJson(res, 200, { ok: true, isEmpty: true, store: null });
      return;
    }
    sendJson(res, 200, { ok: true, isEmpty: false, store });
    return;
  }

  if (pathname === '/api/store' && req.method === 'PUT') {
    try {
      const body = await readJsonBody(req);
      const current = readStore() || {};
      const next = { ...current };
      ALLOWED_KEYS.forEach((k) => {
        if (body[k] !== undefined) next[k] = body[k];
      });
      const saved = writeStore(next);
      sendJson(res, 200, { ok: true, updatedAt: saved.updatedAt });
    } catch (e) {
      sendJson(res, 400, { ok: false, error: e.message });
    }
    return;
  }

  if (pathname === '/api/sync' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      if (!body || !ALLOWED_KEYS.includes(body.key)) {
        sendJson(res, 400, { ok: false, error: 'Invalid sync key' });
        return;
      }
      const store = readStore() || {};
      store[body.key] = body.value;
      const saved = writeStore(store);
      sendJson(res, 200, { ok: true, key: body.key, updatedAt: saved.updatedAt });
    } catch (e) {
      sendJson(res, 400, { ok: false, error: e.message });
    }
    return;
  }

  if (pathname === '/api/students/login' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const name = String(body.name || '').trim();
      const phone = normalizePhone(body.phone);
      const batch = String(body.batch || 'नवोदय प्रवेश परीक्षा 2026-27 (कक्षा 6 बैच)').trim();

      if (name.length < 2 || phone.length !== 10) {
        sendJson(res, 400, { ok: false, error: 'Valid student name and 10-digit phone required.' });
        return;
      }

      const store = readStore() || {
        students: [],
        homework: [],
        submissions: [],
        notices: [],
        notes: [],
        chat: [],
        teachers: [],
        adminPin: '1234'
      };
      if (!Array.isArray(store.students)) store.students = [];

      const nowStr = 'आज, ' + new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
      let student = store.students.find((s) => normalizePhone(s.phone) === phone);

      if (student) {
        student.name = name;
        student.batch = batch;
        student.lastActive = nowStr;
        student.lastLoginAt = new Date().toISOString();
        student.loginCount = (Number(student.loginCount) || 1) + 1;
      } else {
        const houses = ['aravali', 'nilgiri', 'shivalik', 'udaygiri'];
        student = {
          id: `NVT-${new Date().getFullYear()}-${String(store.students.length + 1).padStart(3, '0')}`,
          name,
          phone,
          whatsapp: phone,
          batch,
          classYear: batch.includes('कक्षा 9') ? 'Class 8th' : (batch.includes('10वीं') ? 'Class 10th' : 'Class 5th'),
          targetJnv: 'JNV (नवोदय विद्यालय)',
          house: houses[store.students.length % houses.length],
          joinedAt: new Date().toISOString(),
          lastLoginAt: new Date().toISOString(),
          lastActive: nowStr,
          loginCount: 1,
          totalSubmitted: 0
        };
        store.students.unshift(student);
      }

      const saved = writeStore(store);
      sendJson(res, 200, { ok: true, student, store: saved });
    } catch (e) {
      sendJson(res, 400, { ok: false, error: e.message });
    }
    return;
  }

  sendJson(res, 404, { ok: false, error: 'API route not found' });
}

const server = http.createServer((req, res) => {
  let safeUrl = '/';
  try {
    safeUrl = decodeURIComponent((req.url || '/').split('?')[0]);
  } catch (e) {
    res.writeHead(400, { 'Content-Type': 'text/plain' });
    res.end('400 Bad Request');
    return;
  }

  if (safeUrl.startsWith('/api/')) {
    handleApi(req, res, safeUrl);
    return;
  }

  if (safeUrl === '/' || safeUrl === '') {
    safeUrl = '/index.html';
  }

  const filePath = path.normalize(path.join(PUBLIC_DIR, safeUrl));
  if (!filePath.startsWith(PUBLIC_DIR) || filePath.startsWith(DATA_DIR)) {
    res.writeHead(403, { 'Content-Type': 'text/plain' });
    res.end('403 Forbidden');
    return;
  }

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(`<h2>404 Not Found</h2><p><a href="/">Go to Home</a></p>`);
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    res.writeHead(200, {
      'Content-Type': contentType,
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'no-cache'
    });

    fs.createReadStream(filePath).pipe(res);
  });
});

function startServer(portToTry) {
  server.listen(portToTry, '0.0.0.0', () => {
    console.log('================================================================');
    console.log('  नवोदय ट्यूशन क्लासेज — मुख्य शिक्षक: श्री चंदर प्रकाश सर');
    console.log('  Navodaya Tuition Classes (Live Sync API) is RUNNING!');
    console.log('================================================================');
    console.log(`  Localhost: http://localhost:${portToTry}`);
    console.log(`  Data File: ${STORE_FILE}`);
    console.log('================================================================');
    console.log('  Share this PC IP with students on the same Wi-Fi to sync live.');
    console.log('================================================================');
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.log(`Port ${portToTry} is in use, trying port ${portToTry + 1}...`);
      startServer(portToTry + 1);
    } else {
      console.error('Server error:', err);
    }
  });
}

startServer(PORT);
