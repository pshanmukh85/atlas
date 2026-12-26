(() => {
  const statusEl = document.getElementById('status-text');
  if (statusEl) statusEl.textContent = 'Windows Desktop';

  const pickBtn = document.getElementById('pick-files-btn');
  if (pickBtn) {
    for (const node of pickBtn.childNodes) {
      if (node.nodeType === Node.TEXT_NODE && node.textContent.trim()) {
        node.textContent = ' Choose or Drop Files from PC';
      }
    }
  }

  const fileInput = document.getElementById('file-input');

  function stageFiles(files) {
    if (!fileInput || !files || !files.length) return;
    const dt = new DataTransfer();
    for (const f of files) dt.items.add(f);
    fileInput.files = dt.files;
    fileInput.dispatchEvent(new Event('change', { bubbles: true }));
  }

  // Global Window Drag-and-Drop
  let dragDepth = 0;
  window.addEventListener('dragenter', (e) => {
    e.preventDefault();
    dragDepth++;
    document.body.classList.add('win-drag-active');
  });
  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('dragleave', () => {
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) document.body.classList.remove('win-drag-active');
  });
  window.addEventListener('drop', (e) => {
    e.preventDefault();
    dragDepth = 0;
    document.body.classList.remove('win-drag-active');
    if (e.target && e.target.closest && e.target.closest('#drop-monolith')) return;
    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
      stageFiles(e.dataTransfer.files);
    }
  });

  // Ctrl+V Clipboard Paste (screenshots, copied images, or files)
  window.addEventListener('paste', (e) => {
    const activeTag = (document.activeElement && document.activeElement.tagName) || '';
    if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;
    const items = e.clipboardData && e.clipboardData.items;
    if (!items) return;
    const pasted = [];
    for (const item of items) {
      if (item.kind === 'file') {
        const file = item.getAsFile();
        if (file) pasted.push(file);
      }
    }
    if (pasted.length) {
      e.preventDefault();
      stageFiles(pasted);
    }
  });

  // Desktop Keyboard Shortcuts
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && typeof window.atlasHandleBack === 'function') {
      window.atlasHandleBack();
      return;
    }
    if (!e.ctrlKey || e.altKey) return;
    const key = e.key.toLowerCase();
    if (key === 'o') {
      e.preventDefault();
      if (fileInput) fileInput.click();
    } else if (key === 't') {
      e.preventDefault();
      const themeBtn = document.getElementById('theme-btn');
      if (themeBtn) themeBtn.click();
    } else if (key >= '1' && key <= '6') {
      e.preventDefault();
      const idx = Number(key) - 1;
      const btn = document.querySelector(`.dock-btn[data-idx="${idx}"]`);
      if (btn) btn.click();
    }
  });

  // Relabel Save/Share buttons for Windows Explorer
  function relabelButtons() {
    document.querySelectorAll('.r-save').forEach((b) => {
      if (b.textContent !== 'Save As...') b.textContent = 'Save As...';
    });
    document.querySelectorAll('.r-share, .h-share').forEach((b) => {
      if (b.textContent !== 'Open Folder') b.textContent = 'Open Folder';
    });
  }

  const observer = new MutationObserver(relabelButtons);
  observer.observe(document.body, { childList: true, subtree: true });
  relabelButtons();
})();
