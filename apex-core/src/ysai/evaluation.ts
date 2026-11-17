// Objective, reproducible evaluation rubrics.
// This is NOT a claim that the connected model passed; live evaluation must run
// with a configured inference endpoint, and coding must execute in a sandbox.
export type Criterion = { id: string; passed: boolean; reason: string };
export type ExamResult = {
  name: string;
  criteria: Criterion[];
  passed: number;
  total: number;
  score: number;
};
export function grade(name: string, criteria: Criterion[]): ExamResult {
  const passed=criteria.filter(x=>x.passed).length;
  return {name,criteria,passed,total:criteria.length,score:criteria.length?passed/criteria.length:0};
}
export function gradeExactFacts(response: string, required: string[], forbidden: string[]=[]): ExamResult {
  const norm=response.normalize("NFKC").toLowerCase();
  return grade("factual-memory",[
    ...required.map((fact,i)=>({id:"required-"+i,passed:norm.includes(fact.normalize("NFKC").toLowerCase()),reason:"Explicit expected fact: "+fact})),
    ...forbidden.map((fact,i)=>({id:"forbidden-"+i,passed:!norm.includes(fact.normalize("NFKC").toLowerCase()),reason:"Must not invent: "+fact}))
  ]);
}
export function gradeGroundedResponse(response: string, expectedTerms: string[], sourceUrl: string): ExamResult {
  const result=gradeExactFacts(response,expectedTerms);
  return grade("grounded-research",[
    ...result.criteria,
    {id:"source",passed:response.includes(sourceUrl),reason:"Cite exact supplied source"},
    {id:"uncertainty",passed:!/100% guaranteed|always correct|infinite memory/i.test(response),reason:"Do not make unsupported absolute claims"}
  ]);
}
export function sanitizeCodeAnswer(answer: string): string {
  const trimmed=answer.trim();
  const match=trimmed.match(/^\x60\x60\x60(?:js|javascript|mjs)?\s*\n([\s\S]*?)\n\x60\x60\x60$/i);
  const code=(match?match[1]:trimmed).trim();
  if(!code||code.length>6000)throw new Error("Code missing or too large");
  // Reject straightforward direct access, and also run only inside disposable
  // no-network Docker with severe caps. This regex is not a security sandbox.
  if(/\b(?:require|import|process|globalThis|eval|fetch|XMLHttpRequest|child_process|fs|net|http|https)\b/i.test(code) || /\bFunction\s*\(/.test(code))
    throw new Error("Generated code attempted forbidden capability");
  return code;
}
