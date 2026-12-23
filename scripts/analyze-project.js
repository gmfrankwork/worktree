#!/usr/bin/env node
'use strict';

const { existsSync, readFileSync, writeFileSync, mkdirSync } = require('node:fs');
const { spawnSync } = require('node:child_process');
const { dirname, join } = require('node:path');

const root = join(__dirname, '..');

const outputFlag = process.argv.indexOf('--output');
const outputPath =
    outputFlag !== -1 && process.argv[outputFlag + 1]
        ? process.argv[outputFlag + 1]
        : join(root, 'analysis-report.json');

const expectedLinks = [
    { label: '产品列表', path: '/public/product/productList.html' },
    { label: '我的订单', path: '/public/myorder/orderList.html' },
    { label: '地址详情', path: '/public/addrss/addressDetail.html' },
    { label: '支付方式', path: '/public/pay/payway.html' },
];

const pages = [
    {
        id: 'NAV-001',
        title: '产品列表页面导航不完整',
        file: 'public/product/productList.html',
    },
    {
        id: 'NAV-002',
        title: '我的订单页面导航不完整',
        file: 'public/myorder/orderList.html',
    },
    {
        id: 'NAV-003',
        title: '地址详情页面导航不完整',
        file: 'public/addrss/addressDetail.html',
    },
    {
        id: 'NAV-004',
        title: '支付方式页面导航不完整',
        file: 'public/pay/payway.html',
    },
];

function linksFromHtml(html) {
    const links = [];
    const regex = /<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
    let match;

    while ((match = regex.exec(html))) {
        const text = match[2]
            .replace(/<[^>]+>/g, '')
            .replace(/&nbsp;/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();

        links.push({
            href: match[1].trim(),
            text,
        });
    }

    return links;
}

function checkNavigation(id, title, file) {
    const fullPath = join(root, file);

    if (!existsSync(fullPath)) {
        return {
            id,
            title,
            file,
            passed: false,
            detail: `文件不存在：${file}`,
        };
    }

    const html = readFileSync(fullPath, 'utf8');
    const links = linksFromHtml(html);
    const base = `https://example.invalid/${file}`;
    const problems = [];

    for (const expected of expectedLinks) {
        const candidates = links.filter(link => link.text === expected.label);

        if (!candidates.length) {
            problems.push(`缺少导航入口：${expected.label}`);
            continue;
        }

        const resolvedPaths = candidates.map(link => {
            try {
                return new URL(link.href, base).pathname;
            } catch {
                return null;
            }
        });

        if (!resolvedPaths.includes(expected.path)) {
            problems.push(
                `入口“${expected.label}”指向不正确：期望 ${expected.path}，实际 ${resolvedPaths.join(', ')}`
            );
        }

        if (!existsSync(join(root, expected.path.slice(1)))) {
            problems.push(`链接目标文件不存在：${expected.path.slice(1)}`);
        }
    }

    return {
        id,
        title,
        file,
        passed: problems.length === 0,
        detail: problems.length ? problems.join('\n') : '四个导航入口完整',
    };
}

function checkLogin() {
    return checkNavigation(
        'LOGIN-001',
        '登录首页缺少功能入口',
        'public/index.html'
    );
}

function runNpm(args) {
    const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';

    const result = spawnSync(npmCommand, args, {
        cwd: root,
        encoding: 'utf8',
        env: { ...process.env, CI: 'true' },
        timeout: 120000,
    });

    const output = [
        result.stdout,
        result.stderr,
        result.error && result.error.message,
    ]
        .filter(Boolean)
        .join('\n')
        .trim();

    return {
        ok: result.status === 0 && !result.error,
        status: result.status,
        output: output.slice(-4000),
    };
}

function checkTests() {
    const result = runNpm(['test']);

    return {
        id: 'TEST-001',
        title: '自动化测试失败',
        file: 'server.test.js / pages.test.js',
        passed: result.ok,
        detail: result.ok
            ? 'npm test 执行成功'
            : `npm test 执行失败（退出码 ${result.status}）\n${result.output}`,
    };
}

function checkBuild() {
    const result = runNpm(['run', 'build']);

    const requiredFiles = [
        'index.html',
        ...pages.map(page => page.file.replace(/^public\//, '')),
    ];

    const missingFiles = requiredFiles.filter(
        file => !existsSync(join(root, 'dist', file))
    );

    const passed = result.ok && missingFiles.length === 0;

    let detail = result.ok
        ? 'npm run build 执行成功'
        : `npm run build 执行失败（退出码 ${result.status}）\n${result.output}`;

    if (missingFiles.length) {
        detail += `\n构建产物缺失：${missingFiles.join(', ')}`;
    }

    return {
        id: 'BUILD-001',
        title: '静态页面构建失败',
        file: 'build-pages.js',
        passed,
        detail,
    };
}

const checks = [
    ...pages.map(page => checkNavigation(page.id, page.title, page.file)),
    checkLogin(),
    checkTests(),
    checkBuild(),
];

const report = {
    generatedAt: new Date().toISOString(),
    branch: process.env.GITHUB_REF_NAME || 'local',
    commit: process.env.GITHUB_SHA || 'local',
    checks,
};

mkdirSync(dirname(outputPath), { recursive: true });
writeFileSync(outputPath, `${JSON.stringify(report, null, 2)}\n`);

for (const check of checks) {
    const status = check.passed ? 'PASS' : 'FAIL';
    console.log(`${status} [${check.id}] ${check.title}`);
    if (!check.passed) console.log(`     ${check.detail}`);
}

console.log(`\n分析报告已生成：${outputPath}`);