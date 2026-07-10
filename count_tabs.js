const fs = require('fs');
const content = fs.readFileSync('apps/dashboard/src/app/page.tsx', 'utf8').split('\n');
let divCount = 0;
let currentTab = null;
for(let i=734; i<=1737; i++) {
  let line = content[i];
  if(line.includes("activeTab ===")) {
    currentTab = line;
    divCount = 0;
  }
  divCount += (line.match(/<div/g) || []).length;
  divCount -= (line.match(/<\/div>/g) || []).length;
  if(line.includes(")}")) {
    console.log(`Tab ${currentTab} ended with div balance: ${divCount}`);
  }
}
