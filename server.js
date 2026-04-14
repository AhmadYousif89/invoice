const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT) || 5500;
const ROOT = process.cwd();

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
};

function safeJoin(root, requestPath) {
  const normalized = path.posix.normalize(requestPath).replace(/^\/+/, '');
  const filePath = path.join(root, normalized);
  return filePath.startsWith(root) ? filePath : null;
}

function sendFile(res, filePath) {
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Internal Server Error');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(data);
  });
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const pathname = decodeURIComponent(url.pathname);

  const requestedPath = pathname === '/' ? '/index.html' : pathname;
  const absolutePath = safeJoin(ROOT, requestedPath);

  if (absolutePath && fs.existsSync(absolutePath) && fs.statSync(absolutePath).isFile()) {
    sendFile(res, absolutePath);
    return;
  }

  // SPA fallback: let app.js decide whether route should show app or 404 page.
  const indexPath = path.join(ROOT, 'index.html');
  sendFile(res, indexPath);
});

server.listen(PORT, () => {
  console.log(`Invoice app server running at http://127.0.0.1:${PORT}`);
});
