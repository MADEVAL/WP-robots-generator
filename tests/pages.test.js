'use strict';

const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');

const root = path.resolve(__dirname, '..');

function read(file) {
  return fs.readFileSync(path.join(root, file), 'utf8');
}

function jsonLd(html) {
  const match = html.match(/<script type="application\/ld\+json" id="ldJson">([\s\S]*?)<\/script>/);
  assert.ok(match, 'JSON-LD block is present');
  return JSON.parse(match[1]);
}

const pages = {
  ru: read('ru/index.html'),
  en: read('en/index.html')
};

test('pre-rendered pages carry their own language and canonical URL', function () {
  assert.match(pages.ru, /<html lang="ru" data-page-lang="ru">/);
  assert.match(pages.en, /<html lang="en" data-page-lang="en">/);

  assert.ok(pages.ru.includes('<link rel="canonical" href="https://robots.globus.studio/ru/"'));
  assert.ok(pages.en.includes('<link rel="canonical" href="https://robots.globus.studio/en/"'));

  assert.ok(pages.ru.includes('hreflang="ru"'));
  assert.ok(pages.ru.includes('href="https://robots.globus.studio/ru/"'));
  assert.ok(pages.en.includes('hreflang="en"'));
  assert.ok(pages.en.includes('href="https://robots.globus.studio/en/"'));
  assert.ok(pages.ru.includes('hreflang="x-default"'));
  assert.ok(pages.en.includes('hreflang="x-default"'));

  assert.ok(!pages.ru.includes('?lang='));
  assert.ok(!pages.en.includes('?lang='));
});

test('pre-rendered pages have localized titles, descriptions and content', function () {
  assert.match(pages.ru, /<title>Генератор robots.txt для WordPress/);
  assert.match(pages.en, /<title>robots.txt Generator for WordPress/);

  assert.ok(pages.ru.includes('Создайте идеальный robots.txt для WordPress'));
  assert.ok(pages.en.includes('Build the perfect robots.txt for WordPress'));

  assert.ok(pages.ru.includes('Лучшие практики'));
  assert.ok(pages.en.includes('Best practices'));

  assert.ok(pages.ru.includes('Нужно ли добавлять директиву Host для Яндекса?'));
  assert.ok(pages.en.includes('Should I add Yandex Host?'));
});

test('pre-rendered pages have localized Open Graph images', function () {
  assert.ok(pages.ru.includes('property="og:url" content="https://robots.globus.studio/ru/"'));
  assert.ok(pages.en.includes('property="og:url" content="https://robots.globus.studio/en/"'));
  assert.ok(pages.ru.includes('property="og:image" content="https://robots.globus.studio/assets/img/og-ru.png"'));
  assert.ok(pages.en.includes('property="og:image" content="https://robots.globus.studio/assets/img/og-en.png"'));
  assert.ok(pages.ru.includes('name="twitter:image" content="https://robots.globus.studio/assets/img/og-ru.png"'));
  assert.ok(pages.en.includes('name="twitter:image" content="https://robots.globus.studio/assets/img/og-en.png"'));
  assert.ok(pages.ru.includes('property="og:locale" content="ru_RU"'));
  assert.ok(pages.en.includes('property="og:locale" content="en_US"'));
  assert.ok(pages.ru.includes('property="og:locale:alternate" content="en_US"'));
  assert.ok(pages.en.includes('property="og:locale:alternate" content="ru_RU"'));
});

test('pre-rendered pages have valid localized JSON-LD', function () {
  const ru = jsonLd(pages.ru);
  const en = jsonLd(pages.en);

  assert.equal(ru['@graph'][0]['@type'], 'SoftwareApplication');
  assert.equal(ru['@graph'][0].inLanguage, 'ru');
  assert.equal(ru['@graph'][0].url, 'https://robots.globus.studio/ru/');
  assert.equal(ru['@graph'][1]['@type'], 'FAQPage');
  assert.ok(ru['@graph'][1].mainEntity[0].name.includes('Host'));

  assert.equal(en['@graph'][0].inLanguage, 'en');
  assert.equal(en['@graph'][0].url, 'https://robots.globus.studio/en/');
  assert.equal(en['@graph'][1]['@type'], 'FAQPage');
  assert.ok(en['@graph'][1].mainEntity[0].name.includes('Host'));
});

test('pre-rendered pages use assets relative to their directory', function () {
  assert.ok(pages.ru.includes('href="../assets/css/fonts.css"'));
  assert.ok(pages.en.includes('href="../assets/css/fonts.css"'));
  assert.ok(pages.ru.includes('src="../assets/js/app.js"'));
  assert.ok(pages.en.includes('src="../assets/js/app.js"'));
});

test('robots.txt and sitemap.xml expose the localized pages', function () {
  const robots = read('robots.txt');
  const sitemap = read('sitemap.xml');

  assert.ok(robots.includes('Sitemap: https://robots.globus.studio/sitemap.xml'));
  assert.ok(sitemap.includes('<loc>https://robots.globus.studio/ru/</loc>'));
  assert.ok(sitemap.includes('<loc>https://robots.globus.studio/en/</loc>'));
  assert.ok(sitemap.includes('hreflang="ru"'));
  assert.ok(sitemap.includes('hreflang="en"'));
  assert.ok(sitemap.includes('hreflang="x-default"'));
});
