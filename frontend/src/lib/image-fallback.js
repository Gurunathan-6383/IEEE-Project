export const PLACEHOLDER_IMAGE = '/images/coding.jpg';

// Prevent an infinite error loop if the placeholder itself cannot load.
export function handleImageError(event) {
  const image = event.currentTarget;
  if (!image || image.dataset.fallbackApplied === 'true') return;
  image.dataset.fallbackApplied = 'true';
  image.onerror = null;
  image.src = PLACEHOLDER_IMAGE;
}
