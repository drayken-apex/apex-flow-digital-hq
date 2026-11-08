'use strict';
const ALLOWED_GET = new Set([
  '/health', '/health/providers', '/health/services', '/yui/system',
  '/yui/developer/console', '/projects', '/yui/changes', '/yui/memory'
]);
const ALLOWED_POST = new Set(['/yui/chat', '/yui/developer/chat', '/yui/memory']);
const ALLOWED_DEVELOPER_ACTIONS = new Set([
  'change_approve', 'change_reject', 'change_revise', 'change_create',
  'change_plan', 'workspace_create', 'workspace_inspect', 'change_diff',
  'change_request_approval', 'run_dev_command', 'repo_status',
  'repo_tree', 'repo_read_file', 'repo_search'
]);
function normalizedBase(value) {
  const url = new URL(value);
  const isLoopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (url.username || url.password || url.search || url.hash ||
      (url.protocol !== 'https:' && !(url.protocol === 'http:' && isLoopback)) ||
      url.pathname !== '/') {
    throw new Error('Use a local HTTP address or an HTTPS Apex Core root URL.');
  }
  return url.origin;
}
const ID = "[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}";
const ID_RX = new RegExp("^/ysai/(?:workspaces|brains|agents|knowledge|links)/" + ID + "$");
const LIST_RX = new RegExp("^/ysai/(?:agents|brains|knowledge|links|access)\\?workspaceId=" + ID + "$");
const REVOKE_RX = new RegExp("^/ysai/access/" + ID + "\\?workspaceId=" + ID + "$");
const YSAS_LIST_RX = new RegExp("^/ysas/(?:apps|saved)\\?workspaceId=" + ID + "$");
const YSAS_REMOVE_RX = new RegExp("^/ysas/saved/" + ID + "\\?workspaceId=" + ID + "$");
const YSAI_CONVERSATIONS_LIST_RX = new RegExp("^/ysai/conversations\\?workspaceId=" + ID + "$");
const YSAI_CONVERSATIONS_DETAIL_RX = new RegExp("^/ysai/conversations/" + ID + "\\?workspaceId=" + ID + "$");
const AGENT_ACTION_RX = new RegExp("^/ysai/agents/" + ID + "/(?:run|runs)$");
const PLURAL = new Set(["/ysai/workspaces","/ysai/brains","/ysai/agents","/ysai/knowledge","/ysai/links","/ysai/access"]);
function permitted(method, endpoint) {
  if (typeof endpoint !== 'string' || !endpoint.startsWith('/') || endpoint.startsWith('//') ||
      endpoint.includes('..') || endpoint.includes('#') || endpoint.includes('%') ||
      endpoint.length > 500) return false;
  if (method === 'GET') {
    if (ALLOWED_GET.has(endpoint) || /^\/yui\/changes\/YUI-[0-9]{1,10}$/.test(endpoint)) return true;
    return endpoint === "/ysai/profile" || AGENT_ACTION_RX.test(endpoint) || endpoint === "/ysai/workspaces" || YSAI_CONVERSATIONS_LIST_RX.test(endpoint) || YSAI_CONVERSATIONS_DETAIL_RX.test(endpoint) || YSAS_LIST_RX.test(endpoint) || LIST_RX.test(endpoint) ||
      ID_RX.test(endpoint);
  }
  if (method === 'POST') {
    if (AGENT_ACTION_RX.test(endpoint) && endpoint.endsWith("/run")) return true;
    if(endpoint==="/ysai/profile")return true;
    if (ALLOWED_POST.has(endpoint) || PLURAL.has(endpoint) || endpoint === '/ysai/review-site' || endpoint === '/ysai/chat' || endpoint === '/ysas/apps' || endpoint === '/ysas/save' || endpoint === '/ysai/conversations' || endpoint === '/ysai/chat/session' || endpoint === '/ysai/research') return true;
    if (endpoint.startsWith('/yui/developer/')) {
      return ALLOWED_DEVELOPER_ACTIONS.has(endpoint.slice('/yui/developer/'.length));
    }
  }
  if (method === 'PATCH') return /^\/ysai\/agents\//.test(endpoint) && ID_RX.test(endpoint);
  if (method === 'DELETE') return ID_RX.test(endpoint) || REVOKE_RX.test(endpoint) || YSAS_REMOVE_RX.test(endpoint) || YSAI_CONVERSATIONS_DETAIL_RX.test(endpoint);
  return false;
}
module.exports = { normalizedBase, permitted };
