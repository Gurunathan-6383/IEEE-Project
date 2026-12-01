import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { getCatalog, getProjects, getProjectsPage } from '../api';
import { fallbackCatalog, fallbackProjects } from '../data/fallback';
import ProjectTable from '../components/ProjectTable';
import { buildProjectCounts, countKey, countValue, COUNT_ALIASES, formatCount } from '../lib/project-counts';

const PAGE_SIZE = 12;

export default function Projects() {
  const location = useLocation();
  const navigate = useNavigate();
  const [catalog, setCatalog] = useState(fallbackCatalog);
  const [projects, setProjects] = useState(fallbackProjects);
  const [countProjects, setCountProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchText, setSearchText] = useState('');
  const [total, setTotal] = useState(fallbackProjects.length);

  const params = new URLSearchParams(location.search);
  const category = params.get('category') || '';
  const department = params.get('department') || '';
  const domain = params.get('domain') || '';
  const sort = params.get('sort') || 'oldest';
  const searchQuery = params.get('q') || '';
  const minPrice = params.get('minPrice') || '';
  const maxPrice = params.get('maxPrice') || '';
  const page = Math.max(1, Number(params.get('page')) || 1);
  const [minPriceText, setMinPriceText] = useState(minPrice);
  const [maxPriceText, setMaxPriceText] = useState(maxPrice);

  useEffect(() => {
    getCatalog().then((data) => { if (data.categories?.length) setCatalog(data.categories); }).catch(() => {});
  }, []);

  // One live dataset powers all filter counts.
  useEffect(() => {
    let active = true;
    getProjects({ limit: 200, page: 1 })
      .then((data) => { if (active) setCountProjects(Array.isArray(data) ? data : []); })
      .catch(() => { if (active) setCountProjects([]); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    setSearchText(params.get('q') || '');
    setMinPriceText(params.get('minPrice') || '');
    setMaxPriceText(params.get('maxPrice') || '');
    setLoading(true);
    const query = Object.fromEntries(new URLSearchParams(location.search));
    query.pageSize = PAGE_SIZE;
    query.page = query.page || 1;
    getProjectsPage(query)
      .then((data) => {
        if (data?.projects?.length) setProjects(data.projects);
        else setProjects([]);
        setTotal(Number(data?.total) || 0);
      })
      .catch(() => {
        setProjects(fallbackProjects);
        setTotal(fallbackProjects.length);
      })
      .finally(() => setLoading(false));
  }, [location.search]);

  const setFilter = (key, value) => {
    const next = new URLSearchParams(location.search);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.set('page', '1');
    navigate({ pathname: '/projects', search: next.toString() }, { replace: true });
  };

  const applyPrice = () => {
    const next = new URLSearchParams(location.search);
    if (minPriceText) next.set('minPrice', minPriceText);
    else next.delete('minPrice');
    if (maxPriceText) next.set('maxPrice', maxPriceText);
    else next.delete('maxPrice');
    next.set('page', '1');
    navigate({ pathname: '/projects', search: next.toString() }, { replace: true });
  };

  const submitSearch = (event) => {
    event.preventDefault();
    setFilter('q', searchText.trim());
  };

  const allDepartments = useMemo(() => {
    const seen = new Set();
    return catalog.flatMap((item) => item.departments || []).filter((item) => {
      const key = countKey(item.slug || item.name, COUNT_ALIASES.department) || item.slug;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [catalog]);

  const selectedCategory = catalog.find((item) => item.slug === category);
  const selectedDepartment = allDepartments.find((item) => item.slug === department);
  const selectedDepartmentKey = countKey(selectedDepartment?.slug || selectedDepartment?.name, COUNT_ALIASES.department);
  const domainOptions = selectedDepartment?.domains
    || allDepartments.find((item) => countKey(item.slug || item.name, COUNT_ALIASES.department) === selectedDepartmentKey)?.domains
    || [];

  const countSource = countProjects.length ? countProjects : (projects.length ? projects : fallbackProjects);
  const counts = useMemo(
    () => buildProjectCounts(countSource, { query: searchQuery, category, department }),
    [countSource, searchQuery, category, department],
  );
  const countLabel = (computedValue, catalogValue, preferCatalog = false) => {
    const value = searchQuery
      ? (computedValue ?? catalogValue ?? 0)
      : (preferCatalog ? (catalogValue ?? computedValue ?? 0) : (computedValue ?? catalogValue ?? 0));
    return ` (${formatCount(value)})`;
  };
  const activeFilters = [
    searchQuery && ['q', `Search: ${searchQuery}`],
    category && ['category', selectedCategory?.name || category],
    department && ['department', selectedDepartment?.name || department],
    domain && ['domain', domain],
    minPrice && ['minPrice', `From Rs. ${Number(minPrice).toLocaleString('en-IN')}`],
    maxPrice && ['maxPrice', `Up to Rs. ${Number(maxPrice).toLocaleString('en-IN')}`],
  ].filter(Boolean);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const goToPage = (nextPage) => {
    if (nextPage < 1 || nextPage > totalPages) return;
    setFilter('page', String(nextPage));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      <section className="page-banner">
        <div className="container">
          <div className="breadcrumb"><span>Home</span> / <strong>Projects</strong></div>
          <h1>Browse Final Year Projects</h1>
          <p>Search by project ID, title, department or domain. Find the right IEEE 2026 project for your final year.</p>
        </div>
      </section>

      <section className="section projects-section">
        <div className="container">
          <div className="filter-bar">
            <form className="filter-search" onSubmit={submitSearch}>
              <Search size={18} />
              <input value={searchText} onChange={(event) => setSearchText(event.target.value)} placeholder="Search IEEE_CSE_01, title or technology..." />
              <button type="submit" className="btn btn-primary btn-sm">Search</button>
            </form>

            <div className="filter-selects">
              <span className="filter-label"><SlidersHorizontal size={16} /> Filters</span>
              <select value={category} onChange={(event) => setFilter('category', event.target.value)}>
                <option value="">All Streams</option>
                {catalog.map((item) => <option key={item.slug} value={item.slug}>{item.name}{countLabel(countValue(counts.categoryCounts, item, COUNT_ALIASES.category), item.project_count, true)}</option>)}
              </select>
              <select value={department} onChange={(event) => setFilter('department', event.target.value)}>
                <option value="">All Departments</option>
                {allDepartments.map((item) => <option key={item.slug} value={item.slug}>{item.name}{countLabel(countValue(counts.departmentCounts, item, COUNT_ALIASES.department), item.project_count, true)}</option>)}
              </select>
              <select value={domain} onChange={(event) => setFilter('domain', event.target.value)} disabled={!selectedDepartment}>
                <option value="">All Domains</option>
                {domainOptions.map((item) => <option key={item.id || item.slug} value={item.slug}>{item.name}{countLabel(countValue(counts.domainCounts, item, COUNT_ALIASES.domain), item.project_count)}</option>)}
              </select>
              <select value={sort} onChange={(event) => setFilter('sort', event.target.value)}>
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="title">Title: A to Z</option>
                <option value="code">Project ID: A to Z</option>
              </select>
            </div>

            <div className="price-filter">
              <input type="number" min="0" value={minPriceText} onChange={(event) => setMinPriceText(event.target.value)} placeholder="Min price" aria-label="Minimum price" />
              <input type="number" min="0" value={maxPriceText} onChange={(event) => setMaxPriceText(event.target.value)} placeholder="Max price" aria-label="Maximum price" />
              <button type="button" className="btn btn-outline btn-sm" onClick={applyPrice}>Apply</button>
            </div>
          </div>

          {activeFilters.length > 0 && (
            <div className="active-filters">
              {activeFilters.map(([key, label]) => (
                <button key={key} onClick={() => setFilter(key, '')}>{label} <X size={13} /></button>
              ))}
              <button className="clear-all" onClick={() => navigate('/projects')}>Clear all</button>
            </div>
          )}

          <div className="results-info">
            <p>{loading ? 'Loading projects...' : `${total} project${total === 1 ? '' : 's'} found`}</p>
          </div>

          {!loading && projects.length === 0 ? (
            <div className="empty-state">
              <h3>No projects matched your filters</h3>
              <p>Try a different project ID, search term or clear a filter to see more projects.</p>
              <button className="btn btn-primary" onClick={() => navigate('/projects')}>Show all projects</button>
            </div>
          ) : (
            <>
              <ProjectTable projects={projects} />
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
