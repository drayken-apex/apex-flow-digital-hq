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
  const id='123e4567-e89b-42d3-a456-426614174000';
  assert.equal(permitted('GET', '/ysai/workspaces'), true);
  assert.equal(permitted('POST', '/ysai/workspaces'), true);
  assert.equal(permitted('POST', '/ysai/agents'), true);
  assert.equal(permitted('GET', '/ysai/agents?workspaceId='+id), true);
  assert.equal(permitted('GET', '/ysai/knowledge/'+id), true);
  assert.equal(permitted('PATCH', '/ysai/agents/'+id), true);
  assert.equal(permitted('DELETE', '/ysai/agents/'+id), true);
  assert.equal(permitted('POST', '/ysai/chat'), true);
  assert.equal(permitted('POST', '/ysai/review-site'), true);
  assert.equal(permitted('GET', '/ysai/access?workspaceId='+id), true);
  assert.equal(permitted('DELETE', '/ysai/access/'+id+'?workspaceId='+id), true);
  assert.equal(permitted('GET', '/ysai/agents?workspaceId=http://evil.com'), false);
  assert.equal(permitted('GET', '/ysai/agents?workspaceId='+id+'&admin=1'), false);
  assert.equal(permitted('POST', '/ysai/delete-all'), false);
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
