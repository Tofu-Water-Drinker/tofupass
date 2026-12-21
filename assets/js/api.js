const copyTimers = new WeakMap();

async function copyCode(button, text) {
  const copied = await copyToClipboard(text);
  clearTimeout(copyTimers.get(button));
  button.textContent = copied ? button.dataset.copied : button.dataset.failed;
  copyTimers.set(
    button,
    setTimeout(() => {
      button.textContent = button.dataset.copy;
    }, 2000),
  );
}
