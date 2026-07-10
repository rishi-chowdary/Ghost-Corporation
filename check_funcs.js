const fs = require('fs');
const content = fs.readFileSync('apps/dashboard/src/app/page.tsx', 'utf8').split('\n').slice(0, 543);
let inFunc = false;
let funcName = "";
let depth = 0;
for(let i=0; i<content.length; i++) {
  let line = content[i];
  if(line.includes("const ") && line.includes(" = ") && line.includes("=> {")) {
    funcName = line.trim();
    depth = 0;
    inFunc = true;
  }
  if(inFunc) {
    depth += (line.match(/{/g) || []).length;
    depth -= (line.match(/}/g) || []).length;
    if(depth === 0) {
      console.log(`Function closed OK: ${funcName}`);
      inFunc = false;
    }
  }
}
if(inFunc) console.log(`Function NOT closed: ${funcName}, depth: ${depth}`);
