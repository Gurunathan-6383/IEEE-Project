import { ExternalLink, Download, ShieldCheck, BookOpen, X } from 'lucide-react';

function isHttpUrl(value) {
  return /^https?:\/\//i.test(String(value || '').trim());
}

function clean(value) {
  return String(value == null ? '' : value).trim();
}

function isLikelyPdfUrl(value) {
  const u = clean(value);
  if (!isHttpUrl(u)) return false;
  if (/\.pdf(\?|#|$)/i.test(u)) return true;
  if (/\/pdf(\/|\?|$)/i.test(u)) return true;
  if (/arxiv\.org\/pdf\//i.test(u)) return true;
  if (/article\/download\//i.test(u)) return true;
  if (/\/download\/[^?#]+\/[^?#]*fulltext/i.test(u)) return true;
  if (/[?&](download|format=pdf|type=pdf)(=|&|$)/i.test(u)) return true;
  return false;
}

function hasVerifiedPaper(project) {
  const verified = Number(project.base_paper_verified) === 1 || String(project.reference_status || '').toLowerCase() === 'verified';
  const year = clean(project.base_paper_year || project.reference_year);
  const url = clean(project.base_paper_url || project.reference_link);
  const title = clean(project.base_paper_title);
  // Strict: only 2026, verified, real source URL/title; never search pages.
  const isSearch = /scholar\.google\.|google\.com\/search/i.test(url);
  return verified && year === '2026' && !!title && isHttpUrl(url) && !isSearch;
}

export default function BasePaperModal({ project, onClose }) {
  if (!project) return null;
  const verified = hasVerifiedPaper(project);
  const title = clean(project.base_paper_title);
  const authors = clean(project.base_paper_authors);
  const year = clean(project.base_paper_year || project.reference_year);
  const venue = clean(project.base_paper_publication || project.base_paper_journal);
  const publisher = clean(project.base_paper_publisher);
  const doi = clean(project.base_paper_doi || project.reference_doi).replace(/^https?:\/\/doi\.org\//i, '');
  const doiUrl = doi ? `https://doi.org/${doi}` : '';
  const sourceUrl = clean(project.base_paper_url || project.reference_link || doiUrl);
  const rawPdfUrl = clean(project.base_paper_pdf_url);
  const localPdf = clean(project.base_paper_file);
  const localPdfUrl = localPdf ? (isHttpUrl(localPdf) ? localPdf : localPdf.startsWith('/') ? localPdf : `/${localPdf.replace(/^\/+/, '')}`) : '';
  const candidatePdf = rawPdfUrl || localPdfUrl || (isLikelyPdfUrl(sourceUrl) ? sourceUrl : '');
  const pdfUrl = candidatePdf && isLikelyPdfUrl(candidatePdf) && candidatePdf !== sourceUrl ? candidatePdf : (candidatePdf && isLikelyPdfUrl(candidatePdf) && candidatePdf === sourceUrl ? candidatePdf : '');
  const showPdf = !!pdfUrl;
  const showSource = isHttpUrl(sourceUrl) && sourceUrl !== pdfUrl;
  const abstract = clean(project.base_paper_abstract || project.base_paper_summary);
  const keywords = clean(project.base_paper_keywords);
  const citation = clean(project.base_paper_citation || project.ieee_reference);
  const type = clean(project.base_paper_publication_type);
  const source = clean(project.base_paper_source);

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <div className="modal asset-modal base-paper-modal" role="dialog" aria-modal="true" aria-label="Base Paper Details" onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3><BookOpen size={18} /> Base Paper Details</h3>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close"><X size={20} /></button>
        </div>
        <div className="asset-modal-body base-paper-modal-body">
          <div className="bp-project-ref">
            <span className="table-code">{project.project_code || 'Project'}</span>
            <span>{clean(project.title)}</span>
          </div>

          {verified ? (
            <article className="bp-paper-card">
              <div className="bp-badges">
                <span className="bp-badge bp-badge-verified"><ShieldCheck size={14} /> Verified 2026 Research Paper</span>
                {publisher ? <span className="bp-badge">{publisher}</span> : null}
                {source ? <span className="bp-badge bp-badge-muted">Source: {source}</span> : null}
                {type ? <span className="bp-badge bp-badge-muted">{type}</span> : null}
              </div>

              <h2 className="bp-title">{title}</h2>
              {authors ? <p className="bp-authors"><strong>Authors:</strong> {authors}</p> : <p className="bp-authors muted"><strong>Authors:</strong> Not available in metadata</p>}

              <div className="bp-meta-grid">
                <div className="bp-meta-item"><span>Published Year</span><strong>{year || 'N/A'}</strong></div>
                <div className="bp-meta-item"><span>Journal / Conference</span><strong>{venue || 'N/A'}</strong></div>
                <div className="bp-meta-item"><span>Publisher</span><strong>{publisher || 'N/A'}</strong></div>
                <div className="bp-meta-item"><span>DOI</span><strong>{doi ? (doiUrl ? <a href={doiUrl} target="_blank" rel="noreferrer">{doi}</a> : doi) : 'N/A'}</strong></div>
              </div>

              {abstract ? (
                <section className="bp-section">
                  <h4>Abstract</h4>
                  <p>{abstract}</p>
                </section>
              ) : null}

              {keywords ? (
                <section className="bp-section">
                  <h4>Keywords</h4>
                  <div className="bp-keywords">{keywords.split(',').map((k) => clean(k)).filter(Boolean).map((k) => <span key={k} className="bp-keyword">{k}</span>)}</div>
                </section>
              ) : null}

              {citation ? (
                <section className="bp-section">
                  <h4>Citation / Reference</h4>
                  <p className="bp-citation">{citation}</p>
                </section>
              ) : null}

              <div className="bp-actions">
                {showSource ? <a className="btn btn-primary btn-sm" href={sourceUrl} target="_blank" rel="noreferrer"><ExternalLink size={15} /> Open Original Paper</a> : null}
                {showPdf ? <a className={`btn ${showSource ? 'btn-outline' : 'btn-primary'} btn-sm`} href={pdfUrl} target="_blank" rel="noreferrer" download><Download size={15} /> Download PDF</a> : null}
                {!showSource && !showPdf && doiUrl ? <a className="btn btn-primary btn-sm" href={doiUrl} target="_blank" rel="noreferrer"><ExternalLink size={15} /> Open Original Paper</a> : null}
              </div>
              {showPdf ? <p className="bp-note">PDF availability is based on the verified source link. If the publisher restricts access, use Open Original Paper.</p> : <p className="bp-note">A Download PDF button is shown only when a legitimate accessible PDF URL or stored PDF file is available.</p>}
            </article>
          ) : (
            <article className="bp-paper-card bp-unverified">
              <div className="bp-badges">
                <span className="bp-badge bp-badge-muted"><BookOpen size={14} /> Base Paper</span>
              </div>
              <h2 className="bp-title">2026 research paper metadata will appear here.</h2>
              <p className="bp-authors">The project record is being updated with a genuine 2026 publication. No fabricated or older-year metadata is displayed.</p>
            </article>
          )}
        </div>
      </div>
    </div>
  );
}
