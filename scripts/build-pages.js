#!/usr/bin/env node
'use strict';

/*
 * Pre-render /ru/ and /en/ from the root template.
 *
 * The app remains a client-side tool, but search engines and social crawlers
 * get fully translated HTML, localized title/description/OG/JSON-LD and
 * language-specific canonical/hreflang URLs without executing JavaScript.
 *
 * Usage: npm run build:pages
 */

const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const root = path.resolve(__dirname, '..');
const templatePath = path.join(root, 'index.html');
const template = fs.readFileSync(templatePath, 'utf8');
const { createApp } = require(path.join(root, 'assets/js/app.js'));

function buildTime() {
  const source = fs.readFileSync(path.join(root, 'assets/js/build.js'), 'utf8');
  const match = source.match(/window\.__BUILD_TIME__\s*=\s*'([^']+)'/);
  return match ? match[1] : new Date().toISOString();
}

function rewriteAssetPaths(html) {
  return html
    .replace(/href="\.\/assets\//g, 'href="../assets/')
    .replace(/src="\.\/assets\//g, 'src="../assets/');
}

function renderPage(lang) {
  const url = 'https://robots.globus.studio/' + lang + '/';
  const dom = new JSDOM(template, {
    url: url,
    runScripts: 'outside-only',
    pretendToBeVisual: true
  });
  const win = dom.window;

  win.__BUILD_TIME__ = buildTime();
  win.document.documentElement.setAttribute('data-page-lang', lang);
  Object.defineProperty(win.navigator, 'language', {
    configurable: true,
    value: lang === 'ru' ? 'ru-RU' : 'en-US'
  });

  const app = createApp(win);
  app.init();

  // The theme is applied at runtime; do not persist inline style into static HTML.
  win.document.documentElement.removeAttribute('style');
  win.document.documentElement.removeAttribute('data-theme');

  const html = rewriteAssetPaths(dom.serialize());

  if (html.includes('?lang=')) {
    throw new Error('Language query leaked into static ' + lang + ' page');
  }

  const dir = path.join(root, lang);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), html, 'utf8');
  console.log('Wrote ' + path.join(lang, 'index.html') + ' (' + Buffer.byteLength(html) + ' bytes)');
}

function writeSitemap() {
  const lastmod = buildTime().slice(0, 10);
  const urls = ['ru', 'en'].map(function (lang) {
    return [
      '  <url>',
      '    <loc>https://robots.globus.studio/' + lang + '/</loc>',
      '    <lastmod>' + lastmod + '</lastmod>',
      '    <changefreq>monthly</changefreq>',
      '    <priority>' + (lang === 'ru' ? '1.0' : '0.9') + '</priority>',
      '    <xhtml:link rel="alternate" hreflang="ru" href="https://robots.globus.studio/ru/" />',
      '    <xhtml:link rel="alternate" hreflang="en" href="https://robots.globus.studio/en/" />',
      '    <xhtml:link rel="alternate" hreflang="x-default" href="https://robots.globus.studio/en/" />',
      '  </url>'
    ].join('\n');
  }).join('\n');

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"',
    '        xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    urls,
    '</urlset>',
    ''
  ].join('\n');

  fs.writeFileSync(path.join(root, 'sitemap.xml'), xml, 'utf8');
  console.log('Wrote sitemap.xml');
}

['ru', 'en'].forEach(renderPage);
writeSitemap();
