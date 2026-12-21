(function () {
  const locale = window.tofupassPassphraseLocale || {};
  const text = Object.assign(
    {
      words: 'words',
      clickToCopy: 'Click passphrase to copy',
      copied: 'Copied to clipboard',
      passphraseGenerated: 'New passphrase generated.',
      passphraseCopied: 'Passphrase copied.',
      previousCopied: 'Previous passphrase copied.',
      copyFailed: 'Copy failed. Select the passphrase and copy it manually.',
      unavailable: 'Word list unavailable',
    },
    locale.text || {},
  );
  const state = {
    count: 4,
    separator: '-',
    casing: 'lower',
  };
  let currentPassphrase = '';
  let wordPool = [];
  let copyAttempt = 0;
  let resetTimer;
  let statusTimer;

  function announceStatus(message) {
    const status = document.getElementById('passphraseStatus');
    if (!status) return;
    status.textContent = '';
    clearTimeout(statusTimer);
    statusTimer = window.setTimeout(() => {
      status.textContent = message;
    }, 20);
  }

  function getSecureRandomInt(max) {
    if (!Number.isInteger(max) || max <= 0) {
      throw new Error('max must be a positive integer');
    }

    const buffer = new Uint32Array(1);
    const limit = Math.floor(0x100000000 / max) * max;

    do {
      window.crypto.getRandomValues(buffer);
    } while (buffer[0] >= limit);

    return buffer[0] % max;
  }

  function titleCase(word) {
    return word.charAt(0).toUpperCase() + word.slice(1);
  }

  function getWordPool() {
    const adjectiveList = Array.isArray(window.adjectives)
      ? window.adjectives
      : typeof adjectives !== 'undefined'
        ? adjectives
        : [];
    const nounList = Array.isArray(window.nouns) ? window.nouns : typeof nouns !== 'undefined' ? nouns : [];
    return [...new Set([...adjectiveList, ...nounList].filter(Boolean))];
  }

  function formatWord(word) {
    return state.casing === 'title' ? titleCase(word) : word.toLowerCase();
  }

  function setPressed(groupSelector, selector, value) {
    document.querySelectorAll(groupSelector).forEach((button) => {
      button.setAttribute('aria-pressed', String(button.getAttribute(selector) === value));
    });
  }

  function syncControls() {
    setPressed('[data-count]', 'data-count', String(state.count));
    setPressed('[data-separator]', 'data-separator', state.separator);
    setPressed('[data-case]', 'data-case', state.casing);

    const badge = document.getElementById('passphraseCountBadge');
    if (badge) badge.textContent = `${state.count} ${text.words}`;
  }

  function renderPassphrase(passphrase) {
    const display = document.getElementById('passphraseDisplay');
    const panel = document.getElementById('passphrasePanel');
    const hint = document.getElementById('passphraseHint');
    if (!display || !panel || !hint) return;

    clearTimeout(resetTimer);
    copyAttempt++;
    display.classList.remove('passphrase-refresh');
    void display.offsetWidth;
    display.textContent = passphrase;
    display.classList.add('passphrase-refresh');
    panel.classList.remove('copied');
    hint.textContent = text.clickToCopy;
  }

  function generatePassphrase(shouldAnnounce = true) {
    if (!wordPool.length) {
      renderPassphrase(text.unavailable);
      document.querySelectorAll('.passphrase-tool button').forEach((button) => (button.disabled = true));
      document.getElementById('passphraseHint').textContent = '';
      return;
    }

    const words = [];
    for (let i = 0; i < state.count; i += 1) {
      words.push(formatWord(wordPool[getSecureRandomInt(wordPool.length)]));
    }

    currentPassphrase = words.join(state.separator);
    renderPassphrase(currentPassphrase);
    if (shouldAnnounce) announceStatus(text.passphraseGenerated);
  }

  async function copyPassphrase() {
    if (!currentPassphrase) return;
    const attempt = ++copyAttempt;
    const panel = document.getElementById('passphrasePanel');
    const hint = document.getElementById('passphraseHint');
    const source = currentPassphrase;
    const copied = await copyToClipboard(source, () => attempt === copyAttempt);
    const previous = source !== currentPassphrase;
    if (attempt !== copyAttempt && (!copied || !previous)) return;
    clearTimeout(resetTimer);
    panel.classList.toggle('copied', copied && !previous);
    hint.textContent = previous ? text.previousCopied : copied ? text.copied : text.copyFailed;
    announceStatus(previous ? text.previousCopied : copied ? text.passphraseCopied : text.copyFailed);
    if (!copied) {
      const range = document.createRange();
      range.selectNodeContents(document.getElementById('passphraseDisplay'));
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      return;
    }
    resetTimer = setTimeout(() => {
      panel.classList.remove('copied');
      hint.textContent = text.clickToCopy;
    }, 1800);
  }

  window.addEventListener('DOMContentLoaded', () => {
    wordPool = getWordPool();
    syncControls();
    generatePassphrase(false);

    const generateButton = document.getElementById('passphraseGenerate');
    const copyButton = document.getElementById('passphraseCopy');
    const panel = document.getElementById('passphrasePanel');

    if (generateButton) generateButton.addEventListener('click', generatePassphrase);
    if (copyButton) copyButton.addEventListener('click', copyPassphrase);
    if (panel) panel.addEventListener('click', copyPassphrase);

    document.querySelectorAll('[data-count]').forEach((button) => {
      button.addEventListener('click', () => {
        state.count = Number(button.getAttribute('data-count'));
        syncControls();
        generatePassphrase();
      });
    });

    document.querySelectorAll('[data-separator]').forEach((button) => {
      button.addEventListener('click', () => {
        state.separator = button.getAttribute('data-separator');
        syncControls();
        generatePassphrase();
      });
    });

    document.querySelectorAll('[data-case]').forEach((button) => {
      button.addEventListener('click', () => {
        state.casing = button.getAttribute('data-case');
        syncControls();
        generatePassphrase();
      });
    });
  });
})();
