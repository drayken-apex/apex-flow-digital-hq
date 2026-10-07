import assert from "node:assert/strict";
import test from "node:test";

import {
  canBootstrapOwnerIp,
  evaluateOwnerApproval,
  ipAddressCidr,
  ipMatchesCidr,
  isLoopbackAddress,
  isValidCidr,
  normalizeIpAddress,
  resolveClientIp,
} from "../src/owner-ip-network.js";

const owner = { authenticated: true, owner: true, auth_source: "apex_session" };
const listed = [{ network: "198.51.100.14/32", expires_at: null }];

test("owner session from a listed IP is allowed", () => {
  assert.deepEqual(evaluateOwnerApproval(owner, "198.51.100.14", listed), {
    allowed: true,
    reason: "owner_session_and_allowlisted_ip",
  });
});

test("owner session from an unlisted IP is denied", () => {
  assert.equal(evaluateOwnerApproval(owner, "198.51.100.15", listed).allowed, false);
  assert.equal(evaluateOwnerApproval(owner, "198.51.100.15", listed).reason, "new_network");
});

test("a non-owner is denied even when the source IP is listed", () => {
  assert.equal(evaluateOwnerApproval({ authenticated: true, owner: false, auth_source: "apex_session" }, "198.51.100.14", listed).allowed, false);
});

test("a client-spoofed CF-Connecting-IP from a non-Cloudflare socket is ignored", () => {
  assert.equal(resolveClientIp("198.51.100.14", "203.0.113.9"), "198.51.100.14");
});

test("empty allowlist denies every approval", () => {
  assert.equal(evaluateOwnerApproval(owner, "198.51.100.14", []).reason, "allowlist_empty");
});

test("expired allowlist entry is denied", () => {
  const expired = [{ network: "198.51.100.14/32", expires_at: "2020-01-01T00:00:00Z" }];
  assert.equal(evaluateOwnerApproval(owner, "198.51.100.14", expired, Date.parse("2026-10-06T00:00:00Z")).allowed, false);
});

test("IPv6 CIDR matching handles compressed addresses", () => {
  assert.equal(ipMatchesCidr("2001:db8:abcd:12::42", "2001:db8:abcd::/48"), true);
  assert.equal(ipMatchesCidr("2001:db8:abce::42", "2001:db8:abcd::/48"), false);
  assert.equal(ipAddressCidr("2001:db8::5"), "2001:db8::5/128");
  assert.equal(isValidCidr("2001:db8:abcd::/48"), true);
  assert.equal(isValidCidr("2001:db8:abcd::1/48"), false);
});

test("CF-Connecting-IP is trusted only from a published Cloudflare edge", () => {
  assert.equal(resolveClientIp("104.16.5.1", "203.0.113.9"), "203.0.113.9");
  assert.equal(resolveClientIp("198.51.100.14", "203.0.113.9"), "198.51.100.14");
});

test("a Tunnel header is trusted only from an explicitly configured proxy peer", () => {
  assert.equal(resolveClientIp("127.0.0.1", "203.0.113.9", ["127.0.0.1/32"]), "203.0.113.9");
  assert.equal(resolveClientIp("127.0.0.1", "203.0.113.9"), "127.0.0.1");
});

test("IPv4-mapped IPv6 peers normalize to their IPv4 address", () => {
  assert.equal(normalizeIpAddress("::ffff:127.0.0.1"), "127.0.0.1");
  assert.equal(ipAddressCidr("::ffff:127.0.0.1"), "127.0.0.1/32");
  assert.equal(isLoopbackAddress("::ffff:127.0.0.1"), true);
});

test("the first-entry bootstrap is direct-loopback, owner-authenticated, empty, and one-time", () => {
  const base = { authenticated: true, owner: true, authSource: "apex_session", allowlistEmpty: true, bootstrapUsed: false };
  assert.equal(canBootstrapOwnerIp({ ...base, peerIp: "127.0.0.1", sourceIp: "127.0.0.1" }), true);
  assert.equal(canBootstrapOwnerIp({ ...base, peerIp: "127.0.0.1", sourceIp: "203.0.113.9" }), false);
  assert.equal(canBootstrapOwnerIp({ ...base, peerIp: "198.51.100.14", sourceIp: "198.51.100.14" }), false);
  assert.equal(canBootstrapOwnerIp({ ...base, peerIp: "127.0.0.1", sourceIp: "127.0.0.1", bootstrapUsed: true }), false);
  assert.equal(canBootstrapOwnerIp({ ...base, peerIp: "127.0.0.1", sourceIp: "127.0.0.1", authSource: "bootstrap_token" }), false);
});

test("bootstrap credentials alone are not an authenticated owner session", () => {
  assert.equal(evaluateOwnerApproval({ authenticated: true, owner: true, auth_source: "bootstrap_token" }, "198.51.100.14", listed).reason, "owner_session_required");
});
