// Global copy/protection handlers. Installed once from main.jsx.
// Editable controls are intentionally exempt so login, search, checkout,
// payment and admin editing continue to work normally.

let installed = false;

function isEditableTarget(target) {
  const element = target && target.nodeType === 1 ? target : target && target.parentElement;
  if (!element || typeof element.closest !== 'function') return false;
  return Boolean(
    element.closest(
      'input, textarea, select, [contenteditable=""], [contenteditable="true"], [contenteditable="plaintext-only"], [data-selectable="true"]',
    ),
  );
}

function preventOnProtectedContent(event) {
  if (isEditableTarget(event.target)) return;
  event.preventDefault();
}

function handleKeyDown(event) {
  if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
  const key = String(event.key || '').toLowerCase();

  // Browser view-source / save / print are always disabled on protected pages.
  if (key === 'u' || key === 's' || key === 'p') {
    event.preventDefault();
    return;
  }

  // Selection/copy/cut are disabled for page content, but kept in inputs and editors.
  if (key === 'a' || key === 'c' || key === 'x') {
    if (!isEditableTarget(event.target)) event.preventDefault();
  }
}

function handleCopyOrCut(event) {
  if (isEditableTarget(event.target)) return;
  event.preventDefault();
  if (event.clipboardData) event.clipboardData.setData('text/plain', '');
}

function handleContextMenu(event) {
  // Right-click is blocked on protected content; allowed in form fields so
  // users can still use native paste/undo while editing.
  if (isEditableTarget(event.target)) return;
  event.preventDefault();
}

function handleDragStart(event) {
  if (isEditableTarget(event.target)) return;
  event.preventDefault();
  if (event.dataTransfer) event.dataTransfer.clearData();
}

function handleDragOverOrDrop(event) {
  if (isEditableTarget(event.target)) return;
  event.preventDefault();
}

export function installContentProtection() {
  if (installed || typeof document === 'undefined') return;
  installed = true;

  const options = { capture: true, passive: false };
  document.addEventListener('contextmenu', handleContextMenu, options);
  document.addEventListener('keydown', handleKeyDown, options);
  document.addEventListener('selectstart', preventOnProtectedContent, options);
  document.addEventListener('dblclick', preventOnProtectedContent, options);
  document.addEventListener('dragstart', handleDragStart, options);
  document.addEventListener('dragover', handleDragOverOrDrop, options);
  document.addEventListener('drop', handleDragOverOrDrop, options);
  document.addEventListener('copy', handleCopyOrCut, options);
  document.addEventListener('cut', handleCopyOrCut, options);
}
