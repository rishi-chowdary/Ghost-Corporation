const fs = require('fs');
const content = fs.readFileSync('apps/dashboard/src/app/page.tsx', 'utf8').split('\n');
let divCount = 0;
for(let i=734; i<=1737; i++) {
  let line = content[i];
  divCount += (line.match(/<div/g) || []).length;
  divCount -= (line.match(/<\/div>/g) || []).length;
  if(divCount < 0) {
    console.log(`Found extra </div> at line ${i+1}`);
  }
}
console.log("Final div balance in section:", divCount);
