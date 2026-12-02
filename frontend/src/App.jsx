import { Link, Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import Projects from './pages/Projects';
import ProjectDetails from './pages/ProjectDetails';
import CategoryPage from './pages/CategoryPage';
import Checkout from './pages/Checkout';
import Contact from './pages/Contact';
import AdminLogin from './pages/admin/AdminLogin';
import AdminDashboard from './pages/admin/AdminDashboard';

function NotFound() {
  return (
    <section className="section container empty-state">
      <h1>Page not found</h1>
      <p>The page you are looking for does not exist on this website.</p>
      <Link className="btn btn-primary" to="/">Go to Home</Link>
    </section>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/projects" element={<Projects />} />
        <Route path="/projects/:id" element={<ProjectDetails />} />
        <Route path="/project/:id" element={<ProjectDetails />} />
        <Route path="/checkout/:id" element={<Checkout />} />
        <Route path="/engineering" element={<CategoryPage />} />
        <Route path="/arts-science" element={<CategoryPage />} />
        <Route path="/medical" element={<CategoryPage />} />
        <Route path="/application-projects" element={<CategoryPage />} />
        <Route path="/application-projects/:domainSlug" element={<CategoryPage />} />
        <Route path="/hardware-projects" element={<CategoryPage />} />
        <Route path="/hardware-projects/:domainSlug" element={<CategoryPage />} />
        <Route path="/department/:categorySlug/:deptSlug" element={<CategoryPage />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/index.html" element={<Navigate to="/" replace />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
