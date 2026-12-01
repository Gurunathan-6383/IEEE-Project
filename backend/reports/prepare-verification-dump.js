// Creates a temporary copy of the pre-cleanup backup for a read-only preservation comparison.
const fs = require('fs');

const source = 'backend/reports/backup-before-cleanup.sql';
const target = 'backend/reports/backup-before-cleanup-verify.sql';
const sql = fs.readFileSync(source, 'utf8');
fs.writeFileSync(target, sql.replace(/ieee_projects_madurai_new/g, 'ieee_projects_madurai_verify_tmp'));
console.log(`Prepared ${target}`);
