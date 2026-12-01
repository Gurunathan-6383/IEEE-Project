const fs = require('fs');
const raw = fs.readFileSync('./backend/reports/inspect-stale-text.json', 'utf8').replace(/^\uFEFF/, '');
const data = JSON.parse(raw);

console.log('Summary:', JSON.stringify(data.summary));
for (const pattern of Object.keys(data.summary)) {
  const samples = data.samples.filter((sample) => sample.pattern === pattern);
  console.log(`\n=== ${pattern} ===`);
  for (const sample of samples.slice(0, 6)) {
    console.log(`${sample.id}\t${sample.column}\t${sample.department}\t${sample.domain}\t${sample.match}\t${sample.title}`);
  }
}
