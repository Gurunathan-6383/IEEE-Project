import { useState } from 'react';
import { Phone, MessageCircle, MapPin, CheckCircle2 } from 'lucide-react';
import { sendContact } from '../api';

const address = '#43, First Floor, North Masi Street, (Opp to Krishnan Kovil), Subburaja Lorry Services Upstairs, Simmakkal, Madurai – 625001.';
const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('S3 Technologies, North Masi Street, Simmakkal, Madurai 625001')}`;

export default function ContactSection({ compact = false }) {
  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: 'Project enquiry', message: '' });
  const [status, setStatus] = useState(null);
  const [sending, setSending] = useState(false);

  const update = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setSending(true);
    setStatus(null);
    try {
      const result = await sendContact(form);
      setStatus({ ok: true, text: result.message });
      setForm({ name: '', email: '', phone: '', subject: 'Project enquiry', message: '' });
    } catch (error) {
      setStatus({ ok: false, text: error.response?.data?.message || 'Unable to send. Please call us instead.' });
    } finally {
      setSending(false);
    }
  };

  return (
    <section id="contact" className={`contact-section ${compact ? 'compact' : ''}`}>
      <div className="container">
        <div className="section-heading center">
          <span className="eyebrow">Get in touch</span>
          <h2>Have a question? Talk to our team</h2>
          <p>We help you choose the best final year project for your degree, department and budget.</p>
        </div>

        <div className="contact-grid">
          <div className="contact-details">
            <h3>S3 Technologies</h3>
            <p className="contact-address"><MapPin size={18} /> {address}</p>
            <div className="contact-action-row">
              <a className="contact-action" href="tel:9789339435"><Phone size={18} /> Call: 97893-39435</a>
              <a className="contact-action" href="tel:9629868306"><Phone size={18} /> Call: 96298-68306</a>
              <a className="contact-action" href="tel:04524373398"><Phone size={18} /> Landline: 0452-4373398</a>
              <a className="contact-action whatsapp" href="https://wa.me/919789339435?text=Hi%2C%20I%20need%20help%20choosing%20an%20IEEE%20project" target="_blank" rel="noreferrer"><MessageCircle size={18} /> WhatsApp</a>
              <a className="contact-action" href={mapsUrl} target="_blank" rel="noreferrer"><MapPin size={18} /> Google Maps</a>
            </div>
          </div>

          <form className="contact-form" onSubmit={submit}>
            <div className="form-row">
              <input required placeholder="Your name" value={form.name} onChange={update('name')} />
              <input required type="email" placeholder="Email address" value={form.email} onChange={update('email')} />
            </div>
            <div className="form-row">
              <input placeholder="Mobile number" value={form.phone} onChange={update('phone')} />
              <input placeholder="Subject" value={form.subject} onChange={update('subject')} />
            </div>
            <textarea required rows="4" placeholder="Tell us about your project requirement..." value={form.message} onChange={update('message')} />
            {status && <p className={`form-status ${status.ok ? 'success' : 'error'}`}>{status.ok && <CheckCircle2 size={16} />} {status.text}</p>}
            <button className="btn btn-primary" disabled={sending}>{sending ? 'Sending...' : 'Send Enquiry'}</button>
          </form>
        </div>
      </div>
    </section>
  );
}
