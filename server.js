const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const PORT = Number(process.env.PORT) || 3020;
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = path.join(__dirname, 'data');
const SCORES_FILE = path.join(DATA_DIR, 'scores.json');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(SCORES_FILE)) {
  fs.writeFileSync(
    SCORES_FILE,
    JSON.stringify({ resetAt: Date.now(), deletedIds: [], deletedStudents: [], scores: [] }, null, 2),
    'utf8'
  );
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4'
};

function readStore() {
  try {
    const raw = fs.readFileSync(SCORES_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      resetAt: Number(parsed.resetAt) || 0,
      deletedIds: Array.isArray(parsed.deletedIds) ? parsed.deletedIds : [],
      deletedStudents: Array.isArray(parsed.deletedStudents) ? parsed.deletedStudents : [],
      scores: Array.isArray(parsed.scores) ? parsed.scores : []
    };
  } catch (_) {
    return { resetAt: 0, deletedIds: [], deletedStudents: [], scores: [] };
  }
}

function writeStore(store) {
  const tmp = `${SCORES_FILE}.tmp`;
  fs.writeFileSync(
    tmp,
    JSON.stringify(
      {
        resetAt: Number(store.resetAt) || 0,
        deletedIds: (store.deletedIds || []).slice(-500),
        deletedStudents: (store.deletedStudents || []).slice(-200),
        scores: (store.scores || []).slice(0, 1000)
      },
      null,
      2
    ),
    'utf8'
  );
  fs.renameSync(tmp, SCORES_FILE);
}

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  });
  res.end(body);
}

function serveFile(req, res, filePath) {
  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const range = req.headers.range;

    if (range && (ext === '.mp3' || ext === '.m4a')) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : stat.size - 1;

      if (isNaN(start) || isNaN(end) || start >= stat.size || end >= stat.size || start > end) {
        res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` });
        res.end();
        return;
      }

      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${stat.size}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': end - start + 1,
        'Content-Type': contentType
      });
      fs.createReadStream(filePath, { start, end }).pipe(res);
      return;
    }

    const headers = {
      'Content-Type': contentType,
      'Content-Length': stat.size,
      'Accept-Ranges': 'bytes'
    };
    if (ext === '.html' || ext === '.js' || ext === '.css') {
      headers['Cache-Control'] = 'no-cache';
    } else {
      headers['Cache-Control'] = 'public, max-age=86400';
    }

    res.writeHead(200, headers);
    fs.createReadStream(filePath).pipe(res);
  });
}

function readBodyJson(req, cb) {
  let raw = '';
  req.on('data', (chunk) => {
    raw += chunk;
    if (raw.length > 1024 * 512) req.destroy();
  });
  req.on('end', () => {
    try {
      cb(null, JSON.parse(raw || '{}'));
    } catch (e) {
      cb(e);
    }
  });
}

const server = http.createServer((req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    res.end();
    return;
  }

  const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = decodeURIComponent(parsedUrl.pathname);

  if (pathname === '/api/scores' && req.method === 'GET') {
    const store = readStore();
    store.scores.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    sendJson(res, 200, {
      ok: true,
      resetAt: store.resetAt,
      deletedIds: store.deletedIds,
      deletedStudents: store.deletedStudents,
      scores: store.scores
    });
    return;
  }

  if (pathname === '/api/scores' && req.method === 'POST') {
    readBodyJson(req, (err, body) => {
      if (err) {
        sendJson(res, 400, { ok: false, error: 'Invalid JSON' });
        return;
      }
      const store = readStore();
      const studentName = String(body.studentName || '').trim().slice(0, 50);
      const examId = String(body.examId || '').trim();
      if (!studentName || !examId) {
        sendJson(res, 400, { ok: false, error: 'Missing studentName or examId' });
        return;
      }
      const createdAt = Number(body.createdAt) || Date.now();
      const recId = String(body.id || `att_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);

      // Chặn các bản ghi cũ đã bị xoá hoặc trước thời điểm reset tự đồng bộ ngược từ localStorage lên lại
      if (createdAt <= store.resetAt || store.deletedIds.includes(recId)) {
        sendJson(res, 200, {
          ok: true,
          ignored: true,
          resetAt: store.resetAt,
          deletedIds: store.deletedIds,
          deletedStudents: store.deletedStudents,
          scores: store.scores
        });
        return;
      }

      // Nếu học sinh này nộp bài MỚI sau khi từng bị xoá tên cũ -> gỡ khỏi danh sách deletedStudents
      const nameLower = studentName.toLowerCase();
      store.deletedStudents = store.deletedStudents.filter(
        (d) => !(d.name === nameLower && createdAt <= d.deletedAt)
      );

      const record = {
        id: recId,
        studentName,
        className: String(body.className || '').trim().slice(0, 20),
        avatar: String(body.avatar || '🐶').slice(0, 8),
        examId,
        examTitle: String(body.examTitle || examId).slice(0, 80),
        score10: Math.max(0, Math.min(10, Number(body.score10) || 0)),
        correctCount: Math.max(0, Number(body.correctCount) || 0),
        totalCount: Math.max(1, Number(body.totalCount) || 16),
        durationSec: Math.max(1, Number(body.durationSec) || 1),
        isRetryWrong: Boolean(body.isRetryWrong),
        answers: typeof body.answers === 'object' && body.answers ? body.answers : {},
        tokenOrderMap: typeof body.tokenOrderMap === 'object' && body.tokenOrderMap ? body.tokenOrderMap : {},
        createdAt
      };

      const existsIdx = store.scores.findIndex((s) => s.id === record.id);
      if (existsIdx >= 0) {
        store.scores[existsIdx] = record;
      } else {
        store.scores.unshift(record);
      }
      store.scores.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      writeStore(store);
      sendJson(res, 200, {
        ok: true,
        resetAt: store.resetAt,
        deletedIds: store.deletedIds,
        deletedStudents: store.deletedStudents,
        scores: store.scores
      });
    });
    return;
  }

  // API xoá 1 lượt làm bài, xoá 1 học sinh test, hoặc xoá toàn bộ
  if (pathname === '/api/scores' && req.method === 'DELETE') {
    readBodyJson(req, (err, body) => {
      if (err) {
        sendJson(res, 400, { ok: false, error: 'Invalid JSON' });
        return;
      }
      const store = readStore();
      if (body.clearAll) {
        store.resetAt = Date.now();
        store.scores = [];
      } else if (body.studentName) {
        const target = String(body.studentName).trim().toLowerCase();
        const removed = store.scores.filter((s) => (s.studentName || '').trim().toLowerCase() === target);
        removed.forEach((r) => {
          if (!store.deletedIds.includes(r.id)) store.deletedIds.push(r.id);
        });
        store.scores = store.scores.filter((s) => (s.studentName || '').trim().toLowerCase() !== target);
        store.deletedStudents.push({ name: target, deletedAt: Date.now() });
      } else if (body.id) {
        const targetId = String(body.id);
        if (!store.deletedIds.includes(targetId)) store.deletedIds.push(targetId);
        store.scores = store.scores.filter((s) => s.id !== targetId);
      }
      writeStore(store);
      sendJson(res, 200, {
        ok: true,
        resetAt: store.resetAt,
        deletedIds: store.deletedIds,
        deletedStudents: store.deletedStudents,
        scores: store.scores
      });
    });
    return;
  }

  const safeRel = path.normalize(pathname).replace(/^(\.\.[/\\])+/, '').replace(/^[/\\]+/, '');
  const candidate = path.join(PUBLIC_DIR, safeRel);

  if (safeRel && candidate.startsWith(PUBLIC_DIR) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    serveFile(req, res, candidate);
    return;
  }

  serveFile(req, res, path.join(PUBLIC_DIR, 'index.html'));
});

function getLanIp() {
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        return net.address;
      }
    }
  }
  return 'localhost';
}

server.listen(PORT, '0.0.0.0', () => {
  const lan = getLanIp();
  console.log('=====================================================');
  console.log(' PHONG ON THI TIENG ANH LOP 2 DA SAN SANG!');
  console.log(` -> Mo tren may tinh nay : http://localhost:${PORT}`);
  console.log(` -> Mo cung mang Wi-Fi   : http://${lan}:${PORT}`);
  console.log('=====================================================');
});
