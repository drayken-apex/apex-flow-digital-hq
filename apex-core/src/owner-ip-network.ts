import { isIP } from "node:net";

/**
 * Cloudflare's published edge ranges, checked 2026-10-06 against
 * https://www.cloudflare.com/ips/ (also published as ips-v4 and ips-v6).
 */
export const CLOUDFLARE_EDGE_CIDRS = [
  "103.21.244.0/22", "103.22.200.0/22", "103.31.4.0/22", "104.16.0.0/13", "104.24.0.0/14",
  "108.162.192.0/18", "131.0.72.0/22", "141.101.64.0/18", "162.158.0.0/15", "172.64.0.0/13",
  "173.245.48.0/20", "188.114.96.0/20", "190.93.240.0/20", "197.234.240.0/22", "198.41.128.0/17",
  "2400:cb00::/32", "2606:4700::/32", "2803:f800::/32", "2405:b500::/32", "2405:8100::/32",
  "2a06:98c0::/29", "2c0f:f248::/32",
] as const;

const IPV4_BITS = 32;
const IPV6_BITS = 128;
const IPV4_MAPPED_PREFIX = 0xffffn << 64n;

type ParsedAddress = { family: 4 | 6; value: bigint };
type ParsedCidr = ParsedAddress & { prefix: number };

function parseAddress(input: string): ParsedAddress | null {
  const value = input.trim();
  const family = isIP(value);
  if (family === 4) {
    const octets = value.split(".").map(Number);
    if (octets.length !== 4 || octets.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return null;
    return { family: 4, value: octets.reduce((result, part) => (result << 8n) | BigInt(part), 0n) };
  }
  if (family !== 6) return null;

  const halves = value.split("::");
  if (halves.length > 2) return null;
  const parseHalf = (half: string): number[] | null => {
    if (!half) return [];
    const groups: number[] = [];
    const tokens = half.split(":");
    for (let index = 0; index < tokens.length; index++) {
      const token = tokens[index]!;
      if (token.includes(".")) {
        if (index !== tokens.length - 1) return null;
        const ipv4 = parseAddress(token);
        if (!ipv4 || ipv4.family !== 4) return null;
        groups.push(Number((ipv4.value >> 16n) & 0xffffn), Number(ipv4.value & 0xffffn));
      } else {
        if (!/^[0-9a-fA-F]{1,4}$/.test(token)) return null;
        groups.push(Number.parseInt(token, 16));
      }
    }
    return groups;
  };

  const left = parseHalf(halves[0] ?? "");
  const right = parseHalf(halves.length === 2 ? halves[1] ?? "" : "");
  if (!left || !right) return null;
  const count = left.length + right.length;
  if ((halves.length === 1 && count !== 8) || (halves.length === 2 && count >= 8)) return null;
  const groups = [...left, ...Array(halves.length === 2 ? 8 - count : 0).fill(0), ...right];
  const number = groups.reduce((result, part) => (result << 16n) | BigInt(part), 0n);
  return { family: 6, value: number };
}

function parseCidr(input: string): ParsedCidr | null {
  const value = input.trim();
  const slash = value.lastIndexOf("/");
  const addressText = slash < 0 ? value : value.slice(0, slash);
  const address = parseAddress(addressText);
  if (!address) return null;
  const bits = address.family === 4 ? IPV4_BITS : IPV6_BITS;
  const prefix = slash < 0 ? bits : Number(value.slice(slash + 1));
  if (!Number.isInteger(prefix) || prefix < 0 || prefix > bits) return null;
  return { ...address, prefix };
}

function networkMask(family: 4 | 6, prefix: number): bigint {
  const bits = family === 4 ? IPV4_BITS : IPV6_BITS;
  return prefix === 0 ? 0n : ((1n << BigInt(prefix)) - 1n) << BigInt(bits - prefix);
}

function mappedIpv4(value: bigint): bigint | null {
  return (value >> 32n) === IPV4_MAPPED_PREFIX ? value & 0xffffffffn : null;
}

function dottedIpv4(value: bigint): string {
  return [24n, 16n, 8n, 0n].map((shift) => Number((value >> shift) & 0xffn)).join(".");
}

/** Canonicalize IPv4-mapped IPv6 addresses so a mapped peer matches IPv4 CIDRs. */
export function normalizeIpAddress(ip: string): string {
  const address = parseAddress(ip);
  if (address?.family === 6) {
    const v4 = mappedIpv4(address.value);
    if (v4 !== null) return dottedIpv4(v4);
  }
  return address ? ip.trim() : "";
}

/** True only for valid IPv4/IPv6 addresses and canonical CIDR network values. */
export function isValidCidr(value: string): boolean {
  const network = parseCidr(value);
  if (!network) return false;
  const mapped = network.family === 6 ? mappedIpv4(network.value) : null;
  if (mapped !== null && network.prefix >= 96) {
    const prefix = network.prefix - 96;
    return (mapped & networkMask(4, prefix)) === mapped;
  }
  return (network.value & networkMask(network.family, network.prefix)) === network.value;
}

/** Compare a single IP with a CIDR, including IPv6 compressed and embedded-v4 forms. */
export function ipMatchesCidr(ip: string, cidr: string): boolean {
  let address = parseAddress(ip);
  let network = parseCidr(cidr);
  if (!address || !network) return false;

  if (address.family === 6 && network.family === 4) {
    const v4 = mappedIpv4(address.value);
    if (v4 === null) return false;
    address = { family: 4, value: v4 };
  } else if (address.family === 4 && network.family === 6 && network.prefix >= 96) {
    const v4 = mappedIpv4(network.value);
    if (v4 === null) return false;
    network = { family: 4, value: v4, prefix: network.prefix - 96 };
  }

  if (address.family !== network.family) return false;
  const mask = networkMask(address.family, network.prefix);
  return (address.value & mask) === (network.value & mask);
}

export function ipAddressCidr(ip: string): string | null {
  const address = parseAddress(ip);
  if (!address) return null;
  const mapped = address.family === 6 ? mappedIpv4(address.value) : null;
  if (mapped !== null) return `${dottedIpv4(mapped)}/${IPV4_BITS}`;
  return `${ip.trim()}/${address.family === 4 ? IPV4_BITS : IPV6_BITS}`;
}

export function isLoopbackAddress(ip: string): boolean {
  return ipMatchesCidr(ip, "127.0.0.0/8") || ipMatchesCidr(ip, "::1/128");
}

/** Pure predicate for the one-time initial bootstrap. The peer and resolved address must match. */
export function canBootstrapOwnerIp(input: {
  authenticated: boolean;
  owner: boolean;
  authSource: string | null | undefined;
  peerIp: string;
  sourceIp: string;
  allowlistEmpty: boolean;
  bootstrapUsed: boolean;
}): boolean {
  return input.authenticated && input.owner && input.authSource === "apex_session" &&
    input.allowlistEmpty && !input.bootstrapUsed && isLoopbackAddress(input.peerIp) &&
    normalizeIpAddress(input.sourceIp) === normalizeIpAddress(input.peerIp);
}

/**
 * Use CF-Connecting-IP only when the socket peer is a published Cloudflare edge
 * or a proxy range explicitly reserved for the local Cloudflare Tunnel. XFF is
 * intentionally never consulted.
 */
export function resolveClientIp(
  socketAddress: string,
  cfConnectingIp: string | undefined,
  trustedTunnelProxyCidrs: readonly string[] = [],
): string {
  const peer = normalizeIpAddress(socketAddress);
  if (!peer) return "";
  const cloudflarePeer = CLOUDFLARE_EDGE_CIDRS.some((range) => ipMatchesCidr(peer, range));
  const trustedTunnelPeer = trustedTunnelProxyCidrs.some((range) => ipMatchesCidr(peer, range));
  const headerIp = normalizeIpAddress(cfConnectingIp ?? "");
  if ((cloudflarePeer || trustedTunnelPeer) && headerIp) return headerIp;
  return peer;
}

export type ApprovalIdentity = { authenticated: boolean; owner: boolean; auth_source?: string | null };
export type IpAllowlistEntry = { network: string; expires_at?: string | null };
export type ApprovalDecision = { allowed: boolean; reason: string };

export function evaluateOwnerApproval(
  identity: ApprovalIdentity | null,
  sourceIp: string,
  entries: readonly IpAllowlistEntry[],
  now = Date.now(),
): ApprovalDecision {
  if (!identity?.authenticated) return { allowed: false, reason: "owner_session_required" };
  if (!identity.owner) return { allowed: false, reason: "owner_required" };
  if (identity.auth_source !== "apex_session") return { allowed: false, reason: "owner_session_required" };
  if (!normalizeIpAddress(sourceIp)) return { allowed: false, reason: "source_ip_unavailable" };
  const active = entries.filter((entry) => {
    if (!parseCidr(entry.network)) return false;
    return entry.expires_at == null || new Date(entry.expires_at).getTime() > now;
  });
  if (active.length === 0) return { allowed: false, reason: entries.length ? "allowlist_expired" : "allowlist_empty" };
  if (!active.some((entry) => ipMatchesCidr(sourceIp, entry.network))) return { allowed: false, reason: "new_network" };
  return { allowed: true, reason: "owner_session_and_allowlisted_ip" };
}
