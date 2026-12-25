const test = require('node:test');
const assert = require('node:assert/strict');
const { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { buildPages } = require('./build-pages');

test('Pages 重建只包含页面资源，子路径可用且无原生提交或接口回退', t => {
  const root = mkdtempSync(join(tmpdir(), 'pages-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const output = join(root, 'dist');
  buildPages(output);
  writeFileSync(join(output, 'stale.txt'), 'not for publication');
  buildPages(output);
  assert.deepEqual(readdirSync(output).sort(), [
    'addrss', 'cart', 'coupon', 'index.html', 'login.css', 'login.js',
    'myorder', 'pay', 'product', 'valley.svg',
  ]);

  const html = readFileSync(join(output, 'index.html'), 'utf8');
  for (const file of ['login.css', 'login.js', 'valley.svg']) {
    assert.ok(html.includes(`"./${file}"`));
    assert.deepEqual(readFileSync(join(output, file)), readFileSync(join(__dirname, 'public', file)));
  }
  assert.match(html, /在线演示.*请勿输入真实密码/);
  assert.match(html, /connect-src 'none'; form-action 'none'/);
  assert.match(html, /<form [^>]*data-mode="demo" method="dialog" autocomplete="off"/);
  assert.doesNotMatch(html, /\/api\/login|current-password|<input[^>]*\sname=/);
  assert.equal(html.match(/<input[^>]* disabled/g)?.length, 2);
  assert.match(html, /type="submit" disabled/);
  const pages = {
    'product/productList.html': '产品列表',
    'myorder/orderList.html': '我的订单',
    'addrss/addressDetail.html': '地址详情',
    'pay/payway.html': '支付方式',
    'cart/cartList.html': '购物车',
    'coupon/couponList.html': '优惠券中心',
  };
  const nav = html.match(/<nav class="home-links"[^>]*>([\s\S]*?)<\/nav>/)[1];
  assert.equal(nav.match(/<a\s/g).length, 6);
  for (const [page, label] of Object.entries(pages)) {
    assert.ok(nav.includes(`href="./${page}">${label}</a>`), `首页缺少入口：${page}`);
    assert.deepEqual(readFileSync(join(output, page)), readFileSync(join(__dirname, 'public', page)));
  }

  const rootUrl = 'https://example.org/worktree/';
  const cart = 'cart/cartList.html';
  const coupon = 'coupon/couponList.html';
  for (const [page, other] of [[cart, coupon], [coupon, cart]]) {
    const content = readFileSync(join(output, page), 'utf8');
    const links = [...content.matchAll(/<a\s[^>]*href="([^"]+)"/g)]
      .map(match => new URL(match[1], rootUrl + page).href);
    assert.ok(links.includes(rootUrl), `${page} 无法返回站点首页`);
    assert.ok(links.includes(rootUrl + other), `${page} 无法跳转到 ${other}`);
    assert.ok(content.includes("url('../valley.svg')"));
  }
});
