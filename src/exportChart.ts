import { shortModelName } from './palette';

const SVG_NS = 'http://www.w3.org/2000/svg';
const imageDataUrlCache = new Map<string, string | null>();

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

function getThemeVars(): Record<string, string> {
  const cs = getComputedStyle(document.documentElement);
  const get = (name: string, fallback: string) => cs.getPropertyValue(name).trim() || fallback;
  return {
    '--ink': get('--ink', '#000000'),
    '--ground': get('--ground', '#f0f0f0'),
    '--sheet': get('--sheet', '#ffffff'),
    '--green': get('--green', '#00ff00'),
    '--line': get('--line', '#a5a5a5'),
    '--line-soft': get('--line-soft', '#dcdcdc'),
    '--muted': get('--muted', '#505050'),
    '--soft': get('--soft', '#767676'),
    '--mono': '"IBM Plex Mono", ui-monospace, Menlo, monospace',
    '--serif': '"Newsreader", Georgia, serif',
  };
}

function resolveVarsInString(val: string, vars: Record<string, string>): string {
  return val.replace(/var\((--[a-zA-Z0-9-]+)\)/g, (_, name: string) => vars[name] || '#000000');
}

function resolveVarsInTree(root: Element, vars: Record<string, string>) {
  const walk = (el: Element) => {
    for (const attr of Array.from(el.attributes)) {
      if (attr.value.includes('var(--')) {
        el.setAttribute(attr.name, resolveVarsInString(attr.value, vars));
      }
    }
    for (const child of Array.from(el.children)) {
      walk(child);
    }
  };
  walk(root);
}

async function fetchProxiedDataUrl(url: string): Promise<string | null> {
  if (imageDataUrlCache.has(url)) {
    return imageDataUrlCache.get(url) ?? null;
  }
  try {
    const res = await fetch(`/api/image-proxy?url=${encodeURIComponent(url)}`);
    if (!res.ok) {
      imageDataUrlCache.set(url, null);
      return null;
    }
    const data = (await res.json()) as { dataUrl?: string };
    const result = data.dataUrl ?? null;
    imageDataUrlCache.set(url, result);
    return result;
  } catch {
    imageDataUrlCache.set(url, null);
    return null;
  }
}

async function inlineExternalImages(root: Element): Promise<void> {
  const images = Array.from(root.querySelectorAll('image'));
  await Promise.all(
    images.map(async (img) => {
      const href = img.getAttribute('href') || img.getAttributeNS('http://www.w3.org/1999/xlink', 'href');
      if (!href || href.startsWith('data:')) return;
      const dataUrl = await fetchProxiedDataUrl(href);
      if (dataUrl) {
        img.setAttribute('href', dataUrl);
        img.removeAttributeNS('http://www.w3.org/1999/xlink', 'href');
      } else {
        img.remove();
      }
    }),
  );
}

function createSvgEl<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number>,
  text?: string,
): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  if (text !== undefined) el.textContent = text;
  return el;
}

function serializeSvg(svg: SVGSVGElement): string {
  svg.setAttribute('xmlns', SVG_NS);
  svg.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
  return '<?xml version="1.0" encoding="UTF-8"?>\n' + new XMLSerializer().serializeToString(svg);
}

async function svgMarkupToPngBlob(svgMarkup: string, width: number, height: number, scale = 2): Promise<Blob> {
  const svgBlob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Failed to decode SVG for PNG export'));
      img.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D unavailable');
    ctx.scale(scale, scale);
    ctx.drawImage(img, 0, 0, width, height);
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('PNG encoding failed'));
      }, 'image/png');
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function exportSingleCompass(
  svgEl: SVGSVGElement,
  title: string,
  subtitle: string,
  filenameBase: string,
  format: 'svg' | 'png',
): Promise<void> {
  const vars = getThemeVars();
  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  resolveVarsInTree(clone, vars);
  await inlineExternalImages(clone);

  const vb = (clone.getAttribute('viewBox') || '0 0 540 540').split(/\s+/).map(Number);
  const vw = vb[2] || 540;
  const vh = vb[3] || 540;

  const padX = 36;
  const headerH = 68;
  const padBottom = 24;
  const totalW = vw + padX * 2;
  const totalH = vh + headerH + padBottom;

  const out = createSvgEl('svg', {
    width: totalW,
    height: totalH,
    viewBox: `0 0 ${totalW} ${totalH}`,
  });

  out.appendChild(createSvgEl('rect', { width: totalW, height: totalH, fill: vars['--sheet'] }));
  out.appendChild(
    createSvgEl(
      'text',
      { x: padX, y: 34, 'font-family': vars['--serif'], 'font-size': 24, fill: vars['--ink'] },
      title,
    ),
  );
  out.appendChild(
    createSvgEl(
      'text',
      { x: padX, y: 54, 'font-family': vars['--mono'], 'font-size': 11, fill: vars['--muted'] },
      subtitle,
    ),
  );

  const group = createSvgEl('g', { transform: `translate(${padX}, ${headerH})` });
  for (const child of Array.from(clone.childNodes)) {
    group.appendChild(child.cloneNode(true));
  }
  out.appendChild(group);

  const markup = serializeSvg(out);
  if (format === 'svg') {
    triggerDownload(new Blob([markup], { type: 'image/svg+xml;charset=utf-8' }), `${filenameBase}.svg`);
  } else {
    const png = await svgMarkupToPngBlob(markup, totalW, totalH, 2);
    triggerDownload(png, `${filenameBase}.png`);
  }
}

export async function exportThreeCompasses(
  containerEl: HTMLElement,
  legendItems: { model: string; color: string }[],
  format: 'svg' | 'png',
): Promise<void> {
  const vars = getThemeVars();
  const svgs = Array.from(containerEl.querySelectorAll('svg.compass-svg'));
  if (svgs.length === 0) return;

  const titles = ['Prediction', 'Policy', 'Power'];
  const chartW = 360;
  const chartH = 360;
  const gap = 28;
  const padX = 40;
  const headerH = 74;
  const titleH = 26;

  const cols = 4;
  const legendRows = legendItems.length > 0 ? Math.ceil(legendItems.length / cols) : 0;
  const legendH = legendRows > 0 ? 28 + legendRows * 22 : 0;
  const padBottom = 28;

  const totalW = padX * 2 + svgs.length * chartW + (svgs.length - 1) * gap;
  const totalH = headerH + titleH + chartH + legendH + padBottom;

  const out = createSvgEl('svg', {
    width: totalW,
    height: totalH,
    viewBox: `0 0 ${totalW} ${totalH}`,
  });

  out.appendChild(createSvgEl('rect', { width: totalW, height: totalH, fill: vars['--sheet'] }));
  out.appendChild(
    createSvgEl(
      'text',
      { x: padX, y: 38, 'font-family': vars['--serif'], 'font-size': 26, fill: vars['--ink'] },
      'AI Compass · Model Evaluation',
    ),
  );
  out.appendChild(
    createSvgEl(
      'text',
      { x: padX, y: 58, 'font-family': vars['--mono'], 'font-size': 11, fill: vars['--muted'] },
      'Paradigm 18-Question Reproduction · Prediction, Policy & Power Compasses',
    ),
  );

  for (let i = 0; i < svgs.length; i++) {
    const clone = svgs[i].cloneNode(true) as SVGSVGElement;
    resolveVarsInTree(clone, vars);
    await inlineExternalImages(clone);

    const x = padX + i * (chartW + gap);
    const y = headerH + titleH;

    out.appendChild(
      createSvgEl(
        'text',
        { x: x + 38, y: headerH + 14, 'font-family': vars['--serif'], 'font-size': 19, fill: vars['--ink'] },
        titles[i] || '',
      ),
    );

    const group = createSvgEl('g', { transform: `translate(${x}, ${y})` });
    for (const child of Array.from(clone.childNodes)) {
      group.appendChild(child.cloneNode(true));
    }
    out.appendChild(group);
  }

  const legendStartY = headerH + titleH + chartH + 26;
  const colW = (totalW - padX * 2) / cols;
  legendItems.forEach((item, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = padX + col * colW;
    const y = legendStartY + row * 22;

    out.appendChild(
      createSvgEl('circle', {
        cx: x + 6,
        cy: y - 4,
        r: 5,
        fill: item.color,
        stroke: vars['--ink'],
        'stroke-width': 1,
      }),
    );
    out.appendChild(
      createSvgEl(
        'text',
        { x: x + 17, y, 'font-family': vars['--mono'], 'font-size': 11, fill: vars['--ink'] },
        shortModelName(item.model).slice(0, 26),
      ),
    );
  });

  const markup = serializeSvg(out);
  const date = new Date().toISOString().slice(0, 10);
  if (format === 'svg') {
    triggerDownload(
      new Blob([markup], { type: 'image/svg+xml;charset=utf-8' }),
      `ai-compass-three-charts-${date}.svg`,
    );
  } else {
    const png = await svgMarkupToPngBlob(markup, totalW, totalH, 2);
    triggerDownload(png, `ai-compass-three-charts-${date}.png`);
  }
}
