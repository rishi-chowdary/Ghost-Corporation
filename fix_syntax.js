const fs = require('fs');
const lines = fs.readFileSync('apps/dashboard/src/app/page.tsx', 'utf8').split('\n');
// We want to delete the duplicate block.
// line 1573 (index 1572) is `            )}`
// line 1574 (index 1573) is `                  `
// line 1575 (index 1574) is `                  {/* General Whitelist */}`
// ...
// line 1736 (index 1735) is `            )}`
// We want to keep line 1573.
// So we keep `lines.slice(0, 1573)` (which includes up to index 1572).
// Then we want the next line to be line 1737 (index 1736), which is `          </div>`.
// So we append `lines.slice(1736)`.

console.log("Last kept line (1573):", lines[1572]);
console.log("First deleted line (1574):", lines[1573]);
console.log("Last deleted line (1736):", lines[1735]);
console.log("First kept line after delete (1737):", lines[1736]);

const newLines = [...lines.slice(0, 1573), ...lines.slice(1736)];
fs.writeFileSync('apps/dashboard/src/app/page.tsx', newLines.join('\n'));
console.log("Fixed!");
