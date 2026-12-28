// Progressive enhancement of a printable, offline series of slides.
(() => {
  let slides = [...document.querySelectorAll('[data-slide]')];
  const notes = [...document.querySelectorAll('.chooser-note')];
  let covers = slides.filter(s => s.dataset.example === 'cover');
  const browse = document.querySelector('#browse');
  const stage = document.querySelector('#stage');
  const compare = document.querySelector('#compare');
  const overview = document.querySelector('#overview');
  const grid = document.querySelector('#choices');
  const details = document.querySelector('#details');
  const fontToggle = document.querySelector('#fonts');
  const fontTools = document.querySelector('#font-tools');
  const headingFont = document.querySelector('#heading-font');
  const bodyFont = document.querySelector('#body-font');
  const resetFonts = document.querySelector('#reset-fonts');
  const copy = document.querySelector('#copy-prompt');
  const copyLabel = copy.querySelector('span');
  const promptDialog = document.querySelector('#prompt');
  const previous = document.querySelector('#previous');
  const next = document.querySelector('#next');
  const meter = document.querySelector('#meter');
  const status = document.querySelector('#status');
  const heading = document.querySelector('#heading');
  const print = matchMedia('print');
  const names = notes.map(note => note.querySelector('h2').textContent);
  const bookmark = document.querySelector('#bookmark');
  let markedExample;
  let current = 0;
  let activeStyle = -1;

  function fit() {
    if (print.matches) return;
    const slide = slides[current];
    const scale = Math.min(stage.clientWidth / slide.offsetWidth, stage.clientHeight / slide.offsetHeight);
    if (scale > 0) {
      stage.style.setProperty('--fit', scale);
      document.body.style.setProperty('--frame-width', scale * slide.offsetWidth + 'px');
    }
  }

  function show(index) {
    if (index < 0 || index >= slides.length) return;
    slides[current].classList.remove('current');
    current = index;
    const slide = slides[current];
    const group = covers.findIndex(cover => cover.dataset.preset === slide.dataset.preset);
    const first = slides.indexOf(covers[group]);
    const end = covers[group + 1] ? slides.indexOf(covers[group + 1]) : slides.length;
    slide.classList.add('current');
    previous.disabled = current === 0;
    next.disabled = current === slides.length - 1;
    heading.textContent = names[group];
    browse.setAttribute('aria-label', names[group] + ', browse all styles');
    const name = pageName(slide);
    status.textContent = name[0].toUpperCase() + name.slice(1) + ' · ' + (current - first + 1) + ' of ' + (end - first);
    if (group !== activeStyle) {
      activeStyle = group;
      updateFontLabels();
      updateStrip(first, end);
    }
    [...meter.children].forEach((button, index) => {
      if (index === current - first) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
    updateBookmark();
    fit();
  }

  // Example names stay stable when adding a slide shifts the page numbers.
  function markedPage() {
    return slides.find(page => page.dataset.preset === 'field-notes' && page.dataset.example === markedExample);
  }

  function updateBookmark() {
    const page = slides[current];
    const leavingGuide = page.dataset.preset !== 'field-notes';
    if (leavingGuide && bookmark === document.activeElement) browse.focus();
    bookmark.hidden = leavingGuide;
    if (leavingGuide) return;
    const saved = markedPage();
    const number = slides.indexOf(saved) - slides.indexOf(covers[activeStyle]) + 1;
    const label = saved === page ? 'Remove bookmark' : saved ? 'Return to page ' + number :
      role(page) === 'cover' ? 'Open guide' : 'Bookmark page';
    bookmark.querySelector('span').textContent = label;
    const book = page.querySelector('.guide-book');
    if (book) book.title = label;
    bookmark.toggleAttribute('data-saved', !!saved);
    for (const slide of slides) {
      if (slide.dataset.preset === 'field-notes') slide.toggleAttribute('data-marked', slide === saved);
    }
    for (const button of meter.children) {
      const preview = button.querySelector('[data-example]');
      const marked = !!saved && preview.dataset.example === markedExample;
      preview.toggleAttribute('data-marked', marked);
      button.setAttribute('aria-label', button.title + (marked ? ', bookmarked' : ''));
    }
  }

  // The illustrated cover is a pointer shortcut to the same keyboard-accessible action.
  stage.addEventListener('click', event => {
    if (event.target.closest('.current .guide-book')) bookmark.click();
  });
  bookmark.onclick = () => {
    const saved = markedPage();
    if (saved && saved !== slides[current]) return show(slides.indexOf(saved));
    if (role(slides[current]) === 'cover') return show(current + 1);
    markedExample = saved ? undefined : slides[current].dataset.example;
    updateBookmark();
  };

  // Keep the buttons mounted within a style so keyboard focus follows repeated selections.
  function updateStrip(first, end) {
    stripResize.disconnect();
    meter.replaceChildren();
    for (let i = first; i < end; i++) {
      const label = 'Slide ' + (i - first + 1) + ', ' + pageName(slides[i]);
      const button = thumbnail(slides[i], stripResize);
      button.setAttribute('aria-label', label);
      button.title = label;
      button.onclick = () => show(i);
      meter.append(button);
    }
  }

  function pageName(slide) {
    if (slide.dataset.preset === 'field-notes' && ['evidence', 'lake'].includes(slide.dataset.example)) {
      return slide.querySelector('h1').textContent;
    }
    return slide.dataset.example.replaceAll('-', ' ');
  }

  function role(slide) {
    // Equivalent pages share a slot when a preset gives a layout a more specific name.
    if (slide.dataset.example === 'decision-map') return 'decision';
    return slide.dataset.example === 'cost-comparison' ? 'pricing' : slide.dataset.example;
  }

  function equivalent(cover, type) {
    return slides.find(slide => slide.dataset.preset === cover.dataset.preset && role(slide) === type) || cover;
  }

  function scalePreviews(entries) {
    for (const { target, contentRect } of entries) {
      const sample = target.firstElementChild;
      if (sample.offsetWidth) sample.style.transform = 'scale(' + contentRect.width / sample.offsetWidth + ')';
    }
  }
  const stripResize = new ResizeObserver(scalePreviews);
  const gridResize = new ResizeObserver(scalePreviews);

  function thumbnail(source, observer) {
    const tile = document.createElement('button');
    tile.type = 'button';
    const holder = document.createElement('span');
    holder.className = 'thumbnail';
    holder.setAttribute('aria-hidden', 'true');
    const sample = source.cloneNode(true);
    sample.removeAttribute('data-slide');
    sample.classList.remove('current');
    sample.setAttribute('inert', '');
    holder.append(sample);
    observer.observe(holder);
    tile.append(holder);
    return tile;
  }

  function populate() {
    const scroll = grid.scrollTop;
    gridResize.disconnect();
    grid.replaceChildren();
    const type = compare.querySelector(':checked').value;
    for (const [index, cover] of covers.entries()) {
      const source = equivalent(cover, type);
      const tile = thumbnail(source, gridResize);
      tile.append(names[index]);
      tile.setAttribute('aria-label', names[index]);
      if (index === activeStyle) tile.setAttribute('aria-current', 'true');
      tile.onclick = () => {
        overview.close();
        show(slides.indexOf(source));
      };
      grid.append(tile);
    }
    grid.scrollTop = scroll;
  }

  browse.onclick = () => {
    const type = role(slides[current]);
    const compareExtra = compare.querySelector('#compare-extra');
    compareExtra.hidden = !extra.value;
    compareExtra.querySelector('input').value = extra.value;
    compareExtra.querySelector('span').textContent = option(extra);
    const choices = [...compare.querySelectorAll('input')];
    (choices.find(option => option.value === type) || choices[0]).checked = true;
    populate();
    overview.showModal();
    grid.children[activeStyle].focus();
  };
  compare.onchange = populate;
  overview.onclose = () => {
    gridResize.disconnect();
    grid.replaceChildren();
  };
  document.querySelector('#about').onclick = () => {
    const note = notes[activeStyle].cloneNode(true);
    note.removeAttribute('hidden');
    if (!resetFonts.disabled) {
      note.querySelector('.type-note').textContent = description();
    }
    details.querySelector('.copy').replaceChildren(...note.children);
    details.showModal();
  };
  // The empty option follows each preset. An explicit choice travels across styles.
  function family(select, role) {
    return select.value || notes[activeStyle].dataset[role];
  }

  function updateFontLabels() {
    for (const [select, role] of [[headingFont, 'heading'], [bodyFont, 'body']]) {
      const name = family(select, role);
      select.options[0].textContent = 'Style default (' + notes[activeStyle].dataset[role] + ')';
      const sample = select.nextElementSibling;
      sample.textContent = name;
      sample.style.fontFamily = JSON.stringify(name);
    }
    updateChoices();
  }

  function fontDescription() {
    const title = family(headingFont, 'heading');
    const text = family(bodyFont, 'body');
    return 'Use ' + title + ' for headings and ' + text + ' for body text.' +
      ([title, text].includes('Geist Mono') ? ' Geist Mono is available in Medium only.' : '');
  }

  function changeFonts() {
    for (const [select, role] of [[headingFont, 'heading'], [bodyFont, 'body']]) {
      const name = select.value;
      root.style.setProperty('--chosen-' + role, name ? JSON.stringify(name) : '');
      root.toggleAttribute('data-' + role + '-mono', name.endsWith(' Mono'));
    }
    const title = headingFont.value;
    root.style.setProperty('--chosen-weight', title ? (title === 'Geist Mono' ? '500' : '600') : '');
    root.toggleAttribute('data-custom-heading', !!title);
    updateFontLabels();
  }

  const panels = document.querySelector('#panels');
  const palette = document.querySelector('#palette');
  const brand = document.querySelector('#brand');
  const visuals = document.querySelector('#visuals');
  const density = document.querySelector('#density');
  const format = document.querySelector('#format');
  const extra = document.querySelector('#extra');
  const root = document.documentElement;
  const paper = document.querySelector('#paper');
  const sizes = {
    '': [1280, 720], standard: [1280, 960], portrait: [720, 1280], document: [794, 1123],
  };
  const original = slides.map(page => page.cloneNode(true));
  const option = field => field.selectedOptions[0].textContent;

  function updateChoices() {
    for (const field of [palette, visuals, density, format, extra]) {
      field.nextElementSibling.textContent = option(field);
    }
    brand.value = palette.value === 'custom' ? brand.value :
      palette.value || covers[activeStyle].style.getPropertyValue('--accent').trim();
    document.querySelector('#hex').textContent = brand.value.toUpperCase();
    resetFonts.disabled = ![...fontTools.querySelectorAll('select')].some(field => field.value);
    fontToggle.title = description();
    copyLabel.textContent = 'Copy prompt';
  }

  function description() {
    const parts = [fontDescription()];
    if (slides[current].dataset.preset === 'field-notes') {
      parts.push('Use a field guide with numbered pages. Keep related examples together on facing pages or stack them on narrow pages. In interactive formats, let readers bookmark a page and return to it with a labeled control. Keep print self-contained.');
      if (visuals.value !== 'type') parts.push('Use a ribbon to mark the saved page and its thumbnail.');
    }
    if (palette.value) parts.push('Build a readable ' + option(palette).toLowerCase() + ' palette from ' + brand.value.toUpperCase() +
      '. Adjust shades for text contrast and keep the original light or dark background.');
    if (visuals.value) parts.push({
      photo: 'Use photography for the main visuals.',
      type: 'Use typography only, without artwork or icons.',
      illustration: 'Use illustrations for the main visuals.',
      diagram: 'Use diagrams for the main visuals.',
    }[visuals.value]);
    if (density.value) parts.push(density.value === 'live' ?
      'Keep each slide sparse with large type for live presentation.' :
      'Include context and qualifications for reading without a presenter.');
    if (format.value) parts.push('Reflow the content for ' + option(format) + ' pages.');
    if (extra.value) parts.push('Use the ' + option(extra) + ' layout for a slide based on the supplied material.');
    return parts.join(' ');
  }

  function changePalette() {
    root.toggleAttribute('data-palette', !!palette.value);
    if (palette.value) {
      root.style.setProperty('--brand', brand.value);
      // The named accents are pre-checked. Bound custom colors against the lightest tint.
      root.style.setProperty('--brand-ink', palette.value === 'custom' ?
        'color-mix(in srgb, var(--brand) 40%, black)' : brand.value);
    } else {
      root.style.removeProperty('--brand');
      root.style.removeProperty('--brand-ink');
    }
    updateChoices();
  }

  function template(id) {
    return document.getElementById('sample-' + id).content.cloneNode(true);
  }

  function adapt(page, source, group, example) {
    const preset = page.dataset.preset;
    const variant = preset + '-' + example;
    const layout = template(document.getElementById('sample-' + variant) ? variant : example);
    const sample = layout.querySelector('.sample');
    sample.querySelector('.sample-series span').textContent = names[group];
    const main = sample.querySelector('h1');
    if (example === 'cover') {
      main.textContent = [...source.querySelector('h1').childNodes].map(node => node.textContent).join(' ');
      sample.querySelector('.sample-note').textContent = source.querySelector('.deck-lead').textContent;
    }
    const readingNote = sample.querySelector('template');
    if (readingNote && density.value === 'read') readingNote.replaceWith(readingNote.content);
    if (['cover', 'evidence', 'lake', 'testimonial'].includes(example)) {
      const style = visuals.value || (['studio', 'keynote', 'showcase'].includes(preset) ? 'photo' : 'illustration');
      if (style !== 'type') {
        const art = document.createElement('div');
        art.className = 'sample-art';
        art.dataset.art = style;
        art.setAttribute('aria-hidden', 'true');
        if (preset === 'field-notes' && ['illustration', 'photo'].includes(style)) {
          const route = original.find(page => page.dataset.preset === preset && role(page) === 'evidence');
          const view = source.querySelector('.guide-view') || route.querySelector('.guide-view');
          art.append(view.cloneNode(true));
          if (style === 'photo') {
            // The bundled studio photographs would misrepresent these routes.
            const label = document.createElement('span');
            label.textContent = 'Photo placeholder';
            art.removeAttribute('aria-hidden');
            art.append(label);
          }
        } else if (style !== 'photo') art.append(template(style));
        sample.append(art);
      }
    }
    page.dataset.adapted = example;
    page.replaceChildren(layout);
    if (preset === 'field-notes' && example !== 'cover') {
      const folio = document.createElement('p');
      folio.className = 'folio';
      page.append(folio);
    }
  }

  // Rebuild from the authored slides so changing a canvas or removing a layout is reversible.
  function compose(jumpToExtra) {
    const prior = slides[current];
    const preset = prior.dataset.preset;
    const wanted = jumpToExtra && extra.value ? extra.value : role(prior);
    const [width, height] = sizes[format.value];
    root.style.setProperty('--page-width', width + 'px');
    root.style.setProperty('--page-height', height + 'px');
    root.style.setProperty('--ratio', width + ' / ' + height);
    paper.textContent = '@page { size: ' + (format.value === 'document' ? 'A4' : width + 'px ' + height + 'px') + '; margin: 0 }';
    root.dataset.format = format.value;
    root.dataset.density = density.value;
    root.dataset.visuals = visuals.value;
    const reflow = format.value || density.value || visuals.value;
    const pages = [];
    for (const [group, cover] of covers.entries()) {
      const originals = original.filter(page => page.dataset.preset === cover.dataset.preset);
      const insert = extra.value && !originals.some(page => role(page) === extra.value);
      const stylePages = [];
      for (const source of originals) {
        const page = source.cloneNode(!reflow);
        if (reflow) adapt(page, source, group, role(page));
        stylePages.push(page);
        if (insert && role(page) === 'evidence') {
          const addition = source.cloneNode(false);
          addition.dataset.example = extra.value;
          addition.setAttribute('aria-label', names[group] + ' sample, ' + option(extra) + ' page');
          adapt(addition, source, group, extra.value);
          stylePages.push(addition);
        }
      }
      for (const [index, page] of stylePages.entries()) {
        const folio = page.querySelector('.folio');
        if (folio) folio.textContent = String(index + 1).padStart(2, '0');
      }
      pages.push(notes[group], ...stylePages);
    }
    stage.replaceChildren(...pages);
    slides = [...stage.querySelectorAll('[data-slide]')];
    covers = slides.filter(page => role(page) === 'cover');
    if (!markedPage()) markedExample = undefined;
    current = 0;
    activeStyle = -1;
    const cover = covers.find(page => page.dataset.preset === preset);
    show(slides.indexOf(equivalent(cover, wanted)));
  }

  function setPanel() {
    const active = panels.querySelector(':checked').value;
    for (const field of fontTools.querySelectorAll('[data-panel]')) field.hidden = field.dataset.panel !== active;
  }
  panels.onchange = setPanel;
  setPanel();
  palette.onchange = () => {
    if (palette.value && palette.value !== 'custom') brand.value = palette.value;
    changePalette();
  };
  brand.oninput = () => {
    palette.value = 'custom';
    changePalette();
  };
  for (const field of [visuals, density, format, extra]) {
    field.onchange = () => compose(field === extra);
  }


  fontToggle.onclick = () => {
    fontTools.hidden = !fontTools.hidden;
    fontToggle.setAttribute('aria-expanded', String(!fontTools.hidden));
  };
  headingFont.onchange = bodyFont.onchange = changeFonts;
  resetFonts.onclick = () => {
    const reflow = visuals.value || density.value || format.value || extra.value;
    for (const field of fontTools.querySelectorAll('select')) field.value = '';
    if (reflow) compose(false);
    changeFonts();
    changePalette();
    fontTools.querySelector('[data-panel]:not([hidden]) select').focus();
  };
  copy.onclick = async () => {
    const prompt = 'Use prep-that-deck with the ' + names[activeStyle] + ' preset (' +
      slides[current].dataset.preset + '). ' + description() +
      ' Check line breaks, labels and spacing in the final output.';
    try {
      await navigator.clipboard.writeText(prompt);
      copyLabel.textContent = 'Copied';
    } catch {
      const field = promptDialog.querySelector('textarea');
      field.value = prompt;
      promptDialog.showModal();
      field.select();
    }
  };
  previous.onclick = () => show(current - 1);
  next.onclick = () => show(current + 1);
  document.addEventListener('keydown', event => {
    if (overview.open || details.open || promptDialog.open || event.altKey || event.metaKey || event.ctrlKey) return;
    if (event.key === 'Escape' && !fontTools.hidden) {
      fontToggle.click();
      fontToggle.focus();
      return;
    }
    if (event.target.matches('select, input')) return;
    const destination = { ArrowRight: current + 1, ArrowLeft: current - 1, Home: 0, End: slides.length - 1 }[event.key];
    if (typeof destination === 'number') {
      event.preventDefault();
      const fromStrip = meter.contains(event.target);
      show(destination);
      if (fromStrip) meter.querySelector('[aria-current]').focus();
    }
  });
  new ResizeObserver(fit).observe(stage);
  print.addEventListener('change', () => { if (!print.matches) fit(); });
  document.fonts.ready.then(fit);
  document.documentElement.classList.add('viewer');
  show(0);
})();
