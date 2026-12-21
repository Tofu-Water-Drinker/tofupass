(() => {
  'use strict';
  const localeConfig = window.tofupassLocale || {};
  const text = Object.assign(
    {
      passwordCopied: 'Password copied.',
      previousCopied: 'Previous password copied.',
      copyFailed: 'Copy failed. Select the password and copy it manually.',
      passwordGenerated: 'New password generated.',
      capitalPrefix: 'capital',
      angryMascotPhrase: "I'm sorry I'll try to get you a password you actually want.",
    },
    localeConfig.text || {},
  );
  const natoAlphabet = localeConfig.natoAlphabet || {
    a: 'alpha',
    b: 'bravo',
    c: 'charlie',
    d: 'delta',
    e: 'echo',
    f: 'foxtrot',
    g: 'golf',
    h: 'hotel',
    i: 'india',
    j: 'juliett',
    k: 'kilo',
    l: 'lima',
    m: 'mike',
    n: 'november',
    o: 'oscar',
    p: 'papa',
    q: 'quebec',
    r: 'romeo',
    s: 'sierra',
    t: 'tango',
    u: 'uniform',
    v: 'victor',
    w: 'whiskey',
    x: 'x-ray',
    y: 'yankee',
    z: 'zulu',
  };
  const hasKidAlphabet = document.documentElement.lang === 'en' || !!localeConfig.kidAlphabet;
  const kidAlphabet = localeConfig.kidAlphabet || {
    a: 'apple',
    b: 'bear',
    c: 'cat',
    d: 'dog',
    e: 'elephant',
    f: 'frog',
    g: 'giraffe',
    h: 'hat',
    i: 'igloo',
    j: 'juice',
    k: 'kite',
    l: 'lion',
    m: 'monkey',
    n: 'nest',
    o: 'octopus',
    p: 'penguin',
    q: 'queen',
    r: 'rabbit',
    s: 'sun',
    t: 'turtle',
    u: 'umbrella',
    v: 'van',
    w: 'whale',
    x: 'xylophone',
    y: 'yo-yo',
    z: 'zebra',
  };
  const symbolNames = localeConfig.symbolNames || {
    '!': 'Exclamation Mark',
    '@': 'At Symbol',
    '#': 'Hash',
    $: 'Dollar Sign',
    '?': 'Question Mark',
    '*': 'Asterisk',
  };
  const letterNames = localeConfig.letterNames || {};
  const numberNames = localeConfig.numberNames || {
    0: 'zero',
    1: 'one',
    2: 'two',
    3: 'three',
    4: 'four',
    5: 'five',
    6: 'six',
    7: 'seven',
    8: 'eight',
    9: 'nine',
  };
  const mascotPhrases = localeConfig.mascotPhrases || [
    "I knew you'd like that one!",
    'Fresh from the tofu vault.',
    'That one has excellent tofu energy.',
    'A tidy little secret, just for you.',
    "Now that's a handsome password.",
    'Crispy choice. I approve.',
    'Another nicely readable one.',
    'That password is looking extra firm.',
    'I squished my best for that one.',
    'Strong, cute, and ready to copy.',
    'That one should travel well.',
    'Freshly pressed and ready to hand off.',
    'A very respectable little password.',
    'That one has main-character energy.',
    'I gave that one an extra bounce.',
    'Nicely picked. Very elegant.',
    'That password has good posture.',
    'Miso-certified and clipboard-ready.',
    'A cozy password with sharp edges.',
    'That one came out delightfully crunchy.',
    'Beautiful form. Excellent randomness.',
    'That secret is dressed for success.',
    'A fine vintage from the password cellar.',
    'I would trust that one with my soy sauce.',
    'That one looks calm under pressure.',
    'Clipboard delivery complete.',
    'A tasteful blend of charm and entropy.',
    'That one is serving pure confidence.',
    'Soft face, readable password.',
    'Miso made this one with care.',
    'That one feels lucky.',
    'A lovely little stack of words.',
    'That password has excellent manners.',
    'A premium tofu selection.',
    'That one has sparkle and discipline.',
    'Honestly? One of my better squishes.',
    'A nimble secret for a nimble mind.',
    'That password is tidy in all the right ways.',
    'You have good taste in secrets.',
    'That one is snug, tidy, and stylish.',
    'A charming choice for the clipboard.',
    'That password has tidy structure.',
    'I seasoned that one just right.',
    'Another excellent harvest from the entropy garden.',
    'That one is ready for the clipboard.',
    'A very tidy little password.',
    'That secret came out extra polished.',
    'A clean copy with excellent vibes.',
    'I feel great about that one.',
  ];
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
  function build(firmness) {
    const getRandom = (list) => list[getSecureRandomInt(list.length)];
    const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
    const buildPassword = (words) => {
      const number = `${getSecureRandomInt(90) + 10}`;
      const special = getRandom(specials);
      const parts = [...words, number];
      const specialIndex = getSecureRandomInt(parts.length + 1);
      parts.splice(specialIndex, 0, special);
      return {
        password: parts.join(''),
        parts: parts.map((text) => ({
          text,
          type: text === number ? 'number' : text === special ? 'symbol' : 'word',
        })),
      };
    };
    let password = '';
    if (firmness === 'soft') {
      const adjective = cap(getRandom(adjectives));
      const noun = cap(getRandom(nouns));
      password = buildPassword([adjective, noun]);
    } else if (firmness === 'firm') {
      const adjective = cap(getRandom(adjectives));
      const firstNoun = cap(getRandom(nouns));
      const secondNoun = cap(getRandom(nouns));
      password = buildPassword([adjective, firstNoun, secondNoun]);
    } else {
      const firstAdjective = cap(getRandom(adjectives));
      const firstNoun = cap(getRandom(nouns));
      const secondAdjective = cap(getRandom(adjectives));
      const secondNoun = cap(getRandom(nouns));
      password = buildPassword([firstAdjective, firstNoun, secondAdjective, secondNoun]);
    }

    return password;
  }
  const segmenter =
    typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(document.documentElement.lang) : null;
  function characters(value) {
    return segmenter ? Array.from(segmenter.segment(value), (item) => item.segment) : Array.from(value);
  }
  function describe(char) {
    const lower = char.toLowerCase();
    const dict = hasKidAlphabet && selection('mode') === 'friendly' ? kidAlphabet : natoAlphabet;
    if (symbolNames[char]) return { char, kind: 'symbol', say: symbolNames[char] };
    if (numberNames[char]) return { char, kind: 'number', say: numberNames[char] };
    const upper = char !== lower;
    return {
      char,
      kind: upper ? 'upper' : 'lower',
      say: [upper && text.capitalPrefix, letterNames[lower] || dict[lower]].filter(Boolean).join(' '),
    };
  }
  const $ = (id) => document.getElementById(id);

  const output = $('password');
  const copyButton = $('copy');
  const guide = $('spell');
  const rtl = document.documentElement.dir === 'rtl';
  const copyLabel = copyButton.textContent.trim();
  let current,
    marked = -1,
    stopIndex = 0,
    resetTimer,
    copyAttempt = 0;
  const selection = (name) => document.querySelector('input[name="' + name + '"]:checked').value;

  // Measure complete parts without changing the selectable password text.
  // Fit a short recipe on one line when possible. Keep longer ones legible.
  function fitPassword() {
    if (!current) return;
    output.style.fontSize = '';
    const max = parseFloat(getComputedStyle(output).fontSize);
    const available = output.clientWidth - 2;
    if (available <= 0) return;
    // Measure unwrapped words, including those wider than the ticket.
    output.classList.add('measuring');
    const widths = [...output.children].map((el) => el.getBoundingClientRect().width);
    output.classList.remove('measuring');
    const total = widths.reduce((a, b) => a + b, 0);
    if (total <= 0) return;
    const panel = getComputedStyle(output.parentElement);
    const height =
      parseFloat(panel.minHeight) - parseFloat(panel.paddingBlockStart) - parseFloat(panel.paddingBlockEnd);
    const floor = Math.min(max, innerWidth <= 700 ? 24 : 32);
    let next = (max * available) / total;
    if (next < floor) {
      let left = 0,
        widest = total;
      widths.forEach((w) => {
        left += w;
        widest = Math.min(widest, Math.max(left, total - left));
      });
      // Try two lines before using the extra space reserved on small screens.
      const twoLines = (height * max) / (2 * parseFloat(getComputedStyle(output).lineHeight));
      next = Math.max(floor, Math.min(twoLines, (max * available) / widest));
    }
    // Actual wrapping depends on script and font metrics. Keep the buttons still
    // across recipes, but let exceptional strings grow instead of clipping them.
    let size = Math.min(max, Math.floor(next));
    output.style.fontSize = size + 'px';
    while (size > 20 && output.offsetHeight > height) {
      size = Math.max(20, size - 2);
      output.style.fontSize = size + 'px';
    }
  }

  // Keep trailing digits on a numbered word and the next number on the same line.
  function displayParts(parts) {
    if (!rtl) return parts;
    const index = parts.findIndex(part => part.type === 'number');
    const word = parts[index - 1];
    const suffix = word?.type === 'word' && word.text.match(/\d+$/);
    if (!suffix) return parts;
    const display = parts.slice();
    display[index - 1] = { type: 'word', text: word.text.slice(0, suffix.index) };
    display[index] = { type: 'number', text: suffix[0] + parts[index].text };
    return display;
  }

  // Some translated words contain digits. Keep each word intact for wrapping and copying.
  function markWordDigits() {
    if (!CSS.highlights) return;
    CSS.highlights.delete('word-digits');
    const digits = new Highlight();
    for (const part of output.querySelectorAll('.word')) {
      const text = part.firstChild;
      for (const match of text.data.matchAll(/\d+/g)) {
        const range = new Range();
        range.setStart(text, match.index);
        range.setEnd(text, match.index + match[0].length);
        digits.add(range);
      }
    }
    if (digits.size) CSS.highlights.set('word-digits', digits);
  }

  // Highlight the matching character without splitting words or changing copied text.
  function highlight(index) {
    if (!CSS.highlights) return;
    CSS.highlights.delete('spoken');
    if (index < 0) return;
    for (const part of output.children) {
      const text = part.firstChild;
      const units = characters(text.data);
      if (index < units.length) {
        const offset = units.slice(0, index).join('').length;
        const range = new Range();
        range.setStart(text, offset);
        range.setEnd(text, offset + units[index].length);
        CSS.highlights.set('spoken', new Highlight(range));
        break;
      }
      index -= units.length;
    }
  }
  function mark(index) {
    highlight(index);
    marked = index;
    if (index >= 0) stopIndex = index;
    [...guide.children].forEach((button, i) => {
      button.setAttribute('aria-pressed', i === index);
      button.tabIndex = i === stopIndex ? 0 : -1;
    });
  }
  let resizeGuide;
  function spell() {
    const oldHeight = guide.getBoundingClientRect().height;
    resizeGuide?.cancel();
    guide.style.setProperty('--start', oldHeight ? '0ms' : '200ms');
    const units = characters(current.password);
    $('modes').hidden = !hasKidAlphabet || !units.some((char) => {
      const key = char.toLowerCase();
      return natoAlphabet[key] !== kidAlphabet[key];
    });
    const letters = units.map(describe);
    guide.replaceChildren(
      ...letters.map(({ char, kind, say }, i) => {
        const button = document.createElement('button');
        const letter = document.createElement('b');
        const pronunciation = document.createElement('span');
        letter.className = kind;
        if (char === '*') letter.classList.add('asterisk');
        letter.textContent = char;
        pronunciation.dir = 'auto';
        pronunciation.textContent = say;
        pronunciation.hidden = !pronunciation.textContent;
        button.style.setProperty('--i', i);
        button.append(letter, ' ', pronunciation);
        button.setAttribute('aria-label', (say ? char + ' ' + say : char) + ', ' + (i + 1) + ' / ' + letters.length);
        button.onclick = () => mark(marked === i ? -1 : i);
        button.onkeydown = (event) => {
          const last = letters.length - 1;
          const next = Math.min(last, i + 1);
          const previous = Math.max(0, i - 1);
          const byKey = {
            ArrowRight: rtl ? previous : next,
            ArrowLeft: rtl ? next : previous,
            Home: 0,
            End: last,
          };
          if (!Object.hasOwn(byKey, event.key)) return;
          event.preventDefault();
          mark(byKey[event.key]);
          guide.children[marked].focus();
        };
        return button;
      }),
    );
    mark(marked);
    const newHeight = guide.getBoundingClientRect().height;
    if (oldHeight && oldHeight !== newHeight && !reduced.matches) {
      resizeGuide = guide.animate(
        {
          height: [oldHeight + 'px', newHeight + 'px'],
          overflow: ['clip', 'clip'],
        },
        { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' },
      );
    }
  }
  function buttonText(text, copied = false) {
    copyButton.querySelector('span').textContent = text;
    $('create').classList.toggle('celebrate', copied);
  }
  // Replay short feedback even on consecutive presses, without queuing animations.
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  reduced.addEventListener('change', () => {
    if (!reduced.matches) return;
    resizeGuide?.cancel();
    for (const effect of document.getAnimations()) {
      if (effect.id === 'feedback') effect.cancel();
    }
  });
  function replay(selector, frames, duration, stagger = 0) {
    if (reduced.matches) return;
    document.querySelectorAll(selector).forEach((element, i) => {
      element
        .getAnimations()
        .find((animation) => animation.id === 'feedback')
        ?.cancel();
      element.animate(frames, {
        id: 'feedback',
        duration,
        delay: i * stagger,
        easing: 'cubic-bezier(.22,.75,.25,1)',
      });
    });
  }
  let clicks = [];
  let reactionTimer;
  const note = document.querySelector('.privacy-note');
  const privacy = note.lastChild.textContent;
  function resetReaction() {
    clearTimeout(reactionTimer);
    note.lastChild.textContent = privacy;
    $('create').classList.remove('alert-miso');
  }
  function reaction(message, angry = false) {
    clearTimeout(reactionTimer);
    note.lastChild.textContent = message;
    $('create').classList.toggle('alert-miso', angry);
    reactionTimer = setTimeout(resetReaction, 2600);
  }
  function generate(event) {
    clearTimeout(resetTimer);
    copyAttempt++;
    buttonText(copyLabel);
    $('status').textContent = $('feedback').textContent = '';
    try {
      current = build(selection('level'));
      output.replaceChildren(
        ...displayParts(current.parts).map(({ text, type }, i) => {
          const part = document.createElement('span');
          part.style.setProperty('--i', i);
          part.className = type;
          if (text === '*') part.classList.add('asterisk');
          part.textContent = text;
          return part;
        }),
      );
      fitPassword();
      markWordDigits();
      marked = -1;
      stopIndex = 0;
      spell();
      for (const id of ['copy', 'another', 'levels', 'modes']) $(id).disabled = false;
    } catch {
      current = null;
      highlight(-1);
      output.replaceChildren();
      guide.replaceChildren();
      copyButton.disabled = $('modes').disabled = $('levels').disabled = true;
      $('feedback').textContent = $('feedback').dataset.error;
      return;
    }
    if (!event) return;
    $('status').textContent = text.passwordGenerated;
    if (event.currentTarget === $('another')) {
      const now = performance.now();
      clicks = clicks.filter((time) => now - time < 2800);
      clicks.push(now);
      if (clicks.length === 20) reaction(text.angryMascotPhrase, true);
      replay('#another svg', { transform: ['rotate(0)', 'rotate(180deg)'] }, 440);
    }
    replay('.miso', { transform: ['none', 'rotate(3deg) translateY(-2%)', 'rotate(-1deg)', 'none'] }, 500);
    replay(
      '.glints path',
      { transform: ['scale(.3)', 'scale(.95)', 'scale(.5)'], opacity: [0, 1, 0] },
      540,
      55,
    );
  }
  copyButton.onclick = async () => {
    const attempt = ++copyAttempt;
    const source = current;
    resetReaction();
    clearTimeout(resetTimer);
    $('status').textContent = $('feedback').textContent = '';
    for (const effect of $('create').querySelector('.mascot').getAnimations({ subtree: true })) {
      if (effect.id === 'feedback') effect.cancel();
    }
    const repeat = $('create').classList.contains('celebrate');
    buttonText('…');
    // Commit the reset before another clipboard promise can settle in this frame.
    if (repeat && !reduced.matches) void copyButton.offsetWidth;
    let copied = false;
    try {
      copied = await copyToClipboard(source.password, () => attempt === copyAttempt);
    } catch {}
    if (attempt !== copyAttempt) {
      // The browser can finish an already requested write after regeneration.
      if (copied && current && source.password !== current.password) {
        if ($('create').classList.contains('celebrate')) {
          clearTimeout(resetTimer);
          buttonText(copyLabel);
        }
        reaction(text.previousCopied);
        $('status').textContent = text.previousCopied;
      }
      return;
    }
    if (document.activeElement === document.body) copyButton.focus({ preventScroll: true });
    if (copied) {
      resetReaction();
      buttonText(copyButton.dataset.copied, true);
      if (mascotPhrases.length && getSecureRandomInt(10) === 0)
        reaction(mascotPhrases[getSecureRandomInt(mascotPhrases.length)]);
      $('status').textContent = text.passwordCopied;
      resetTimer = setTimeout(() => buttonText(copyLabel), 2400);
    } else {
      buttonText(copyLabel);
      const range = document.createRange();
      range.selectNodeContents(output);
      const selected = window.getSelection();
      selected.removeAllRanges();
      selected.addRange(range);
      $('feedback').textContent = text.copyFailed;
    }
  };
  $('levels').onchange = $('another').onclick = generate;
  $('modes').onchange = spell;
  generate();
  document.fonts.ready.then(fitPassword);
  new ResizeObserver(fitPassword).observe(output.parentElement);
})();
