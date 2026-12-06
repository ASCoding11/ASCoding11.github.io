const DW=require('./harness-orig.js');
const fx=require('/home/user/ASCoding11.github.io/e63334287a3deaa3/deepword/tools/fixtures/picks.json');
let bad=0,n=0;
for(const day of Object.keys(fx)){const a=DW.picksFor(day);const idx=a.map(p=>typeof p==='number'?p:p.i);n++;if(JSON.stringify(idx)!==JSON.stringify(fx[day])){bad++;if(bad<4)console.log(day,idx,fx[day]);}}
console.log('days',n,'mismatch',bad, Object.keys(fx)[0], Object.keys(fx).pop());
