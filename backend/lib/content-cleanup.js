// Removes retired department/domain labels from project copy after reclassification.
// Only wording is changed: titles, technologies, prices, IDs and images are never touched.

const TEXT_COLUMNS = [
  'short_description', 'description', 'abstract', 'problem_statement', 'existing_system',
  'proposed_system', 'system_architecture', 'objectives', 'features', 'modules',
  'technologies_detail', 'software_requirements', 'hardware_requirements', 'advantages',
  'applications', 'future_scope',
];

const STALE_PATTERNS = {
  legacyBscCs: /\bB\.Sc Computer Science\b(?!\s*\/\s*IT)/i,
  legacyBscIt: /\bB\.Sc IT\b/i,
  legacyArtsAiStudent: /\bArtificial Intelligence (students|stream|final year project demonstrations)\b/i,
  removedDomain: /\b(General Projects|Interdisciplinary|Management Systems)\b/i,
  legacyEngineering: /(?<!CSE \/ )(?<!B\.Sc Computer Science \/ )\b(IT|AI & Data Science|Other Departments) (students|stream|final year project demonstrations)\b/i,
};

function cleanText(value, departmentName, domainName) {
  let text = String(value || '');
  if (!text) return { value, changes: [] };

  const department = String(departmentName || '');
  const domain = String(domainName || '');
  const changes = [];

  const replace = (name, pattern, replacement) => {
    const global = new RegExp(pattern.source, pattern.flags.includes('g') ? pattern.flags : `${pattern.flags}g`);
    if (!global.test(text)) return;
    text = text.replace(global, replacement);
    changes.push(name);
  };

  if (department === 'B.Sc Computer Science / IT') {
    replace('legacyBscCs', STALE_PATTERNS.legacyBscCs, department);
    replace('legacyBscIt', STALE_PATTERNS.legacyBscIt, department);
    replace(
      'legacyEngineering',
      STALE_PATTERNS.legacyEngineering,
      (_, suffix) => `${department} ${suffix}`,
    );
  }

  if (department === 'Data Science') {
    replace('legacyArtsAiStudent', STALE_PATTERNS.legacyArtsAiStudent, (_, suffix) => `Data Science ${suffix}`);
  }

  if (domain) {
    replace('removedDomain', STALE_PATTERNS.removedDomain, domain);
  }

  return { value: text, changes: [...new Set(changes)] };
}

function cleanRow(row) {
  const updates = {};
  const changes = [];
  for (const column of TEXT_COLUMNS) {
    const result = cleanText(row[column], row.department_name, row.domain_name);
    if (result.value !== row[column]) {
      updates[column] = result.value;
      changes.push(...result.changes);
    }
  }
  return { updates, changes: [...new Set(changes)] };
}

function staleFieldCount(rows) {
  let count = 0;
  for (const row of rows) {
    for (const column of TEXT_COLUMNS) {
      const value = String(row[column] || '');
      if (Object.values(STALE_PATTERNS).some((pattern) => pattern.test(value))) count += 1;
    }
  }
  return count;
}

module.exports = {
  TEXT_COLUMNS,
  STALE_PATTERNS,
  cleanText,
  cleanRow,
  staleFieldCount,
};
