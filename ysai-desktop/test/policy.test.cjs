'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizedBase, permitted } = require('../policy.cjs');

test('localhost HTTP and remote HTTPS are accepted', () => {
  assert.equal(normalizedBase('http://127.0.0.1:8787'), 'http://127.0.0.1:8787');
  assert.equal(normalizedBase('http://localhost:8787'), 'http://localhost:8787');
  assert.equal(normalizedBase('https://core.example.com'), 'https://core.example.com');
});
test('reject remote HTTP and embedded credentials', () => {
  for (const value of ['http://example.com', 'http://192.168.1.5:8787',
    'https://name:secret@example.com', 'javascript:alert(1)',
    'https://example.com/path', 'https://example.com/?token=secret']) {
    assert.throws(() => normalizedBase(value));
  }
});
test('only allow explicit safe API paths', () => {
  assert.equal(permitted('POST', '/yui/chat'), true);
  assert.equal(permitted('POST', '/yui/developer/chat'), true);
  assert.equal(permitted('GET', '/yui/memory'), true);
  assert.equal(permitted('GET', '/yui/changes/YUI-0001'), true);
  assert.equal(permitted('GET', '/yui/changes/../../yui/changes'), false);
  assert.equal(permitted('GET', '/yui/changes/arbitrary'), false);
  assert.equal(permitted('POST', '/yui/developer/change_approve'), true);
  assert.equal(permitted('POST', '/yui/deploy'), false);
  assert.equal(permitted('POST', '/yui/developer/repo_delete_file'), false);
  assert.equal(permitted('POST', '/yui/developer/../../yui/chat'), false);
  assert.equal(permitted('GET', '//evil.example.com'), false);
  assert.equal(permitted('GET', '/health?x=1'), false);
  assert.equal(permitted('DELETE', '/yui/memory'), false);
});
