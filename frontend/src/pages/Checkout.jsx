import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Phone, ShieldCheck, ArrowLeft } from 'lucide-react';
import { getProject, placeOrder } from '../api';
import { handleImageError, PLACEHOLDER_IMAGE } from '../lib/image-fallback';

const money = (value) => `Rs. ${Number(value || 0).toLocaleString('en-IN')}`;

export default function Checkout() {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [form, setForm] = useState({ name: '', email: '', phone: '', college: '', message: '' });
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getProject(id).then((data) => setProject(data.project)).catch(() => setError('Project not found.'));
  }, [id]);

  const update = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const response = await placeOrder({ ...form, projectId: Number(id) });
      setResult(response.order);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to place order. Please call us.');
    } finally {
      setBusy(false);
    }
  };

  if (result) {
    return (
      <section className="section container">
        <div className="success-card">
          <CheckCircle2 size={54} />
          <h1>Order placed successfully!</h1>
          <p>Thank you, {form.name}. Our team will call you shortly to confirm your project.</p>
          <div className="success-details">
            <p><strong>Order Number:</strong> {result.orderNo}</p>
            {result.projectCode ? <p><strong>Project ID:</strong> {result.projectCode}</p> : null}
            <p><strong>Project:</strong> {result.projectTitle}</p>
            <p><strong>Amount:</strong> {money(result.amount)}</p>
          </div>
          <Link className="btn btn-primary" to="/projects">Browse more projects</Link>
        </div>
      </section>
    );
  }

  return (
    <>
      <section className="page-banner slim">
        <div className="container">
          <div className="breadcrumb"><Link to="/projects">Projects</Link> / <strong>Buy Now</strong></div>
        </div>
      </section>

      <section className="section checkout-section">
        <div className="container checkout-grid">
          <form className="checkout-form" onSubmit={submit}>
            <Link className="back-link" to={`/projects/${id}`}><ArrowLeft size={15} /> Back to project</Link>
            <h1>Student details</h1>
            <p>Fill in your details and our team will contact you to complete the order.</p>
            {error && <p className="form-status error">{error}</p>}
            <div className="form-row">
              <input required placeholder="Full name" value={form.name} onChange={update('name')} />
              <input required type="email" placeholder="Email address" value={form.email} onChange={update('email')} />
            </div>
            <div className="form-row">
              <input required placeholder="Mobile number" value={form.phone} onChange={update('phone')} />
              <input placeholder="College / University" value={form.college} onChange={update('college')} />
            </div>
            <textarea rows="4" placeholder="Any special requirement or domain preference..." value={form.message} onChange={update('message')} />
            <button className="btn btn-orange btn-block" disabled={busy || !project}>{busy ? 'Placing order...' : 'Confirm Order'}</button>
            <p className="secure-note"><ShieldCheck size={16} /> No payment is collected online. Our team will call you with payment details.</p>
          </form>

          <aside className="order-summary">
            <h2>Order summary</h2>
            {project && (
              <>
                <img src={project.image_url || PLACEHOLDER_IMAGE} alt={project.title} onError={handleImageError} />
                <h3>{project.title}</h3>
                {project.project_code ? <p><strong>Project ID:</strong> {project.project_code}</p> : null}
                <p><strong>Department:</strong> {project.department_name || 'General'}</p>
                <p><strong>Domain:</strong> {project.domain_name || 'General'}</p>
                <div className="summary-total">
                  <span>Project price</span>
                  <strong>{money(project.final_price ?? project.price)}</strong>
                </div>
                {Number(project.discount_percent || 0) > 0 && Number(project.final_price) < Number(project.price) && (
                  <p className="summary-discount"><span>Original: {money(project.price)}</span> <span>{project.discount_percent}% off</span></p>
                )}
              </>
            )}
            <a className="summary-help" href="tel:9789339435"><Phone size={16} /> Questions? Call 97893-39435</a>
          </aside>
        </div>
      </section>
    </>
  );
}
