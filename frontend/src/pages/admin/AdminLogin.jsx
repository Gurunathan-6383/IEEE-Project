import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LockKeyhole, Mail, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { adminApi } from '../../api';
import logo from '../../assets/brand/ieee-projects-madurai-logo.png';

export default function AdminLogin() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const data = await adminApi.login(form);
      localStorage.setItem('s3_admin_token', data.token);
      localStorage.setItem('s3_admin_user', JSON.stringify(data.admin));
      navigate('/admin');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Login failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="admin-login-page">
      <div className="admin-login-card">
        <img src={logo} alt="IEEE Projects Madurai" />
        <h1>Admin Login</h1>
        <p>S3 Technologies – Project Management Panel</p>
        <form onSubmit={submit}>
          <label><Mail size={16} /> Email address<input type="email" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="admin@s3technologies.in" /></label>
          <label><LockKeyhole size={16} /> Password<input type="password" required value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="Enter password" /></label>
          {error && <p className="form-status error">{error}</p>}
          <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Signing in...' : 'Login to Dashboard'}</button>
        </form>
        <p className="admin-hint">Default local login: <strong>admin@s3technologies.in</strong> / <strong>Admin@123</strong></p>
        <Link className="back-link" to="/"><ArrowLeft size={15} /> Back to website</Link>
      </div>
    </section>
  );
}
