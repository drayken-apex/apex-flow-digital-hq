import test from "node:test";
import assert from "node:assert/strict";
import { publicIp, validateWebUrl, extractReadableText } from "../src/ysai/web-snapshot.js";
test("blocks private, loopback, metadata and reserved network addresses",()=>{
  for(const ip of ["127.0.0.1","0.0.0.0","10.2.3.4","172.16.2.2","192.168.0.1","169.254.169.254","100.64.0.1","192.0.2.2","198.51.100.1","203.0.113.3","::1","fc00::1","fe80::1","::ffff:127.0.0.1","2001:db8::1"])assert.equal(publicIp(ip),false,ip);
  assert.equal(publicIp("8.8.8.8"),true);
});
test("only permits public HTTPS hostnames with default port and no credentials",()=>{
  assert.equal(validateWebUrl("https://www.example.org/article").hostname,"www.example.org");
  for(const link of ["http://example.org","https://localhost/","https://127.0.0.1/","https://example.org:8443/","https://user:pass@example.org/","https://x.internal/","https://example.org/#fragment"]) {
    assert.throws(()=>validateWebUrl(link),link);
  }
});
test("website text extractor discards scripts, style and HTML tags",()=>{
  const content=extractReadableText("<html><style>secret_style</style><p>Hello <b>world</b> &amp; friends.</p><script>secret_script</script></html>");
  assert.match(content,/Hello world & friends/);
  assert.doesNotMatch(content,/secret_/);
});
