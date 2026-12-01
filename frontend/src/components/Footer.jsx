import { Link } from 'react-router-dom';
import { MapPin, Phone, Mail, Clock } from 'lucide-react';
import logo from '../assets/brand/ieee-projects-madurai-logo.png';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <img src={logo} alt="IEEE Projects Madurai" />
          <p>Helping college students find the right final year project with complete guidance, source code and support.</p>
        </div>

        <div>
          <h4>Quick Links</h4>
          <ul className="footer-links">
            <li><Link to="/">Home</Link></li>
            <li><Link to="/engineering">Engineering Projects</Link></li>
            <li><Link to="/department/engineering/cse-it">CSE / IT Projects</Link></li>
            <li><Link to="/department/engineering/eee">EEE Projects</Link></li>
            <li><Link to="/department/engineering/ece">ECE Projects</Link></li>
            <li><Link to="/projects">Buy Now</Link></li>
            <li><Link to="/contact">Contact Us</Link></li>
          </ul>
        </div>

        <div>
          <h4>Visit Us</h4>
          <p className="footer-address"><MapPin size={16} /> #43, First Floor, North Masi Street, (Opp to Krishnan Kovil), Subburaja Lorry Services Upstairs, Simmakkal, Madurai – 625001.</p>
          <p><Phone size={16} /> <a href="tel:9789339435">97893-39435</a> / <a href="tel:9629868306">96298-68306</a></p>
          <p><Clock size={16} /> Mon – Sat, 9:30 AM – 7:00 PM</p>
        </div>

        <div>
          <h4>Need Help?</h4>
          <p>Talk to our team to choose a project that matches your degree and domain.</p>
          <a className="btn btn-orange btn-sm" href="https://wa.me/919789339435?text=Hi%2C%20I%20need%20help%20choosing%20an%20IEEE%20project" target="_blank" rel="noreferrer">WhatsApp Us</a>
          <p className="footer-mail"><Mail size={16} /> contact@s3technologies.in</p>
        </div>
      </div>
      <div className="footer-bottom container">
        <span>© {new Date().getFullYear()} S3 Technologies, Madurai. All rights reserved.</span>
        <Link to="/admin/login">Admin Login</Link>
      </div>
    </footer>
  );
}
