import { trails } from './field-notes.mjs';
export const extraLayouts = {
  timeline: 'Timeline',
  architecture: 'Architecture',
  pricing: 'Pricing',
  testimonial: 'Testimonial',
  'before-after': 'Before and after',
  walkthrough: 'Walkthrough',
};

export function layoutTemplates(facts, presets) {
  const { evening, forms, notEvening, sessions, entries } = facts;
  const sequence = (type, steps) => `<ol class="sequence ${type}">${steps.map(([label, title, body]) =>
    `<li><span>${label}</span><strong>${title}</strong><p>${body}</p></li>`).join('')}</ol>`;
  const examples = {
    cover: ['', '', 'One proposed session. The decision is whether to plan it.'],
    evidence: [
      'A later start has support',
      `<div class="result"><strong>${evening} / ${forms}</strong><p>returned forms asked for an evening option. ${notEvening} did not.</p></div>`,
      'The forms measure interest. Only a trial can tell us how many people will attend.',
    ],
    decision: [
      'Plan one evening trial',
      sequence('sample-path', [['01', 'Choose', 'Pick a topic and time.'], ['02', 'Check', 'Confirm costs and test mobile booking.'], ['03', 'Open', 'Announce after approval.']]),
      'Approve planning only. The budget needs a separate decision.',
    ],
    timeline: [
      'A possible schedule',
      sequence('sample-path', [['Week 1', 'Scope', 'Find a host and venue.'], ['Week 2', 'Review', 'Check cost and booking.'], ['Week 3', 'Invite', 'Open after approval.']]),
      'Illustrative timing. The venue and budget are still open.',
    ],
    architecture: [
      'How a booking reaches the register',
      sequence('sample-path', [['Request', 'Mobile form', 'Send the time slot.'], ['Validation', 'Booking service', 'Check availability.'], ['Storage', 'Register', 'Record the reservation.']]),
      'Proposed system. A full session returns a choice of other times.',
    ],
    pricing: [
      'Compare two venue quotes',
      `<table><caption>Illustrative estimates in USD</caption><thead><tr><th>Venue</th><th>Room</th><th>Other</th><th>Total</th></tr></thead>
      <tbody><tr><td>Library</td><td>$40</td><td>$220</td><td>$260</td></tr><tr><td>Studio</td><td>$120</td><td>$220</td><td>$340</td></tr></tbody></table>`,
      'The studio costs $80 more. Confirm availability before committing funds.',
    ],
    testimonial: [
      'Why the time matters',
      '<blockquote>"If the class started at six, I could come straight from work."</blockquote>',
      'Fictional example of a quote layout. No participant testimony was collected.',
    ],
    'before-after': [
      'Show the time before booking',
      sequence('comparison', [['Before', 'Choose a date', 'The time appears after sign-in.'], ['After', 'Choose a session', 'The date and time appear together.']]),
      'Proposed revision. Test whether people notice the evening slot.',
    ],
    walkthrough: [
      'Reserve a place by phone',
      sequence('sample-path', [['01', 'Find a session', 'Choose the evening slot.'], ['02', 'Review', 'Check time and venue.'], ['03', 'Confirm', 'Look for a booking number.']]),
      'Proposed flow. Check that a failed booking lets the user try again.',
    ],
    'part-to-whole': [
      'Interest in an evening slot',
      `<div class="result"><strong>${Math.round(evening / forms * 100)}%</strong><p>${evening} of ${forms} forms asked for evenings. ${notEvening} did not.</p></div>`,
      'The percentage is rounded to the nearest whole number.',
    ],
    planning: [
      'Before booking opens',
      sequence('sample-path', [['01', 'Arrange', 'Set a time and venue.'], ['02', 'Test', 'Try booking on a phone.'], ['03', 'Approve', 'Confirm the plan and cost.']]),
      'Wait for sign-off before announcing the session.',
    ],
    'issues-and-actions': [
      'Two questions to resolve',
      sequence('comparison', [['Repeat visits', 'Count people once', 'Record unique attendance at the trial.'], ['Phone access', 'Test the form', 'Try a booking on a small screen.']]),
      'Neither check has taken place yet.',
    ],
  };
  const notes = {
    evidence: `May's ${sessions} sessions logged ${entries} visits. Repeat visits mean we cannot calculate a response rate.`,
    decision: 'Ask the venue for a written quote before requesting funds.',
    timeline: 'Compare bookings with attendance before setting another date.',
    architecture: 'If the connection drops, check the register before submitting a second request.',
    pricing: 'Other costs include $160 for the facilitator and $60 for materials in both scenarios.',
    testimonial: 'For the pilot, ask what made it easier or harder to attend.',
    'before-after': 'Ask someone to find a session that starts after work. Record where they look first.',
    walkthrough: 'Keep the time and venue visible while the visitor reviews the booking.',
    'part-to-whole': 'Each form counts once. The share describes only people who returned a form.',
    planning: 'If the room is unavailable, revisit the proposed date before inviting people.',
    'issues-and-actions': 'Record failed bookings separately from cancellations and no-shows.',
  };
  function render(pages, series, prefix = '', annotations = {}) {
    return Object.entries(pages).map(([id, [title, content, note, detail = annotations[id]]]) => `<template id="sample-${prefix}${id}">
    <div class="sample">
      <div class="sample-series"><span></span> / ${series}</div>
      <h1>${title}</h1>${content}
      <div class="sample-note">${note}</div>
      ${detail ? `<template><p class="reading-note">${detail}</p></template>` : ''}
    </div>
  </template>`).join('\n');
  }

  // A custom canvas keeps the subject of the chosen presentation, including optional slides.
  const templates = [];
  if (presets.some(preset => !['field-notes', 'showcase'].includes(preset.id))) {
    templates.push(render(examples, 'Fictional workshops', '', notes));
  }
  const path = steps => sequence('sample-path', steps);
  const compare = steps => sequence('comparison', steps);
  if (presets.some(preset => preset.id === 'field-notes')) {
    const route = trail => [
      trail.name,
      `<div class="result"><strong>${trail.distance}</strong><p>${trail.climb} ascent · ${trail.time}</p></div>`,
      trail.lead, trail.detail,
    ];
    templates.push(render({
      cover: ['', '', ''],
      evidence: route(trails[0]),
      lake: route(trails[1]),
      decision: [
        'Which walk?',
        compare(trails.map(trail => [trail.time, trail.name, `${trail.distance} · ${trail.climb} ascent`])),
        'Allow an extra 90 minutes for the ridge.',
        'Both walks start and end at the same trailhead.',
      ],
      timeline: [
        'Morning at the lake',
        path([['09:00', 'Trailhead', 'Follow the stream.'], ['09:30', 'Cove', 'Look for the reeds.'], ['10:00', 'Trailhead', 'Cross the old bridge.']]),
        'Allow an hour for the loop.', 'Add time for stops along the water.',
      ],
      architecture: [
        'How the paths connect',
        path([['Start', 'Trailhead', 'Follow the stream.'], ['Fork', 'Bridge', 'Choose lake or ridge.'], ['Return', 'Trailhead', 'Both paths lead back here.']]),
        'The bridge is the last shared landmark.', 'The ridge path climbs above the trees.',
      ],
      pricing: [
        'Day passes',
        compare([['Single', '$6', 'One walker.'], ['Group', '$20', 'Up to four walkers.']]),
        'Illustrative prices in USD.', 'For four people, a group pass saves $4.',
      ],
      testimonial: [
        'From a walking journal',
        '<blockquote>"At the bend in the path, the whole mountain appeared in the water."</blockquote>',
        'Fictional journal entry.', 'The bend is just beyond the footbridge.',
      ],
      'before-after': [
        'Where the view opens up',
        compare([['Below', 'Cedar grove', 'A shaded path along the stream.'], ['Above', 'Open ridge', 'A clear view of the peaks.']]),
        'The ridge trail crosses the tree line.', 'The lake loop stays close to the water.',
      ],
      walkthrough: [
        'Follow the lake loop',
        path([['01', 'Stream', 'Walk to the footbridge.'], ['02', 'Shore', 'Follow the water to the cove.'], ['03', 'Return', 'Cross the old bridge.']]),
        'The loop ends at the trailhead.', 'The right fork leads uphill to the ridge.',
      ],
    }, 'Fictional guide', 'field-notes-'));
  }
  if (presets.some(preset => preset.id === 'showcase')) {
    templates.push(render({
      cover: ['', '', ''],
      evidence: [
        'What fits in the frame?',
        '<div class="result"><strong>1:1 or 16:9</strong><p>A square keeps more of the vase. A wide crop draws attention to the handles.</p></div>',
        'Both crops start with the same portrait.', 'The original photo has a 2:3 aspect ratio.',
      ],
      decision: [
        'Can people find both?',
        path([['01', 'Ask', 'Make a wide copy.'], ['02', 'Observe', 'Watch which button they choose.'], ['03', 'Check', 'Find both files in the album.']]),
        'Record where people hesitate.', 'This is a proposed usability test.',
      ],
      timeline: [
        'From sketch to test',
        path([['Monday', 'Sketch', 'Draw two button labels.'], ['Tuesday', 'Build', 'Connect the album and editor.'], ['Friday', 'Test', 'Ask people to save a copy.']]),
        'Proposed design schedule.', 'Revise the label if people expect to overwrite their photo.',
      ],
      architecture: [
        'Where the copy goes',
        path([['Read', 'Album', 'Load the portrait.'], ['Edit', 'Crop tool', 'Set the frame.'], ['Write', 'New file', 'Save the crop to the album.']]),
        'The editor writes a separate file.', 'The original stays in the album at full size.',
      ],
      pricing: [
        'Choose an export size',
        compare([['Free', 'Web', 'Up to 1,200 pixels.'], ['$5 once', 'Print', 'Full resolution.']]),
        'Illustrative prices in USD.', 'Both options preserve the original photo.',
      ],
      testimonial: [
        'Why keep a copy?',
        '<blockquote>"I need a square for the shop and a wide shot for the banner."</blockquote>',
        'Fictional example from a pottery studio.', 'The photographer can make both crops from a single file.',
      ],
      'before-after': [
        'Will I lose the original?',
        compare([['Before', 'Save', 'Which file will change?'], ['After', 'Save a copy', 'The crop gets its own file.']]),
        'The button names the result.', 'Ask what people expect to see in their album.',
      ],
      walkthrough: [
        'From one photo to two files',
        path([['01', 'Pick a photo', 'Choose the vase.'], ['02', 'Crop', 'Select Square and save a copy.'], ['03', 'Check', 'Find both files in the album.']]),
        'The full portrait sits beside the square copy.', 'Repeat with Wide for a banner.',
      ],
    }, 'Fictional photo editor', 'showcase-'));
  }
  return templates.join('\n');
}
