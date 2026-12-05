import { limits, run, writeCSV } from "./greenhouse.mjs";
const byId=id=>document.getElementById(id);
let fixtures=[],current,revision=0;
function invalidate() {
  revision++;
  current=null;
  byId("csv").disabled=byId("report").disabled=true;
  byId("summary").textContent=byId("preview-size").textContent="";
  byId("preview").replaceChildren(); byId("findings").replaceChildren();
  byId("status").textContent="Input changed. Inspect the table to refresh the preview.";
}
const delimiter=()=>byId("delimiter").value==="tab"?"\t":byId("delimiter").value;
function explain(f) {
  if(f.code==="blank-header") return "Column "+f.column+" has a blank header.";
  if(f.code==="duplicate-header") return "Column "+f.column+" repeats the header in column "+f.first+".";
  if(f.code==="ragged-row") return "Record "+f.record+" has "+f.actual+" fields; the header has "+f.expected+".";
  return "Column "+f.column+" mixes "+Object.entries(f.kinds).map(([k,n])=>k+" ("+n+")").join(", ")+".";
}
function inspect() {
  invalidate();
  try {
    current=run(byId("source").value,delimiter(),{pad:byId("pad").checked,headers:byId("headers").checked});
    const {before,after}=current.report;
    byId("summary").textContent=before.records+" data records · "+before.columns+" source columns · "+before.findings.length+" source findings · "+after.findings.length+" after repairs.";
    const findings=before.findings.slice(0,20).map(explain);
    if(before.findings.length>20) findings.push("The report includes all "+before.findings.length+" findings.");
    if(!findings.length) findings.push("No findings under the current checks.");
    for(const message of findings){const item=document.createElement("li");item.textContent=message;byId("findings").append(item);}
    for (const [r,row] of current.output.slice(0,11).entries()){
      const tr=document.createElement("tr");
      for(const v of row.slice(0,12)){const cell=document.createElement(r?"td":"th");if(!r)cell.scope="col";cell.textContent=v;tr.append(cell);}
      byId("preview").append(tr);
    }
    byId("preview-size").textContent="Showing up to 10 data records and 12 columns. Downloads contain every record.";
    byId("csv").disabled=byId("report").disabled=false;
    byId("status").textContent="Inspection complete.";
  } catch(error){byId("status").textContent=error.message;}
}
function selectFixture() {
  const f=fixtures.find(item=>item.id===byId("sample").value);
  if(!f)return;
  byId("description").textContent=f.description;
  byId("source").value=f.source;
  byId("delimiter").value=f.delimiter==="\t"?"tab":f.delimiter;
  byId("file").value="";
  inspect();
}
function save(name,type,content) {
  const url=URL.createObjectURL(new Blob([content],{type}));
  const link=document.createElement("a");link.href=url;link.download=name;link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
byId("csv").onclick=()=>{if(current)save("greenhouse-output.csv","text/csv;charset=utf-8",writeCSV(current.output,delimiter()));};
byId("report").onclick=()=>{if(current)save("greenhouse-report.json","application/json",JSON.stringify(current.report,null,2)+"\n");};
byId("inspect").onclick=inspect; byId("sample").onchange=selectFixture;
for (const id of ["delimiter","pad","headers"]) byId(id).onchange=inspect;
function markCustom(){byId("sample").value="";byId("description").textContent="Select the delimiter matching your source.";}
byId("source").oninput=()=>{markCustom();invalidate();};
byId("file").onchange=async()=>{
  const file=byId("file").files[0];if(!file)return;
  markCustom();invalidate(); const version=revision;
  try{
    if(file.size>limits.characters*4)throw Error("File exceeds the 500,000-character workbench limit.");
    const content=new TextDecoder("utf-8",{fatal:true}).decode(await file.arrayBuffer());
    if(version!==revision)return;
    if(content.length>limits.characters)throw Error("Enter at most 500,000 characters.");
    byId("source").value=content;if(/\.tsv$/i.test(file.name))byId("delimiter").value="tab";inspect();
  }catch(error){if(version===revision){byId("source").value="";byId("status").textContent="Could not open this UTF-8 file. "+error.message;}}
};
try {
  const response=await fetch("./fixtures.json"); if(!response.ok)throw Error();
  fixtures=await response.json();
  byId("sample").add(new Option("Custom table",""));
  for(const f of fixtures)byId("sample").add(new Option(f.title,f.id));
  byId("sample").value=fixtures[0].id;selectFixture();
}catch{byId("status").textContent="Samples could not load. Paste a table or open a UTF-8 file to inspect it.";}
