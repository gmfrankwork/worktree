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
    'addrss', 'index.html', 'login.css', 'login.js', 'myorder', 'pay', 'product', 'valley.svg',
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
  for (const page of [
    'product/productList.html', 'myorder/orderList.html',
    'addrss/addressDetail.html', 'pay/payway.html',
  ]) {
    assert.ok(html.includes(`href="./${page}"`), `首页缺少入口：${page}`);
    assert.deepEqual(readFileSync(join(output, page)), readFileSync(join(__dirname, 'public', page)));
  }
});
