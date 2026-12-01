const data = require('./inspect-cleanup.json');

console.log('=== CSE / IT removed domains ===');
console.log(`count=${data.cseRemoved.length}`);
for (const p of data.cseRemoved) {
  console.log(`${p.id}\t${p.domain}\t${p.title}\t${p.technology}`);
}

console.log('\n=== Arts & Science affected departments ===');
console.log(`count=${data.affected.length}`);
for (const p of data.affected) {
  console.log(`${p.id}\t${p.department}\t${p.domain}\t${p.title}\t${p.technology}`);
}

console.log('\n=== Departments ===');
for (const d of data.departments) {
  console.log(`${d.id}\t${d.category}\t${d.name}\t${d.slug}\tcat=${d.category_id}`);
}

console.log('\n=== Domains ===');
for (const d of data.domains) {
  console.log(`${d.id}\t${d.department}\t${d.name}\t${d.slug}`);
}
