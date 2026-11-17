import test from "node:test";
import assert from "node:assert/strict";
import {publicSearch,searxBase,safePublicResult} from "../src/ysai/local-search.js";
test("research requires local search provider, refuses arbitrary remote/private endpoint",()=>{
  assert.equal(searxBase("http://127.0.0.1:8888"),"http://127.0.0.1:8888");
  for(const url of ["http://example.com:8888","https://127.0.0.1:8888",
    "http://192.168.0.1:8888","http://user:pw@127.0.0.1:8888",
    "http://localhost:8888/admin"])assert.throws(()=>searxBase(url));
});
test("live search sources reject unsafe result links",()=>{
  assert.equal(safePublicResult("https://example.com/info"),"https://example.com/info");
  for(const value of ["file:///etc/passwd","javascript:alert(1)",
    "http://169.254.169.254","https://localhost","https://192.168.1.1","https://x.internal"])
    assert.equal(safePublicResult(value),null);
});
test("local SearXNG JSON yields unique cited source results, strips HTML",async()=>{
  let seen="";
  const result=await publicSearch({baseUrl:"http://127.0.0.1:8888",query:"safe local search"},async(url)=>{
    seen=String(url);
    return new Response(JSON.stringify({results:[
      {title:"<b>Useful</b>",url:"https://example.org/",content:"<p>Public</p> source",engine:"google"},
      {title:"duplicate",url:"https://example.org/",content:"duplicate"},
      {title:"bad",url:"http://127.0.0.1/secrets",content:"no"},
      {title:"Second",url:"https://docs.example.org/guide",content:"Overview",engine:"bing"}
    ]}),{status:200});
  });
  assert.match(seen,/format=json/);
  assert.equal(result.results.length,2);
  assert.equal(result.results[0]?.title,"Useful");
  assert.equal(result.results[0]?.snippet,"Public source");
  assert.equal(result.provider,"searxng");
});
test("research reports unconfigured JSON provider failure",async()=>{
  await assert.rejects(()=>publicSearch({baseUrl:"http://localhost:8888",query:"hello world"},async()=>new Response("Forbidden",{status:403})),/Enable JSON output/);
});
