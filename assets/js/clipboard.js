function copyToClipboard(text, isCurrent = () => true) {
  function fallback() {
    if (!isCurrent()) return false;
    const ta = document.createElement('textarea');
    const previous = document.activeElement;
    ta.readOnly = true;
    ta.style.fontSize = '16px';
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.focus({ preventScroll: true });
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (e) {
      ok = false;
    }
    document.body.removeChild(ta);
    if (previous) previous.focus({ preventScroll: true });
    return ok;
  }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(text).then(
      function () {
        return true;
      },
      function () {
        return fallback();
      },
    );
  }
  return Promise.resolve(fallback());
}
