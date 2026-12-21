import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, Cpu, BookOpen, HeartPulse, Search, Code2, CircuitBoard } from 'lucide-react';
import { getCatalog, getProjects, getProjectsPage } from '../api';
import { fallbackCatalog, fallbackProjects } from '../data/fallback';
import ProjectTable from '../components/ProjectTable';
import { buildProjectCounts, countValue, COUNT_ALIASES, formatCount } from '../lib/project-counts';

const icons = { engineering: Cpu, 'arts-science': BookOpen, medical: HeartPulse, 'application-projects': Code2, 'hardware-projects': CircuitBoard };
const names = {
  engineering: 'Engineering Projects',
  'arts-science': 'Arts & Science Projects',
  medical: 'Medical Projects',
  'application-projects': 'Application Projects',
  'hardware-projects': 'Hardware Projects',
};
const DOMAIN_SECTIONS = new Set(['application-projects', 'hardware-projects']);
const PAGE_SIZE = 12;
const humanizeSlug = (value) => String(value || '')
  .split('-')
  .filter(Boolean)
  .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
  .join(' ');

export default function CategoryPage() {
  const { categorySlug, deptSlug, domainSlug: routeDomainSlug } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const pageCategory = categorySlug || location.pathname.split('/')[1];
  const params = new URLSearchParams(location.search);
  const queryDomain = params.get('domain') || '';
  const activeDomain = routeDomainSlug || queryDomain;
  const isDomainSection = DOMAIN_SECTIONS.has(pageCategory);
  const searchQuery = params.get('q') || '';
  const sort = params.get('sort') || 'oldest';
  const page = Math.max(1, Number(params.get('page')) || 1);
  const [catalog, setCatalog] = useState(fallbackCatalog);
  const [projects, setProjects] = useState(fallbackProjects);
  const [countProjects, setCountProjects] = useState([]);
  const [total, setTotal] = useState(fallbackProjects.length);
  const [loading, setLoading] = useState(true);
  const [searchText, setSearchText] = useState(searchQuery);

  const setParam = (key, value) => {
    const next = new URLSearchParams(location.search);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.set('page', '1');
    navigate({ pathname: location.pathname, search: next.toString() }, { replace: true });
  };

  useEffect(() => {
    getCatalog().then((data) => { if (data.categories?.length) setCatalog(data.categories); }).catch(() => {});
  }, []);

  useEffect(() => {
    setSearchText(params.get('q') || '');
  }, [location.search]);

  useEffect(() => {
    let active = true;
    getProjects({ category: pageCategory, limit: 200, page: 1 })
      .then((data) => { if (active) setCountProjects(Array.isArray(data) ? data : []); })
      .catch(() => { if (active) setCountProjects([]); });
    return () => { active = false; };
  }, [pageCategory]);

  const category = catalog.find((item) => item.slug === pageCategory);
  const department = useMemo(
    () => category?.departments?.find((item) => item.slug === deptSlug),
    [category, deptSlug],
  );
  const domainEntry = useMemo(() => {
    if (!activeDomain) return null;
    for (const item of category?.departments || []) {
      const match = (item.domains || []).find((domain) => domain.slug === activeDomain);
      if (match) return { ...match, department: item };
    }
    return null;
  }, [category, activeDomain]);
  const domainName = domainEntry?.name || humanizeSlug(activeDomain);
  const activeDepartment = isDomainSection ? null : department;
  const countSource = countProjects.length ? countProjects : (projects.length ? projects : fallbackProjects);
  const counts = useMemo(
    () => buildProjectCounts(countSource, { query: searchQuery, category: pageCategory, department: deptSlug }),
    [countSource, searchQuery, pageCategory, deptSlug],
  );
  const countLabel = (computedValue, catalogValue, preferCatalog = false) =>
    ` (${formatCount(preferCatalog ? (catalogValue ?? computedValue ?? 0) : (computedValue ?? catalogValue ?? 0))})`;

  useEffect(() => {
    setLoading(true);
    const query = Object.fromEntries(new URLSearchParams(location.search));
    query.category = pageCategory;
    query.pageSize = PAGE_SIZE;
    query.page = query.page || 1;
    if (deptSlug) query.department = deptSlug;
    if (isDomainSection && activeDomain) query.domain = activeDomain;
    getProjectsPage(query)
      .then((data) => {
        setProjects(data?.projects || []);
        setTotal(Number(data?.total) || 0);
      })
      .catch(() => {
        const offline = fallbackProjects.filter((project) => (
          project.category_slug === pageCategory
          && (!routeDomainSlug || project.domain_slug === routeDomainSlug)
        ));
        setProjects(offline);
        setTotal(offline.length);
      })
      .finally(() => setLoading(false));
  }, [pageCategory, deptSlug, routeDomainSlug, isDomainSection, activeDomain, location.search]);

  const Icon = icons[pageCategory] || Cpu;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const hrefWithQuery = (path) => {
    const query = new URLSearchParams(location.search);
    query.delete('page');
    const suffix = query.toString();
    return suffix ? `${path}?${suffix}` : path;
  };
  const goToPage = (nextPage) => {
    if (nextPage < 1 || nextPage > totalPages) return;
    setParam('page', String(nextPage));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const selectedDomain = isDomainSection && activeDomain;
  const bannerTitle = activeDepartment
    ? `${activeDepartment.name} Projects`
    : (selectedDomain ? `${domainName} Projects` : names[pageCategory] || 'Projects');
  const breadcrumbLabel = activeDepartment?.name || (selectedDomain ? domainName : names[pageCategory] || 'Projects');
  const bannerDescription = activeDepartment?.description
    || (selectedDomain
      ? `Browse ${domainName} projects from our IEEE 2026 final year project catalogue.`
      : category?.description || 'Choose a department and domain to find your perfect IEEE 2026 final year project.');
  const browseDomains = isDomainSection || pageCategory === 'arts-science';
  const allLabel = browseDomains ? 'All Domains' : 'All Departments';
  const allActive = isDomainSection ? !activeDomain : !deptSlug;
  const domainChips = (() => {
    const seen = new Set();
    return (category?.departments || []).flatMap((item) => (item.domains || [])).filter((domain) => {
      const key = String(domain?.slug || '').trim().toLowerCase();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  })();
  const advancedHref = `/projects?category=${pageCategory}${deptSlug ? `&department=${deptSlug}` : ''}${activeDomain ? `&domain=${encodeURIComponent(activeDomain)}` : ''}${searchQuery ? `&q=${encodeURIComponent(searchQuery)}` : ''}`;

  return (
    <>
      <section className="page-banner category-banner">
        <div className="container">
          <div className="breadcrumb">
            <Link to="/">Home</Link> /{' '}
            {selectedDomain ? (
              <>
                <Link to={`/${pageCategory}`}>{names[pageCategory]}</Link> / <strong>{domainName}</strong>
              </>
            ) : (
              <strong>{breadcrumbLabel}</strong>
            )}
          </div>
          <div className="category-banner-head">
            <span className="category-banner-icon"><Icon size={30} /></span>
            <div>
              <h1>{bannerTitle}</h1>
              <p>{bannerDescription}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="section category-page-section">
        <div className="container">
          <div className="filter-panel">
            <h3>{browseDomains ? 'Browse domains' : 'Browse departments'}</h3>
            <div className="chip-row">
              <Link className={`chip ${allActive ? 'active' : ''}`} to={hrefWithQuery(`/${pageCategory}`)}>{allLabel}{countLabel(counts.categoryTotal, category?.project_count, true)}</Link>
              {isDomainSection
                ? domainChips.map((item) => (
                    <Link className={`chip ${activeDomain === item.slug ? 'active' : ''}`} to={hrefWithQuery(`/${pageCategory}/${item.slug}`)} key={item.slug}>{item.name}{countLabel(countValue(counts.domainCounts, item, COUNT_ALIASES.domain), item.project_count, true)}</Link>
                  ))
                : (category?.departments || []).map((item) => (
                    <Link className={`chip ${deptSlug === item.slug ? 'active' : ''}`} to={hrefWithQuery(`/department/${pageCategory}/${item.slug}`)} key={item.id || item.slug}>{item.name}{countLabel(countValue(counts.departmentCounts, item, COUNT_ALIASES.department), item.project_count, true)}</Link>
                  ))}
            </div>
          </div>

          {/* Popular Domains intentionally removed; department selection and table remain. */}

          <div className="filter-bar category-filter-bar">
            <form className="filter-search" onSubmit={(event) => { event.preventDefault(); setParam('q', searchText.trim()); }}>
              <Search size={18} />
              <input value={searchText} onChange={(event) => setSearchText(event.target.value)} placeholder="Search project ID, title or technology..." />
              <button type="submit" className="btn btn-primary btn-sm">Search</button>
            </form>
            <select value={sort} onChange={(event) => setParam('sort', event.target.value)}>
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="title">Title: A to Z</option>
              <option value="code">Project ID: A to Z</option>
            </select>
          </div>

          <div className="results-info">
            <p>{loading ? 'Loading projects...' : `${total} project${total === 1 ? '' : 's'} available`}</p>
            <Link className="text-link" to={advancedHref}>Advanced filters <ArrowRight size={14} /></Link>
          </div>

          {!loading && projects.length === 0 ? (
            <div className="empty-state">
              <h3>{selectedDomain ? `${domainName} projects coming soon` : 'No projects here yet'}</h3>
              <p>{selectedDomain ? 'We are adding projects to this domain. Please contact us for the latest project list.' : 'Try a different project ID, search term or domain, or contact us for a suggestion.'}</p>
              <Link className="btn btn-primary" to="/contact">Contact Us</Link>
            </div>
          ) : (
            <>
              <ProjectTable projects={projects} variant={['application-projects', 'hardware-projects'].includes(pageCategory) && activeDomain ? 'dotnet' : 'default'} />
              {totalPages > 1 && (
                <nav className="pagination" aria-label="Project pages">
                  <button type="button" onClick={() => goToPage(page - 1)} disabled={page <= 1}>Previous</button>
                  {Array.from({ length: totalPages }, (_, index) => index + 1).map((item) => (
                    <button type="button" key={item} className={item === page ? 'active' : ''} onClick={() => goToPage(item)}>{item}</button>
                  ))}
                  <button type="button" onClick={() => goToPage(page + 1)} disabled={page >= totalPages}>Next</button>
                </nav>
              )}
            </>
          )}
        </div>
      </section>
    </>
  );
}
