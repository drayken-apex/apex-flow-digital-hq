import test from "node:test";
import assert from "node:assert/strict";
import { grade, gradeExactFacts, gradeGroundedResponse, sanitizeCodeAnswer } from "../src/ysai/evaluation.js";
test("exam reports objective criterion counts",()=>{
  const result=grade("sample",[{id:"one",passed:true,reason:"correct"},{id:"two",passed:false,reason:"wrong"}]);
  assert.equal(result.score,0.5);assert.equal(result.passed,1);assert.equal(result.total,2);
});
test("memory recall grading requires exact supplied facts, rejects invented claim",()=>{
  const result=gradeExactFacts("copper penguin sector seven",["copper penguin","sector seven"],["secret password"]);
  assert.equal(result.score,1);
  assert.ok(gradeExactFacts("I guessed",["copper penguin"]).score<1);
  assert.ok(gradeExactFacts("secret password",[],["secret password"]).score===0);
});
test("research grading requires literal source citation",()=>{
  const url="https://source.example.com/record";
  assert.equal(gradeGroundedResponse("12-minute cache, owner approval. "+url,["12-minute","owner approval"],url).score,1);
  assert.ok(gradeGroundedResponse("12-minute cache, owner approval, uncited",["12-minute","owner approval"],url).score<1);
});
test("coding grading rejects privileged API access and oversized answers",()=>{
  assert.throws(()=>sanitizeCodeAnswer("import fs from 'fs'; export function fn() {}"));
  assert.throws(()=>sanitizeCodeAnswer("process.exit(0)"));
  assert.throws(()=>sanitizeCodeAnswer(" ".repeat(8000)+"a"));
  assert.equal(sanitizeCodeAnswer("export function sumPositive(a){return 0}"),"export function sumPositive(a){return 0}");
});
