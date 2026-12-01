import { Phone, MessageCircle, MapPin, Clock } from 'lucide-react';
import ContactSection from '../components/ContactSection';

const query = encodeURIComponent('S3 Technologies, North Masi Street, Simmakkal, Madurai 625001');

export default function Contact() {
  return (
    <>
      <section className="page-banner">
        <div className="container">
          <div className="breadcrumb"><span>Home</span> / <strong>Contact Us</strong></div>
          <h1>Contact S3 Technologies</h1>
          <p>Visit our Madurai office, call our team or send an enquiry. We are here to help you choose the right project.</p>
        </div>
      </section>

      <section className="section contact-page-section">
        <div className="container">
          <div className="contact-info-grid">
            <div className="info-card"><span><MapPin size={22} /></span><h3>Office Address</h3><p>#43, First Floor, North Masi Street, (Opp to Krishnan Kovil), Subburaja Lorry Services Upstairs, Simmakkal, Madurai – 625001.</p><a className="text-link" href={`https://www.google.com/maps/search/?api=1&query=${query}`} target="_blank" rel="noreferrer">Open in Google Maps →</a></div>
            <div className="info-card"><span><Phone size={22} /></span><h3>Call Us</h3><p><a href="tel:9789339435">97893-39435</a><br /><a href="tel:9629868306">96298-68306</a><br />Landline: <a href="tel:04524373398">0452-4373398</a></p></div>
            <div className="info-card"><span><MessageCircle size={22} /></span><h3>WhatsApp</h3><p>Get instant help choosing your project, price and delivery timeline.</p><a className="btn btn-orange btn-sm" href="https://wa.me/919789339435?text=Hi%2C%20I%20need%20help%20choosing%20an%20IEEE%20project" target="_blank" rel="noreferrer">Chat on WhatsApp</a></div>
            <div className="info-card"><span><Clock size={22} /></span><h3>Working Hours</h3><p>Monday – Saturday<br />9:30 AM – 7:00 PM<br />Sunday: Closed</p></div>
          </div>
        </div>
      </section>

      <ContactSection />

      <section className="map-section">
        <div className="container">
          <h2 className="map-title">Find us in Madurai</h2>
          <iframe
            title="S3 Technologies Madurai location"
            src={`https://maps.google.com/maps?q=${query}&t=&z=15&ie=UTF8&iwloc=&output=embed`}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </section>
    </>
  );
}
