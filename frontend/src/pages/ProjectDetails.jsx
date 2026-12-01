import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, Clock, Cpu, Download, ExternalLink, FileText, Hash, Layers, List, PlayCircle, Tag, Video } from 'lucide-react';
import { getProject } from '../api';
import ProjectCard from '../components/ProjectCard';
import BasePaperModal from '../components/BasePaperModal.jsx';
import { handleImageError, PLACEHOLDER_IMAGE } from '../lib/image-fallback';

const money = (value) => `Rs. ${Number(value || 0).toLocaleString('en-IN')}`;

function youtubeEmbed(url) {
  const value = String(url || '').trim();
  if (!value) return null;
  if (value.includes('/embed/')) return value;
  const watch = value.match(/[?&]v=([^&#]+)/);
  if (watch) return `https://www.youtube.com/embed/${watch[1]}`;
  const short = value.match(/youtu\.be\/([^?&#]+)/);
  if (short) return `https://www.youtube.com/embed/${short[1]}`;
  return null;
}

function resolveVideo(project) {
  const url = project?.video_url || project?.video_file || project?.demo_video_url || '';
  if (!url) return null;
  const embed = youtubeEmbed(url);
  if (embed) return { kind: 'youtube', url, embed };
  if (/\.(mp4|webm|ogg|m4v)(\?|$)/i.test(url) || String(url).startsWith('/uploads/')) return { kind: 'file', url };
  return { kind: 'link', url };
}

function resolvePaper(project) {
  if (project?.base_paper_file) return project.base_paper_file;
  if (project?.base_paper_url) return project.base_paper_url;
  if (String(project?.reference_status || '').toLowerCase() === 'verified' && project?.reference_link) return project.reference_link;
  return null;
}

function Content({ value }) {
  if (!value) return null;
  const lines = String(value).split('\n').map((line) => line.trim()).filter(Boolean);
  if (!lines.length) return null;
  if (lines.every((line) => line.startsWith('•') || line.startsWith('- '))) {
    return <ul className="detail-bullets">{lines.map((line, index) => <li key={index}>{line.replace(/^[•-]\s*/, '')}</li>)}</ul>;
  }
  if (lines.every((line) => /^\d+[\).]/.test(line))) {
    return <ol className="detail-steps">{lines.map((line, index) => <li key={index}>{line.replace(/^\d+[\).]\s*/, '')}</li>)}</ol>;
  }
  return <div className="detail-prose">{lines.map((line, index) => <p key={index}>{line}</p>)}</div>;
}

export default function ProjectDetails() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [activeSection, setActiveSection] = useState('');
  const [error, setError] = useState(false);
  const [showBasePaper, setShowBasePaper] = useState(false);

  useEffect(() => {
    setError(false);
    getProject(id)
      .then((result) => {
        setData(result);
        setActiveSection('overview');
      })
      .catch(() => setError(true));
  }, [id]);

  const project = data?.project;
  const related = data?.related || [];
  const video = useMemo(() => resolveVideo(project), [project]);
  const paper = useMemo(() => resolvePaper(project), [project]);
  const paperPdfUrl = useMemo(() => {
    const clean = (v) => String(v == null ? '' : v).trim();
    const isHttp = (v) => /^https?:\/\//i.test(clean(v));
    const likely = (v) => {
      const u = clean(v);
      if (!isHttp(u)) return false;
      return /\.pdf(\?|#|$)/i.test(u) || /\/pdf(\/|\?|$)/i.test(u) || /arxiv\.org\/pdf\//i.test(u) || /article\/download\//i.test(u) || /\/download\/[^?#]+\/[^?#]*fulltext/i.test(u) || /[?&](download|format=pdf|type=pdf)(=|&|$)/i.test(u);
    };
    const raw = clean(project?.base_paper_pdf_url);
    const local = clean(project?.base_paper_file);
    const localUrl = local ? (isHttp(local) ? local : local.startsWith('/') ? local : `/${local.replace(/^\/+/, '')}`) : '';
    const source = clean(project?.base_paper_url || project?.reference_link);
    const candidate = raw || localUrl || (likely(source) ? source : '');
    return likely(candidate) ? candidate : '';
  }, [project]);
  const finalPrice = Number(project?.final_price ?? project?.price ?? 0);
  const originalPrice = Number(project?.price ?? 0);
  const discountPercent = Number(project?.discount_percent ?? 0);
  const hasDiscount = discountPercent > 0 && finalPrice < originalPrice;

  const sections = useMemo(() => {
    if (!project) return [];
    const required = new Set(['abstract', 'introduction', 'problem', 'existing', 'existing-disadvantages', 'proposed', 'objectives', 'methodology', 'architecture', 'modules', 'module-description', 'technologies', 'software', 'hardware', 'advantages', 'disadvantages', 'applications', 'future', 'base-paper', 'conclusion']);
    return [
      { id: 'overview', title: 'Project Overview', icon: BookOpen, content: project.short_description || project.description || project.introduction },
      { id: 'abstract', title: 'Abstract', icon: BookOpen, content: project.abstract },
      { id: 'introduction', title: 'Introduction', icon: BookOpen, content: project.introduction || project.description },
      { id: 'problem', title: 'Problem Statement', icon: Tag, content: project.problem_statement },
      { id: 'existing', title: 'Existing System', icon: Layers, content: project.existing_system },
      { id: 'existing-disadvantages', title: 'Disadvantages of Existing System', icon: List, content: project.existing_system_disadvantages || project.disadvantages_of_existing_system },
      { id: 'proposed', title: 'Proposed System', icon: CheckCircle2, content: project.proposed_system },
      { id: 'objectives', title: 'Objectives', icon: List, content: project.objectives },
      { id: 'methodology', title: 'Methodology', icon: Cpu, content: project.implementation_methodology || project.methodology },
      { id: 'architecture', title: 'System Architecture', icon: Cpu, content: project.system_architecture },
      { id: 'modules', title: 'Modules', icon: Layers, content: project.modules },
      { id: 'module-description', title: 'Module Descriptions', icon: Layers, content: project.module_description },
      { id: 'technologies', title: 'Technologies Used', icon: Cpu, content: project.technologies_detail || project.technology },
      { id: 'software', title: 'Software Requirements', icon: BookOpen, content: project.software_requirements },
      { id: 'hardware', title: 'Hardware Requirements', icon: Cpu, content: project.hardware_requirements },
      { id: 'advantages', title: 'Advantages', icon: CheckCircle2, content: project.advantages },
      { id: 'disadvantages', title: 'Disadvantages', icon: List, content: project.disadvantages },
      { id: 'applications', title: 'Applications', icon: Tag, content: project.applications },
      { id: 'future', title: 'Future Enhancements', icon: ArrowRight, content: project.future_scope || project.future_enhancements },
      { id: 'base-paper', title: 'Base Paper Details', icon: FileText, content: project.base_paper_title || project.ieee_reference || (paper ? 'Base paper is available for this project.' : 'Suggested research reference available.') },
      { id: 'conclusion', title: 'Conclusion', icon: BookOpen, content: project.conclusion },
    ].map((section) => {
      if (required.has(section.id) && !String(section.content || '').trim()) {
        return { ...section, content: `Detailed ${section.title.toLowerCase()} information is available for this project. Please contact the team for the complete documentation.` };
      }
      return section;
    }).filter((section) => section.content && String(section.content).trim());
  }, [project, paper]);

  if (error) {
    return (
      <section className="section container empty-state">
        <h2>Project not found</h2>
        <p>This project may have been removed or archived. Browse all available projects instead.</p>
        <Link className="btn btn-primary" to="/projects">Back to Projects</Link>
      </section>
    );
  }

  if (!data || !project) return <section className="section container"><p>Loading project...</p></section>;

  return (
    <>
      <section className="page-banner slim">
        <div className="container">
          <div className="breadcrumb"><Link to="/">Home</Link> / <Link to="/projects">Projects</Link> / <strong>{project.title}</strong></div>
          <Link className="detail-back-link" to="/projects"><ArrowLeft size={15} /> Back to Projects</Link>
        </div>
      </section>

      <section className="detail-hero">
        <div className="container detail-hero-grid">
          <div className="detail-cover">
            <img src={project.image_url || PLACEHOLDER_IMAGE} alt={project.title} onError={handleImageError} />
          </div>
          <div className="detail-hero-info">
            <div className="detail-tags">
              {project.project_code ? <span className="code-chip"><Hash size={14} /> {project.project_code}</span> : null}
              <span><Layers size={14} /> {project.category_name}</span>
              <span><Tag size={14} /> {project.department_name || 'Department'}</span>
              <span><Cpu size={14} /> {project.domain_name || 'Domain'}</span>
            </div>
            <h1>{project.title}</h1>
            <p className="detail-hero-code"><strong>Project Code:</strong> {project.project_code || 'Not assigned'}</p>
            <p className="detail-hero-domain"><strong>Department:</strong> {project.department_name || '—'} &nbsp;|&nbsp; <strong>Domain:</strong> {project.domain_name || '—'}</p>
            <p className="detail-hero-tech"><strong>Technologies Used:</strong> {project.technology || project.technologies_detail || 'As per requirement'}</p>
            <p className="detail-hero-intro">{project.short_description || project.introduction || project.description}</p>
            <div className="detail-hero-meta">
              <span><Clock size={16} /> {project.duration || '3 - 6 months'}</span>
              <span><CheckCircle2 size={16} /> {project.project_level || 'Final Year'}</span>
              {project.difficulty_level ? <span>{project.difficulty_level}</span> : null}
              {project.project_type ? <span>{project.project_type}</span> : null}
            </div>
            <div className="detail-price-box">
              <div>
                <span>Project Price</span>
                <strong>{money(finalPrice)}</strong>
                {hasDiscount && <span className="discount-line">{money(originalPrice)} &middot; {discountPercent}% off</span>}
              </div>
              <Link className="btn btn-orange" to={`/checkout/${project.id}`}>Buy Now <ArrowRight size={17} /></Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section detail-content-section">
        <div className="container detail-content-grid">
          <aside className="detail-toc">
            <div className="toc-card">
              <h3><List size={17} /> On this page</h3>
              <nav>
                {sections.map((section) => (
                  <button
                    key={section.id}
                    className={activeSection === section.id ? 'active' : ''}
                    onClick={() => {
                      setActiveSection(section.id);
                      document.getElementById(section.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                  >
                    {section.title}
                  </button>
                ))}
                <button className={activeSection === 'video' ? 'active' : ''} onClick={() => { setActiveSection('video'); document.getElementById('video')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}>Project Video</button>
              </nav>
            </div>
          </aside>

          <div className="detail-sections">
            {sections.map((section, index) => {
              const Icon = section.icon;
              return (
                <article className="detail-section-block" id={section.id} key={section.id}>
                  <h2><span className="section-number">{String(index + 1).padStart(2, '0')}</span><Icon size={20} /> {section.title}</h2>
                  <Content value={section.content} />
                  {section.id === 'base-paper' && (
                    <div className="base-paper-details">
                      <p className="muted">View the verified research paper metadata, abstract, keywords, citation, and source links in a professional format.</p>
                      <div className="paper-actions">
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowBasePaper(true)}><BookOpen size={15} /> View Base Paper Details</button>
                        {(Number(project.base_paper_verified) === 1 || String(project.reference_status || '').toLowerCase() === 'verified') && project.base_paper_url && !/scholar\.google\.|google\.com\/search/i.test(String(project.base_paper_url)) ? (
                          <a className="btn btn-outline btn-sm" href={project.base_paper_url} target="_blank" rel="noreferrer"><ExternalLink size={15} /> Open Original Paper</a>
                        ) : null}
                        {paperPdfUrl ? (
                          <a className="btn btn-outline btn-sm" href={paperPdfUrl} target="_blank" rel="noreferrer" download><Download size={15} /> Download PDF</a>
                        ) : null}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}

            <article className="detail-section-block" id="video">
              <h2><span className="section-number">{String(sections.length + 1).padStart(2, '0')}</span><Video size={20} /> Project Video</h2>
              {video?.kind === 'youtube' && (
                <div className="video-frame">
                  <iframe src={video.embed} title={`${project.title} demo video`} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
                </div>
              )}
              {video?.kind === 'file' && <video className="asset-video" src={video.url} controls playsInline />}
              {video?.kind === 'link' && (
                <div className="video-coming-soon">
                  <PlayCircle size={38} />
                  <h3>Project video available</h3>
                  <p>Open the configured project video link.</p>
                  <a className="btn btn-outline btn-sm" href={video.url} target="_blank" rel="noreferrer">Open Video <ExternalLink size={14} /></a>
                </div>
              )}
              {!video && (
                <div className="video-coming-soon">
                  <PlayCircle size={38} />
                  <h3>Not Available</h3>
                  <p>No project video has been configured for this project yet.</p>
                </div>
              )}
            </article>

            <div className="detail-bottom-buy" id="buy-project">
              <div>
                <h2>Ready to get this project?</h2>
                <p>Complete source code, documentation, and support included.</p>
                <strong>{money(finalPrice)}</strong>
                {hasDiscount && <span className="discount-line">{money(originalPrice)} &middot; {discountPercent}% off</span>}
              </div>
              <Link className="btn btn-orange" to={`/checkout/${project.id}`}>Buy Now <ArrowRight size={17} /></Link>
            </div>
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="section related-section">
          <div className="container">
            <div className="section-heading split">
              <div><span className="eyebrow">More options</span><h2>Related projects</h2></div>
              <Link className="btn btn-outline" to="/projects">View all</Link>
            </div>
            <div className="project-grid">
              {related.map((item) => <ProjectCard project={item} key={item.id} />)}
            </div>
          </div>
        </section>
      )}

      {showBasePaper && <BasePaperModal project={project} onClose={() => setShowBasePaper(false)} />}
    </>
  );
}
