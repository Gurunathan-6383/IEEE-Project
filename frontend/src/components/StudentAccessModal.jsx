import { useEffect, useState } from 'react';
import { CheckCircle2, FileText, X } from 'lucide-react';
import { requestAbstractBasePaper } from '../api';

function clean(value) {
  return String(value == null ? '' : value).trim();
}

const EMPTY_FORM = { name: '', email: '', mobile: '', college: '' };

function normalizeType(value) {
  const raw = clean(value).toLowerCase().replace(/[\s-]+/g, '_');
  if (raw === 'abstract' || raw === 'base_paper' || raw === 'both') return raw;
  return 'both';
}

export default function StudentAccessModal({ open = true, project, requestType, onClose, onVerified }) {
  const type = normalizeType(requestType);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!open || !project) return;
    setForm(EMPTY_FORM);
    setError('');
    setBusy(false);
    setSubmitted(false);
  }, [open, project?.id, type]);

  if (!open || !project) return null;

  const setField = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));
  const heading = type === 'abstract' ? 'Get Abstract' : type === 'base_paper' ? 'Get Base Paper' : 'Get Abstract & Base Paper';

  const submit = async (event) => {
    event.preventDefault();
    const payload = {
      projectId: project.id,
      requestType: type,
      name: clean(form.name),
      email: clean(form.email),
      mobile: clean(form.mobile),
      college: clean(form.college),
    };

    if (!payload.name || !payload.email || !payload.mobile || !payload.college) {
      setError('All student details are mandatory.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) {
      setError('Enter a valid email address.');
      return;
    }
    const mobileRaw = String(payload.mobile || '').trim();
    if (!/^\+?\d+$/.test(mobileRaw)) {
      setError('Enter a valid 10-digit mobile number.');
      return;
    }
    let mobileDigits = mobileRaw.replace(/\D/g, '');
    if (mobileDigits.length === 12 && mobileDigits.startsWith('91')) mobileDigits = mobileDigits.slice(2);
    if (!/^[6-9]\d{9}$/.test(mobileDigits)) {
      setError('Enter a valid 10-digit mobile number.');
      return;
    }

    setBusy(true);
    setError('');
    try {
      const result = await requestAbstractBasePaper(payload);
      setSubmitted(true);
      if (onVerified) onVerified(result);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to save your details. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <div
        className="modal asset-modal student-access-modal"
        role="dialog"
        aria-modal="true"
        aria-label={submitted ? 'Request submitted' : heading}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="modal-head">
          <h3>{submitted ? <CheckCircle2 size={18} /> : <FileText size={18} />} {submitted ? 'Thank You' : heading}</h3>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close"><X size={20} /></button>
        </div>

        {!submitted ? (
          <form className="admin-form student-access-form" onSubmit={submit}>
            <p className="muted">Enter your details to submit your request for this project.</p>
            <div className="bp-project-ref">
              <span className="table-code">{clean(project.project_code) || 'Project'}</span>
              <span>{clean(project.title)}</span>
            </div>
            <label>Name<input required maxLength={150} autoComplete="name" value={form.name} onChange={setField('name')} placeholder="Student name" /></label>
            <label>Email<input required type="email" maxLength={190} autoComplete="email" value={form.email} onChange={setField('email')} placeholder="name@example.com" /></label>
            <label>Mobile Number<input required type="tel" maxLength={30} autoComplete="tel" inputMode="tel" value={form.mobile} onChange={setField('mobile')} placeholder="10-digit mobile number" /></label>
            <label>College Name<input required maxLength={200} autoComplete="organization" value={form.college} onChange={setField('college')} placeholder="College name" /></label>
            {error && <p className="form-status error">{error}</p>}
            <div className="modal-actions">
              <button type="button" className="btn btn-outline" onClick={onClose} disabled={busy}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Submitting...' : 'Submit'}</button>
            </div>
          </form>
        ) : (
          <div className="asset-modal-body student-access-content" style={{ textAlign: 'center', padding: '32px 24px' }}>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 12 }}>
              <CheckCircle2 size={56} color="#16a34a" />
            </div>
            <h3 style={{ margin: '0 0 12px', fontSize: 24, color: '#0f2a4d' }}>Thank You for Your Interest!</h3>
            <p style={{ margin: '0 0 8px', fontSize: 15, color: '#334155' }}>Your request has been submitted successfully. Our team will contact you soon.</p>
            <p style={{ margin: 0, fontSize: 15, color: '#334155' }}>We appreciate your interest in our project. Our team will reach you shortly with further details.</p>
            <div className="modal-actions" style={{ justifyContent: 'center', marginTop: 20 }}>
              <button type="button" className="btn btn-primary" onClick={onClose}>Close</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}