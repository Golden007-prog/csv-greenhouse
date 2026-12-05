import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {parseCSV, writeCSV, repair, run, limits} from "../greenhouse.mjs";
const fixtures=JSON.parse(await readFile(new URL("../fixtures.json",import.meta.url),"utf8"));
test("fixture identifiers and sample metadata",()=>{
  assert.ok(fixtures.length>=3);
  assert.equal(new Set(fixtures.map(f=>f.id)).size,fixtures.length);
  for(const f of fixtures) { assert.match(f.id,/^[a-z][a-z0-9-]*$/); assert.ok(f.title&&f.description); }
});
for(const f of fixtures) test(f.title,()=>{
  const {input,output,report}=run(f.source,f.delimiter,{pad:true,headers:true});
  assert.deepEqual(report.before.findings.map(v=>v.code),f.before);
  assert.deepEqual(report.after.findings.map(v=>v.code),f.after);
  assert.deepEqual(output,f.clean);
  assert.deepEqual(repair(input),input);
  assert.deepEqual(parseCSV(writeCSV(output,f.delimiter),f.delimiter),output);
});
test("preserves embedded CRLF, signed identifiers, trailing cells and blank records",()=>{
  const data=[["a","b"],['"a"',"s\r\nt"],["",""],[""],["001","+5"]];
  assert.deepEqual(parseCSV("\uFEFF"+writeCSV(data)),data);
  assert.deepEqual(parseCSV("a,b,\r\n\n"),[["a","b",""],[""]]);
});
test("rejects ambiguous quoting and inputs over published bounds",()=>{
  for (const input of ['a"b','"a"x','a,"b']) assert.throws(()=>parseCSV(input),/quote|character/i);
  assert.throws(()=>parseCSV("a".repeat(limits.characters+1)),/characters/);
  assert.throws(()=>parseCSV(",".repeat(200)),/columns/);
  assert.throws(()=>run("",","),/header/);
});
test("repairs do not mutate source rows and existing future headers are reserved",()=>{
  const rows=[["A","a","a_2","","column_4"],["z"]];
  const repaired=repair(rows,{headers:true,pad:true});
  assert.deepEqual(rows[1],["z"]);
  assert.deepEqual(repaired[0],["A","a_3","a_2","column_4_2","column_4"]);
});
