// Shared helpers for the gated "Abstract & Base Paper" access flow.
// These fields are never exposed by public catalogue endpoints; they are
// returned only after a verified student submission has been stored.

const GATED_PROJECT_FIELDS = [
  'abstract',
  'base_paper_url', 'base_paper_file', 'base_paper_pdf_url',
  'base_paper_title', 'base_paper_authors', 'base_paper_journal', 'base_paper_year',
  'base_paper_doi', 'base_paper_summary', 'base_paper_contribution',
  'base_paper_publisher', 'base_paper_publication', 'base_paper_keywords',
  'base_paper_publication_type', 'base_paper_citation', 'base_paper_verified',
  'base_paper_source', 'base_paper_abstract',
  'reference_year', 'reference_link', 'reference_status', 'reference_doi',
  'ieee_reference',
];

function clean(value) {
  return String(value == null ? '' : value).trim();
}

function isHttpUrl(value) {
  return /^https?:\/\//i.test(clean(value));
}

function isSearchUrl(value) {
  return /scholar\.google\.|google\.com\/search/i.test(clean(value));
}

function safeSourceUrl(value) {
  const url = clean(value);
  if (!isHttpUrl(url) || isSearchUrl(url)) return '';
  return url;
}

function isLikelyPdfUrl(value) {
  const url = clean(value);
  if (!url) return false;
  if (/^\/uploads\/[^?#]+\.pdf(\?|#|$)/i.test(url)) return true;
  if (!isHttpUrl(url)) return false;
  if (/\.pdf(\?|#|$)/i.test(url)) return true;
  if (/\/pdf(\/|\?|$)/i.test(url)) return true;
  if (/arxiv\.org\/pdf\//i.test(url)) return true;
  if (/article\/download\//i.test(url)) return true;
  if (/\/download\/[^?#]+\/[^?#]*fulltext/i.test(url)) return true;
  if (/[?&](download|format=pdf|type=pdf)(=|&|$)/i.test(url)) return true;
  return false;
}

function stripGatedProjectFields(project) {
  if (!project) return project;
  const result = { ...project };
  GATED_PROJECT_FIELDS.forEach((field) => { delete result[field]; });
  return result;
}

function buildGatedContent(project) {
  if (!project) return null;

  const doi = clean(project.base_paper_doi || project.reference_doi).replace(/^https?:\/\/doi\.org\//i, '');
  const doiUrl = doi ? `https://doi.org/${doi}` : '';
  const sourceUrl = safeSourceUrl(clean(project.base_paper_url || project.reference_link) || doiUrl);

  const localPdf = clean(project.base_paper_file);
  const localPdfUrl = localPdf
    ? (isHttpUrl(localPdf) ? localPdf : localPdf.startsWith('/') ? localPdf : `/${localPdf.replace(/^\/+/, '')}`)
    : '';
  const candidatePdf = clean(project.base_paper_pdf_url) || localPdfUrl || (isLikelyPdfUrl(sourceUrl) ? sourceUrl : '');
  const pdfUrl = isLikelyPdfUrl(candidatePdf) ? candidatePdf : '';

  const verified = Number(project.base_paper_verified) === 1
    || clean(project.reference_status).toLowerCase() === 'verified';
  const year = clean(project.base_paper_year || project.reference_year);
  const title = clean(project.base_paper_title);
  const verified2026 = Boolean(verified && year === '2026' && title && sourceUrl && !isSearchUrl(sourceUrl));

  return {
    projectId: project.id,
    projectCode: clean(project.project_code),
    projectTitle: clean(project.title),
    abstract: clean(project.abstract),
    basePaper: {
      verified2026,
      title,
      authors: clean(project.base_paper_authors),
      year,
      venue: clean(project.base_paper_publication || project.base_paper_journal),
      publisher: clean(project.base_paper_publisher),
      doi,
      doiUrl,
      sourceUrl,
      pdfUrl,
      abstract: clean(project.base_paper_abstract || project.base_paper_summary),
      keywords: clean(project.base_paper_keywords),
      citation: clean(project.base_paper_citation),
      type: clean(project.base_paper_publication_type),
      source: clean(project.base_paper_source),
    },
  };
}

module.exports = {
  GATED_PROJECT_FIELDS,
  buildGatedContent,
  stripGatedProjectFields,
  isLikelyPdfUrl,
};
