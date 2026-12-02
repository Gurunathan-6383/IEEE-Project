import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, PlayCircle, X } from 'lucide-react';
import StudentAccessModal from './StudentAccessModal.jsx';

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

function priceInfo(project) {
  const original = Number(project.price) || 0;
  const discountPercent = Number(project.discount_percent) || 0;
  const final = discountPercent > 0 ? Math.max(0, Math.round(original - (original * discountPercent) / 100)) : original;
  return { original, discountPercent, final };
}

function displayProjectCode(project) {
  return project.project_code || project.code || `PRJ-${String(project.id || '').padStart(3, '0')}`;
}

function VideoModal({ video, onClose }) {
  useEffect(() => {
    if (!video) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [video, onClose]);

  if (!video) return null;

  const toggleFullscreen = () => {
    const el = document.querySelector('.video-modal-player');
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen?.();
    } else {
      el.requestFullscreen?.().catch(() => {});
    }
  };

  return (
    <div className="modal-backdrop video-modal-backdrop" onClick={onClose}>
      <div className="modal-card video-modal-card" onClick={(event) => event.stopPropagation()} role="dialog" aria-modal="true" aria-label="Project video">
        <div className="modal-head video-modal-head">
          <h3>Project Video</h3>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={toggleFullscreen}>Full Screen</button>
            <button type="button" className="icon-btn video-close-btn" onClick={onClose} aria-label="Close video"><X size={20} /></button>
          </div>
        </div>
        <div className="video-frame-wrap video-modal-player">
          {video.kind === 'youtube' ? (
            <iframe className="project-embed" src={video.embed} title="Project video" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen" allowFullScreen />
          ) : video.kind === 'file' ? (
            <video className="project-embed" src={video.url} controls autoPlay playsInline />
          ) : (
            <div className="video-link-fallback">
              <p>This video link cannot be embedded here.</p>
              <a className="btn btn-primary" href={video.url} target="_blank" rel="noreferrer"><ExternalLink size={16} /> Open Video</a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ProjectTable({ projects, variant = 'default' }) {
  const [video, setVideo] = useState(null);
  const [accessModal, setAccessModal] = useState(null); // { project, requestType }
  if (!projects?.length) return null;

  if (variant === 'dotnet') {
    return (
      <>
        <div className="table-wrap project-table-wrap">
          <table className="project-table project-list-table dotnet-project-table">
            <thead>
              <tr>
                <th className="sno-col">S.NO</th>
                <th>PROJECT TITLE</th>
                <th>PROJECT DETAILS</th>
                <th>PRICE</th>
                <th className="video-col">VIDEO</th>
              </tr>
            </thead>
            <tbody>
              {projects.map((project, index) => {
                const resolved = resolveVideo(project);
                const code = displayProjectCode(project);
                const price = priceInfo(project);
                return (
                  <tr key={project.id} className={index % 2 ? 'row-alt' : ''}>
                    <td className="sno-col code-cell">{code}</td>
                    <td className="title-cell">{project.title}</td>
                    <td className="action-cell">
                      <div className="cell-center-flex">
                        <Link className="btn btn-primary btn-sm project-action-btn" to={`/projects/${project.id}`}>VIEW DETAILS</Link>
                      </div>
                    </td>
                    <td className="price-cell">
                      {price.discountPercent > 0 ? (
                        <div className="project-price-stack">
                          <span className="project-price-old">Rs.{price.original.toLocaleString('en-IN')}</span>
                          <span className="project-price-final">Rs.{price.final.toLocaleString('en-IN')}</span>
                        </div>
                      ) : (
                        <>Rs.{price.original.toLocaleString('en-IN')}</>
                      )}
                    </td>
                    <td className="action-cell video-col">
                      <div className="cell-center-flex">
                        {resolved ? (
                          <button
                            type="button"
                            className="btn btn-outline btn-sm project-action-btn"
                            onClick={() => setVideo(resolved)}
                            aria-label={`Play video for ${project.title}`}
                          >
                            <PlayCircle size={15} /> VIDEO
                          </button>
                        ) : (
                          <span className="video-unavailable">Not Available</span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <VideoModal video={video} onClose={() => setVideo(null)} />
      </>
    );
  }

  // Default variant: Engineering & Arts/Science listings
  return (
    <>
      <div className="table-wrap project-table-wrap">
        <table className="project-table project-list-table">
          <thead>
            <tr>
              <th className="sno-col">S.No</th>
              <th>Project Code</th>
              <th>Project Title</th>
              <th>Price</th>
              <th>View Details</th>
              <th>Abstract &amp; Base Paper</th>
              <th className="video-col">Video</th>
            </tr>
          </thead>
          <tbody>
            {projects.map((project, index) => {
              const hasVideo = Boolean(project.video_url || project.video_file || project.video_path || project.demo_video_url);
              const code = displayProjectCode(project);
              const price = priceInfo(project);
              return (
                <tr key={project.id} className={index % 2 ? 'row-alt' : ''}>
                  <td className="sno-col">{index + 1}</td>
                  <td className="code-cell">{code}</td>
                  <td className="title-cell">{project.title}</td>
                  <td className="price-cell">
                    {price.discountPercent > 0 ? (
                      <div className="project-price-stack">
                        <span className="project-price-old">Rs.{price.original.toLocaleString('en-IN')}</span>
                        <span className="project-price-final">Rs.{price.final.toLocaleString('en-IN')}</span>
                      </div>
                    ) : (
                      <>Rs.{price.original.toLocaleString('en-IN')}</>
                    )}
                  </td>
                  <td className="action-cell">
                    <div className="cell-center-flex">
                      <Link className="btn btn-primary btn-sm project-action-btn" to={`/project/${project.id}`}>View Details</Link>
                    </div>
                  </td>
                  <td className="action-cell">
                    <div className="cell-center-flex">
                      <button
                        type="button"
                        className="btn btn-outline btn-sm project-action-btn get-action-btn"
                        onClick={() => setAccessModal({ project, requestType: 'both' })}
                        aria-label={`Get abstract and base paper for ${project.title}`}
                      >
                        GET
                      </button>
                    </div>
                  </td>
                  <td className="action-cell video-col">
                    <button
                      type="button"
                      className={`video-preview-btn ${hasVideo ? '' : 'disabled'}`}
                      disabled={!hasVideo}
                      onClick={() => hasVideo && setVideo(resolveVideo(project))}
                      aria-label={hasVideo ? `Play video for ${project.title}` : 'Video not available'}
                      title={hasVideo ? 'Play video' : 'Video not available'}
                    >
                      <PlayCircle size={26} strokeWidth={1.8} />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <VideoModal video={video} onClose={() => setVideo(null)} />
      <StudentAccessModal
        open={Boolean(accessModal)}
        project={accessModal?.project}
        requestType={accessModal?.requestType}
        onClose={() => setAccessModal(null)}
      />
    </>
  );
}