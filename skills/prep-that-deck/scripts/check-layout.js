(() => {
  const tolerance = 2;
  const overlapFraction = 0.6;
  const primaryFamily = /^(?:"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|[^,]+)/;
  const pages = [...document.querySelectorAll("[data-slide]")];
  const issues = [];
  const brokenImages = [];
  const label = element => element.id || element.getAttribute("aria-label") || element.tagName.toLowerCase();
  const hidden = new Map();
  const hiddenTree = element => {
    if (!element) return false;
    if (!hidden.has(element)) {
      const style = getComputedStyle(element);
      hidden.set(element, style.display === "none" || Number(style.opacity) === 0 ||
        style.contentVisibility === "hidden" || hiddenTree(element.parentElement));
    }
    return hidden.get(element);
  };
  const visible = element => {
    const visibility = getComputedStyle(element).visibility;
    return visibility !== "hidden" && visibility !== "collapse" && !hiddenTree(element);
  };
  const overlaps = (a, b) =>
    Math.min(a.right, b.right) - Math.max(a.left, b.left) > Math.max(tolerance, overlapFraction * Math.min(a.width, b.width)) &&
    Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > overlapFraction * Math.min(a.height, b.height);
  const outside = (rect, bounds) => rect.left < bounds.left - tolerance || rect.right > bounds.right + tolerance || rect.top < bounds.top - tolerance || rect.bottom > bounds.bottom + tolerance;
  const clips = value => ["hidden", "clip", "scroll", "auto"].includes(value);
  if (!pages.length) issues.push({ type: "no-pages" });
  for (const [index, page] of pages.entries()) {
    const pageNumber = index + 1;
    const bounds = page.getBoundingClientRect();
    if (!visible(page) || !bounds.width || !bounds.height) {
      issues.push({ page: pageNumber, type: "hidden-page" });
      continue;
    }
    const textBoxes = [];
    for (const element of [page, ...page.querySelectorAll("*")]) {
      if (element.closest("[data-screen-only], script, style, template, noscript, svg title, svg desc")) continue;
      const text = [...element.childNodes].filter(node => node.nodeType === Node.TEXT_NODE && node.textContent.trim());
      if (!visible(element)) {
        if (text.length) issues.push({ page: pageNumber, type: "hidden-text", element: label(element) });
        continue;
      }
      if (element instanceof HTMLImageElement && (!element.complete || !element.naturalWidth)) {
        brokenImages.push(element.alt || element.getAttribute("src"));
      }
      const rect = element.getBoundingClientRect();
      if ((!rect.width || !rect.height) && !text.length) continue;
      // Only artwork inside an explicitly identified crop may exceed its wrapper.
      const artwork = Boolean(element.closest("img, svg, canvas"));
      const croppedArtwork = artwork && Boolean(element.closest("[data-intentional-crop]"));
      if (!croppedArtwork && outside(rect, bounds)) {
        issues.push({ page: pageNumber, type: "outside-page", element: label(element) });
      }
      const style = getComputedStyle(element);
      if (!artwork && !element.hasAttribute("data-intentional-crop") &&
          ((clips(style.overflowX) && element.scrollWidth > element.clientWidth + tolerance) ||
           (clips(style.overflowY) && element.scrollHeight > element.clientHeight + tolerance))) {
        issues.push({ page: pageNumber, type: "overflow", element: label(element) });
      }
      // Text ranges catch clipped lines even when the element's own box fits.
      for (const child of text) {
        const range = document.createRange();
        range.selectNodeContents(child);
        const rectangles = [...range.getClientRects()].filter(box => box.width && box.height);
        if (!rectangles.length) continue;
        // Checking the whole stack can reject an unused fallback.
        const family = style.fontFamily.match(primaryFamily)?.[0] ?? style.fontFamily;
        const font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${family}`;
        if (!document.fonts.check(font, child.textContent)) {
          issues.push({ page: pageNumber, type: "font-not-loaded", element: label(element), font });
        }
        const conflict = textBoxes.find(previous => rectangles.some(box => overlaps(previous.box, box)));
        if (conflict) {
          issues.push({ page: pageNumber, type: "text-overlap", element: label(element), other: label(conflict.element) });
        }
        for (const box of rectangles) textBoxes.push({ box, element });
        if (rectangles.some(textRect => outside(textRect, bounds))) {
          issues.push({ page: pageNumber, type: "text-outside-page", element: label(element) });
        }
        let checkBackground = true;
        for (let ancestor = element; ancestor && ancestor !== page.parentElement; ancestor = ancestor.parentElement) {
          const ancestorStyle = getComputedStyle(ancestor);
          if (checkBackground) {
            const { backgroundColor, backgroundImage, position } = ancestorStyle;
            if (backgroundImage === "none" && style.color === backgroundColor) {
              issues.push({ page: pageNumber, type: "text-matches-background", element: label(element) });
            }
            // A positioned label can sit on a sibling panel instead of its parent.
            checkBackground = backgroundImage === "none" && backgroundColor === "rgba(0, 0, 0, 0)" &&
              position !== "absolute" && position !== "fixed";
          }
          if (ancestorStyle.clipPath !== "none") {
            issues.push({ page: pageNumber, type: "text-clip-path", element: label(element), container: label(ancestor) });
            break;
          }
          const clipX = clips(ancestorStyle.overflowX);
          const clipY = clips(ancestorStyle.overflowY);
          if (!clipX && !clipY) continue;
          const clip = ancestor.getBoundingClientRect();
          const clipped = rectangles.some(textRect =>
            (clipX && (textRect.left < clip.left - tolerance || textRect.right > clip.right + tolerance)) ||
            (clipY && (textRect.top < clip.top - tolerance || textRect.bottom > clip.bottom + tolerance)));
          if (clipped) {
            issues.push({ page: pageNumber, type: "clipped-text", element: label(element), container: label(ancestor) });
            break;
          }
        }
      }
    }
  }
  const fonts = [...document.fonts].map(font => ({ family: font.family, weight: font.weight, status: font.status }));
  return {
    pages: pages.length,
    issues,
    brokenImages,
    fonts,
    unverified: ["rendered-fonts", "print-backgrounds", "exported-pdf"],
    ok: pages.length > 0 && !issues.length && !brokenImages.length,
  };
})()
