const fs = require('fs');
const path = require('path');

const bundleFile = process.argv[2];
if (!bundleFile) {
  console.error('Usage: node unpack.js <bundle-file>');
  process.exit(1);
}

const raw = fs.readFileSync(bundleFile, 'utf8');
const parts = raw.split('=====FILE: ').slice(1);

for (const part of parts) {
  const match = part.match(/^(.+?)=====\r?\n([\s\S]*)$/);
  if (!match) continue;
  const filePath = match[1].trim();
  const content = match[2].trimEnd() + '\n';
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
  console.log('Filled:', filePath);
}
console.log('Done! Total files written:', parts.length);