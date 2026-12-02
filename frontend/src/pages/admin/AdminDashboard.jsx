import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LayoutDashboard, FolderKanban, ListTree, Network, Images, Users, ShoppingCart, Mail, FileText, LogOut, Plus, Edit3, Trash2, X, UploadCloud, ExternalLink, Menu, PanelLeftClose, PanelLeftOpen, Archive, RotateCcw, Hash, Search } from 'lucide-react';
import { adminApi, getProject } from '../../api';
import { handleImageError, PLACEHOLDER_IMAGE } from '../../lib/image-fallback';

const tabs = [
  { key: 'overview', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'projects', label: 'Projects', icon: FolderKanban },
  { key: 'categories', label: 'Categories', icon: ListTree },
  { key: 'departments', label: 'Departments', icon: ListTree },
  { key: 'domains', label: 'Domains', icon: Network },
  { key: 'images', label: 'Project Images', icon: Images },
  { key: 'students', label: 'Students', icon: Users },
  { key: 'abstract-base-paper-requests', label: 'Abstract Requests', icon: FileText },
  { key: 'orders', label: 'Orders', icon: ShoppingCart },
  { key: 'messages', label: 'Enquiries', icon: Mail },
];

const formatMoney = (value) => `Rs. ${Number(value || 0).toLocaleString('en-IN')}`;
const formatDate = (value) => (value ? new Date(value).toLocaleDateString('en-IN') : '-');
const formatDateTime = (value) => (value ? new Date(value).toLocaleString('en-IN') : '-');

const FORBIDDEN_DEPARTMENT_NAMES = /^(IT|AI & Data Science|Other Departments)$/i;
const FORBIDDEN_DOMAIN_NAMES = /^(General Projects|Interdisciplinary|Management Systems)$/i;

function Modal({ title, onClose, children, wide = false }) {
  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className={`modal${wide ? ' modal-wide' : ''}`}>
        <div className="modal-head"><h2>{title}</h2><button onClick={onClose} aria-label="Close"><X size={20} /></button></div>
        {children}
      </div>
    </div>
  );
}

function ResourceForm({ config, initial, onSave, onClose, catalog }) {
  const [form, setForm] = useState(() => {
    const values = {};
    config.fields.forEach((field) => { values[field.name] = initial?.[field.name] ?? field.default ?? ''; });
    return values;
  });
  const [error, setError] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    if (config.label === 'Department' && FORBIDDEN_DEPARTMENT_NAMES.test(String(form.name || '').trim())) {
      setError('That department name is retired. Use CSE / IT, ECE, EEE, Mechanical, Civil, Cyber Security or B.Sc Computer Science / IT.');
      return;
    }
    if (config.label === 'Domain' && FORBIDDEN_DOMAIN_NAMES.test(String(form.name || '').trim())) {
      setError('That domain is retired. Choose a current domain for the selected department.');
      return;
    }
    try {
      await onSave(form);
      onClose();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to save.');
    }
  };

  return (
    <Modal title={`${initial ? 'Edit' : 'Add'} ${config.label}`} onClose={onClose}>
      <form className="admin-form" onSubmit={submit}>
        {config.fields.map((field) => (
          <label key={field.name}>
            {field.label}
            {field.type === 'select' ? (
              <select value={form[field.name]} onChange={(event) => setForm({ ...form, [field.name]: event.target.value })} required={field.required}>
                <option value="">-- Select --</option>
                {(field.options(form, catalog) || []).map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            ) : field.type === 'textarea' ? (
              <textarea rows="3" value={form[field.name]} onChange={(event) => setForm({ ...form, [field.name]: event.target.value })} required={field.required} />
            ) : (
              <input type={field.type || 'text'} value={form[field.name]} onChange={(event) => setForm({ ...form, [field.name]: event.target.value })} required={field.required} />
            )}
          </label>
        ))}
        {error && <p className="form-status error">{error}</p>}
        <div className="modal-actions"><button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button><button className="btn btn-primary">Save</button></div>
      </form>
    </Modal>
  );
}

const PROJECT_CONTENT_GROUPS = [
  {
    title: 'Description and abstract',
    fields: [
      { name: 'short_description', label: 'Short description', rows: 2 },
      { name: 'introduction', label: 'Introduction', rows: 4 },
      { name: 'description', label: 'Full description / overview', rows: 4 },
      { name: 'abstract', label: 'Abstract', rows: 6 },
    ],
  },
  {
    title: 'Problem and proposed solution',
    fields: [
      { name: 'problem_statement', label: 'Problem statement', rows: 5 },
      { name: 'existing_system', label: 'Existing system', rows: 5 },
      { name: 'proposed_system', label: 'Proposed system', rows: 5 },
      { name: 'system_architecture', label: 'System architecture / workflow', rows: 5 },
    ],
  },
  {
    title: 'Planning and features',
    fields: [
      { name: 'objectives', label: 'Objectives (one per line)', rows: 5 },
      { name: 'features', label: 'Key features (one per line)', rows: 5 },
      { name: 'modules', label: 'Modules (one per line)', rows: 5 },
      { name: 'module_description', label: 'Module descriptions', rows: 5 },
    ],
  },
  {
    title: 'Technical requirements',
    fields: [
      { name: 'technologies_detail', label: 'Technologies used in detail (one per line)', rows: 5 },
      { name: 'software_requirements', label: 'Software requirements (one per line)', rows: 5 },
      { name: 'hardware_requirements', label: 'Hardware requirements (one per line)', rows: 5 },
    ],
  },
  {
    title: 'Outcomes and future work',
    fields: [
      { name: 'advantages', label: 'Advantages (one per line)', rows: 5 },
      { name: 'disadvantages', label: 'Disadvantages / limitations (one per line)', rows: 5 },
      { name: 'applications', label: 'Applications (one per line)', rows: 5 },
      { name: 'future_scope', label: 'Future enhancements (one per line)', rows: 5 },
      { name: 'conclusion', label: 'Conclusion', rows: 4 },
    ],
  },
  {
    title: 'Base paper, video and research details',
    fields: [
      { name: 'base_paper_title', label: 'Base paper title', input: true, placeholder: 'Verified research paper title' },
      { name: 'base_paper_authors', label: 'Authors (only if verifiable)', input: true, placeholder: 'Author names' },
      { name: 'base_paper_publication', label: 'Journal / Conference name', input: true, placeholder: 'Journal or conference name' },
      { name: 'base_paper_publisher', label: 'Publisher', input: true, placeholder: 'IEEE / Springer / Elsevier / ACM' },
      { name: 'base_paper_year', label: 'Publication year', input: true, placeholder: '2026' },
      { name: 'base_paper_doi', label: 'DOI', input: true, placeholder: '10.xxxx/...' },
      { name: 'base_paper_url', label: 'Verified source URL', input: true, placeholder: 'https://doi.org/... or publisher page' },
      { name: 'base_paper_pdf_url', label: 'Verified PDF URL (only if legitimate)', input: true, placeholder: 'https://...pdf' },
      { name: 'base_paper_publication_type', label: 'Publication type', input: true, placeholder: 'journal-article / conference-paper' },
      { name: 'base_paper_source', label: 'Metadata source', input: true, placeholder: 'openalex / crossref / ieee / manual' },
      { name: 'base_paper_keywords', label: 'Keywords (comma separated)', rows: 2 },
      { name: 'base_paper_abstract', label: 'Paper abstract (original/verified metadata)', rows: 5 },
      { name: 'base_paper_citation', label: 'Citation / reference', rows: 3 },
      { name: 'base_paper_summary', label: 'Base paper summary (project relevance)', rows: 3 },
      { name: 'base_paper_contribution', label: 'Research contribution / relevance', rows: 3 },
      { name: 'base_paper_verified', label: 'Base paper verified (2026 only)', options: [{ value: '1', label: 'Verified (2026)' }, { value: '0', label: 'Not verified / pending assignment' }] },
      { name: 'difficulty_level', label: 'Difficulty level', input: true, placeholder: 'Beginner / Intermediate / Advanced' },
      { name: 'project_type', label: 'Project type', input: true, placeholder: 'Hardware / Software / Hybrid / Research' },
      { name: 'implementation_methodology', label: 'Implementation methodology', rows: 5 },
      { name: 'ieee_reference', label: 'IEEE base paper reference / details', rows: 5 },
      { name: 'reference_year', label: 'Reference year', input: true, placeholder: '2026' },
      {
        name: 'reference_status', label: 'Reference status', options: [
          { value: '', label: '-- Select --' },
          { value: 'verified', label: 'Verified Crossref / IEEE DOI' },
          { value: 'suggested', label: 'Suggested research reference (do not mark verified)' },
          { value: 'unavailable', label: 'Unavailable - do not claim a paper' },
        ],
      },
      { name: 'reference_doi', label: 'Verified DOI', input: true, placeholder: '10.1109/...' },
      { name: 'reference_link', label: 'Verified reference link', input: true, placeholder: 'https://doi.org/...' },
    ],
  },
];

const PROJECT_DETAIL_NAMES = PROJECT_CONTENT_GROUPS.flatMap((group) => group.fields.map((field) => field.name));

function ProjectForm({ initial, catalog, onSaved, onClose }) {
  const [form, setForm] = useState(() => ({
    title: initial?.title || '', slug: initial?.slug || '',
    project_code: initial?.project_code || '',
    category_id: initial?.category_id || '', department_id: initial?.department_id || '', domain_id: initial?.domain_id || '',
    price: initial?.price ?? '', discount_percent: initial?.discount_percent ?? 0,
    duration: initial?.duration || '3 - 6 months', project_level: initial?.project_level || 'Final Year',
    technology: initial?.technology || '', image_url: initial?.image_url || '',
    base_paper_url: initial?.base_paper_url || initial?.reference_link || '',
    base_paper_file: initial?.base_paper_file || '',
    video_url: initial?.video_url || initial?.demo_video_url || '',
    video_file: initial?.video_file || '',
    featured: Boolean(initial?.featured), status: initial?.status === undefined ? true : Boolean(initial.status),
    ...Object.fromEntries(PROJECT_DETAIL_NAMES.map((name) => [name, initial?.[name] ?? ''])),
  }));
  const [file, setFile] = useState(null);
  const [paperFile, setPaperFile] = useState(null);
  const [videoFile, setVideoFile] = useState(null);
  const [removePaper, setRemovePaper] = useState(false);
  const [removeVideo, setRemoveVideo] = useState(false);
  const [uploadPreview, setUploadPreview] = useState('');
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [nextCode, setNextCode] = useState(initial?.project_code || '');
  const [bpQuery, setBpQuery] = useState('');
  const [bpResults, setBpResults] = useState([]);
  const [bpSearching, setBpSearching] = useState(false);

  useEffect(() => {
    if (initial) {
      setNextCode(initial.project_code || '');
      return undefined;
    }
    if (!form.department_id) {
      setNextCode('');
      return undefined;
    }
    let active = true;
    adminApi.nextProjectCode(form.department_id, form.domain_id)
      .then((result) => { if (active) setNextCode(result.projectCode || ''); })
      .catch(() => { if (active) setNextCode('Select a valid department'); });
    return () => { active = false; };
  }, [form.department_id, form.domain_id, initial]);

  useEffect(() => {
    if (!file) {
      setUploadPreview('');
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setUploadPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const previewUrl = uploadPreview || form.image_url;

  const categories = catalog.categories || [];
  const departments = categories.find((item) => String(item.id) === String(form.category_id))?.departments || [];
  const domains = departments.find((item) => String(item.id) === String(form.department_id))?.domains || [];
  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  const generateImage = async () => {
    if (!form.title.trim()) {
      setError('Enter a project title before generating a matching image.');
      return;
    }
    setGenerating(true);
    setError('');
    try {
      const result = await adminApi.generateProjectImage({
        ...(initial ? { id: initial.id } : {}),
        title: form.title,
        technology: form.technology,
        category_id: form.category_id,
        department_id: form.department_id,
        domain_id: form.domain_id,
      });
      setForm((current) => ({ ...current, image_url: result.imageUrl }));
      setFile(null);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to generate a matching image.');
    } finally {
      setGenerating(false);
    }
  };

  const searchBasePapers = async () => {
    const q = (bpQuery || form.title || '').trim();
    if (q.length < 3) { setError('Enter at least 3 characters to search base papers.'); return; }
    setBpSearching(true);
    setError('');
    try {
      const res = await adminApi.searchBasePapers({ q, projectId: initial?.id || '' });
      setBpResults(Array.isArray(res.results) ? res.results : []);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to search base papers.');
    } finally {
      setBpSearching(false);
    }
  };

  const assignBasePaper = (paper) => {
    setForm((current) => ({
      ...current,
      base_paper_title: paper.title || '',
      base_paper_authors: paper.authors || '',
      base_paper_publication: paper.venue || '',
      base_paper_journal: paper.venue || '',
      base_paper_publisher: paper.publisher || '',
      base_paper_year: paper.year || '',
      base_paper_doi: paper.doi || '',
      base_paper_url: paper.url || '',
      base_paper_pdf_url: paper.pdfUrl || '',
      base_paper_publication_type: paper.type || '',
      base_paper_source: paper.source || 'openalex',
      base_paper_keywords: paper.keywords || '',
      base_paper_abstract: paper.abstract || '',
      base_paper_citation: paper.citation || '',
      base_paper_summary: paper.abstract ? String(paper.abstract).slice(0, 600) : current.base_paper_summary,
      base_paper_contribution: `Provides research background and methodological relevance for ${form.title || 'this project'}.`,
      base_paper_verified: '1',
      reference_status: 'verified',
      reference_doi: paper.doi || '',
      reference_link: paper.url || '',
      ieee_reference: paper.citation || '',
    }));
    setBpResults([]);
  };

  const submit = async (event) => {
    event.preventDefault();
    const category = categories.find((item) => String(item.id) === String(form.category_id));
    const department = departments.find((item) => String(item.id) === String(form.department_id));
    const domain = domains.find((item) => String(item.id) === String(form.domain_id));
    if (!category) {
      setError('Select a valid stream.');
      return;
    }
    if (!department) {
      setError('Select a department that belongs to the selected stream.');
      return;
    }
    if (FORBIDDEN_DEPARTMENT_NAMES.test(String(department.name).trim())) {
      setError(`"${department.name}" is a retired department. Please select a valid active department.`);
      return;
    }
    if (!domain) {
      setError('Select a domain that belongs to the selected department.');
      return;
    }
    if (FORBIDDEN_DOMAIN_NAMES.test(String(domain.name).trim())) {
      setError(`"${domain.name}" is a retired domain. Choose a current domain for the selected department.`);
      return;
    }
    const payload = new FormData();
    Object.entries(form).forEach(([key, value]) => payload.append(key, typeof value === 'boolean' ? (value ? 1 : 0) : (value ?? '')));
    if (file) payload.append('image', file);
    if (paperFile) payload.append('base_paper_file', paperFile);
    if (videoFile) payload.append('video_file', videoFile);
    if (removePaper) payload.append('remove_base_paper_file', '1');
    if (removeVideo) payload.append('remove_video_file', '1');
    try {
      if (initial) await adminApi.updateProject(initial.id, payload);
      else await adminApi.createProject(payload);
      onSaved();
      onClose();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to save project.');
    }
  };

  return (
    <Modal title={`${initial ? 'Edit' : 'Add'} Project`} onClose={onClose} wide>
      <form className="admin-form project-form" onSubmit={submit}>
        <fieldset className="form-section">
          <legend>Basic information</legend>
          <div className="form-grid">
            <label className="full">Project title<input required value={form.title} onChange={set('title')} /></label>
            <label>Project Code<input value={form.project_code || (!initial ? nextCode : '')} onChange={set('project_code')} placeholder={initial ? 'IEEE_CSE_01' : (nextCode || 'Choose a department')} /></label>
            <label>Slug (optional)<input value={form.slug} onChange={set('slug')} placeholder="auto-generated" /></label>
            <label>Original price (Rs.)<input type="number" min="0" value={form.price} onChange={set('price')} /></label>
            <label>Discount (%)<input type="number" min="0" max="100" step="0.01" value={form.discount_percent} onChange={set('discount_percent')} /></label>
            <label>Stream<select required value={form.category_id} onChange={(event) => setForm((current) => ({ ...current, category_id: event.target.value, department_id: '', domain_id: '' }))}><option value="">-- Select --</option>{categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
            <label>Department<select required value={form.department_id} onChange={(event) => setForm((current) => ({ ...current, department_id: event.target.value, domain_id: '' }))}><option value="">-- Select --</option>{departments.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
            <label>Domain<select required value={form.domain_id} onChange={set('domain_id')}><option value="">-- Select --</option>{domains.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
            <label>Duration<input value={form.duration} onChange={set('duration')} /></label>
            <label>Level<input value={form.project_level} onChange={set('project_level')} /></label>
            <label className="full">Technologies used (comma separated)<input value={form.technology} onChange={set('technology')} placeholder="Python, TensorFlow, React..." /></label>
            <div className="full image-editor">
              <div className="image-preview-box">
                {previewUrl ? <img src={previewUrl} alt="Project image preview" onError={handleImageError} /> : <span>No image selected</span>}
              </div>
              <div className="image-editor-fields">
                <label>Image URL (or generated image)<input value={form.image_url} onChange={set('image_url')} placeholder="/images/projects/project-1.jpg" /></label>
                <label>Upload custom project image<input type="file" accept="image/*" onChange={(event) => setFile(event.target.files?.[0] || null)} /></label>
                <button type="button" className="btn btn-outline" onClick={generateImage} disabled={generating}>
                  {generating ? 'Generating image...' : 'Generate matching image'}
                </button>
                <small>Uses the project title, domain and technology to create a unique cover image.</small>
              </div>
            </div>
            <label className="checkbox"><input type="checkbox" checked={form.featured} onChange={(event) => setForm((current) => ({ ...current, featured: event.target.checked }))} /> Featured project</label>
            <label className="checkbox"><input type="checkbox" checked={form.status} onChange={(event) => setForm((current) => ({ ...current, status: event.target.checked }))} /> Active / visible on website</label>
          </div>
        </fieldset>

        <fieldset className="form-section">
          <legend>Base paper file and project video</legend>
          <div className="form-grid">
            <div className="full bp-admin-search">
              <label>Search and assign research base paper<input value={bpQuery} onChange={(e) => setBpQuery(e.target.value)} placeholder="Search by project title, keywords, DOI, or paper title" /></label>
              <div className="paper-actions">
                <button type="button" className="btn btn-outline btn-sm" onClick={searchBasePapers} disabled={bpSearching}>{bpSearching ? 'Searching...' : 'Search Research Papers'}</button>
                <small className="muted">Search uses OpenAlex metadata. Verify relevance before assigning.</small>
              </div>
              {bpResults.length > 0 && (
                <div className="bp-search-results">
                  {bpResults.map((paper, idx) => (
                    <div className="bp-search-result" key={`${paper.doi || paper.url || idx}`}>
                      <div>
                        <strong>{paper.title}</strong>
                        <p className="muted">{[paper.authors, paper.venue, paper.year, paper.publisher].filter(Boolean).join(' • ')}</p>
                        {paper.doi ? <p className="muted">DOI: {paper.doi}{paper.relevance != null ? ` • Relevance: ${paper.relevance}` : ''}</p> : null}
                      </div>
                      <div className="paper-actions">
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => assignBasePaper(paper)}>Assign</button>
                        {paper.url ? <a className="btn btn-outline btn-sm" href={paper.url} target="_blank" rel="noreferrer">Open</a> : null}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <label className="full">Upload base paper PDF<input type="file" accept="application/pdf,.pdf" onChange={(event) => { setPaperFile(event.target.files?.[0] || null); if (event.target.files?.[0]) setRemovePaper(false); }} /></label>
            <div className="full asset-editor">
              <div className="asset-preview">
                {paperFile ? <span>Selected PDF: {paperFile.name}</span> : form.base_paper_file && !removePaper ? <a href={(() => { const u = String(form.base_paper_file); const t = localStorage.getItem('s3_admin_token'); return u.startsWith('/uploads/papers/') && t ? `${u}?token=${encodeURIComponent(t)}` : u; })()} target="_blank" rel="noreferrer">Current base paper file</a> : <span className="muted">No base paper file uploaded.</span>}
              </div>
              {(form.base_paper_file || paperFile) && <button type="button" className="btn btn-outline btn-sm" onClick={() => { setPaperFile(null); setRemovePaper(true); setForm((c) => ({ ...c, base_paper_file: '' })); }}>Remove paper file</button>}
            </div>

            <label className="full">Project video URL (YouTube / MP4 / external)<input value={form.video_url} onChange={set('video_url')} placeholder="https://youtube.com/... or /uploads/videos/..." /></label>
            <label className="full">Upload project video<input type="file" accept="video/*" onChange={(event) => { setVideoFile(event.target.files?.[0] || null); if (event.target.files?.[0]) setRemoveVideo(false); }} /></label>
            <div className="full asset-editor">
              <div className="asset-preview">
                {videoFile ? <span>Selected video: {videoFile.name}</span> : form.video_file && !removeVideo ? <video src={form.video_file} controls playsInline /> : form.video_url ? <span className="muted">Video URL configured: {form.video_url}</span> : <span className="muted">No project video configured.</span>}
              </div>
              {(form.video_file || videoFile) && <button type="button" className="btn btn-outline btn-sm" onClick={() => { setVideoFile(null); setRemoveVideo(true); setForm((c) => ({ ...c, video_file: '' })); }}>Remove video file</button>}
            </div>
          </div>
        </fieldset>

        {PROJECT_CONTENT_GROUPS.map((group) => (
          <fieldset className="form-section" key={group.title}>
            <legend>{group.title}</legend>
            <div className="form-grid">
              {group.fields.map((field) => (
                <label className="full" key={field.name}>
                  {field.label}
                  {field.options
                    ? <select value={form[field.name]} onChange={set(field.name)}>{field.options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select>
                    : field.input
                      ? <input type="text" value={form[field.name]} onChange={set(field.name)} placeholder={field.placeholder || 'https://www.youtube.com/watch?v=...'} />
                      : <textarea rows={field.rows} value={form[field.name]} onChange={set(field.name)} />}
                </label>
              ))}
            </div>
          </fieldset>
        ))}

        {error && <p className="form-status error form-form-error">{error}</p>}
        <div className="modal-actions"><button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button><button className="btn btn-primary">Save Project</button></div>
      </form>
    </Modal>
  );
}

const resourceConfigs = {
  categories: {
    label: 'Category',
    columns: ['name', 'slug', 'description'],
    fields: [
      { name: 'name', label: 'Name', required: true },
      { name: 'slug', label: 'Slug', required: true },
      { name: 'description', label: 'Description', type: 'textarea' },
      { name: 'icon', label: 'Icon name', default: 'folder' },
      { name: 'sort_order', label: 'Sort order', type: 'number', default: 0 },
    ],
  },
  departments: {
    label: 'Department',
    columns: ['name', 'category_name', 'slug'],
    fields: [
      { name: 'name', label: 'Department name', required: true },
      { name: 'slug', label: 'Slug', required: true },
      { name: 'category_id', label: 'Stream', type: 'select', required: true, options: (form, catalog) => (catalog.categories || []).map((item) => ({ value: item.id, label: item.name })) },
      { name: 'description', label: 'Description', type: 'textarea' },
      { name: 'sort_order', label: 'Sort order', type: 'number', default: 0 },
    ],
  },
  domains: {
    label: 'Domain',
    columns: ['name', 'slug', 'department_name'],
    fields: [
      { name: 'name', label: 'Domain name', required: true },
      { name: 'slug', label: 'Slug', required: true },
      { name: 'department_id', label: 'Department', type: 'select', required: true, options: (form, catalog) => (catalog.categories || []).flatMap((category) => (category.departments || []).map((department) => ({ value: department.id, label: `${category.name} / ${department.name}` }))) },
      { name: 'sort_order', label: 'Sort order', type: 'number', default: 0 },
    ],
  },
};

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [tab, setTab] = useState('overview');
  const [catalog, setCatalog] = useState({ categories: [] });
  const [data, setData] = useState({});
  const [modal, setModal] = useState(null);
  const [busy, setBusy] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [actionError, setActionError] = useState('');
  const [projectTotal, setProjectTotal] = useState(0);
  const [projectFilters, setProjectFilters] = useState({
    q: '', project_code: '', status: 'all', department_id: '', sort: 'code', limit: 12, offset: 0,
  });
  const [abpFilters, setAbpFilters] = useState({ q: '', category: '', request_type: '', from: '', to: '' });
  const admin = JSON.parse(localStorage.getItem('s3_admin_user') || '{}');

  const handleAuthError = (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('s3_admin_token');
      localStorage.removeItem('s3_admin_user');
      navigate('/admin/login');
    }
  };

  const loadProjects = async (filters = projectFilters) => {
    try {
      const result = await adminApi.listPage('projects', filters);
      setData((current) => ({ ...current, projects: result.projects || [] }));
      setProjectTotal(Number(result.total) || 0);
      setActionError('');
    } catch (error) {
      handleAuthError(error);
    }
  };

  const load = async (key = tab) => {
    if (!localStorage.getItem('s3_admin_token')) { navigate('/admin/login'); return; }
    try {
      if (key === 'overview') {
        const overview = await adminApi.dashboard();
        setData({ overview });
      } else if (key === 'projects') {
        await loadProjects();
      } else if (key === 'images') {
        const rows = await adminApi.list('projects');
        setData((current) => ({ ...current, images: rows }));
      } else if (key === 'abstract-base-paper-requests') {
        const params = Object.fromEntries(Object.entries(abpFilters).filter(([, v]) => String(v || '').trim() !== ''));
        const rows = await adminApi.list(key, params);
        setData((current) => ({ ...current, [key]: rows }));
      } else {
        const rows = await adminApi.list(key);
        setData((current) => ({ ...current, [key]: rows }));
      }
    } catch (error) {
      handleAuthError(error);
    }
  };

  useEffect(() => { load('overview'); }, []);
  useEffect(() => {
    if (tab === 'projects') loadProjects();
    else if (tab !== 'overview') load(tab);
  }, [tab, projectFilters, abpFilters]);

  useEffect(() => {
    fetch('/api/catalog').then((response) => response.json()).then((result) => setCatalog(result)).catch(() => {});
  }, []);

  useEffect(() => {
    const closeOnEscape = (event) => { if (event.key === 'Escape') setDrawerOpen(false); };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, []);

  const openTab = (key) => { setTab(key); setDrawerOpen(false); };

  const remove = async (resource, id) => {
    if (!window.confirm('Are you sure you want to delete this item? Projects with order or image history cannot be deleted.')) return;
    try {
      await adminApi.remove(resource, id);
      setActionError('');
      await load();
    } catch (error) {
      handleAuthError(error);
      setActionError(error.response?.data?.message || 'Unable to delete this item.');
    }
  };

  const toggleArchive = async (project, archive) => {
    if (!window.confirm(archive
      ? `Archive "${project.title}"? It will be hidden from the website but all details, codes, images and order history will be preserved.`
      : `Restore "${project.title}" to the active catalogue?`)) return;
    setBusy(true);
    try {
      if (archive) await adminApi.archiveProject(project.id);
      else await adminApi.restoreProject(project.id);
      await loadProjects();
    } catch (error) {
      handleAuthError(error);
      setActionError(error.response?.data?.message || 'Unable to change the project status.');
    } finally {
      setBusy(false);
    }
  };

  const saveResource = async (resource, form) => {
    const config = resourceConfigs[resource];
    const blockedDepartments = ['IT', 'AI & Data Science', 'Other Departments'];
    if (resource === 'departments' && blockedDepartments.includes(String(form.name || '').trim())) {
      throw new Error('That department is retired. Please select a valid active department.');
    }
    const payload = { ...form };
    config.fields.forEach((field) => {
      if (field.type === 'number') payload[field.name] = Number(form[field.name] || 0);
    });
    if (modal?.initial?.id) await adminApi.update(resource, modal.initial.id, payload);
    else await adminApi.create(resource, payload);
    load();
  };

  const openResource = (resource, initial = null) => setModal({ type: 'resource', resource, initial });
  const logout = () => {
    localStorage.removeItem('s3_admin_token');
    localStorage.removeItem('s3_admin_user');
    navigate('/admin/login');
  };

  const renderContent = () => {
    if (tab === 'overview') {
      const overview = data.overview;
      if (!overview) return <p>Loading dashboard...</p>;
      return (
        <>
          <div className="admin-stats-grid">
            {Object.entries(overview.stats).map(([key, value]) => (
              <div className="admin-stat" key={key}><span>{value}</span><p>{key.replace('_', ' ')}</p></div>
            ))}
          </div>
          <div className="admin-panels">
            <div className="admin-panel">
              <h3>Recent orders</h3>
              <div className="admin-table-wrapper"><table className="admin-table"><thead><tr><th>Order</th><th>Student</th><th>Project</th><th>Amount</th><th>Status</th></tr></thead>
                <tbody>{overview.recentOrders.map((order) => <tr key={order.id}><td>{order.order_no}</td><td>{order.name}</td><td>{order.project_title || '-'}</td><td>{formatMoney(order.amount)}</td><td><span className="status-pill">{order.status}</span></td></tr>)}</tbody>
              </table></div>
            </div>
            <div className="admin-panel">
              <h3>Recent enquiries</h3>
              <div className="admin-table-wrapper"><table className="admin-table"><thead><tr><th>Name</th><th>Subject</th><th>Status</th></tr></thead>
                <tbody>{overview.recentMessages.map((message) => <tr key={message.id}><td>{message.name}</td><td>{message.subject}</td><td><span className="status-pill">{message.status}</span></td></tr>)}</tbody>
              </table></div>
            </div>
          </div>
        </>
      );
    }

    if (tab === 'projects') {
      const rows = data.projects || [];
      const limit = Number(projectFilters.limit) || 12;
      const currentPage = Math.floor((Number(projectFilters.offset) || 0) / limit) + 1;
      const totalPages = Math.max(1, Math.ceil(projectTotal / limit));
      const setProjectFilter = (key, value) => setProjectFilters((current) => ({ ...current, [key]: value, offset: 0 }));
      const allDepartments = (catalog.categories || []).flatMap((category) => category.departments || []);

      return (
        <>
          <div className="admin-toolbar">
            <h2>Projects ({projectTotal})</h2>
            <button className="btn btn-primary btn-sm" onClick={() => setModal({ type: 'project' })}><Plus size={16} /> Add Project</button>
          </div>

          <form className="admin-filter-bar" onSubmit={(event) => { event.preventDefault(); setProjectFilter('offset', 0); }}>
            <label className="admin-search"><Search size={16} /><input value={projectFilters.q} onChange={(event) => setProjectFilter('q', event.target.value)} placeholder="Search title, technology or ID" /></label>
            <label className="admin-search"><Hash size={15} /><input value={projectFilters.project_code} onChange={(event) => setProjectFilter('project_code', event.target.value)} placeholder="Filter by project ID" /></label>
            <select value={projectFilters.status} onChange={(event) => setProjectFilter('status', event.target.value)} aria-label="Project status">
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="archived">Archived</option>
            </select>
            <select value={projectFilters.department_id} onChange={(event) => setProjectFilter('department_id', event.target.value)} aria-label="Department">
              <option value="">All departments</option>
              {allDepartments.map((department) => <option key={department.id} value={department.id}>{department.name}</option>)}
            </select>
            <select value={projectFilters.sort} onChange={(event) => setProjectFilter('sort', event.target.value)} aria-label="Sort projects">
              <option value="code">ID: A to Z</option>
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="title">Title: A to Z</option>
            </select>
            <button type="submit" className="btn btn-primary btn-sm">Apply</button>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setProjectFilters({ q: '', project_code: '', status: 'all', department_id: '', sort: 'code', limit: 12, offset: 0 })}>Reset</button>
          </form>

          {actionError && <p className="form-status error">{actionError}</p>}

          {rows.length === 0 ? (
            <div className="empty-state"><h3>No projects matched</h3><p>Adjust the filters or add a new IEEE 2026 project.</p></div>
          ) : (
            <>
              <div className="admin-table-wrapper"><table className="admin-table">
                <thead><tr><th>Project ID</th><th>Image</th><th>Title</th><th>Stream / Department</th><th>Domain</th><th>Price</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>{rows.map((project) => {
                  const archived = Boolean(project.archived_at) || !project.status;
                  const statusLabel = project.status ? 'Active' : (project.archived_at ? 'Archived' : 'Hidden');
                  return (
                    <tr key={project.id}>
                      <td><span className="code-chip">{project.project_code || '-'}</span></td>
                      <td><img className="admin-thumb" src={project.image_url || PLACEHOLDER_IMAGE} alt="" onError={handleImageError} /></td>
                      <td><strong>{project.title}</strong><small>/{project.slug}</small></td>
                      <td>{project.category_name || '-'}<br /><small>{project.department_name || '-'}</small></td>
                      <td>{project.domain_name || '-'}</td>
                      <td>{formatMoney(project.price)}</td>
                      <td><span className={`status-pill ${project.status ? 'active' : ''} ${archived ? 'archived' : ''}`}>{statusLabel}</span></td>
                      <td className="row-actions">
                        <button title="Edit" onClick={() => setModal({ type: 'project', initial: project })}><Edit3 size={16} /></button>
                        <button title={archived ? 'Restore' : 'Archive'} onClick={() => toggleArchive(project, !archived)}>{archived ? <RotateCcw size={16} /> : <Archive size={16} />}</button>
                        <button title="Delete" className="danger" onClick={() => remove('projects', project.id)}><Trash2 size={16} /></button>
                      </td>
                    </tr>
                  );
                })}</tbody>
              </table></div>

              <div className="results-info">
                <p>Showing {((currentPage - 1) * limit) + 1}-{Math.min(currentPage * limit, projectTotal)} of {projectTotal} project(s)</p>
              </div>
              {totalPages > 1 && (
                <nav className="pagination admin-pagination" aria-label="Admin project pages">
                  <button type="button" onClick={() => setProjectFilters((current) => ({ ...current, offset: Math.max(0, current.offset - limit) }))} disabled={currentPage <= 1}>Previous</button>
                  {Array.from({ length: totalPages }, (_, index) => index + 1).map((item) => (
                    <button type="button" key={item} className={item === currentPage ? 'active' : ''} onClick={() => setProjectFilters((current) => ({ ...current, offset: (item - 1) * limit }))}>{item}</button>
                  ))}
                  <button type="button" onClick={() => setProjectFilters((current) => ({ ...current, offset: Math.min((totalPages - 1) * limit, current.offset + limit) }))} disabled={currentPage >= totalPages}>Next</button>
                </nav>
              )}
            </>
          )}
        </>
      );
    }

    if (resourceConfigs[tab]) {
      const config = resourceConfigs[tab];
      const rows = data[tab] || [];
      return (
        <>
          <div className="admin-toolbar"><h2>{config.label}s ({rows.length})</h2><button className="btn btn-primary btn-sm" onClick={() => openResource(tab)}><Plus size={16} /> Add {config.label}</button></div>
          <div className="admin-table-wrapper"><table className="admin-table">
            <thead><tr>{config.columns.map((column) => <th key={column}>{column.replace('_', ' ')}</th>)}<th>Actions</th></tr></thead>
            <tbody>{rows.map((row) => (
              <tr key={row.id}>
                {config.columns.map((column) => <td key={column}>{row[column] ?? '-'}</td>)}
                <td className="row-actions">
                  <button title="Edit" onClick={() => openResource(tab, row)}><Edit3 size={16} /></button>
                  <button title="Delete" onClick={() => remove(tab, row.id)}><Trash2 size={16} /></button>
                </td>
              </tr>
            ))}</tbody>
          </table></div>
        </>
      );
    }

    if (tab === 'images') {
      const rows = data.images || [];
      return (
        <>
          <div className="admin-toolbar"><h2>Project Images</h2><p>Upload additional screenshots for any project.</p></div>
          <div className="image-project-grid">{rows.map((project) => (
            <button key={project.id} className="image-project-card" onClick={() => setModal({ type: 'images', project })}>
              <img src={project.image_url || PLACEHOLDER_IMAGE} alt="" onError={handleImageError} />
              <strong>{project.title}</strong>
              <span>Manage images <ExternalLink size={14} /></span>
            </button>
          ))}</div>
        </>
      );
    }

    if (tab === 'students') {
      const rows = data.students || [];
      return (
        <>
          <div className="admin-toolbar"><h2>Students ({rows.length})</h2></div>
          <div className="admin-table-wrapper"><table className="admin-table"><thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>College</th><th>Orders</th><th>Total spent</th><th></th></tr></thead>
            <tbody>{rows.map((student) => (
              <tr key={student.id}><td>{student.name}</td><td>{student.email}</td><td>{student.phone || '-'}</td><td>{student.college || '-'}</td><td>{student.orders_count}</td><td>{formatMoney(student.total_spent)}</td>
                <td className="row-actions"><button title="Delete" onClick={() => remove('students', student.id)}><Trash2 size={16} /></button></td></tr>
            ))}</tbody>
          </table></div>
        </>
      );
    }

    if (tab === 'abstract-base-paper-requests') {
      const rows = data['abstract-base-paper-requests'] || [];
      const categories = catalog.categories || [];
      const setAbp = (key) => (e) => setAbpFilters((c) => ({ ...c, [key]: e.target.value }));
      const typeLabel = (t) => t === 'abstract' ? 'Abstract' : t === 'base_paper' ? 'Base Paper' : t === 'both' ? 'Abstract & Base Paper' : (t || '-');
      return (
        <>
          <div className="admin-toolbar"><h2>Abstract &amp; Base Paper Requests ({rows.length})</h2></div>
          <div className="filters-bar" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
            <input placeholder="Search student / project..." value={abpFilters.q} onChange={setAbp('q')} style={{ minWidth: 220 }} />
            <select value={abpFilters.category} onChange={setAbp('category')}>
              <option value="">All Categories</option>
              {categories.map((c) => <option key={c.id} value={c.slug || c.name}>{c.name}</option>)}
            </select>
            <select value={abpFilters.request_type} onChange={setAbp('request_type')}>
              <option value="">All Request Types</option>
              <option value="abstract">Abstract</option>
              <option value="base_paper">Base Paper</option>
              <option value="both">Both</option>
            </select>
            <input type="date" value={abpFilters.from} onChange={setAbp('from')} title="From date" />
            <input type="date" value={abpFilters.to} onChange={setAbp('to')} title="To date" />
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setAbpFilters({ q: '', category: '', request_type: '', from: '', to: '' })}>Clear</button>
          </div>
          <div className="admin-table-wrapper"><table className="admin-table">
            <thead><tr>
              <th>Student Name</th><th>Email</th><th>Mobile</th><th>College</th>
              <th>Project Code</th><th>Project Title</th><th>Project Category</th>
              <th>Requested File Type</th><th>Request Date &amp; Time</th>
            </tr></thead>
            <tbody>{rows.map((row) => (
              <tr key={row.id}>
                <td>{row.name || '-'}</td>
                <td>{row.email || '-'}</td>
                <td>{row.mobile || '-'}</td>
                <td>{row.college || '-'}</td>
                <td><span className="code-chip">{row.project_code || row.current_project_code || '-'}</span></td>
                <td>{row.project_title || row.project_name || row.current_project_title || '-'}</td>
                <td>{row.category_name || row.current_category_name || '-'}</td>
                <td>{typeLabel(row.request_type)}</td>
                <td>{formatDateTime(row.submitted_at)}</td>
              </tr>
            ))}</tbody>
          </table></div>
          {rows.length === 0 && <div className="empty-state"><h3>No requests found</h3><p>Student GET requests will appear here after submission.</p></div>}
        </>
      );
    }

    if (tab === 'orders') {
      const rows = data.orders || [];
      return (
        <>
          <div className="admin-toolbar"><h2>Orders ({rows.length})</h2></div>
          <div className="admin-table-wrapper"><table className="admin-table"><thead><tr><th>Order No</th><th>Student</th><th>Phone</th><th>Project</th><th>Amount</th><th>Date</th><th>Status</th></tr></thead>
            <tbody>{rows.map((order) => (
              <tr key={order.id}><td>{order.order_no}</td><td>{order.name}<br /><small>{order.email}</small></td><td>{order.phone}</td><td>{order.project_title || '-'}</td><td>{formatMoney(order.amount)}</td><td>{formatDate(order.created_at)}</td>
                <td><select className="status-select" value={order.status} onChange={async (event) => { await adminApi.patch('orders', order.id, { status: event.target.value }); load(); }}>{['New', 'Contacted', 'Confirmed', 'Completed', 'Cancelled'].map((status) => <option key={status}>{status}</option>)}</select></td></tr>
            ))}</tbody>
          </table></div>
        </>
      );
    }

    if (tab === 'messages') {
      const rows = data.messages || [];
      return (
        <>
          <div className="admin-toolbar"><h2>Enquiries ({rows.length})</h2></div>
          <div className="admin-table-wrapper"><table className="admin-table"><thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Subject</th><th>Message</th><th>Date</th><th>Status</th></tr></thead>
            <tbody>{rows.map((message) => (
              <tr key={message.id}><td>{message.name}</td><td>{message.email}</td><td>{message.phone || '-'}</td><td>{message.subject}</td><td>{message.message}</td><td>{formatDate(message.created_at)}</td>
                <td><select className="status-select" value={message.status} onChange={async (event) => { await adminApi.patch('messages', message.id, { status: event.target.value }); load(); }}><option>New</option><option>Read</option><option>Resolved</option></select></td></tr>
            ))}</tbody>
          </table></div>
        </>
      );
    }
    return null;
  };

  return (
    <div className={`admin-layout${collapsed ? ' is-collapsed' : ''}${drawerOpen ? ' drawer-open' : ''}`}>
      <aside className={`admin-sidebar${drawerOpen ? ' mobile-open' : ''}`} aria-label="Admin navigation">
        <div className="admin-sidebar-top">
          <div className="admin-sidebar-brand"><strong className="admin-nav-text">S3 Admin</strong><span className="admin-nav-text">IEEE Projects Madurai</span></div>
          <button className="admin-sidebar-close" onClick={() => setDrawerOpen(false)} aria-label="Close navigation"><X size={18} /></button>
        </div>
        <p className="admin-user">Signed in as<br /><strong>{admin.name || 'Administrator'}</strong></p>
        <nav>
          {tabs.map((item) => {
            const Icon = item.icon;
            return (
              <button
                className={tab === item.key ? 'active' : ''}
                key={item.key}
                onClick={() => openTab(item.key)}
                title={item.label}
                aria-label={item.label}
                aria-current={tab === item.key ? 'page' : undefined}
              >
                <Icon size={17} /><span className="admin-nav-text">{item.label}</span>
              </button>
            );
          })}
        </nav>
        <button className="admin-logout" onClick={logout} title="Logout" aria-label="Logout"><LogOut size={16} /><span className="admin-nav-text">Logout</span></button>
      </aside>

      {drawerOpen && <button className="admin-drawer-backdrop" aria-label="Close navigation" onClick={() => setDrawerOpen(false)} />}

      <div className="admin-main">
        <header className="admin-header">
          <div className="admin-header-leading">
            <button
              className="sidebar-control admin-desktop-toggle"
              onClick={() => setCollapsed((value) => !value)}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
            </button>
            <button className="sidebar-control admin-mobile-toggle" onClick={() => setDrawerOpen(true)} title="Open navigation" aria-label="Open navigation"><Menu size={18} /></button>
            <div className="admin-header-title"><h1>{tabs.find((item) => item.key === tab)?.label}</h1><p>Manage your new IEEE projects website</p></div>
          </div>
          <span className="admin-badge">New Project Database</span>
        </header>
        <div className="admin-content">{renderContent()}</div>
      </div>

      {modal?.type === 'resource' && <ResourceForm config={resourceConfigs[modal.resource]} initial={modal.initial} catalog={catalog} onSave={(form) => saveResource(modal.resource, form)} onClose={() => setModal(null)} />}
      {modal?.type === 'project' && <ProjectForm initial={modal.initial} catalog={catalog} onSaved={() => load()} onClose={() => setModal(null)} />}
      {modal?.type === 'images' && <ImagesModal project={modal.project} onClose={() => setModal(null)} />}
      {busy && <div className="busy-overlay">Working...</div>}
    </div>
  );
}

function ImagesModal({ project, onClose }) {
  const [images, setImages] = useState([]);
  const [files, setFiles] = useState([]);
  const [message, setMessage] = useState('');

  useEffect(() => {
    getProject(project.id).then((data) => setImages(data.project.images || [])).catch(() => {});
  }, [project.id]);

  const upload = async () => {
    if (!files.length) return;
    setMessage('Uploading...');
    try {
      await adminApi.uploadImages(project.id, files);
      const data = await getProject(project.id);
      setImages(data.project.images || []);
      setFiles([]);
      setMessage('Images uploaded.');
    } catch (error) {
      setMessage(error.response?.data?.message || 'Upload failed.');
    }
  };

  const removeImage = async (id) => {
    await adminApi.remove('images', id);
    setImages((current) => current.filter((image) => image.id !== id));
  };

  return (
    <Modal title={`Images – ${project.title}`} onClose={onClose}>
      <div className="images-modal-body">
        <div className="current-images">{images.map((image) => (
          <div key={image.id}><img src={image.image_url} alt="Project" onError={handleImageError} /><button onClick={() => removeImage(image.id)}><X size={14} /></button></div>
        ))}{images.length === 0 && <p>No extra images yet.</p>}</div>
        <label className="upload-box"><UploadCloud size={22} /><span>Choose images</span><input type="file" accept="image/*" multiple onChange={(event) => setFiles([...event.target.files])} /></label>
        {files.length > 0 && <p>{files.length} file(s) selected</p>}
        {message && <p className="form-status">{message}</p>}
        <div className="modal-actions"><button className="btn btn-outline" onClick={onClose}>Close</button><button className="btn btn-primary" onClick={upload} disabled={!files.length}>Upload Images</button></div>
      </div>
    </Modal>
  );
}
