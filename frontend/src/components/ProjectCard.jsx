import { Link } from 'react-router-dom';
import { ArrowRight, Hash, Layers, Tag } from 'lucide-react';
import { handleImageError, PLACEHOLDER_IMAGE } from '../lib/image-fallback';

const money = (value) => `Rs. ${Number(value || 0).toLocaleString('en-IN')}`;

export default function ProjectCard({ project }) {
  return (
    <article className="project-card">
      <Link to={`/projects/${project.id}`} className="project-image-link">
        <img src={project.image_url || PLACEHOLDER_IMAGE} alt={project.title} loading="lazy" onError={handleImageError} />
        {project.featured ? <span className="badge featured">Featured</span> : null}
      </Link>
      <div className="project-card-body">
        <div className="project-meta">
          {project.project_code ? <span className="code-chip"><Hash size={13} /> {project.project_code}</span> : null}
          <span><Layers size={13} /> {project.category_name || 'Project'}</span>
          <span><Tag size={13} /> {project.department_name || 'Department'}</span>
        </div>
        <h3><Link to={`/projects/${project.id}`}>{project.title}</Link></h3>
        <p className="project-domain"><strong>Domain:</strong> {project.domain_name || 'General'}</p>
        <p className="project-tech"><strong>Technology:</strong> {project.technology || 'As per requirement'}</p>
        <p className="project-description">{project.short_description || project.description}</p>
        <div className="project-card-footer">
          <div>
            <span className="price-label">Project Price</span>
            <strong className="price">{money(project.price)}</strong>
          </div>
          <div className="card-actions">
            <Link className="btn btn-outline btn-sm" to={`/projects/${project.id}`}>View Details</Link>
            <Link className="btn btn-orange btn-sm" to={`/checkout/${project.id}`}>Buy Now <ArrowRight size={14} /></Link>
          </div>
        </div>
      </div>
    </article>
  );
}
