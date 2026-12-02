// The frame around every page: head, header, footer.

import { attr, html, raw } from '../lib/html.mjs';
import { formatDate } from '../shared/text.mjs';
import { cvHref } from './pages.mjs';

// The menu. Home is the About text, so the first line says About and points at the home address.
const NAV = [
  { key: 'home', label: 'About', path: '' },
  { key: 'work', label: 'Work', path: 'work/' },
  { key: 'credentials', label: 'Credentials', path: 'credentials/' },
  { key: 'contact', label: 'Contact', path: 'contact/' },
];

/** Nothing may load from another website, and only the one inline style block is allowed. */
export function contentSecurityPolicy({ cssHash, script }) {
  return [
    "default-src 'none'",
    `style-src ${cssHash}`,
    `script-src ${script ? "'self'" : "'none'"}`,
    "img-src 'self'",
    "font-src 'self'",
    "base-uri 'none'",
    "form-action 'none'",
    "object-src 'none'",
  ].join('; ');
}

/**
 * @param {object} ctx  site-wide values (see build.mjs)
 * @param {object} page { title, description, path, current, type, image, jsonLd (one object or a list), script, noindex }
 * @param {import('../lib/html.mjs').Raw} main  the <main> element
 */
export function renderDocument(ctx, page, main) {
  const { site } = ctx;
  const base = site.base;
  const canonical = site.url + (page.path ?? '');
  const image = page.image ?? ctx.defaultImage ?? null;
  const items = NAV.filter((n) => n.key !== 'contact' || ctx.hasContact);
  const isHome = page.current === 'home';
  const nowLabel = items.find((n) => n.key === page.current)?.label ?? 'Menu';
  const cv = cvHref(ctx);
  const noindex = ctx.noindex || page.noindex === true;
  // A page may carry one block of structured data or several. Each is its own script block, and a "<" is
  // escaped so that nothing inside the data can close the block early.
  const jsonLd = [page.jsonLd ?? []]
    .flat()
    .map((data) => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`)
    .join('\n');
  const here = (key, path) => {
    if (page.current === key) return page.path === path ? 'page' : 'true';
    return null;
  };

  const head = html`<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${contentSecurityPolicy({ cssHash: ctx.cssHash, script: Boolean(page.script) })}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${page.title}</title>
<meta name="description" content="${page.description}">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0f0f10" media="(prefers-color-scheme: dark)">
${noindex ? raw('<meta name="robots" content="noindex">') : ''}
<link rel="canonical" href="${canonical}">
<link rel="icon" href="${base}favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${base}apple-touch-icon.png">
<link rel="alternate" type="application/rss+xml" title="${ctx.name}" href="${base}rss.xml">
<link rel="preload" href="${base}fonts/poppins-regular.woff" as="font" type="font/woff" crossorigin>
<link rel="preload" href="${base}fonts/poppins-bold.woff" as="font" type="font/woff" crossorigin>
<meta property="og:site_name" content="${ctx.name}">
<meta property="og:locale" content="en_IN">
<meta property="og:type" content="${page.type ?? 'website'}">
<meta property="og:title" content="${page.title}">
<meta property="og:description" content="${page.description}">
<meta property="og:url" content="${canonical}">
${image
    ? html`<meta property="og:image" content="${image.url}">
<meta property="og:image:width" content="${image.width}">
<meta property="og:image:height" content="${image.height}">
<meta property="og:image:alt" content="${image.alt}">
<meta name="twitter:card" content="summary_large_image">`
    : ''}
<style>${raw(ctx.css)}</style>
${jsonLd ? raw(jsonLd) : ''}`;

  // On Home the name is the page title (the one h1). On every other page it is a link back to Home.
  const name = isHome
    ? html`<h1 class="masthead__name">${ctx.name}</h1>`
    : html`<a class="masthead__name" href="${base}">${ctx.shortName || ctx.name}</a>`;
  // One dropdown. It is a <details> element, so it opens and closes without any script.
  const menu = html`<nav class="menu" aria-label="Main"><details class="menu__box">
<summary class="menu__now"><span class="menu__label"><span class="vh">Menu: </span>${nowLabel}</span></summary>
<ul class="menu__list">${items.map((n) => html`<li><a href="${base}${n.path}"${attr('aria-current', here(n.key, n.path))}>${n.label}</a></li>`)}${cv ? html`<li><a href="${cv}">CV (PDF)</a></li>` : ''}</ul>
</details></nav>`;
  const masthead = html`<header class="masthead${isHome ? ' masthead--home' : ''}"><div class="wrap">
${name}
${menu}
</div></header>`;

  const footer = html`<footer class="colophon"><div class="wrap">
<span>© ${ctx.year} ${ctx.name}</span>
${ctx.updated ? html`<span>Last updated ${formatDate(ctx.updated)}</span>` : ''}
<a href="${base}rss.xml">RSS feed</a>
</div></footer>`;

  return (
    '<!doctype html>\n' +
    html`<html lang="en-IN">
<head>
${head}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
${masthead}
${main}
${footer}
${page.script ? raw(`<script src="${ctx.scriptUrl}" defer></script>`) : ''}
</body>
</html>
`.toString()
  );
}
