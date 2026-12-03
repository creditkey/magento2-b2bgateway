const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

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
