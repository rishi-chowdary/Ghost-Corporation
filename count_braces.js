const fs = require('fs');
const content = fs.readFileSync('apps/dashboard/src/app/page.tsx', 'utf8').split('\n').slice(0, 543);
let depth = 0;
for(let i=0; i<content.length; i++) {
  let line = content[i];
  depth += (line.match(/{/g) || []).length;
  depth -= (line.match(/}/g) || []).length;
  if (depth !== 1 && i > 41 && !line.includes("const ")) {
     // print lines that are at weird depth
  }
}
console.log("Final depth before return:", depth);
