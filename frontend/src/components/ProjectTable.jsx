import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, PlayCircle, ShoppingCart, X } from 'lucide-react';
import BasePaperModal from './BasePaperModal.jsx';

function youtubeEmbed(url) {
  const value = String(url || '').trim();
  if (value.includes('/embed/')) return value;
  const watch = value.match(/[?&]v=([^&#]+)/);
  if (watch) return `https://www.youtube.com/embed/${watch[1]}`;
  const short = value.match(/youtu\.be\/([^?&#]+)/);
  if (short) return `https://www.youtube.com/embed/${short[1]}`;
  return null;
}

function resolveVideo(project) {
  const url = project.video_url || project.video_file || project.video_path || project.demo_video_url || '';
  if (!url) return null;
  const embed = youtubeEmbed(url);
  if (embed) return { kind: 'youtube', url, embed };
  if (/\.(mp4|webm|ogg|m4v)(\?|$)/i.test(url) || String(url).startsWith('/uploads/')) return { kind: 'file', url };
  return { kind: 'link', url };
}

function resolvePaper(project) {
  if (project.base_paper_file) return project.base_paper_file;
  if (project.base_paper_path) return project.base_paper_path;
  if (project.base_paper_url) return project.base_paper_url;
  const status = String(project.reference_status || '').toLowerCase();
  if (status === 'verified' && project.reference_link) return project.reference_link;
  return null;
}

function priceInfo(project) {
  const original = Number(project.price || 0);
  const percent = Number(project.discount_percent || 0);
  const hasDiscount = percent > 0 && percent < 100 && original > 0;
  const final = hasDiscount ? Math.round((original * (100 - percent)) * 100) / 100 : original;
  return { original, final, hasDiscount, percent };
}

function AssetModal({ title, children, onClose }) {
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <div className="modal asset-modal" role="dialog" aria-modal="true" aria-label={title} onMouseDown={(event) => event.stopPropagation()}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close"><X size={20} /></button>
        </div>
        <div className="asset-modal-body">{children}</div>
      </div>
    </div>
  );
}

export default function ProjectTable({ projects = [] }) {
  const [abstractProject, setAbstractProject] = useState(null);
  const [videoProject, setVideoProject] = useState(null);
  const [basePaperProject, setBasePaperProject] = useState(null);

  if (!projects.length) return null;

  return (
    <>
      <div className="project-table-wrapper">
        <table className="project-table">
          <thead>
            <tr>
              <th>S.NO</th>
              <th>DOMAIN</th>
              <th>PROJECT TITLES</th>
              <th>PROJECT DETAILS</th>
              <th>ABSTRACT</th>
              <th>BASE PAPER</th>
              <th>GET PROJECT</th>
              <th>COST</th>
              <th>VIDEO</th>
            </tr>
          </thead>
          <tbody>
            {projects.map((project) => {
              const paper = resolvePaper(project);
              const video = resolveVideo(project);
              const price = priceInfo(project);
              return (
                <tr key={project.id}>
                  <td data-label="S.NO"><span className="table-code">{project.project_code || '—'}</span></td>
                  <td data-label="Domain"><span className="table-domain">{project.domain_name || '—'}</span></td>
                  <td data-label="Project Title"><span className="table-title">{project.title}</span></td>
                  <td data-label="Project Details">
                    <Link className="table-action table-action-primary" to={`/projects/${project.id}`}>VIEW DETAILS</Link>
                  </td>
                  <td data-label="Abstract">
                    <button type="button" className="table-action" onClick={() => setAbstractProject(project)}>ABSTRACT</button>
                  </td>
                  <td data-label="Base Paper">
                    <button type="button" className="table-action" onClick={() => setBasePaperProject(project)}>BASE PAPER</button>
                  </td>
                  <td data-label="Get Project">
                    <Link className="table-action table-action-get" to={`/checkout/${project.id}`}><ShoppingCart size={12} /> GET PROJECT</Link>
                  </td>
                  <td data-label="Cost">
                    <span className="table-price">Rs. {price.final.toLocaleString('en-IN')}</span>
                    {price.hasDiscount && (
                      <span className="table-old-price">
                        Rs. {price.original.toLocaleString('en-IN')}
                        <span className="table-discount"> {price.percent}% off</span>
                      </span>
                    )}
                  </td>
                  <td data-label="Video">
                    {video ? (
                      <button type="button" className="table-action" onClick={() => setVideoProject(project)}>VIDEO</button>
                    ) : (
                      <span className="table-na">Not Available</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {abstractProject && (
        <AssetModal title={`Abstract — ${abstractProject.project_code || abstractProject.title}`} onClose={() => setAbstractProject(null)}>
          <h4>{abstractProject.title}</h4>
          {abstractProject.abstract ? (
            <div className="abstract-copy">
              {String(abstractProject.abstract).split('\n').filter(Boolean).map((line, index) => <p key={index}>{line}</p>)}
            </div>
          ) : (
            <p className="muted">{abstractProject.short_description || abstractProject.description || `This project focuses on ${abstractProject.title || 'the selected topic'} with a structured design, implementation, and evaluation approach.`}</p>
          )}
        </AssetModal>
      )}

      {videoProject && (() => {
        const video = resolveVideo(videoProject);
        if (!video) return null;
        return (
          <AssetModal title={`Video — ${videoProject.project_code || videoProject.title}`} onClose={() => setVideoProject(null)}>
            <h4>{videoProject.title}</h4>
            {video.kind === 'youtube' && (
              <div className="video-frame">
                <iframe src={video.embed} title={`${videoProject.title} video`} allowFullScreen allow="autoplay; encrypted-media; picture-in-picture" />
              </div>
            )}
            {video.kind === 'file' && (
              <video className="asset-video" src={video.url} controls autoPlay playsInline />
            )}
            {video.kind === 'link' && (
              <div className="video-link-panel">
                <PlayCircle size={32} />
                <p>This project video is hosted externally.</p>
                <a className="btn btn-primary btn-sm" href={video.url} target="_blank" rel="noreferrer">Open video <ExternalLink size={14} /></a>
              </div>
            )}
          </AssetModal>
        );
      })()}

      {basePaperProject && <BasePaperModal project={basePaperProject} onClose={() => setBasePaperProject(null)} />}
    </>
  );
}
