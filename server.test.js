const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { createServer } = require('./server');

const server = createServer();
let base;
before(async () => {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  base = 'http://127.0.0.1:' + server.address().port;
});
after(() => server.close());

const demo = { email: 'demo@example.com', password: 'demo1234' };

async function checkLogin(body, status, type = 'application/json') {
  const response = await fetch(base + '/api/login', {
    method: 'POST',
    headers: { 'Content-Type': type },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
  assert.equal(response.status, status);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal(response.headers.get('set-cookie'), null);
  assert.deepEqual(await response.json(), { ok: status === 200 });
}

test('演示账号可登录，只忽略邮箱两端空白', async () => {
  await checkLogin(demo, 200);
  await checkLogin({ ...demo, email: ' demo@example.com ' }, 200, 'application/json; charset=utf-8');
  await checkLogin({ ...demo, password: ' demo1234 ' }, 401);
});

test('邮箱和密码不匹配返回相同结果，不回显凭据', async () => {
  await checkLogin({ ...demo, email: 'wrong@example.com' }, 401);
  await checkLogin({ ...demo, password: 'wrong' }, 401);
});

test('拒绝错误方法、非 JSON、非法结构和超大请求，随后仍可登录', async () => {
  assert.equal((await fetch(base + '/api/login')).status, 405);
  await checkLogin(demo, 415, 'text/plain');
  for (const invalid of [
    '', '{', 'null', [], {}, { email: demo.email }, { ...demo, email: '  ' },
    { ...demo, password: '' }, { ...demo, password: 123 }, { ...demo, email: [] },
    { ...demo, extra: true },
  ]) {
    await checkLogin(invalid, 400);
  }
  await checkLogin({ ...demo, password: '大'.repeat(3000) }, 413);
  await checkLogin(demo, 200);
});

test('只公开页面和所需静态资源', async () => {
  for (const path of ['/', '/login.css', '/login.js', '/valley.svg',
    '/product/productList.html', '/myorder/orderList.html',
    '/addrss/addressDetail.html', '/pay/payway.html',
    '/cart/cartList.html', '/coupon/couponList.html']) {
    const response = await fetch(base + path);
    assert.equal(response.status, 200);
    assert.ok((await response.text()).length);
  }
  for (const path of ['/.git', '/README.md', '/server.js', '/package.json', '/%2e%2e%2fserver.js']) {
    assert.equal((await fetch(base + path)).status, 404);
  }
});

test('首页可进入购物车与优惠券中心，两个页面可互访并返回首页', async () => {
  const home = await (await fetch(base + '/')).text();
  const cart = '/cart/cartList.html';
  const coupon = '/coupon/couponList.html';
  for (const [page, title, other, otherTitle] of [
    [cart, '购物车', coupon, '优惠券中心'],
    [coupon, '优惠券中心', cart, '购物车'],
  ]) {
    assert.ok(home.includes(`href=".${page}">${title}</a>`));
    const response = await fetch(base + page);
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type'), /^text\/html/);
    const html = await response.text();
    assert.ok(html.includes(`<h1>${title}</h1>`));
    assert.ok(html.includes(`href="..${other}">${otherTitle}</a>`));
    assert.match(html, /href="\.\.\/">[^<]*返回首页<\/a>/);
    assert.equal((await fetch(base + page, { method: 'HEAD' })).status, 200);
    assert.equal((await fetch(base + page, { method: 'POST' })).status, 405);
  }
});

test('登录入口及各页面导航链接均可访问', async () => {
  const login = await (await fetch(base + '/')).text();
  assert.match(login, /山野手记首页/);

  const pages = [
    '/product/productList.html',
    '/myorder/orderList.html',
    '/addrss/addressDetail.html',
    '/pay/payway.html',
  ];
  for (const page of pages) {
    assert.ok(login.includes(`href=".${page}"`), `首页缺少入口：${page}`);
    const html = await (await fetch(base + page)).text();
    for (const label of ['产品列表', '我的订单', '地址详情', '支付方式']) {
      assert.match(html, new RegExp(`>${label}</a>`), `${page} 缺少入口：${label}`);
    }
    const hrefs = [...html.matchAll(/<a\s[^>]*href="([^"]+)"[^>]*>/g)].map(match => match[1]);
    for (const href of hrefs) {
      const target = new URL(href, base + page).pathname;
      assert.equal((await fetch(base + target)).status, 200, `${page} 的链接 ${href} 不可访问`);
    }
  }
});
