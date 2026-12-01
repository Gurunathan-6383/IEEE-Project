import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, Menu, X, Phone, MapPin } from 'lucide-react';
import logo from '../assets/brand/ieee-projects-madurai-logo.png';
import { getCatalog } from '../api';
import { fallbackCatalog } from '../data/fallback';

// Only categories that still have active projects are returned by /api/catalog.
// Deriving the menu from that response keeps hidden legacy streams out of the UI.
const menuLabels = {
  engineering: 'Engineering Projects',
  'arts-science': 'Arts & Science Projects',
};

const deptHref = (categorySlug, department) => `/department/${categorySlug}/${department.slug}`;

export default function Navbar() {
  const [catalog, setCatalog] = useState(fallbackCatalog);
  const [openMenu, setOpenMenu] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navRef = useRef(null);
  const location = useLocation();
  const siteUrl = import.meta.env.VITE_SITE_URL || window.location.origin;
  const menus = catalog
    .filter((category) => menuLabels[category.slug])
    .map((category) => ({ key: category.slug, label: menuLabels[category.slug], to: `/${category.slug}` }));

  useEffect(() => {
    let active = true;
    getCatalog()
      .then((data) => { if (active && data.categories?.length) setCatalog(data.categories); })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  useEffect(() => {
    setOpenMenu(null);
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onDown = (event) => {
      if (navRef.current && !navRef.current.contains(event.target)) setOpenMenu(null);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  return (
    <>
      <div className="topbar">
        <div className="container topbar-inner">
          <span><MapPin size={14} /> S3 Technologies, Simmakkal, Madurai – 625001</span>
          <span className="topbar-phones"><Phone size={14} /> 97893-39435 / 96298-68306</span>
        </div>
      </div>

      <header className="site-header" ref={navRef}>
        <div className="container nav-inner">
          <Link to="/" className="brand" aria-label="IEEE Projects Madurai home">
            <img src={logo} alt="IEEE Projects Madurai - S3 Technologies" />
          </Link>

          <button className="mobile-toggle" onClick={() => setMobileOpen((value) => !value)} aria-label="Toggle menu">
            {mobileOpen ? <X size={24} /> : <Menu size={24} />}
          </button>

          <nav className={`main-nav ${mobileOpen ? 'mobile-open' : ''}`}>
            <Link className="nav-link" to="/">Home</Link>

            {menus.map((menu) => {
              const category = catalog.find((item) => item.slug === menu.key);
              const isOpen = openMenu === menu.key;
              return (
                <div className={`nav-dropdown ${isOpen ? 'open' : ''}`} key={menu.key}>
                  <button
                    className="nav-link dropdown-trigger"
                    onClick={() => setOpenMenu(isOpen ? null : menu.key)}
                    aria-expanded={isOpen}
                  >
                    {menu.label} <ChevronDown className={isOpen ? 'rotated' : ''} size={15} />
                  </button>
                  {isOpen && (
                    <div className="dropdown-panel">
                      <div className="dropdown-heading">{menu.label}</div>
                      <div className="dropdown-grid">
                        {(category?.departments || []).map((department) => (
                          <Link key={department.id || department.slug} to={deptHref(menu.key, department)} className="dropdown-item">
                            {department.name}
                          </Link>
                        ))}
                      </div>
                      <Link className="dropdown-all" to={menu.to}>View all {menu.label.toLowerCase()} →</Link>
                    </div>
                  )}
                </div>
              );
            })}

            <Link className="nav-link" to="/contact">Contact Us</Link>
            <a className="btn btn-buy" href="http://localhost:5173/projects">Buy Now</a>
          </nav>
        </div>
      </header>
    </>
  );
}
