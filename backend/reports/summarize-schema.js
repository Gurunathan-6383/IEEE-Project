const data = require('./inspect-schema.json');

console.log('=== CREATE TABLE departments ===\n' + data.tables.departments);
console.log('\n=== CREATE TABLE domains ===\n' + data.tables.domains);
console.log('\n=== CREATE TABLE projects ===\n' + data.tables.projects);
console.log('\n=== Categories ===');
for (const c of data.categoryRows) console.log(`${c.id}\t${c.name}\t${c.slug}`);
console.log('\n=== Departments ===');
for (const d of data.departmentRows) console.log(`${d.id}\t${d.category}\t${d.name}\t${d.slug}\tprojects=${d.project_count}\tdomains=${d.domain_count}`);
console.log('\n=== Removed domains ===');
for (const d of data.removedDomainRows) console.log(`${d.id}\t${d.name}\t${d.department}\t${d.category}\tprojects=${d.project_count}`);
console.log('\n=== Data Science projects ===');
for (const p of data.dataScienceRows) console.log(`${p.id}\t${p.domain}\t${p.title}`);
console.log('\n=== BCA projects ===');
for (const p of data.bcaRows) console.log(`${p.id}\t${p.domain}\t${p.title}`);
