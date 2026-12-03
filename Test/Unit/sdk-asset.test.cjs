const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const vm = require('node:vm');

const root = path.join(__dirname, '../..');
const lock = JSON.parse(fs.readFileSync(path.join(__dirname, 'Fixture/creditkey-sdk.json'), 'utf8'));
const digest = (algorithm, bytes) => `${algorithm}-${crypto.createHash(algorithm).update(bytes).digest('base64')}`;

test('vendored SDK bytes match the recorded npm artifact', () => {
    assert.equal(lock.package, '@credit-key/creditkey-js');
    assert.equal(lock.artifact, 'package/umd/creditkey-js.min.js');
    assert.equal(lock.path, 'view/base/web/js/lib/creditkey-js.min.js');
    assert.match(lock.tarballIntegrity, /^sha512-[A-Za-z0-9+/]{86}==$/);
    const bytes = fs.readFileSync(path.join(root, lock.path));
    assert.equal(bytes.length, lock.bytes);
    assert.equal(digest('sha256', bytes), lock.sha256);
    assert.equal(digest('sha384', bytes), lock.sha384);
    assert.ok(bytes.toString('utf8').startsWith(
        `/*!\n * ${lock.package} v${lock.version} - https://www.creditkey.com\n * MIT Licensed\n */`));
});

function sourceFiles(dir) {
    return fs.readdirSync(path.join(root, dir), {withFileTypes: true}).flatMap(entry => {
        const relativePath = path.join(dir, entry.name);
        return entry.isDirectory() ? sourceFiles(relativePath) : [relativePath];
    });
}

test('one base RequireJS mapping serves both areas from the local asset', () => {
    const sandbox = {};
    const config = fs.readFileSync(path.join(root, 'view/base/requirejs-config.js'), 'utf8');
    vm.runInNewContext(config, sandbox);
    assert.equal(sandbox.config.map['*'].creditkeysdk, 'CreditKey_B2BGateway/js/lib/creditkey-js.min');
    for (const area of ['frontend', 'adminhtml']) {
        assert.equal(fs.existsSync(path.join(root, 'view', area, 'requirejs-config.js')), false);
    }
});

test('no unversioned or remote SDK reference remains in module source', () => {
    for (const file of [...sourceFiles('view'), ...sourceFiles('etc')]) {
        if (file === lock.path) continue;
        const text = fs.readFileSync(path.join(root, file), 'utf8');
        assert.doesNotMatch(text, /@latest|creditkey-js@|unpkg\.com\/@credit-key/, file);
    }
});

test('unpkg script allowance stays for the Hyva companion module and is documented', () => {
    const csp = fs.readFileSync(path.join(root, 'etc/csp_whitelist.xml'), 'utf8');
    assert.match(csp, /<value id="unpkg-cdn" type="host">unpkg\.com<\/value>/);
    assert.match(csp, /<!--[^>]*Hyv[aä][^>]*-->/);
    const readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8');
    assert.ok(readme.includes(`${lock.package}@${lock.version}`));
    assert.ok(readme.includes(lock.sha256));
    assert.ok(readme.includes(lock.sha384));
});
