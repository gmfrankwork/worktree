const { readFileSync, writeFileSync, copyFileSync, mkdirSync, rmSync } = require('node:fs');
const { dirname, join } = require('node:path');

const source = join(__dirname, 'public');

function buildPages(output) {
  let html = readFileSync(join(source, 'index.html'), 'utf8');

  // Fail the build if a template change would leave any local login defaults in place.
  function replace(original, replacement) {
    if (html.split(original).length !== 2) throw new Error('Expected one match for: ' + original);
    html = html.replace(original, replacement);
  }

  replace('<head>', `<head>
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'none'; form-action 'none'; base-uri 'none'">`);
  replace('登录山野手记，继续记录你的旅程。', '<strong>在线演示</strong>，仅使用演示账号，请勿输入真实密码。');
  replace('data-mode="local" method="post" action="/api/login"',
          'data-mode="demo" method="dialog" autocomplete="off" spellcheck="false"');
  replace('name="email" type="email" autocomplete="email"',
          'type="email" autocomplete="off" disabled');
  replace('name="password" type="password" autocomplete="current-password"',
          'type="password" autocomplete="one-time-code" disabled');
  replace('type="submit"', 'type="submit" disabled');

  rmSync(output, { recursive: true, force: true });
  mkdirSync(output);
  for (const asset of [
    'login.css', 'login.js', 'valley.svg',
    'product/productList.html', 'myorder/orderList.html',
    'addrss/addressDetail.html', 'pay/payway.html',
    'cart/cartList.html', 'coupon/couponList.html',
  ]) {
    mkdirSync(dirname(join(output, asset)), { recursive: true });
    copyFileSync(join(source, asset), join(output, asset));
  }
  writeFileSync(join(output, 'index.html'), html);
}

if (require.main === module) buildPages(join(__dirname, 'dist'));

module.exports = { buildPages };
