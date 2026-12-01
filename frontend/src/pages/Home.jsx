import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, ArrowRight, Cpu, CheckCircle2, Laptop, BadgeCheck } from 'lucide-react';
import { getProjects, getStats, getCatalog } from '../api';
import { fallbackProjects } from '../data/fallback';
import ProjectCard from '../components/ProjectCard';
import ContactSection from '../components/ContactSection';

// The public catalogue only exposes categories with active projects. The old
// Arts & Science and Medical streams are archived and must not be advertised.
const categoryMeta = {
  engineering: {
    icon: Cpu,
    text: 'CSE / IT, EEE, ECE, Civil, Mechanical and Cybersecurity.',
  },
};

export default function Home() {
  const [query, setQuery] = useState('');
  const [featured, setFeatured] = useState(fallbackProjects.slice(0, 6));
  const [stats, setStats] = useState(null);
  const [catalog, setCatalog] = useState([]);
  const navigate = useNavigate();
  const categories = catalog
    .filter((category) => categoryMeta[category.slug])
    .map((category) => ({
      ...category,
      to: `/${category.slug}`,
      icon: categoryMeta[category.slug].icon,
      text: categoryMeta[category.slug].text,
    }));

  useEffect(() => {
    getProjects({ featured: 1, limit: 6 })
      .then((projects) => { if (projects?.length) setFeatured(projects); })
      .catch(() => {});
    getStats().then(setStats).catch(() => {});
    getCatalog().then((result) => setCatalog(result.categories || [])).catch(() => {});
  }, []);

  const search = (event) => {
    event.preventDefault();
    navigate(query.trim() ? `/projects?q=${encodeURIComponent(query.trim())}` : '/projects');
  };

  return (
    <>
      <section className="hero">
        <div className="hero-shape one" />
        <div className="hero-shape two" />
        <div className="container hero-inner">
          <div className="hero-copy">
            <span className="hero-pill"><BadgeCheck size={16} /> Trusted by students across Madurai</span>
            <h1>Find Your Perfect <span>Final Year Project</span></h1>
            <p>Browse IEEE project ideas by degree, department and domain. Get complete source code, documentation and guided support from S3 Technologies, Madurai.</p>
            <form className="hero-search" onSubmit={search}>
              <Search size={20} />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search projects, domains or technologies..." aria-label="Search projects" />
              <button className="btn btn-primary" type="submit">Search</button>
            </form>
            <div className="hero-actions">
              <Link className="btn btn-orange" to="/projects">Explore Projects <ArrowRight size={17} /></Link>
              <a className="btn btn-ghost" href="https://wa.me/919789339435?text=Hi%2C%20I%20need%20help%20choosing%20an%20IEEE%20project" target="_blank" rel="noreferrer">Talk to an Expert</a>
            </div>
            <div className="hero-stats">
              <div><strong>{stats?.projects || '150+'}</strong><span>Projects</span></div>
              <div><strong>{stats?.departments || '6'}</strong><span>Departments</span></div>
              <div><strong>100%</strong><span>Guidance</span></div>
            </div>
          </div>
          <div className="hero-visual">
            <img src="/images/coding.jpg" alt="Student working on a final year project" />
            <div className="hero-card floating-card">
              <span className="floating-icon"><Laptop size={20} /></span>
              <div><strong>Project Ready?</strong><small>Source code + documentation + support</small></div>
            </div>
            <div className="hero-card small-card"><CheckCircle2 size={18} /> IEEE Standard Projects</div>
          </div>
        </div>
      </section>

      <section className="section categories-section">
        <div className="container">
          <div className="section-heading center">
            <span className="eyebrow">Browse by stream</span>
            <h2>Choose your field of study</h2>
            <p>Find projects that match your degree, department and interested domain.</p>
          </div>
          <div className="category-grid">
            {categories.map((category) => {
              const Icon = category.icon;
              return (
                <Link to={category.to} className="category-card" key={category.to}>
                  <div className={`category-icon ${category.to.slice(1)}`}><Icon size={30} /></div>
                  <span className="category-count">{category.project_count ? `${category.project_count} projects` : 'Browse projects'}</span>
                  <h3>{category.title}</h3>
                  <p>{category.text}</p>
                  <span className="category-link">Explore projects <ArrowRight size={16} /></span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section featured-section">
        <div className="container">
          <div className="section-heading split">
            <div>
              <span className="eyebrow">Handpicked for you</span>
              <h2>Featured projects</h2>
              <p>Popular final year projects selected by our faculty team.</p>
            </div>
            <Link className="btn btn-outline" to="/projects">View all projects <ArrowRight size={16} /></Link>
          </div>
          <div className="project-grid">
            {featured.slice(0, 6).map((project) => <ProjectCard project={project} key={project.id} />)}
          </div>
        </div>
      </section>

      <section className="section process-section">
        <div className="container">
          <div className="section-heading center">
            <span className="eyebrow">Simple process</span>
            <h2>From enquiry to project delivery</h2>
          </div>
          <div className="process-grid">
            {[
              ['01', 'Choose your department', 'Pick CSE / IT, EEE, ECE, Civil, Mechanical or Cybersecurity.'],
              ['02', 'Find a domain', 'Explore domains like AI, ML, IoT, web development and healthcare.'],
              ['03', 'Place your order', 'Buy the project online and our team calls you to confirm the scope.'],
              ['04', 'Get full support', 'Receive source code, documentation, PPT and guidance till submission.'],
            ].map(([number, title, text]) => (
              <div className="process-card" key={number}>
                <span>{number}</span>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <ContactSection compact />
    </>
  );
}
