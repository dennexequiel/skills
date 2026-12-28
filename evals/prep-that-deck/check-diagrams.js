// Run on the full gallery in print mode so every diagram uses its authored dimensions.
(() => {
  const issues = [];
  const rect = element => element.getBoundingClientRect();
  const centerX = element => rect(element).left + rect(element).width / 2;
  const centerY = element => rect(element).top + rect(element).height / 2;
  const slide = selector => document.querySelector('[data-slide] ' + selector);
  const aligned = (name, ...coordinates) => {
    const delta = Math.max(...coordinates) - Math.min(...coordinates);
    if (!Number.isFinite(delta) || delta > 0.5) issues.push({ name, delta });
  };

  const route = slide('.route');
  const arrows = route.querySelectorAll('.link .arrow');
  aligned('Clear Brief steps and arrows', ...[...route.querySelectorAll('.step, .link .arrow')].map(centerY));
  if (arrows.length !== 2 || rect(route.querySelector('.tag')).bottom >= rect(arrows[1]).top) {
    issues.push({ name: 'Clear Brief approval label and arrows' });
  }

  const flow = slide('.blueprint-flow');
  const merge = flow.querySelector('.merge');
  const branches = rect(merge.querySelector('path'));
  const inputs = flow.querySelectorAll('.input');
  aligned('Blueprint upper input', branches.top, centerY(inputs[0]));
  aligned('Blueprint lower input', branches.bottom, centerY(inputs[1]));
  aligned('Blueprint approval', centerY(merge), centerY(flow.querySelector('.approval-node')),
    centerY(flow.querySelector('.arrow')), centerY(flow.querySelector('.release-node')));

  const map = slide('.signal-map');
  if (map.scrollHeight > map.clientHeight + 1) issues.push({ name: 'Signal map overflow' });
  const [left, right, down] = map.querySelectorAll('path');
  const hub = map.querySelector('.signal-map-center');
  aligned('Signal horizontal branches', centerY(hub), centerY(left), centerY(right),
    centerY(map.querySelector('.signal-map-left')), centerY(map.querySelector('.signal-map-right')));
  aligned('Signal lower branch', centerX(hub), centerX(down), centerX(map.querySelector('.signal-map-bottom')));
  for (const row of slide('.signal-responses').children) {
    aligned('Signal response', centerY(row.querySelector('.signal-issue')), centerY(row.querySelector('.arrow')),
      centerY(row.querySelector('.signal-action')));
  }
  const stages = slide('.signal-stages').children;
  const groups = slide('.signal-stage-groups').children;
  for (const [index, first, last] of [[0, 0, 1], [1, 2, 3], [2, 4, 4]]) {
    aligned('Signal phase start', rect(groups[index]).left, rect(stages[first]).left);
    aligned('Signal phase end', rect(groups[index]).right, rect(stages[last]).right);
  }
  for (const row of slide('.signal-bars').children) {
    const value = row.querySelector('strong');
    aligned('Signal chart label', centerY(value), centerY(row.querySelector('.signal-track')));
    if (value.scrollWidth > value.clientWidth) issues.push({ name: 'Signal value overflow' });
  }

  const path = document.querySelector('[data-slide][data-preset="warm-workshop"] .path');
  const bounds = rect(path);
  const line = getComputedStyle(path, '::before');
  const steps = [...path.children].map(step => {
    const marker = step.querySelector('.n');
    const markerCenter = centerX(marker);
    const cardCenter = centerX(step.querySelector('.card'));
    aligned('Clay milestone and card', markerCenter, cardCenter);
    aligned('Clay milestone and line', centerY(marker), bounds.top + parseFloat(line.top) + parseFloat(line.height) / 2);
    return { markerCenter, cardCenter };
  });
  const lineStart = bounds.left + parseFloat(line.left);
  const lineEnd = bounds.right - parseFloat(line.right);
  aligned('Clay first milestone', lineStart, steps[0].markerCenter);
  aligned('Clay final milestone', lineEnd, steps.at(-1).markerCenter);

  const timeline = slide('.keynote-line').children;
  for (const item of [...timeline].slice(0, -1)) {
    const dot = getComputedStyle(item, '::before');
    const link = getComputedStyle(item, '::after');
    aligned('Keynote timeline', parseFloat(dot.top) + parseFloat(dot.height) / 2,
      parseFloat(link.top) + parseFloat(link.height) / 2);
    aligned('Keynote milestone', rect(item).left + parseFloat(link.left) + parseFloat(link.width),
      rect(item.nextElementSibling).left);
  }
  return { issues, stepperGeometry: { steps, lineStart, lineEnd } };
})()
