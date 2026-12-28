#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { extraLayouts, layoutTemplates } from './layouts.mjs';
import { fieldCover, fieldPages } from './field-notes.mjs';
import { cover } from './cover.mjs';

const assetsDirectory = new URL('../assets/', import.meta.url);
const fontsDirectory = new URL('fonts/', assetsDirectory);
const FONT_WEIGHTS = [400, 600];
const FONT_MIME_TYPES = { truetype: 'font/ttf', opentype: 'font/otf', woff: 'font/woff', woff2: 'font/woff2' };

const argumentsList = process.argv.slice(2);
let outputPath;
let requestedIds;
for (let index = 0; index < argumentsList.length; index += 2) {
  const flag = argumentsList[index];
  const value = argumentsList[index + 1];
  if (!value || !['--output', '--presets'].includes(flag)) {
    throw new Error('Usage: node preview-presets.mjs --output preview.html [--presets id,id]');
  }
  if (flag === '--output') outputPath = value;
  else requestedIds = value.split(',');
}
if (!outputPath) throw new Error('A preview output path is required: --output preview.html');
const catalog = JSON.parse(await readFile(new URL('presets.json', assetsDirectory), 'utf8'));
const selected = requestedIds
  ? requestedIds.map(id => {
    const preset = catalog.presets.find(item => item.id === id);
    if (!preset) throw new Error('Unknown presentation preset. Choose an ID from presets.json.');
    return preset;
  })
  : catalog.presets;

if (new Set(selected).size !== selected.length) throw new Error('Choose each presentation preset once.');

const escapeHtml = value => String(value).replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[character]));
const fontStack = names => names.map(name => ['serif', 'sans-serif', 'monospace'].includes(name) ? name : JSON.stringify(name)).join(', ');

// Fonts are embedded so the preview shows the intended faces offline. A missing face is an error, not a fallback.
async function embeddedFontFaces() {
  const manifestUrl = new URL('manifest.json', fontsDirectory);
  let manifest;
  try {
    manifest = JSON.parse(await readFile(manifestUrl, 'utf8'));
  } catch {
    throw new Error('Cannot read the preview font manifest.');
  }
  if (manifest.version !== 1 || !Array.isArray(manifest.faces) || !Array.isArray(manifest.licenses)) {
    throw new Error('Font manifest must have version 1 and lists of faces and licenses.');
  }
  // A gallery can switch typefaces even when only one style is requested.
  const faces = manifest.faces.filter(face => face.style === 'normal');
  const families = [...new Set(faces.map(face => face.family))].sort();
  for (const { fonts } of selected) {
    const headingWeights = fonts.headingWeight ? [fonts.headingWeight] : FONT_WEIGHTS;
    for (const [family, weights] of [[fonts.heading[0], headingWeights], [fonts.body[0], FONT_WEIGHTS]]) {
      if (!weights.every(weight => faces.some(face => face.family === family && face.weight === weight))) {
        throw new Error(`Missing required preview weights for ${family}.`);
      }
    }
  }
  const rules = [];
  for (const face of faces) {
    const { family, weight } = face;
    const mimeType = FONT_MIME_TYPES[face.format];
    if (!mimeType) throw new Error(`Font ${family} ${weight} has unsupported format "${face.format}".`);
    const fileUrl = new URL(face.file, fontsDirectory);
    if (!fileUrl.href.startsWith(fontsDirectory.href)) throw new Error(`Font ${family} ${weight} file "${face.file}" is outside the font directory.`);
    let data;
    try {
      data = await readFile(fileUrl);
    } catch {
      throw new Error(`Cannot read font ${family} ${weight}.`);
    }
    const digest = createHash('sha256').update(data).digest('hex');
    if (digest !== String(face.sha256).toLowerCase()) {
      throw new Error(`Font ${family} ${weight} does not match its manifest sha256.`);
    }
    rules.push(`@font-face { font-family: ${JSON.stringify(family)}; font-style: normal; font-weight: ${weight}; font-display: block; src: url(data:${mimeType};base64,${data.toString('base64')}) format(${JSON.stringify(face.format)}); }`);
  }
  const notices = [];
  for (const family of families) {
    const license = manifest.licenses.find(item => item.family === family);
    if (!license || !/^[a-z0-9-]+-OFL\.txt$/.test(license.file)) {
      throw new Error(`Missing bundled license for ${family}.`);
    }
    const text = await readFile(new URL(license.file, fontsDirectory), 'utf8');
    if (createHash('sha256').update(text).digest('hex') !== license.sha256) {
      throw new Error(`License for ${family} does not match its manifest sha256.`);
    }
    notices.push([family, text]);
  }
  return { css: rules.join('\n'), families, notices };
}

// One set of fictional facts keeps every style comparable.
const FACTS = { sessions: 6, entries: 48, forms: 19, evening: 15, notEvening: 4 };
const SAMPLE_LABEL = 'Fictional sample · Community workshops, May';
const eveningPercent = `${(FACTS.evening / FACTS.forms * 100).toFixed(4)}%`;
const notEveningPercent = `${(FACTS.notEvening / FACTS.forms * 100).toFixed(4)}%`;
const FEEDBACK_CHART_LABEL = `${FACTS.evening} of ${FACTS.forms} feedback forms asked for an evening option; ${FACTS.notEvening} did not.`;
const formMarks = () => Array.from({ length: FACTS.forms }, (_, index) => `<span class="${index < FACTS.evening ? 'yes' : 'no'}"></span>`).join('');
const arrowRight = width => `<svg class="arrow" width="${width}" height="16" viewBox="0 0 ${width} 16" aria-hidden="true"><path d="M1 8H${width - 3}M${width - 11} 2l8 6-8 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

// Phosphor regular SVGs are inlined so previews render offline. Each sits beside a text label, so it stays hidden from assistive technology.
const ICON_NAMES = ['calendar-blank', 'chart-bar', 'check-circle', 'list-checks', 'magnifying-glass'];
const iconSources = JSON.parse(await readFile(new URL('icons/phosphor/sources.json', assetsDirectory), 'utf8'));
const icons = {};
for (const name of ICON_NAMES) {
  const iconUrl = new URL(`icons/phosphor/${name}.svg`, assetsDirectory);
  let svg;
  try {
    svg = await readFile(iconUrl, 'utf8');
  } catch {
    throw new Error(`Cannot read Phosphor icon ${name}.`);
  }
  const source = iconSources.find(item => item.file === `${name}.svg`);
  if (createHash('sha256').update(svg).digest('hex') !== source?.sha256) {
    throw new Error(`Phosphor icon ${name} does not match its manifest sha256.`);
  }
  icons[name] = svg.trim().replace('<svg ', `<svg class="icon" data-icon="phosphor:${name}" aria-hidden="true" focusable="false" `);
}

const layouts = {
  'field-notes': fieldPages(icons),
  'studio': [
    `<p class="kicker">${SAMPLE_LABEL}</p>
  <h1>A request for later hours</h1>
  <div class="studio-forms">
    <figure>
      <p class="studio-ratio num">${FACTS.evening} <span>of ${FACTS.forms}</span></p>
      <div class="studio-marks" role="img" aria-label="${FEEDBACK_CHART_LABEL}">${formMarks()}</div>
      <figcaption>Each mark represents one returned form.</figcaption>
    </figure>
    <div>
      <p>${FACTS.evening} feedback forms asked for an evening workshop. The other ${FACTS.notEvening} made no such request.</p>
      <p>We recorded ${FACTS.entries} visits across ${FACTS.sessions} sessions. Some people may have come more than once.</p>
    </div>
  </div>
  <p class="studio-note">One trial could tell us how many people would come.</p>`,
    `<div class="studio-portrait" aria-hidden="true"></div>
  <figure class="studio-quote">
    <p class="kicker">Hypothetical testimonial</p>
    <blockquote><h1>&ldquo;If the class started at six, I could come straight from work.&rdquo;</h1></blockquote>
    <figcaption>A question for the trial: does the time fit around work?</figcaption>
  </figure>`,
    `<p class="kicker">Workshop proposal</p>
  <div class="studio-plan">
    <div>
      <h1>Plan one<br>evening.</h1>
      <p>Approve planning for one trial and a test of mobile booking.</p>
    </div>
    <ol>
      <li><h2>Choose a time</h2><p>Pick a topic and an evening slot.</p></li>
      <li><h2>Check the cost</h2><p>Confirm the venue and facilitator. Seek budget approval.</p></li>
      <li><h2>Open booking</h2><p>Test signup on a phone before announcing the date.</p></li>
    </ol>
  </div>
  <p class="studio-note">${icons['list-checks']} The budget needs a separate decision.</p>`,
  ],
  'keynote': [
    `<p class="kicker">${SAMPLE_LABEL}</p>
  <div class="keynote-result">
    <h1 class="num">${FACTS.evening} <span>of</span> ${FACTS.forms}</h1>
    <p>returned forms asked for an evening session.</p>
  </div>
  <p class="keynote-limit">We still need to find out how many would come.</p>`,
    `<p class="kicker">${icons['calendar-blank']} Proposed timeline</p>
  <h1>Before and after the trial.</h1>
  <ol class="keynote-line">
    <li><h2>Before booking</h2><p>Confirm the venue, facilitator and budget. Test signup on a phone.</p></li>
    <li><h2>On the night</h2><p>Count how many people attend the workshop.</p></li>
    <li><h2>Afterward</h2><p>Review turnout and feedback before choosing another date.</p></li>
  </ol>`,
    `<div class="keynote-still" aria-hidden="true"></div>
  <div class="keynote-close">
    <h1>Shall we<br>try it?</h1>
    <div>
      <p>Approve planning for one evening workshop and a mobile booking test.</p>
      <p>Budget approval comes separately.</p>
    </div>
  </div>`,
  ],
  'showcase': [
    `<p class="kicker">Showcase · Fictional photo editor</p>
  <h1>What fits inside each frame?</h1>
  <div class="show-evidence">
    ${[['Original','2:3'], ['Square','1:1'], ['Wide','16:9']].map(([label, ratio]) => `<figure>
      <div class="show-photo" style="aspect-ratio: ${ratio.replace(':', '/')}" role="img" aria-label="${label} view of a clay vase on a workshop table"></div>
      <figcaption><strong>${label}</strong>${ratio}</figcaption>
    </figure>`).join('')}
  </div>`,
    `<p class="kicker">Photo editor · Proposed change</p>
  <h1>Will I lose the original?</h1>
  <div class="show-compare">
    ${['Before', 'After'].map((label, index) => `<figure>
      <div class="show-screen">
        <p>Crop photo</p>
        <div class="show-photo show-grid" aria-hidden="true"></div>
        <p class="show-options"><span>Square</span><span>Wide</span></p>
        <p class="show-button">${index ? 'Save a copy' : 'Save'}</p>
      </div>
      <figcaption><strong>${label}</strong>${index ? 'The label promises a separate file.' : 'It is unclear which file will change.'}</figcaption>
    </figure>`).join('')}
  </div>`,
    `<p class="kicker">Photo editor · Proposed walkthrough</p>
  <h1>From one photo to two files</h1>
  <ol class="show-flow">
    <li><h2>Pick a photo</h2>
      <div class="show-screen"><strong>Workshop</strong>
        <div class="show-gallery" aria-hidden="true"><div class="show-photo"></div><div class="show-room"></div></div>
        <p class="show-button">Edit photo</p></div>
      <p>Choose the vase from the workshop album.</p></li>
    <li><h2>Frame the shot</h2>
      <div class="show-screen"><strong>Crop photo</strong><div class="show-photo show-grid" aria-hidden="true"></div>
        <p class="show-button">Save a copy</p></div>
      <p>Choose Square and save a separate copy.</p></li>
    <li><h2>Check both files</h2>
      <div class="show-screen"><strong>${icons['check-circle']} Copy saved</strong>
        <div class="show-gallery" aria-hidden="true"><div class="show-photo"></div><div class="show-photo show-square"></div></div>
        <p class="show-button">View album</p></div>
      <p>The full portrait and the square copy sit side by side.</p></li>
  </ol>`,
    `<div class="show-decision">
    <div><p class="kicker">Usability test</p>
      <h1>Can people<br>find both?</h1>
      <p>Ask someone to make a wide copy without losing the original.</p>
    </div>
    <ol>
      <li><h2>Before saving</h2><p>Ask which file they expect to change.</p></li>
      <li><h2>After saving</h2><p>Have them open the full portrait and the wide copy.</p></li>
      <li><h2>If saving fails</h2><p>Check that the crop stays in place and they can try again.</p></li>
    </ol>
  </div>`,
  ],
  'boardroom': [
    `<p class="kicker">${SAMPLE_LABEL}</p>
  <h1>The case for a limited trial</h1>
  <div class="board-split">
    <p>${FACTS.evening} of ${FACTS.forms} feedback forms requested an evening option. Start with a single session to measure turnout.</p>
    <table aria-label="May workshop figures">
      <thead><tr><th scope="col">Measure</th><th scope="col">Count</th></tr></thead>
      <tbody><tr><th scope="row">Sessions held</th><td>${FACTS.sessions}</td></tr>
      <tr><th scope="row">Attendance entries</th><td>${FACTS.entries}</td></tr>
      <tr><th scope="row">Feedback forms</th><td>${FACTS.forms}</td></tr>
      <tr><th scope="row">Evening requests</th><td>${FACTS.evening}</td></tr></tbody>
    </table>
  </div>
  <p class="board-note">Attendance counts visits. One person may appear several times, so we cannot calculate a response rate.</p>`,
    `<p class="kicker">Illustrative costs · One session · US dollars</p>
  <h1>The studio costs $80 more</h1>
  <p class="board-subtitle">Both scenarios assume the same facilitator fee and materials. Only the room hire varies.</p>
  <table aria-label="Illustrative session costs in US dollars">
    <thead><tr><th scope="col">Expense</th><th scope="col">Library</th><th scope="col">Studio</th><th scope="col">Difference</th></tr></thead>
    <tbody><tr><th scope="row">Facilitator</th><td>$160</td><td>$160</td><td>$0</td></tr>
    <tr><th scope="row">Materials</th><td>$60</td><td>$60</td><td>$0</td></tr>
    <tr><th scope="row">Room hire</th><td>$40</td><td>$120</td><td>+$80</td></tr></tbody>
    <tfoot><tr><th scope="row">Total</th><td>$260</td><td>$340</td><td>+$80</td></tr></tfoot>
  </table>
  <p class="board-note">Planning assumptions only. Obtain written quotes and confirm availability before seeking budget approval.</p>`,
    `<p class="kicker">Decision requested</p>
  <h1>Authorize planning for one session</h1>
  <div class="board-split">
    <p>Approve a trial plan and a review of mobile booking. Hold spending until a separate budget decision.</p>
    <ol>
      <li><h2>Scope</h2><p>Choose one topic and an evening slot.</p></li>
      <li><h2>Cost</h2><p>Confirm venue and facilitator quotes. Return for funding approval.</p></li>
      <li><h2>Booking</h2><p>Test registration on a phone before announcing the date.</p></li>
    </ol>
  </div>
  <p class="board-note">${icons['list-checks']} After the trial, compare bookings with actual attendance before proposing a series.</p>`,
  ],
  'signal': [
    `<p class="kicker">${SAMPLE_LABEL}</p>
  <h1>Most forms asked for an evening option</h1>
  <p class="signal-lead">One trial would tell us how many people turn up.</p>
  <div class="signal-evidence">
    <section class="signal-panel"><h2 class="signal-panel-title">What the attendance log records${icons['calendar-blank']}</h2>
      <p class="signal-small">Attendance entries across the May sessions</p>
      <dl class="signal-counts"><div><dt>attendance entries</dt><dd class="num">${FACTS.entries}</dd></div><div><dt>sessions</dt><dd class="num">${FACTS.sessions}</dd></div></dl>
      <p class="signal-small">One person may appear more than once.</p>
    </section>
    <figure class="signal-panel"><h2 class="signal-panel-title">What the feedback forms say${icons['chart-bar']}</h2>
      <p class="signal-small">All ${FACTS.forms} returned forms, using the same scale</p>
      <div class="signal-bars" role="img" aria-label="${FEEDBACK_CHART_LABEL}">
        <div class="signal-bar-row"><span>Evening option</span><span class="signal-track"><span class="signal-fill" style="width: ${eveningPercent}"></span></span><strong class="num">${FACTS.evening}</strong></div>
        <div class="signal-bar-row"><span>No request</span><span class="signal-track"><span class="signal-fill signal-neutral" style="width: ${notEveningPercent}"></span></span><strong class="num">${FACTS.notEvening}</strong></div>
      </div>
      <figcaption class="signal-small">Each response represents one form.</figcaption>
    </figure>
  </div>
  <div class="signal-takeaways"><div><strong class="num">${FACTS.evening} / ${FACTS.forms}</strong><p>returned forms ask for an evening option.</p></div><div><strong>One pilot</strong><p>A small trial fits the evidence we have.</p></div></div>`,
    `<p class="kicker">Signal · Fictional workshop planning</p>
  <h1>What has to happen before booking opens?</h1>
  <p class="signal-lead">Agree the practical details and check the booking experience before announcing a date.</p>
  <ol class="signal-stages" aria-label="Proposed sequence, not completion progress">
    <li><span class="signal-stage-number">01</span><h2>Choose</h2><p>Topic and time</p></li>
    <li><span class="signal-stage-number">02</span><h2>Confirm</h2><p>Venue and cost</p></li>
    <li><span class="signal-stage-number">03</span><h2>Check</h2><p>Mobile booking</p></li>
    <li><span class="signal-stage-number">04</span><h2>Approve</h2><p>Plan and budget</p></li>
    <li><span class="signal-stage-number">05</span><h2>Announce</h2><p>Open booking</p></li>
  </ol>
  <div class="signal-stage-groups"><p>Prepare the details</p><p>Check and approve</p><p>Release</p></div>
  <p class="signal-small signal-sequence-note">Proposed sequence for one evening workshop.</p>
  <div class="signal-plan-notes">
    <section class="signal-panel"><h2>Keep the trial small</h2><p>Plan one evening session. The feedback does not justify a full programme yet.</p></section>
    <section class="signal-panel"><h2>Confirm the cost</h2><p>Check the venue and facilitator before asking for budget approval.</p></section>
    <section class="signal-panel"><h2>Check on a phone</h2><p>Review the booking steps before inviting people to register.</p></section>
  </div>`,
    `<p class="kicker">Signal · Fictional workshop planning</p>
  <h1>One pilot, three things to settle</h1>
  <p class="signal-lead">Can we offer a workshop people want, at a cost we can cover, with a way to book?</p>
  <figure class="signal-map" aria-label="One evening pilot requires a topic and time, venue and cost confirmation, and a mobile booking review.">
    <svg class="signal-connectors" viewBox="0 0 1168 408" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M452 152H286m10-7-10 7 10 7"/><path d="M716 152H882m-10-7 10 7-10 7"/><path d="M584 280V312m-7-10 7 10 7-10"/></g></svg>
    <div class="signal-map-node signal-map-left"><h2>Topic + time</h2><p>Pick a workshop<br>for the evening.</p></div>
    <div class="signal-map-center"><h2>One evening<br>pilot</h2><p>The proposed next step</p></div>
    <div class="signal-map-node signal-map-right"><h2>Venue + cost</h2><p>Check the venue,<br>facilitator and cost.</p></div>
    <div class="signal-map-node signal-map-bottom"><h2>Mobile booking</h2><p>Test booking before announcing.</p></div>
  </figure>
  <p class="signal-map-note"><strong>Decision requested:</strong> approve planning for one pilot and a mobile booking review. No budget is approved yet.</p>`,
    `<p class="kicker">Signal · Fictional workshop planning</p>
  <h1>What could change the plan?</h1>
  <p class="signal-lead">The price and the booking process still need checking.</p>
  <div class="signal-response-head"><h2>${icons['magnifying-glass']}What we know</h2><h2>${icons['list-checks']}How to respond</h2></div>
  <ol class="signal-responses">
    <li><div class="signal-issue"><h3>Only ${FACTS.forms} forms were returned</h3><p>They cannot predict attendance.</p></div><span class="signal-response-arrow">${arrowRight(28)}</span><div class="signal-action"><p>Plan one trial before considering more sessions.</p></div></li>
    <li><div class="signal-issue"><h3>${FACTS.entries} entries may include repeat visits</h3><p>Entries are not a count of different people.</p></div><span class="signal-response-arrow">${arrowRight(28)}</span><div class="signal-action"><p>Use ${FACTS.evening} of ${FACTS.forms} forms to describe the feedback.</p></div></li>
    <li><div class="signal-issue"><h3>No budget is approved</h3><p>The venue and facilitator need confirming.</p></div><span class="signal-response-arrow">${arrowRight(28)}</span><div class="signal-action"><p>Confirm costs and get approval before announcing.</p></div></li>
    <li><div class="signal-issue"><h3>A booking review is proposed</h3><p>This sample contains no booking test results.</p></div><span class="signal-response-arrow">${arrowRight(28)}</span><div class="signal-action"><p>Review the steps on a phone before opening booking.</p></div></li>
  </ol>`,
  ],
  'clear-brief': [
    `<p class="kicker">${SAMPLE_LABEL}</p>
  <h1>Should we try a later start?</h1>
  <div class="brief">
    <div class="brief-row"><h2>Answer</h2><p class="answer">Try one evening session. ${FACTS.evening} of ${FACTS.forms} forms asked for one.</p></div>
    <div class="brief-row"><h2>Evidence</h2><figure>
      <div class="stack"><span class="yes"><span class="num">${FACTS.evening}</span> ask for an evening option</span><span class="no"><span class="num">${FACTS.notEvening}</span> do not</span></div>
      <figcaption class="caption">All ${FACTS.forms} forms returned after the ${FACTS.sessions} sessions in May.</figcaption>
    </figure></div>
    <div class="brief-row"><h2>Limits</h2><p>The ${FACTS.entries} attendance entries count visits across several sessions. People may appear twice, so we cannot calculate a response rate.</p></div>
  </div>`,
    `<p class="kicker">Next step</p>
  <h1>What would it take to run one session?</h1>
  <div class="route">
    <div class="step"><span class="n">1</span><h2>Choose topic and time</h2><p>One workshop topic in one evening slot.</p></div>
    <div class="link">${arrowRight(48)}</div>
    <div class="step"><span class="n">2</span><h2>Confirm the details</h2><p>Check venue, facilitator and cost.</p></div>
    <div class="link"><span class="tag">Approval</span>${arrowRight(112)}</div>
    <div class="step later"><span class="n">3</span><h2>Announce</h2><p>Open booking once the plan is approved.</p></div>
  </div>
  <p class="alongside">${icons['magnifying-glass']}<span><strong>Alongside:</strong> review how booking works on phones before booking opens.</span></p>
  <div class="decision"><h2>Decision today</h2><p class="ask">Can we plan one evening and test booking on a phone?</p><p class="limit">Costs still need approval. The forms cannot predict turnout.</p></div>`,
  ],
  'mono-brief': [
    `<p class="kicker">${SAMPLE_LABEL}</p>
  <h1>Evening requests<br>on ${FACTS.evening} of ${FACTS.forms} forms</h1>
  <p class="intro">${FACTS.evening} of ${FACTS.forms} returned forms ask for an evening option. A trial would measure turnout.</p>
  <table class="evidence-table">
    <thead><tr><th scope="col">What we have</th><th scope="col">Recorded</th><th scope="col">What it tells us</th></tr></thead>
    <tbody>
      <tr><th scope="row">Feedback forms</th><td class="num">${FACTS.forms} returned</td><td>${FACTS.evening} asked for evenings, ${FACTS.notEvening} did not.</td></tr>
      <tr><th scope="row">Attendance entries</th><td class="num">${FACTS.entries} across ${FACTS.sessions} sessions</td><td>Repeat visits may count more than once.</td></tr>
      <tr><th scope="row">Response rate</th><td>Not established</td><td>We do not know how many individual attendees replied.</td></tr>
    </tbody>
  </table>
  <aside class="takeaway">${icons['chart-bar']}<div><h2>What the forms leave open</h2><p>We still need to see how many people will attend.</p></div></aside>`,
    `<p class="kicker">Recommendation</p>
  <h1>Before we publish<br>a date</h1>
  <div class="planning">
    <div><h2>Before the announcement</h2>
      <ol class="plan-steps">
        <li><span class="step-number">01</span><div><h3>Choose the topic and time</h3><p>Plan one workshop in one evening slot.</p></div></li>
        <li><span class="step-number">02</span><div><h3>Confirm the practical details</h3><p>Check the venue, facilitator and cost.</p></div></li>
        <li><span class="step-number">03</span><div><h3>Review booking on phones</h3><p>Try choosing a slot and confirming it.</p></div></li>
      </ol>
    </div>
    <aside class="approval"><h2>For approval today</h2><p class="request">Planning for one evening pilot and a mobile booking review.</p><p class="limit">Costs still need approval. The forms cannot predict turnout.</p></aside>
  </div>
  <aside class="takeaway">${icons['check-circle']}<div><h2>Announce after the plan is approved</h2><p>The topic, venue, facilitator and cost should be agreed before booking opens.</p></div></aside>`,
  ],
  'monochrome-grid': [
    `<p class="kicker">${SAMPLE_LABEL}</p>
  <h1>How many asked<br>for an evening?</h1>
  <div class="signal-grid">
    <figure class="signal">
      <p class="count num">${FACTS.evening}<span> / ${FACTS.forms}</span></p>
      <p class="meaning">returned forms ask for an evening option.</p>
      <div class="marks" role="img" aria-label="${FEEDBACK_CHART_LABEL}">${formMarks()}</div>
      <figcaption>Filled: ask for evenings. Outlined: do not.</figcaption>
    </figure>
    <div class="context">
      <dl class="sample-counts"><div><dt>Sessions held</dt><dd class="num">${FACTS.sessions}</dd></div><div><dt>Attendance entries</dt><dd class="num">${FACTS.entries}</dd></div></dl>
      <div class="context-limit"><h2>One person can visit twice</h2><p>Repeat visits can count more than once. We cannot calculate a response rate from these entries.</p></div>
    </div>
  </div>
  <p class="interpretation">The feedback supports planning a trial. It does not support an attendance forecast.</p>`,
    `<p class="kicker">Recommendation</p>
  <h1>One trial.<br>Three steps.</h1>
  <ol class="pilot-grid" aria-label="Planning sequence">
    <li><span class="index">01</span><h2>Choose</h2><p>One workshop topic.<br>One evening slot.</p></li>
    <li><span class="index">02</span><h2>Confirm</h2><p>Venue, facilitator and cost. Review booking on phones.</p></li>
    <li><span class="index">03</span><h2>Announce</h2><p>Open booking after the plan is approved.</p></li>
  </ol>
  <aside class="decision-bar">${icons['check-circle']}<div><h2>Decision today</h2><p>Plan one evening session. Test the booking steps on a phone.</p></div></aside>
  <p class="interpretation">We need a separate budget decision. Turnout is still unknown.</p>`,
  ],
  'orange-white': [
    `<p class="kicker">${SAMPLE_LABEL}</p>
  <div class="evidence-split">
    <div class="explanation"><h1>A later start<br>has support.</h1><p class="lead">${FACTS.evening} of ${FACTS.forms} returned forms ask for an evening option. Would those requests turn into bookings?</p><p class="source-line">Based on the forms returned after ${FACTS.sessions} sessions in May.</p></div>
    <figure class="feedback-chart">
      <div class="chart-label">${icons['chart-bar']}<h2>What the forms asked for</h2></div>
      <div class="chart-row"><div class="chart-heading"><span>Evening option</span><strong class="num">${FACTS.evening}</strong></div><div class="bar-track"><span class="bar yes" style="width:${eveningPercent}"></span></div></div>
      <div class="chart-row"><div class="chart-heading"><span>Did not ask for evenings</span><strong class="num">${FACTS.notEvening}</strong></div><div class="bar-track"><span class="bar no" style="width:${notEveningPercent}"></span></div></div>
      <div class="chart-axis"><span>0 forms</span><span>${FACTS.forms} forms</span></div>
      <figcaption>Both bars use the same scale: all ${FACTS.forms} returned forms.</figcaption>
    </figure>
  </div>
  <div class="reading-notes"><div><h2>What the feedback supports</h2><p>Planning one evening pilot. It does not tell us how many people will attend.</p></div><div><h2>What the attendance count means</h2><p>${FACTS.entries} entries may include repeat visits, so the response rate is unknown.</p></div></div>`,
    `<p class="kicker">Recommendation</p>
  <h1 class="plan-title">How we could test<br>one evening slot.</h1>
  <ol class="open-steps" aria-label="Planning sequence">
    <li><span class="step-number">01</span><h2>Pick the session</h2><p>Choose one workshop topic and one evening time.</p></li>
    <li><span class="step-number">02</span><h2>Check the details</h2><p>Confirm venue, facilitator and cost. Review mobile booking.</p></li>
    <li><span class="step-number">03</span><h2>Open booking</h2><p>Announce the session once the plan is approved.</p></li>
  </ol>
  <div class="planning-decision"><div class="decision-copy"><h2>${icons['check-circle']} For approval today</h2><p>Plan one evening pilot and review booking on phones.</p></div><p class="boundary">No budget is approved yet.<br>No attendance forecast is made.</p></div>`,
  ],
  'navy-orange': [
    `<div class="evidence-layout">
    <figure class="evidence-panel">
      <h2>Returned feedback</h2>
      <p class="response-count num">${FACTS.evening}<span> / ${FACTS.forms}</span></p>
      <p class="response-label">forms ask for an evening option.</p>
      <div class="response-marks" role="img" aria-label="${FEEDBACK_CHART_LABEL}">${formMarks()}</div>
      <figcaption>Filled: ask for evenings.<br>Outlined: do not.</figcaption>
      <dl class="sample-details"><div><dt>Sessions held</dt><dd class="num">${FACTS.sessions}</dd></div><div><dt>Attendance entries</dt><dd class="num">${FACTS.entries}</dd></div></dl>
    </figure>
    <div class="evidence-copy">
      <p class="kicker">${SAMPLE_LABEL}</p>
      <h1>A request for<br>later hours</h1>
      <p class="lead">One evening workshop would let us compare requests with turnout.</p>
      <div class="evidence-limit"><h2>What the numbers tell us</h2><p>The ${FACTS.entries} attendance entries can include repeat visits. They do not tell us how many individual attendees replied.</p></div>
      <aside class="evidence-takeaway">${icons['chart-bar']}<p>The feedback supports a trial,<br>not an attendance forecast.</p></aside>
    </div>
  </div>`,
    `<p class="kicker">Recommendation</p>
  <h1 class="planning-title">Before we announce<br>the workshop</h1>
  <div class="planning-layout">
    <ol class="planning-steps" aria-label="Planning steps">
      <li><span class="step-number">01</span><div><h2>Choose the topic and time</h2><p>One workshop in one evening slot.</p></div></li>
      <li><span class="step-number">02</span><div><h2>Confirm the details</h2><p>Check venue, facilitator and cost.</p></div></li>
      <li><span class="step-number">03</span><div><h2>Review booking on phones</h2><p>Check the route before booking opens.</p></div></li>
    </ol>
    <aside class="planning-decision">
      <h2>${icons['check-circle']} Decision today</h2>
      <p class="request">Can we plan a workshop and check the booking page on a phone?</p>
      <p class="limit">No budget is approved yet. Announce the session after the plan is agreed.</p>
    </aside>
  </div>`,
  ],
  'editorial-review': [
    `<div class="editorial-masthead"><p class="kicker">${SAMPLE_LABEL}</p><div class="editorial-motif" aria-hidden="true"><span></span><span></span><span></span></div></div>
  <div class="investigation">
    <div class="question-copy"><h1>Why open<br>late?</h1><p class="lead">${FACTS.evening} of ${FACTS.forms} forms asked<br>for an evening slot.</p><p class="source-context">Feedback after ${FACTS.sessions} workshops in May.</p></div>
    <figure class="response-sheet"><h2>${icons['chart-bar']}What the returned forms say</h2><div class="response-dots" role="img" aria-label="${FEEDBACK_CHART_LABEL}">${formMarks()}</div><figcaption><span><b>${FACTS.evening}</b> ask for evenings</span><span><b>${FACTS.notEvening}</b> do not</span></figcaption><p class="unit-label">One circle per returned form.</p></figure>
  </div>
  <div class="editorial-reading">
    <section class="reading-limit"><h2>Who does this represent?</h2><p>Only the people who returned a form. The ${FACTS.entries} attendance entries can include repeat visits, so they do not give us a response rate.</p></section>
    <section class="reading-action"><h2>What should we do with it?</h2><p>Try one evening. Count bookings and turnout before deciding on another.</p></section>
  </div>`,
    `<div class="editorial-masthead"><p class="kicker">Recommendation</p><div class="editorial-motif" aria-hidden="true"><span></span><span></span><span></span></div></div>
  <h1 class="editorial-plan-title">What needs to happen<br>before we go public?</h1>
  <ol class="editorial-sequence" aria-label="Planning sequence">
    <li><span class="step-mark">01</span><h2>Choose the topic and time</h2><p>One workshop in one evening slot.</p></li>
    <li><span class="step-mark">02</span><h2>Confirm the details</h2><p>Venue, facilitator, cost and mobile booking.</p></li>
    <li><span class="step-mark">03</span><h2>Announce after approval</h2><p>Open booking once the plan is agreed.</p></li>
  </ol>
  <aside class="editorial-decision"><h2>Decision today</h2><div><p>Approve planning for one trial and a test of mobile booking.</p><p class="limit">We need a separate budget decision. Turnout is still unknown.</p></div></aside>`,
  ],
  'technical-notes': [
    `<p class="kicker">${SAMPLE_LABEL}</p>
  <h1>What we can learn<br>from ${FACTS.forms} forms</h1>
  <figure class="blueprint-evidence">
    <div class="metric-panel"><p class="metric num">${FACTS.evening}<span> / ${FACTS.forms}</span></p><p>returned forms ask for an evening option.</p></div>
    <div class="chart-panel"><h2>What the returned forms say</h2>
      <div class="form-units" role="img" aria-label="${FEEDBACK_CHART_LABEL}">${formMarks()}</div>
      <div class="chart-legend"><p><strong>${FACTS.evening}</strong> ask for evenings</p><p><strong>${FACTS.notEvening}</strong> do not</p></div>
      <figcaption>One block per returned form, after ${FACTS.sessions} sessions in May.</figcaption>
    </div>
  </figure>
  <div class="evidence-reading">
    <div><h2>Enough to plan a trial</h2><p>Start with one evening session. The feedback does not tell us how many people will attend.</p></div>
    <div><h2>Why the response rate is unknown</h2><p>The ${FACTS.entries} entries can include repeat visits. We cannot calculate a response rate from ${FACTS.forms} forms and ${FACTS.entries} entries.</p></div>
  </div>`,
    `<p class="kicker">Recommendation</p>
  <h1>Two checks before we<br>ask for approval</h1>
  <div class="blueprint-flow">
    <div class="preparation">
      <section class="input"><h2>Plan the workshop</h2><p>Topic, time, venue, facilitator and cost.</p></section>
      <section class="input"><h2>Check mobile booking</h2><p>Try reserving a spot on a phone.</p></section>
    </div>
    <svg class="merge" viewBox="0 0 64 284" preserveAspectRatio="none" aria-hidden="true"><path d="M0 67H24V142H60M0 217H24V142M52 134l8 8-8 8" fill="none" stroke="currentColor" stroke-width="2"/></svg>
    <section class="approval-node">${icons['check-circle']}<h2>Approve<br>the plan</h2><p>Agree the details before booking opens.</p></section>
    <div class="flow-arrow">${arrowRight(48)}</div>
    <section class="release-node"><p class="release-label">After approval</p><h2>Announce and<br>open booking</h2><p>One workshop in one evening slot.</p></section>
  </div>
  <div class="planning-request"><h2>Decision today</h2><div><p>Approve planning for one trial and a test of mobile booking.</p><p class="limit">We need a separate budget decision. Turnout is still unknown.</p></div></div>`,
  ],
  'bold-story': [
    `<p class="kicker">${SAMPLE_LABEL}</p>
  <h1>The case for a later start.</h1>
  <figure class="focal">
    <div class="focal-head">
      <p class="yes-label"><span class="count num">${FACTS.evening}</span><span class="count-label">asked for an evening option</span></p>
      <p class="no-label"><span class="count num">${FACTS.notEvening}</span><span class="count-label">did not</span></p>
    </div>
    <div class="segments" role="img" aria-label="${FEEDBACK_CHART_LABEL}">${formMarks()}</div>
    <figcaption class="caption">One block per returned feedback form, ${FACTS.forms} in all. The ${FACTS.entries} attendance entries may include repeat visits. We cannot calculate a response rate.</figcaption>
  </figure>`,
    `<p class="kicker">Next step</p>
  <h1>One night would tell us more.</h1>
  <ol class="steps3" aria-label="Planning steps">
    <li><span class="n">1</span><h2>Pick topic and time</h2><p>One workshop, one evening slot.</p></li>
    <li><span class="n">2</span><h2>Confirm the details</h2><p>Venue, facilitator and cost.</p></li>
    <li class="later"><span class="n">3</span><h2>Announce</h2><p>Open booking after a mobile check.</p><span class="tag">after approval</span></li>
  </ol>
  <div class="today"><h2>${icons['calendar-blank']}Today</h2><p class="ask">Approve planning and a mobile booking review.</p><p class="limit">We still need a budget and a way to measure turnout.</p></div>`,
  ],
  'data-room': [
    `<p class="kicker">${SAMPLE_LABEL}</p>
  <h1>Evening requests appeared on ${FACTS.evening} of ${FACTS.forms} forms</h1>
  <div class="ledger-evidence">
    <table class="ledger-table">
      <caption>${icons['list-checks']}Count of ${FACTS.forms} returned forms</caption>
      <thead><tr><th scope="col">Response</th><th scope="col">Forms</th><th scope="col">Share</th></tr></thead>
      <tbody>
        <tr><th scope="row">Asked for evenings</th><td class="num">${FACTS.evening}</td><td class="num">${(FACTS.evening / FACTS.forms * 100).toFixed(1)}%</td></tr>
        <tr><th scope="row">Did not ask</th><td class="num">${FACTS.notEvening}</td><td class="num">${(FACTS.notEvening / FACTS.forms * 100).toFixed(1)}%</td></tr>
      </tbody>
      <tfoot><tr><th scope="row">Returned forms</th><td class="num">${FACTS.forms}</td><td class="num">${(100).toFixed(1)}%</td></tr></tfoot>
    </table>
    <figure class="ledger-chart">
      <figcaption>${icons['chart-bar']}Share of all ${FACTS.forms} returned forms, 0 to 100%</figcaption>
      <div class="ledger-row"><span>Asked for evenings</span><strong class="num">${(FACTS.evening / FACTS.forms * 100).toFixed(1)}%</strong><span class="ledger-track" aria-hidden="true"><span class="ledger-fill" style="width: ${eveningPercent}"></span></span></div>
      <div class="ledger-row ledger-row-no"><span>Did not ask</span><strong class="num">${(FACTS.notEvening / FACTS.forms * 100).toFixed(1)}%</strong><span class="ledger-track" aria-hidden="true"><span class="ledger-fill" style="width: ${notEveningPercent}"></span></span></div>
      <div class="ledger-scale num" aria-hidden="true"><span>0%</span><span>50%</span><span>100%</span></div>
    </figure>
  </div>
  <dl class="ledger-verdict">
    <div class="ledger-supports"><dt>Supports</dt><dd>Planning one evening pilot</dd></div>
    <div><dt>Does not support</dt><dd>An attendance forecast</dd></div>
  </dl>
  <p class="ledger-context">${icons['calendar-blank']}<span><strong>${FACTS.entries} attendance entries across ${FACTS.sessions} sessions.</strong> Entries count visits and one person may appear more than once, so there is no response rate.</span></p>`,
    `<p class="kicker">${SAMPLE_LABEL}</p>
  <h1>Roughly four in five forms asked for evenings</h1>
  <figure class="ledger-donut">
    <div class="ledger-donut-chart">
      <svg viewBox="0 0 120 120" role="img" aria-label="${FEEDBACK_CHART_LABEL}">
        <circle class="ledger-donut-yes" cx="60" cy="60" r="50" pathLength="100" stroke-dasharray="${(FACTS.evening / FACTS.forms * 100).toFixed(4)} 100" transform="rotate(-90 60 60)"/>
        <circle class="ledger-donut-no" cx="60" cy="60" r="50" pathLength="100" stroke-dasharray="${(FACTS.notEvening / FACTS.forms * 100).toFixed(4)} 100" stroke-dashoffset="-${(FACTS.evening / FACTS.forms * 100).toFixed(4)}" transform="rotate(-90 60 60)"/>
      </svg>
      <p class="ledger-donut-total" aria-hidden="true"><span class="num">${FACTS.forms}</span>returned forms</p>
    </div>
    <div class="ledger-donut-side">
      <dl class="ledger-donut-legend">
        <div class="ledger-donut-row"><dt>Asked for evenings</dt><dd class="num">${FACTS.evening}</dd><dd class="num">${(FACTS.evening / FACTS.forms * 100).toFixed(1)}%</dd></div>
        <div class="ledger-donut-row ledger-donut-row-no"><dt>Did not ask</dt><dd class="num">${FACTS.notEvening}</dd><dd class="num">${(FACTS.notEvening / FACTS.forms * 100).toFixed(1)}%</dd></div>
      </dl>
      <p class="ledger-donut-takeaway">Supports planning one evening pilot. It does not predict attendance.</p>
    </div>
    <figcaption>${icons['list-checks']}Each share uses ${FACTS.forms} returned forms as its base.</figcaption>
  </figure>`,
    `<div class="ledger-brief">
    <div><p class="kicker">Next step</p><h1>What needs approval before booking?</h1></div>
    <section class="ledger-request">
      <h2 class="ledger-label">${icons['check-circle']}Decision requested</h2>
      <p class="ledger-ask">Approve planning for one trial and a test of mobile booking.</p>
      <dl class="ledger-open"><div><dt>Budget</dt><dd>None approved</dd></div><div><dt>Mobile booking review</dt><dd>Proposed, awaiting review</dd></div></dl>
    </section>
  </div>
  <p class="ledger-sequence-note">${icons['list-checks']}Proposed steps to confirm the cost and open booking.</p>
  <div class="ledger-phases"><p>Before approval</p><p class="ledger-gate">After plan and budget approval</p></div>
  <ol class="ledger-steps" aria-label="Proposed sequence">
    <li><span class="ledger-step num">1</span><h2>Choose</h2><p>Topic and evening time slot</p></li>
    <li><span class="ledger-step num">2</span><h2>Confirm</h2><p>Venue, facilitator and cost</p></li>
    <li class="ledger-after-gate"><span class="ledger-step num">3</span><h2>Announce</h2><p>Open booking after the mobile booking review</p></li>
  </ol>`,
  ],
  'brutalist-cyberpunk': [
    `<p class="kicker">${SAMPLE_LABEL}</p>
  <h1>Try one<br>evening session.</h1>
  <figure class="reset-evidence">
    <div class="reset-bar">
      <p class="reset-block reset-yes"><span class="reset-count num">${FACTS.evening}</span><span>forms ask for an evening option</span></p>
      <p class="reset-block reset-no"><span class="reset-count num">${FACTS.notEvening}</span><span>do not</span></p>
    </div>
    <figcaption>${icons['chart-bar']}Full bar = all ${FACTS.forms} returned forms, drawn to scale.</figcaption>
  </figure>
  <div class="reset-reading">
    <p class="reset-context">${icons['calendar-blank']}<span><strong>${FACTS.entries} attendance entries, ${FACTS.sessions} sessions.</strong> Entries count visits, not people, so there is no response rate.</span></p>
    <dl class="reset-verdict"><div><dt>Supports</dt><dd>One evening pilot</dd></div><div class="reset-limit"><dt>Does not support</dt><dd>An attendance forecast</dd></div></dl>
  </div>`,
    `<div class="reset-plan">
    <p class="kicker">Next step</p>
    <h1>Approve the plan.<br>Then open booking.</h1>
    <p class="reset-order">${icons['list-checks']}Proposed sequence</p>
    <ol class="reset-steps">
      <li><span class="reset-step num">01</span><div><h2>Choose</h2><p>Topic and one evening time slot</p></div></li>
      <li><span class="reset-step num">02</span><div><h2>Confirm</h2><p>Venue, facilitator and cost</p></div></li>
    </ol>
    <p class="reset-gate">Approval: plan and budget</p>
    <ol class="reset-steps reset-after" start="3">
      <li><span class="reset-step num">03</span><div><h2>Announce</h2><p>Open booking after the mobile booking review</p></div></li>
    </ol>
  </div>
  <aside class="reset-decision">
    <h2 class="reset-label">${icons['check-circle']}Decision today</h2>
    <p class="reset-ask">Approve planning for one trial and a test of mobile booking.</p>
    <ul class="reset-open"><li>No budget approved</li><li>Booking review proposed. No results yet.</li></ul>
  </aside>`,
  ],
  'warm-workshop': [
    `<div class="split">
    <figure class="forms-panel">
      <div class="forms" role="img" aria-label="${FEEDBACK_CHART_LABEL}">${formMarks()}</div>
      <ul class="legend"><li>${FACTS.evening} asked for an evening option</li><li class="no">${FACTS.notEvening} did not</li></ul>
    </figure>
    <div class="talk">
      <p class="kicker">${SAMPLE_LABEL}</p>
      <h1>What ${FACTS.forms} feedback forms told us</h1>
      <p class="lead">${FACTS.evening} asked for an evening session. Which workshop should we try first?</p>
      <div class="keep"><h2>Keep in mind</h2><p>Some of the ${FACTS.entries} visits may be repeats. We cannot tell what share of attendees replied.</p></div>
      <div class="prompt"><h2>Question for the team</h2><p>What could we teach in a single evening?</p></div>
    </div>
  </div>`,
    `<p class="kicker">Next step</p>
  <h1 class="path-title">Plan the pilot in three steps</h1>
  <ol class="path" aria-label="Planning steps">
    <li><span class="n">1</span><div class="card"><h2>Choose a topic<br>and time</h2><p>One workshop.<br>One evening slot.</p></div></li>
    <li><span class="n">2</span><div class="card"><h2>Confirm the<br>details</h2><p>Check the venue, a facilitator and the cost.</p></div></li>
    <li class="later"><span class="n">3</span><div class="card"><h2>Announce<br>the session</h2><p>Check booking on phones, then open booking.</p><span class="tag">After approval</span></div></li>
  </ol>
  <div class="ask"><h2>${icons['check-circle']}Decision today</h2><p>Approve planning for one trial and a test of mobile booking.</p><p class="limit">We need a separate budget decision. Turnout is still unknown.</p></div>`,
  ],
};

const PAGE_NAMES = ['cover', 'evidence', 'decision'];
const { css: fontFaces, families, notices } = await embeddedFontFaces();
notices.push(['Phosphor Icons', await readFile(new URL('icons/phosphor/LICENSE.txt', assetsDirectory), 'utf8')]);
const starterCss = await readFile(new URL('presentation.css', assetsDirectory), 'utf8');
const galleryCss = await readFile(new URL('preset-preview.css', assetsDirectory), 'utf8');
const fieldCss = selected.some(preset => preset.id === 'field-notes')
  ? await readFile(new URL('field-notes.css', assetsDirectory), 'utf8') : '';

const sections = selected.map(preset => {
  if (!layouts[preset.id]) throw new Error(`No sample layout exists for preset ${preset.id}; add one to preview-presets.mjs.`);
  const first = preset.id === 'field-notes' ? fieldCover() : cover(preset.id, escapeHtml(preset.name));
  const pages = [first, ...layouts[preset.id]];
  const pageNames = preset.previewPages || PAGE_NAMES;
  if (pageNames.length !== pages.length) throw new Error(`Preset ${preset.id} has ${pages.length} layouts but ${pageNames.length} page names.`);
  const [, padX = preset.scale.padding] = preset.scale.padding.split(' ');
  const variables = [
    ...Object.entries(preset.colors).map(([key, value]) => `--${key}: ${value}`),
    `--font-heading: var(--chosen-heading, ${fontStack(preset.fonts.heading)})`,
    `--font-body: var(--chosen-body, ${fontStack(preset.fonts.body)})`,
    `--heading-size: ${preset.scale.headingPx}px`,
    `--heading-weight: var(--chosen-weight, ${preset.fonts.headingWeight || 600})`,
    `--body-size: ${preset.scale.bodyPx}px`,
    `--gap: ${preset.scale.gapPx}px`,
    `--page-padding: ${preset.scale.padding}`,
    `--pad-x: ${padX}`,
  ].join('; ');
  const heading = preset.fonts.heading[0];
  const body = preset.fonts.body[0];
  const headingWeights = preset.fonts.headingWeight || "400 and 600";
  const type = heading === body ? `${heading} 400 and 600` : `${heading} ${headingWeights} for headings, ${body} 400 and 600 for text`;
  const note = `<aside class="chooser-note" data-heading="${escapeHtml(heading)}" data-body="${escapeHtml(body)}" data-screen-only aria-label="About ${escapeHtml(preset.name)}">
  <h2>${escapeHtml(preset.name)}</h2>
  <p><strong>Suits:</strong> ${escapeHtml(preset.use)}.</p>
  <p><strong>Composition:</strong> ${escapeHtml(preset.composition)}</p>
  <p><strong>Visuals:</strong> ${escapeHtml(preset.visuals)}</p>
  <p class="type-note"><strong>Type:</strong> ${escapeHtml(type)}, embedded from the bundled font files.</p>
</aside>`;
  const slides = pages.map((content, index) => `<section data-slide data-preset="${escapeHtml(preset.id)}" data-example="${escapeHtml(pageNames[index])}" style="${escapeHtml(variables)}" aria-label="${escapeHtml(preset.name)} sample, ${escapeHtml(pageNames[index])} page">
  ${index === 1 ? content.replace(SAMPLE_LABEL, `${escapeHtml(preset.name)} · Fictional workshops, May`) : content}
  ${index ? `<p class="folio">${String(index + 1).padStart(2, '0')}</p>` : ''}
</section>`);
  return [note, ...slides].join('\n');
});
const pageCount = selected.reduce((total, preset) => total + 1 + layouts[preset.id].length, 0);
const viewerCss = await readFile(new URL('viewer.css', assetsDirectory), 'utf8');
const layoutCss = await readFile(new URL('layouts.css', assetsDirectory), 'utf8');
const media = [];
for (const name of ['studio', 'keynote']) {
  const photo = await readFile(new URL(`media/${name}.webp`, assetsDirectory));
  media.push(`--${name}-image: url(data:image/webp;base64,${photo.toString('base64')});`);
}
const viewer = (await readFile(new URL('viewer.js', assetsDirectory), 'utf8')).replaceAll('\r\n', '\n');
const scriptHash = createHash('sha256').update(viewer).digest('base64');
const glyph = path => `<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" fill="none"><path d="${path}"/></svg>`;
const close = `<button aria-label="Close">${glyph('M6 6l12 12M18 6 6 18')}</button>`;
const picker = (id, label, options) => `<label class="font-choice">
    <span>${label}</span>
    <select id="${id}" autocomplete="off">
      ${Object.entries(options).map(([value, title]) => `<option value="${escapeHtml(value)}">${escapeHtml(title)}</option>`).join('\n      ')}
    </select>
    <span aria-hidden="true" class="font-value"></span>
    ${glyph('M6 9l6 6 6-6')}
  </label>`;
const fontOptions = { '': 'Style default', ...Object.fromEntries(families.map(name => [name, name])) };
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; font-src data:; img-src data:; script-src 'sha256-${scriptHash}'; base-uri 'none'; form-action 'none'">
<title>Prep That Deck - Preset Catalogue</title><style>${fontFaces}
${starterCss}
:root { --page-width: ${catalog.canvas.widthPx}px; --page-height: ${catalog.canvas.heightPx}px; }
@media print { @page { size: ${catalog.canvas.widthPx}px ${catalog.canvas.heightPx}px; } }
${galleryCss}
${fieldCss}
${layoutCss}
:root { ${media.join('\n')} }
${viewerCss}</style><style id="paper"></style></head><body>
<header id="toolbar" data-screen-only>
  <strong>${glyph('M3 9h18v12H3zM5 6h14M8 3h8')}Prep That Deck</strong>
  <button id="browse" aria-haspopup="dialog" aria-controls="overview" title="All styles">
    ${glyph('M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z')}
    <span id="heading"></span>${glyph('M6 9l6 6 6-6')}
  </button>
  <button id="fonts" aria-expanded="false" aria-controls="font-tools">
    ${glyph('M3 7h4m4 0h10M3 17h10m4 0h4M7 5h4v4H7zM13 15h4v4h-4z')}Customize
  </button>
  <button id="about" aria-label="Style details" aria-haspopup="dialog" aria-controls="details">
    ${glyph('M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v5M12 7v.3')}<span>Details</span>
  </button>
</header>
<div id="font-tools" role="group" aria-label="Customize slides" data-screen-only hidden>
  <fieldset id="panels" aria-label="Customize">
    <label><input type="radio" name="panel" value="fonts" checked>Fonts</label>
    <label><input type="radio" name="panel" value="colors">Colors</label>
    <label><input type="radio" name="panel" value="layout">Layout</label>
  </fieldset>
  <div class="fields" data-panel="fonts">
    ${picker('heading-font', 'Headings', fontOptions)}
    ${picker('body-font', 'Body text', fontOptions)}
  </div>
  <div class="fields" data-panel="colors" hidden>
    ${picker('palette', 'Palette', { '': 'Style default', '#165a9f': 'Ocean', '#12634f': 'Forest', '#963047': 'Berry', '#8a4321': 'Cinnamon', custom: 'Custom' })}
    <label class="font-choice color-choice"><span>Brand color</span><input id="brand" type="color" value="#12685e"><span id="hex"></span></label>
  </div>
  <div class="fields" data-panel="layout" hidden>
    ${picker('visuals', 'Visuals', { '': 'Style default', photo: 'Photography', illustration: 'Illustration', diagram: 'Diagram', type: 'Type only' })}
    ${picker('density', 'Density', { '': 'Balanced', live: 'Presentation', read: 'Detailed' })}
    ${picker('format', 'Format', { '': 'Wide 16:9', standard: 'Classic 4:3', portrait: 'Portrait 9:16', document: 'A4 document' })}
    ${picker('extra', 'Extra slide', { '': 'None', ...extraLayouts })}
  </div>
  <button id="reset-fonts" aria-label="Reset all choices" title="Reset all choices">${glyph('M3 10a9 9 0 1 1 2 8M3 4v6h6')}<span>Reset</span></button>
  <button id="copy-prompt">${glyph('M8 8h12v13H8zM4 16V3h12')}<span role="status">Copy prompt</span></button>
</div>
${layoutTemplates(FACTS, selected)}
<template id="sample-diagram"><svg aria-hidden="true" viewBox="0 0 400 280" fill="none" stroke="currentColor" stroke-width="3">
  <path d="M80 58h90v164H80m90-82h78m-16-16 16 16-16 16"/>
  <circle cx="48" cy="58" r="32"/><circle cx="48" cy="222" r="32"/><rect x="270" y="83" width="114" height="114" rx="20" fill="currentColor"/>
</svg></template>
<template id="sample-illustration"><svg aria-hidden="true" viewBox="0 0 440 440" fill="currentColor">
  <path d="M30 210a190 190 0 0 1 380 0Z"/>${Array.from({ length: 11 }, (_, i) => `<ellipse cx="220" cy="${234 + 15 * i}" rx="${185 - 13 * i}" ry="5"/>`).join('')}
</svg></template>
<main id="stage">
  <header class="gallery-intro" data-screen-only>
    <h1>Prep That Deck</h1>
    <p>Explore fictional presentations on ${catalog.canvas.widthPx} × ${catalog.canvas.heightPx} pages. Compare the opening, evidence and decision. Style notes appear on screen only and do not print.</p>
  </header>
  ${sections.join('\n')}
</main>
<nav id="controls" aria-label="Slide navigation" data-screen-only>
  <span role="status" id="status"></span>
  <button id="bookmark" type="button" hidden>${glyph('M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4z')}<span></span></button>
  <button id="previous" aria-label="Previous slide">${glyph('M15 5l-7 7 7 7')}</button>
  <div id="meter"></div>
  <button id="next" aria-label="Next slide">${glyph('M9 5l7 7-7 7')}</button>
</nav>
<dialog id="overview" aria-labelledby="overview-title" data-screen-only>
  <form method="dialog">
    <h2 id="overview-title">All styles</h2>
    <fieldset id="compare" aria-label="Compare slide types">
      <label><input type="radio" name="example" value="cover">Covers</label>
      <label><input type="radio" name="example" value="evidence">Evidence</label>
      <label><input type="radio" name="example" value="decision">Decisions</label>
      <label id="compare-extra" hidden><input type="radio" name="example"><span></span></label>
    </fieldset>
    ${close}
  </form>
  <div id="choices"></div>
</dialog>
<dialog id="details" aria-label="Style details" data-screen-only>
  <form method="dialog"><strong>Style details</strong>${close}</form>
  <div class="copy"></div>
  <details class="credits">
    <summary>Font and icon licenses</summary>
    ${notices.map(([name, text]) => `<details><summary>${escapeHtml(name)}</summary><pre>${escapeHtml(text)}</pre></details>`).join('\n')}
  </details>
</dialog>
<dialog id="prompt" aria-labelledby="prompt-title" data-screen-only>
  <form method="dialog"><h2 id="prompt-title">Your style prompt</h2>${close}</form>
  <label>Copy this text into your agent's chat.<textarea readonly rows="5"></textarea></label>
</dialog>
<script>${viewer}</script>
</body></html>`;
try {
  await writeFile(outputPath, html, { flag: 'wx', mode: 0o600 });
} catch (error) {
  console.error(error.code === 'EEXIST'
    ? 'Preview destination already exists. Choose a new output file.'
    : `Could not write the preview (${error.code || 'unknown error'}).`);
  process.exit(1);
}
console.log(JSON.stringify({ presets: selected.map(item => item.id), pages: pageCount, fonts: families }));
