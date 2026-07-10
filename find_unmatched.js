const fs = require('fs');
const content = fs.readFileSync('apps/dashboard/src/app/page.tsx', 'utf8').split('\n').slice(0, 543).join('\n');
let stack = [];
for(let i = 0; i < content.length; i++) {
  if(content[i] === '{') stack.push(i);
  if(content[i] === '}') stack.pop();
}
console.log('Unmatched { indices:', stack);
stack.forEach(idx => {
  let line = content.substring(0, idx).split('\n').length;
  console.log('Unmatched { at line:', line, content.substring(idx-20, idx+20));
});
