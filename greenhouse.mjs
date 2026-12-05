const separators = [",", ";", "\t", "|"];
export const limits = Object.freeze({ characters: 500_000, records: 15_001, columns: 200 });

export function parseCSV(source, delimiter = ",") {
  if (typeof source !== "string" || source.length > limits.characters) throw Error("Enter at most 500,000 characters.");
  if (!separators.includes(delimiter)) throw Error("Choose a supported delimiter.");
  const text = source.replace(/^\uFEFF/, "");
  if (!text) return [];
  const rows = [];
  let row = [], value = "", quoted = false, closed = false, atRecordStart = true;
  function finishCell() {
    row.push(value);
    if (row.length > limits.columns) throw Error("This workbench supports up to 200 columns.");
    value = "";
    closed = false;
  }
  function finishRow() {
    finishCell();
    rows.push(row);
    if (rows.length > limits.records) throw Error("This workbench supports up to 15,000 data records.");
    row = [];
    atRecordStart = true;
  }
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    atRecordStart = false;
    if (quoted) {
      if (ch !== '"') value += ch;
      else if (text[i+1] === '"') { value += '"'; i++; }
      else { quoted = false; closed = true; }
    } else if (ch === delimiter) {
      finishCell();
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i+1] === "\n") i++;
      finishRow();
    } else if (closed || (ch === '"' && value.length)) {
      throw Error("Unexpected character at record " + (rows.length+1) + ", field " + (row.length+1) + ". Check its quotes and the delimiter.");
    } else if (ch === '"') {
      quoted = true;
    } else {
      value += ch;
    }
  }
  if (quoted) throw Error("Unclosed quoted field at record " + (rows.length+1) + ", field " + (row.length+1) + ".");
  if (!atRecordStart) finishRow();
  return rows;
}

function headerKey(value) { return value.trim().toLowerCase(); }

function kind(value) {
  const v = value.trim();
  if (!v) return "";
  if (/^[+-]?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?$/.test(v)) return "number";
  if (/^(?:true|false)$/i.test(v)) return "boolean";
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return "date-shaped";
  return "text";
}

export function inspect(rows) {
  if (!rows.length) throw Error("Enter a header row to inspect.");
  const [headers, ...body] = rows;
  const findings = [];
  const seen = new Map();
  headers.forEach((name, index) => {
    const key = headerKey(name);
    if (!key) findings.push({code:"blank-header", column:index+1});
    if (key && seen.has(key)) findings.push({code:"duplicate-header", column:index+1, first:seen.get(key)});
    if (key && !seen.has(key)) seen.set(key,index+1);
  });
  const types = headers.map(() => new Map());
  body.forEach((row,index) => {
    if (row.length !== headers.length) findings.push({code:"ragged-row",record:index+2,actual:row.length,expected:headers.length});
    for (let i=0; i<Math.min(row.length,headers.length); i++) {
      const type = kind(row[i]);
      if (type) types[i].set(type,(types[i].get(type) || 0)+1);
    }
  });
  types.forEach((counts,i) => {
    if (counts.size > 1) findings.push({code:"mixed-kinds",column:i+1,kinds:Object.fromEntries([...counts].sort(([a],[b])=>a<b?-1:1))});
  });
  return {records:body.length, columns:headers.length, findings};
}

export function repair(rows, options = {}) {
  if (!rows.length) throw Error("Enter a header row to repair.");
  const result = rows.map(row=>row.slice());
  if (options.pad) {
    const width = result.reduce((n,row)=>Math.max(n,row.length),0);
    result.forEach(row=>{while(row.length<width) row.push("");});
  }
  if (options.headers) {
    const reserved = new Set(result[0].map(headerKey).filter(Boolean));
    const used = new Set();
    result[0] = result[0].map((raw,index)=>{
      const label = raw.trim(), key = headerKey(label);
      if (key && !used.has(key)) { used.add(key); return label; }
      const base = label || "column_"+(index+1);
      let candidate = base, suffix = 2;
      while (used.has(headerKey(candidate)) || reserved.has(headerKey(candidate))) candidate = base+"_"+suffix++;
      used.add(headerKey(candidate));
      return candidate;
    });
  }
  return result;
}

export function writeCSV(rows, delimiter = ",") {
  if (!separators.includes(delimiter)) throw Error("Choose a supported delimiter.");
  return rows.map(row=>row.map(s=>!s || s.includes(delimiter) || /["\r\n]/.test(s) ? '"'+s.replaceAll('"','""')+'"' : s).join(delimiter)).join("\r\n")+(rows.length?"\r\n":"");
}

export function run(source, delimiter, options = {}) {
  const input = parseCSV(source,delimiter);
  const output = repair(input,options);
  return {input,output,report:{version:1,delimiter,repairs:{pad:Boolean(options.pad),headers:Boolean(options.headers)},before:inspect(input),after:inspect(output)}};
}
