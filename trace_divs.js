const fs = require('fs');
const content = fs.readFileSync('apps/dashboard/src/app/page.tsx', 'utf8').split('\n');
let divCount = 0;
for(let i=1330; i<=1736; i++) {
  let line = content[i];
  
  let opens = (line.match(/<div/g) || []).length;
  let closes = (line.match(/<\/div>/g) || []).length;
  
  if (opens > 0 || closes > 0) {
    divCount += opens;
    divCount -= closes;
    console.log(`L${i+1}: +${opens} -${closes} = ${divCount} | ${line.trim()}`);
  }
}
