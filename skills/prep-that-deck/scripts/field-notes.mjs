// One set of fictional trail details supplies the spreads, comparison and narrow pages.
export const trails = [
  {
    name: 'Cedar Ridge', distance: '6.4 km', climb: '340 m', time: '2 h 30',
    lead: 'A long climb through cedar groves opens onto a ridge above the valley.',
    detail: 'The final stretch leaves the trees for a broad view of the peaks.',
  },
  {
    name: 'Mirror Lake', distance: '3.2 km', climb: '60 m', time: '1 h',
    lead: 'A short loop follows the water from the old footbridge to a quiet cove.',
    detail: 'The clearest reflection is on the still water beyond the reeds.',
  },
];

const pine = (x, y, scale) => `<path transform="translate(${x} ${y}) scale(${scale})" d="M-3 0v-25l-27 5 15-18-12 3 16-23-11 5 14-21-10 4 11-19-6 2L0-118 12-87l-6-2 12 19-11-4 14 21-10-5 15 23-11-3 15 18-27-5V0z"/>`;

function panorama(lake) {
  const trees = Array.from({ length: 34 }, (_, i) =>
    pine(4 + i * 15, 432 - 75 * Math.cos(i / 6), (0.26 + (i * 11 % 19) / 44).toFixed(2))).join('');
  return `<svg class="guide-view" aria-hidden="true" viewBox="0 0 500 520">
    <rect width="500" height="520" fill="${lake ? '#c4d8d4' : '#efcf9d'}"/>
    <circle cx="${lake ? 326 : 156}" cy="138" r="65" fill="${lake ? '#fff2c6' : '#e56538'}"/>
    <path d="M0 208 70 176 115 213 198 166 295 246 403 129 500 186V520H0Z" fill="${lake ? '#8caeaa' : '#d5a16f'}"/>
    <path d="M0 292 82 202 149 254 193 211 262 118 305 172 321 165 405 259 472 196 500 202V520H0Z" fill="${lake ? '#507f7e' : '#936a4f'}"/>
    <path d="M82 202 149 254 86 225 66 236ZM193 211 262 118 305 172 321 165 375 226 320 187 313 205 280 170 264 193 258 161 232 202 229 191Z" fill="#fcf0d7"/>
    <path d="M0 246 92 262 167 300 293 270 406 225 500 239V520H0Z" fill="#557767"/>
    <path d="M0 274Q203 378 340 319L500 255V520H0Z" fill="#365c4e"/>
    <g fill="#254b42">${trees}</g>
    ${lake ? `<path d="M0 347Q190 329 500 346V520H0Z" fill="#8db7b3"/>
      <path d="M0 347L190 366 250 352 348 382 500 346Z" fill="#639290"/>
      <path d="M98 392h164m-131 17h78m103-54h48m-60 13h82m-109 22h114m-72 19h40m-172 31h108m-73 12h44" fill="none" stroke="#f7e6bf" stroke-width="4"/>` :
      `<path d="M0 389Q110 345 292 365L500 327V520H0Z" fill="#c58a50"/>
      <path d="M289 364Q129 396 254 402T229 520H365Q462 419 285 401T289 364Z" fill="#f3cf89"/>`}
    <g fill="#142f2c">
      <path d="M0 408 128 434 185 492 329 510 409 452 500 423V520H0Z"/>
      ${pine(32,450,1.8)}${pine(93,474,1.45)}${pine(139,481,.76)}
      ${pine(455,487,1.9)}${pine(406,485,1.1)}${pine(362,511,.72)}
    </g>
    <path d="M281 78q11 0 15 7 4-8 15-10m12 21q7-1 11 5 4-7 12-9" fill="none" stroke="#254b42" stroke-width="3"/>
  </svg>`;
}

const foil = `<svg aria-hidden="true" viewBox="0 0 300 276" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round">
  <path d="M27 227V137a123 123 0 0 1 246 0v90Z"/>
  <path d="M34 227V137a116 116 0 0 1 232 0v90"/>
  <circle cx="107" cy="99" r="22" fill="currentColor"/>
  <path d="m34 164 38-28 18 14 34-28 8 3 37-46 19 25 8-4 41 54 29-13M88 181l37-58m11 44 33-88m6 64-6-64m40 69-13-48M90 150l17 12m80-57-2 17-13-19-9 11-3-16-18 29-8-4M33 190q36-20 88-16t83-21l62 19"/>
  <path d="M46 205q31-21 110-19t-38 23q-25 5 13 18m50-50q65-1 2 23-44 16 14 27"/>
  <g fill="currentColor" stroke="none">${pine(66,227,.63)}${pine(98,227,.38)}${pine(220,227,.78)}${pine(247,227,.55)}</g>
  <path d="M54 251h78m36 0h78m-96-12 3 9 8 3-8 3-3 9-3-9-8-3 8-3Z"/>
</svg>`;

export function fieldCover() {
  return `<div class="guide-book" aria-hidden="true">
    <div class="guide-cloth"><span>Juniper<br>Park</span>${foil}<small>Walking guide</small></div>
  </div>
  <div class="cover-copy">
    <p class="series">Field Notes &nbsp; / &nbsp; Walking guide</p>
    <div><h1>Weekend<br>trails.</h1><p class="deck-lead">Two walks from the same trailhead. How far do you want to go?</p></div>
    <p class="edition">Juniper Park &nbsp; / &nbsp; Fictional guide</p>
  </div>`;
}

export function fieldPages(icons) {
  const routes = trails.map((trail, index) => `<div class="guide-page">
    <p class="guide-label">Juniper Park &nbsp; / &nbsp; Route 0${index + 1}</p>
    <div><h1>${trail.name}</h1><p class="guide-lead">${trail.lead}</p></div>
    <dl>${[['Distance', trail.distance], ['Ascent', trail.climb], ['Time', trail.time]].map(([label, value]) =>
      `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>
  </div>
  <figure class="guide-plate">${panorama(index === 1)}
    <figcaption>${index ? 'The cove beyond the footbridge' : 'The lookout above the cedars'}</figcaption>
  </figure>`);
  return [...routes, `<div class="guide-page">
    <p class="guide-label">Juniper Park &nbsp; / &nbsp; Trail comparison</p>
    <div><h1>Which<br>walk?</h1><p class="guide-lead">Allow an extra 90 minutes for the ridge. For a shorter walk, take the lake loop.</p></div>
    <p class="guide-label">${icons['list-checks']} Fictional route estimates</p>
  </div>
  <div class="guide-routes">${trails.map((trail, i) => `<div>
    <h2>${trail.name}</h2>
    <p>${trail.distance} &nbsp; / &nbsp; ${trail.time}</p>
    <div class="guide-track" aria-hidden="true"><span style="width:${i ? 50 : 100}%"></span></div>
  </div>`).join('')}<p>Line length shows distance.</p></div>`];
}
