// node peek.js <wf dir name> [n agents] : latest actions and any errors of a workflow's agents
const fs=require('fs');const B='/root/.claude/projects/-home-user-ASCoding11-github-io/8bf4734d-3efb-5df3-8cbb-28e213e5115b/subagents/workflows/';
const w=process.argv[2],n=+process.argv[3]||2,k=+process.argv[4]||10;
const fsx=fs.readdirSync(B+w).filter(f=>/^agent-.*\.jsonl$/.test(f)).map(f=>({f,t:fs.statSync(B+w+'/'+f).mtimeMs})).sort((a,b)=>b.t-a.t).slice(0,n);
for(const {f} of fsx){const L=fs.readFileSync(B+w+'/'+f,'utf8').split('\n').filter(Boolean);console.log('=====',w,f,L.length,'events');
const out=[];for(const l of L){let e;try{e=JSON.parse(l)}catch(x){continue}
const m=e.message;if(!m||!m.content||typeof m.content==='string')continue;
for(const c of m.content){if(c.type==='text'&&c.text.trim())out.push('TEXT: '+c.text.slice(0,300));if(c.type==='tool_use')out.push('TOOL: '+JSON.stringify(c.input).slice(0,220));if(c.type==='tool_result'){const t=JSON.stringify(c.content);if(/Error|REFUSED|not found|No such|Cannot find/.test(t))out.push('  RESULT!: '+t.slice(0,260))}}}
console.log(out.slice(-k).join('\n'));}
