// Each opener uses the same workshop brief and the preset's own visual language.
// Draw in slide coordinates so that the artwork also prints without external files.
const repeat = (count, draw) => Array.from({ length: count }, (_, index) => draw(index)).join('');
const disc = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const rays = (x, y, count, radius, length, weight, color) => repeat(count, i =>
  `<path transform="rotate(${360 * i / count} ${x} ${y})" d="M${x} ${y - radius}v-${length}" stroke="${color}" stroke-width="${weight}"/>`);
const sun = (x, y, r, color) => `<path d="M${x - r} ${y}a${r} ${r} 0 0 1 ${2 * r} 0Z" fill="${color}"/>`;
const accent = 'var(--accent)';
const ink = 'var(--ink)';
const highlight = 'var(--highlight)';

const openers = {
  'studio': {
    title: 'Making<br>time.',
    lead: 'Could we hold one workshop in the evening?',
    art: '',
  },
  'keynote': {
    title: 'After work.',
    lead: 'A workshop for the end of the day.',
    art: '',
  },
  'showcase': {
    title: 'One photo.<br>Two crops.',
    lead: 'Save square and wide versions without changing the original.',
    art: `<rect x="640" y="34" width="606" height="652" rx="38" fill="var(--tint)"/>
      ${repeat(8, i=>`<circle cx="943" cy="360" r="${216+i*12}" fill="none" stroke="${accent}" opacity="${.27-i*.025}" stroke-width="1.5"/>`)}
      <g transform="translate(782 80) rotate(9 161 280)">
        <rect width="322" height="560" rx="46" fill="${ink}"/>
        <rect x="9" y="9" width="304" height="542" rx="38" fill="var(--surface)"/>
        <rect x="120" y="20" width="82" height="20" rx="10" fill="${ink}"/>
        <foreignObject x="29" y="89" width="264" height="264"><div class="show-photo"></div></foreignObject>
        <path d="M117 89v264m88-264v264M29 177h264M29 265h264" stroke="white" stroke-opacity=".6" stroke-width="1.5"/>
        <g font-family="var(--font-body)" fill="${ink}" font-size="18">
          <text x="161" y="66" text-anchor="middle" font-weight="600" font-size="21">Crop photo</text>
          <rect x="29" y="371" width="122" height="48" rx="14" fill="var(--tint)" stroke="${accent}" stroke-width="2"/>
          <rect x="171" y="371" width="122" height="48" rx="14" fill="var(--surface)" stroke="var(--border)" stroke-width="2"/>
          <text x="90" y="401" text-anchor="middle" fill="${accent}" font-weight="600">Square</text>
          <text x="232" y="401" text-anchor="middle">Wide</text>
          <rect x="29" y="450" width="264" height="58" rx="29" fill="${accent}"/>
          <text x="161" y="486" fill="var(--surface)" text-anchor="middle" font-weight="600">Save a copy</text>
        </g>
        <rect x="116" y="531" width="90" height="5" rx="2.5" fill="${ink}"/>
      </g>`,
  },
  'boardroom': {
    title: 'An evening<br>pilot',
    lead: 'A request to plan one session before committing funds.',
    art: `<path fill="var(--tint)" d="M715 0h565v720H715z"/>
      <path fill="${ink}" d="M715 720V392L1280 28v692Z"/>
      ${repeat(12,i=>{
        const x = 745+i*46;
        const y = 376-i*29.64;
        return `<path fill="var(--tint)" d="M${x} ${y}l15 23V720h-15Z"/>
          <path fill="var(--surface)" d="M${x+15} ${y+23}l7-4.5V720h-7Z"/>
          <path stroke="var(--muted)" d="M${x+28} ${y+60}V720"/>`;
      })}
      <path fill="${accent}" d="M715 720V536l565 147v37Z"/>
      <path stroke="var(--surface)" d="M715 550l565 147"/>`,
  },
  'clear-brief': {
    title: 'An evening<br>workshop',
    lead: 'Should we try a later start for one session?',
    art: `<path fill="var(--brand-pale,#def1e9)" d="M698 0h582v720H698z"/>
      ${sun(989, 382, 224, accent)}
      ${repeat(10, i => {
        const w = Math.sqrt(224 ** 2 - (i * 22) ** 2);
        return `<path d="M${989-w} ${404+i*22}h${w*2}" stroke="${accent}" stroke-width="${17-i*1.5}"/>`;
      })}`,
  },
  'mono-brief': {
    title: 'A later<br>start.',
    lead: 'What would it take to run a workshop in the evening?',
    art: `<path d="M648 0h632v720H648z" fill="${highlight}"/>
      ${rays(966,360,60,231,21,3,ink)}${rays(966,360,12,212,40,8,ink)}
      <path d="M966 170v190l-119 69" fill="none" stroke="${ink}" stroke-width="14"/>
      ${disc(966,360,19,ink)}${disc(966,360,6,highlight)}`,
  },
  'monochrome-grid': {
    title: 'Open<br>late?',
    artOffset: -640,
    lead: 'One workshop. A different time of day.',
    art: `<path d="M640 0h640v720H640z" fill="${ink}"/>
      ${repeat(9,i=>{
        const x = 770 + i % 3 * 190, y = 170 + Math.floor(i/3) * 190;
        const radius = Math.abs(4 - i) * 20.5;
        return `<circle cx="${x}" cy="${y}" r="82" stroke="white" stroke-width="2" fill="none"/>
          <path d="M${x} ${y-82}a82 82 0 0 1 0 164a${radius} 82 0 0 ${i<4?0:1} 0 -164" fill="white"/>`;
      })}`,
  },
  'orange-white': {
    title: 'Stay a little later.',
    lead: 'The case for a single evening workshop.',
    art: `${rays(640,241,36,103,83,9,highlight)}
      ${disc(640,241,85,highlight)}
      <path d="M640 178v63l-54 31" stroke="white" stroke-width="13" fill="none"/>
      ${disc(640,241,10,'white')}`,
  },
  'navy-orange': {
    title: 'After<br>hours',
    lead: 'Should we add an evening session to the workshop schedule?',
    art: `${repeat(7,i=>`<circle cx="935" cy="360" r="${286-i*38}" stroke="${highlight}" stroke-width="${25-i*3}" fill="none" stroke-dasharray="${(286-i*38)*5} 2000" transform="rotate(${i*30-88} 935 360)"/>`)}
      ${disc(935,360,30,highlight)}`,
  },
  'editorial-review': {
    title: 'The night<br>edition',
    lead: 'What we learned from the May workshops.',
    art: `<path fill="var(--cobalt)" d="M700 0h580v720H700z"/>
      ${disc(990,333,237,highlight)}
      <path fill="var(--coral)" d="M700 720V360h580v360z"/>
      ${repeat(7, i=>`<path d="M${700+i*82.86} 720V360l82.86 360z" fill="${ink}"/>`)}`,
  },
  'technical-notes': {
    title: 'A plan for<br>one evening',
    lead: 'How to test a later workshop before opening registration.',
    art: `<g stroke="white" fill="none">
      ${repeat(15,i=>`<path opacity=".14" d="M${632+i*40} 80v560M632 ${80+i*40}h560"/>`)}
      ${repeat(7,i=>`<path stroke-width="2" d="M${698+i*29} ${583-i*14}v-261a121 121 0 1 1 242 0v261z"/>`)}
      <path stroke-dasharray="9 6" d="M820 60v593M606 322h608M698 583l174-84m68 84 174-84"/>
      <path stroke-width="2" d="M698 607v27m242-27v27m-242-14h242m-250 8 16-16m226 16 16-16"/>
      </g>`,
  },
  'bold-story': {
    title: 'What if we<br>stayed late?',
    crop: true,
    lead: 'A workshop for the hours after work.',
    art: `${disc(965,310,236,accent)}
      <path d="M589 507Q792 222 1040 384T1280 270V720H589Z" fill="var(--surface)"/>
      ${repeat(19,i=>`<path d="M0 ${653+i*14}Q220 ${582+i*12} 452 ${624+i*12} C680 ${661+i*14} 712 ${261+i*13} 991 ${376+i*15} S1220 ${348+i*16} 1280 ${290+i*20}" fill="none" stroke="${accent}" stroke-width="2"/>`)}`,
  },
  'data-room': {
    title: 'The evening<br>question',
    lead: 'What 19 feedback forms can tell us about a later workshop.',
    art: `<rect x="680" width="600" height="720" fill="${accent}"/>
      ${repeat(10,i=>`<g transform="translate(${732+i*16} ${194-i*11})"><rect width="351" height="434" rx="4" fill="var(--tint)" stroke="${accent}" stroke-width="3"/>
      ${i===9 ? `<path d="M30 41h134M30 70h68" stroke="${accent}" stroke-width="9"/>
      ${repeat(19,j=>`<path d="M30 ${140+j*13}h290" stroke="${j<15 ? accent : 'var(--neutral)'}" stroke-width="${j<15?7:2}"/>`)}` : ''}</g>`)}`,
  },
  'warm-workshop': {
    title: 'Meet at<br>sundown',
    artOffset: -600,
    lead: 'Which workshop would you come to in the evening?',
    art: `<path d="M685 638V339a255 255 0 1 1 510 0v299Z" fill="var(--brand-pale,#f6d0a5)"/>
      ${disc(958,301,124,'var(--surface)')}
      <path d="M685 638V369Q808 315 975 437T1195 541V638Z" fill="var(--brand-mid,#c46038)"/>
      <path d="M685 638V507Q794 529 940 425T1195 380V638Z" fill="var(--brand,#8c3d25)"/>
      <path d="M685 638V590Q765 507 954 508T1195 574V638Z" fill="var(--brand-ink,#432c24)"/>`,
  },
  'brutalist-cyberpunk': {
    title: 'NIGHT<br>SHIFT',
    lead: 'A proposal for one evening workshop.',
    art: `<path d="M744 0h536v720H604Z" fill="${accent}"/>
      ${repeat(11,i=>`<path d="M${813-i*12} ${97+48*i}h367l-52 32H${761-i*12}Z" fill="var(--surface)"/>`)}`,
  },
  'signal': {
    title: 'Room for an evening',
    lead: 'A closer look at the workshop schedule.',
    art: `${['#d8d3ca','#bab6ae','#82817b','#464641','#242620','var(--brand,#b54c2d)'].map((fill,i)=>
      `<ellipse cx="${196+i*177}" cy="443" rx="132" ry="132" fill="${fill}"/>`).join('')}`,
  },
};

export function cover(id, name) {
  const { title, lead, art, crop, artOffset = 0 } = openers[id];
  return `<svg class="cover-art"${crop ? ' data-intentional-crop' : ''} aria-hidden="true" viewBox="0 0 1280 720"><g transform="translate(${artOffset} 0)">${art}</g></svg>
    <div class="cover-copy">
      <p class="series">${id === 'showcase' ? 'Photo editor &nbsp; / &nbsp; Crop tool' : 'Community workshops &nbsp; / &nbsp; May'}</p>
      <div><h1>${title}</h1><p class="deck-lead">${lead}</p></div>
      <p class="edition">${name} &nbsp; / &nbsp; Fictional study</p>
    </div>`;
}
