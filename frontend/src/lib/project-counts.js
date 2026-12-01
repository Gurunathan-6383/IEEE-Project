// Shared count logic for project listing pages.
// Counts are derived from the same API project dataset used to render cards,
// with search/category/department scoping applied without hiding counts behind
// the currently selected domain filter.

const slugify = (value) => String(value || '')
  .normalize('NFKD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/&/g, 'and')
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-+|-+$/g, '');

// Catalogue slugs are short ("engineering"); fallback project names are not
// ("Engineering Projects"). Normalise both forms so offline data counts too.
const CATEGORY_ALIASES = {
  'engineering-projects': 'engineering',
  engineering: 'engineering',
  'arts-and-science-projects': 'arts-science',
  'arts-science-projects': 'arts-science',
  'arts-science': 'arts-science',
  'medical-projects': 'medical',
  medical: 'medical',
};

// CSE, IT and CSE / IT are the same department in this catalogue. Accept every
// spelling so filters and counts cannot disagree because of a name mismatch.
const DEPARTMENT_ALIASES = {
  cse: 'cse-it',
  it: 'cse-it',
  'cse-it': 'cse-it',
  'cse-and-it': 'cse-it',
  'it-and-cse': 'cse-it',
  cs: 'cse-it',
  'cs-it': 'cse-it',
  'computer-science-and-information-technology': 'cse-it',
  'computer-science-it': 'cse-it',
  'b-sc-computer-science-it': 'b-sc-computer-science-it',
  'bsc-computer-science-it': 'b-sc-computer-science-it',
};

const DOMAIN_ALIASES = {
  iot: 'iot',
  'internet-of-things': 'iot',
  ai: 'artificial-intelligence',
  ml: 'machine-learning',
};

export const COUNT_ALIASES = {
  category: CATEGORY_ALIASES,
  department: DEPARTMENT_ALIASES,
  domain: DOMAIN_ALIASES,
};

// Pages use this to normalise a catalogue item's slug/name before deduplicating
// or comparing filters. COUNT_ALIASES itself is a lookup table, not a function.
export const countKey = (value, aliases = {}) => canonicalKey(value, aliases);

const canonicalKey = (value, aliases = {}) => {
  const slug = slugify(value);
  return slug ? aliases[slug] || slug : '';
};

const categoryKey = (project) => canonicalKey(project.category_slug || project.category_name, CATEGORY_ALIASES);
const departmentKey = (project) => canonicalKey(project.department_slug || project.department_name, DEPARTMENT_ALIASES);
const domainKey = (project) => canonicalKey(project.domain_slug || project.domain_name, DOMAIN_ALIASES);

// Mirrors the backend /api/projects search clause so counts and cards use the same rules.
export function matchesProjectSearch(project, query) {
  const search = String(query || '').trim().toLowerCase();
  if (!search) return true;
  return [
    project.project_code,
    project.title,
    project.short_description,
    project.description,
    project.abstract,
    project.technology,
    project.category_name,
    project.department_name,
    project.domain_name,
  ].some((value) => String(value || '').toLowerCase().includes(search));
}

function countBy(items, keyFor) {
  return items.reduce((counts, item) => {
    const key = keyFor(item);
    if (key) counts[key] = (counts[key] || 0) + 1;
    return counts;
  }, {});
}

export function buildProjectCounts(projects, { query = '', category = '', department = '' } = {}) {
  const searched = (Array.isArray(projects) ? projects : []).filter((project) => matchesProjectSearch(project, query));
  const wantedCategory = canonicalKey(category, CATEGORY_ALIASES);
  const wantedDepartment = canonicalKey(department, DEPARTMENT_ALIASES);
  const categoryProjects = wantedCategory
    ? searched.filter((project) => categoryKey(project) === wantedCategory)
    : searched;
  const departmentProjects = wantedDepartment
    ? categoryProjects.filter((project) => departmentKey(project) === wantedDepartment)
    : categoryProjects;

  return {
    total: searched.length,
    categoryTotal: categoryProjects.length,
    departmentTotal: departmentProjects.length,
    categoryCounts: countBy(searched, categoryKey),
    departmentCounts: countBy(categoryProjects, departmentKey),
    domainCounts: countBy(departmentProjects, domainKey),
  };
}

export function countValue(countMap, item, aliases = {}) {
  if (!countMap) return null;
  const candidates = [item?.slug, item?.name].map((value) => canonicalKey(value, aliases)).filter(Boolean);
  for (const key of candidates) {
    if (Object.prototype.hasOwnProperty.call(countMap, key)) return countMap[key];
  }
  // Leave unknown keys unresolved so callers can use the DB-backed catalogue
  // count. A real zero is still rendered when the catalogue also has no count.
  return null;
}

export function formatCount(value) {
  if (value === null || value === undefined || value === '') return '—';
  const number = Number(value);
  return Number.isFinite(number) ? String(number) : '—';
}
