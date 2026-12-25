const http = require('node:http');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

const assets = new Map([
  ['/', 'index.html', 'text/html'],
  ['/login.css', 'login.css', 'text/css'],
  ['/login.js', 'login.js', 'text/javascript'],
  ['/valley.svg', 'valley.svg', 'image/svg+xml'],
  ['/product/productList.html', 'product/productList.html', 'text/html'],
  ['/myorder/orderList.html', 'myorder/orderList.html', 'text/html'],
  ['/addrss/addressDetail.html', 'addrss/addressDetail.html', 'text/html'],
  ['/pay/payway.html', 'pay/payway.html', 'text/html'],
  ['/cart/cartList.html', 'cart/cartList.html', 'text/html'],
  ['/coupon/couponList.html', 'coupon/couponList.html', 'text/html'],
].map(([url, file, type]) => [url, { type, body: readFileSync(join(__dirname, 'public', file)) }]));

function login(req, res) {
  function reply(status) {
    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: status === 200 }));
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return reply(405);
  }
  const type = req.headers['content-type']?.split(';')[0].trim().toLowerCase();
  if (type !== 'application/json') return reply(415);

  const chunks = [];
  let size = 0;
  req.on('data', chunk => {
    if (res.writableEnded) return;
    size += chunk.length;
    if (size > 8192) return reply(413);
    chunks.push(chunk);
  });

  req.on('end', () => {
    if (res.writableEnded) return;
    let data;
    try {
      data = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    } catch {
      return reply(400);
    }

    if (typeof data?.email !== 'string' || typeof data.password !== 'string' ||
        Object.keys(data).length !== 2 || !data.email.trim() || !data.password) {
      return reply(400);
    }
    const valid = data.email.trim() === 'demo@example.com' && data.password === 'demo1234';
    reply(valid ? 200 : 401);
  });
}

function createServer() {
  return http.createServer((req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (req.url === '/api/login') return login(req, res);

    const asset = assets.get(req.url);
    if (!asset) return res.writeHead(404).end();
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      return res.writeHead(405, { Allow: 'GET, HEAD' }).end();
    }
    res.writeHead(200, { 'Content-Type': asset.type + '; charset=utf-8' });
    res.end(asset.body);
  });
}

if (require.main === module) {
  createServer().listen(5173, '127.0.0.1', () => {
    console.log('山野手记 · http://localhost:5173');
  });
}

module.exports = { createServer };
