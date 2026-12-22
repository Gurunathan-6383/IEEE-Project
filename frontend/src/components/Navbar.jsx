import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, Menu, X, Phone, MapPin } from 'lucide-react';
import logo from '../assets/brand/ieee-projects-madurai-logo.png';
import { getCatalog } from '../api';
import { fallbackCatalog } from '../data/fallback';

// The catalogue can contain more streams than the public menu should show, so
// the menu is an explicit ordered list derived from /api/catalog by slug.
const MENU_DEFS = [
  { key: 'engineering', label: 'Engineering Projects', kind: 'departments' },
  { key: 'arts-science', label: 'Arts & Science Projects', kind: 'departments' },
  { key: 'application-projects', label: 'Application Projects', kind: 'domains' },
  { key: 'hardware-projects', label: 'Hardware Projects', kind: 'domains' },
];

const DOMAIN_MENU_LABELS = {
  dotnet: 'Dotnet Projects',
  java: 'Java Projects',
  matlab: 'Matlab Projects',
  python: 'Python Projects',
  vlsi: 'VLSI Projects',
  ns2: 'NS2 Projects',
  php: 'PHP Projects',
  android: 'Android Projects',
  embedded: 'Embedded Projects',
  iot: 'IoT Based Projects',
  'iot-based': 'IoT Based Projects',
  'raspberry-pi': 'Raspberry Pi Projects',
  'power-electronics': 'Power Electronics',
  'power-system': 'Power System',
};

const deptHref = (categorySlug, department) => `/department/${categorySlug}/${department.slug}`;
const supportsHover = () => typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const domainLabel = (domain) => DOMAIN_MENU_LABELS[domain.slug] || `${domain.name} Projects`;

export default function Navbar() {
  const [catalog, setCatalog] = useState(fallbackCatalog);
  const [openMenu, setOpenMenu] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navRef = useRef(null);
  const closeTimer = useRef(null);
  const location = useLocation();
  const siteUrl = import.meta.env.VITE_SITE_URL || window.location.origin;

  const clearCloseTimer = () => {
    if (closeTimer.current) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  };

  const openDropdown = (key) => {
    clearCloseTimer();
    setOpenMenu(key);
  };

  const scheduleClose = () => {
    clearCloseTimer();
    closeTimer.current = window.setTimeout(() => {
      setOpenMenu(null);
      closeTimer.current = null;
    }, 180);
  };
  const menus = MENU_DEFS.map((menu) => ({
    ...menu,
    to: `/${menu.key}`,
    category: catalog.find((category) => category.slug === menu.key),
  }));

  useEffect(() => {
    let active = true;
    getCatalog()
      .then((data) => { if (active && data.categories?.length) setCatalog(data.categories); })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  useEffect(() => {
    clearCloseTimer();
    setOpenMenu(null);
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onDown = (event) => {
      if (navRef.current && !navRef.current.contains(event.target)) {
        clearCloseTimer();
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => {
      document.removeEventListener('mousedown', onDown);
      clearCloseTimer();
    };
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
              const isOpen = openMenu === menu.key;
              const departments = menu.category?.departments || [];
              const isDomainMenu = menu.kind === 'domains';
              const domains = (() => {
                const seen = new Set();
                return departments.flatMap((department) => (department.domains || [])).filter((domain) => {
                  const key = String(domain?.slug || '').trim().toLowerCase();
                  if (!key || seen.has(key)) return false;
                  seen.add(key);
                  return true;
                });
              })();
              return (
                <div
                  className={`nav-dropdown ${isOpen ? 'open' : ''}`}
                  key={menu.key}
                  onMouseEnter={() => { if (supportsHover()) openDropdown(menu.key); }}
                  onMouseLeave={() => { if (supportsHover()) scheduleClose(); }}
                >
                  <button
                    className="nav-link dropdown-trigger"
                    onClick={() => {
                      clearCloseTimer();
                      setOpenMenu(isOpen ? null : menu.key);
                    }}
                    aria-expanded={isOpen}
                    aria-haspopup="true"
                  >
                    {menu.label} <ChevronDown className={isOpen ? 'rotated' : ''} size={15} />
                  </button>
                  {isOpen && (
                    <div
                      className={`dropdown-panel ${isDomainMenu ? 'dropdown-panel-domains dropdown-panel-right' : ''}`}
                      onMouseEnter={() => { if (supportsHover()) openDropdown(menu.key); }}
                      onMouseLeave={() => { if (supportsHover()) scheduleClose(); }}
                    >
                      <div className="dropdown-heading">{menu.label}</div>
                      <div className={`dropdown-grid ${isDomainMenu ? 'dropdown-grid-two' : ''}`}>
                        {isDomainMenu
                          ? domains.map((domain) => (
                              <Link key={domain.slug} to={`/${menu.key}/${domain.slug}`} className="dropdown-item">
                                {domainLabel(domain)}
                              </Link>
                            ))
                          : departments.map((department) => (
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
            <a className="btn btn-buy" href="https://final-year-project-e-commerce.vercel.app/projects">Buy Now</a>
          </nav>
        </div>
      </header>
    </>
  );
}
