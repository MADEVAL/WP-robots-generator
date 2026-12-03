'use strict';

const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');
const { boot, createWindow, mockClipboard, ROOT } = require('./helpers.js');
const { createApp } = require('../assets/js/app.js');

function $(win, selector) {
  return win.document.querySelector(selector);
}

function setInput(win, input, value, type) {
  input.value = value;
  input.dispatchEvent(new win.Event(type || 'input', { bubbles: true }));
}

function setChecked(win, input, checked) {
  input.checked = checked;
  input.dispatchEvent(new win.Event('change', { bubbles: true }));
}

function flush(win) {
  win.__flushAll();
}

function output(win) {
  return $(win, '#robotsPreview').getAttribute('data-plain');
}

test('init renders a safe empty state and build info', function () {
  const { win, app } = boot();

  assert.equal(app.state.lang, 'en');
  assert.equal(win.document.documentElement.lang, 'en');
  assert.equal(win.document.title, app.state.lang === 'en'
    ? 'robots.txt Generator for WordPress - online tool | GLOBUS.studio'
    : '');
  assert.equal($(win, '#buildInfo').textContent, 'Build: test-build');
  assert.equal(output(win), null);
  assert.equal($(win, '#robotsPreview').innerHTML, '');
  assert.equal($(win, '#btnCopy').disabled, true);
  assert.equal($(win, '#btnDownload').disabled, true);
  assert.equal($(win, '#lineCount').textContent, '');
  assert.equal($(win, '#siteUrl').getAttribute('aria-invalid'), null);
});

test('init fills sitemap, generates output and saves state', function () {
  const { win, app } = boot({
    beforeApp: function (win) {
      $(win, '#siteUrl').value = 'https://example.com/blog/';
    }
  });

  assert.equal($(win, '#sitemapUrl').value, 'https://example.com/blog/sitemap_index.xml');
  assert.equal(app.state.autoSitemap, true);
  assert.ok(output(win).includes('Sitemap: https://example.com/blog/sitemap_index.xml'));
  assert.ok(output(win).includes('User-agent: *'));
  assert.equal($(win, '#btnCopy').disabled, false);
  assert.equal($(win, '#btnDownload').disabled, false);
  assert.equal($(win, '#lineCount').textContent, 'Lines: ' + require('../assets/js/core.js').countLines(output(win)));

  const saved = JSON.parse(win.localStorage.getItem('robots_state'));
  assert.equal(saved.siteUrl, 'https://example.com/blog/');
});

test('init honors ?lang=ru and updates SEO/i18n metadata', function () {
  const { win, app } = boot({ url: 'https://example.com/?lang=ru' });

  assert.equal(app.state.lang, 'ru');
  assert.equal(win.document.documentElement.lang, 'ru');
  assert.equal($(win, '[data-i18n="heroTitle"]').textContent, 'Создайте идеальный robots.txt для WordPress');
  assert.equal($(win, '#langSwitch').getAttribute('aria-label'), 'Переключение языка');
  assert.equal($(win, '#themeToggle').getAttribute('aria-label'), 'Переключить тему');
  assert.equal($(win, '#sitemapUrl').getAttribute('aria-label'), 'Адрес Sitemap');
  assert.equal($(win, '#langRu').getAttribute('aria-pressed'), 'true');
  assert.equal($(win, '#langEn').getAttribute('aria-pressed'), 'false');
  assert.ok($(win, '#canonicalLink').getAttribute('href').endsWith('/ru/'));
  assert.ok($(win, '#altRu').getAttribute('href').endsWith('/ru/'));
  assert.ok($(win, '#altEn').getAttribute('href').endsWith('/en/'));
  assert.equal($(win, '#ogUrl').getAttribute('content'), $(win, '#canonicalLink').getAttribute('href'));
  assert.ok($(win, 'meta[property="og:image"]').getAttribute('content').endsWith('/assets/img/og-ru.png'));
  assert.equal($(win, 'meta[property="og:locale"]').getAttribute('content'), 'ru_RU');
  assert.equal($(win, 'meta[property="og:locale:alternate"]').getAttribute('content'), 'en_US');
  assert.equal($(win, 'meta[property="og:image:alt"]').getAttribute('content'), 'Генератор robots.txt для WordPress от GLOBUS.studio');
  assert.equal($(win, 'meta[name="twitter:image"]').getAttribute('content'), $(win, 'meta[property="og:image"]').getAttribute('content'));
  assert.ok($(win, '#altDefault').getAttribute('href').endsWith('/en/'));

  const ld = JSON.parse($(win, '#ldJson').textContent);
  assert.equal(ld['@graph'][0].inLanguage, 'ru');
  assert.ok(ld['@graph'][1].mainEntity[0].name.includes('Host'));

  assert.equal(win.document.querySelectorAll('#ldJson').length, 1);
});

test('language paths work without a trailing slash', function () {
  const { win } = boot({
    url: 'https://example.com/en',
    beforeApp: function (win) {
      win.document.documentElement.setAttribute('data-page-lang', 'en');
    }
  });
  assert.ok($(win, '#canonicalLink').getAttribute('href').endsWith('/en/'));
  assert.ok($(win, 'meta[property="og:image"]').getAttribute('content').endsWith('/assets/img/og-en.png'));
});

test('a static page language wins over URL, storage and browser language', function () {
  const { win, app } = boot({
    url: 'https://example.com/en/?lang=ru',
    language: 'ru-RU',
    beforeInit: function (win) {
      win.localStorage.setItem('lang', 'ru');
    },
    beforeApp: function (win) {
      win.document.documentElement.setAttribute('data-page-lang', 'en');
    }
  });

  assert.equal(app.state.lang, 'en');
  assert.equal(win.document.documentElement.lang, 'en');
  assert.ok($(win, '#canonicalLink').getAttribute('href').endsWith('/en/'));
});

test('init uses stored language before the browser language', function () {
  const { win, app } = boot({
    language: 'en-US',
    beforeInit: function (win) {
      win.localStorage.setItem('lang', 'ru-RU');
    }
  });
  assert.equal(app.state.lang, 'ru');
  assert.equal(win.document.documentElement.lang, 'ru');
});

test('init falls back to English for unsupported stored and browser languages', function () {
  const { win, app } = boot({
    language: 'de-DE',
    beforeInit: function (win) {
      win.localStorage.setItem('lang', 'de');
    }
  });
  assert.equal(app.state.lang, 'en');
  assert.equal(win.document.documentElement.lang, 'en');
});

test('init restores a complete saved state', function () {
  const { win, app } = boot({
    beforeInit: function (win) {
      win.localStorage.setItem('robots_state', JSON.stringify({
        siteUrl: 'https://saved.example.com/shop/',
        engines: ['Googlebot', 'Yandex'],
        security: 'high',
        plugins: ['woocommerce', 'buddypress'],
        addSitemap: true,
        sitemapUrl: '',
        useYandexHost: true,
        crawlDelay: 9,
        yandexClean: true,
        blockAi: true
      }));
    }
  });

  assert.equal($(win, '#siteUrl').value, 'https://saved.example.com/shop/');
  assert.equal($(win, '#security').value, 'high');
  assert.equal($(win, '#crawlDelay').value, '9');
  assert.equal($(win, '#useYandexHost').checked, true);
  assert.equal($(win, '#yandexClean').checked, true);
  assert.equal($(win, '#blockAi').checked, true);
  assert.equal($(win, '#addSitemap').checked, true);
  assert.equal(app.readForm().engines.join(','), 'Googlebot,Yandex');
  assert.equal(app.readForm().plugins.join(','), 'woocommerce,buddypress');
  assert.ok(output(win).includes('User-agent: Googlebot'));
  assert.ok(output(win).includes('Crawl-delay: 9'));
  assert.ok(output(win).includes('Host: saved.example.com'));
  assert.ok(output(win).includes('Sitemap: https://saved.example.com/shop/sitemap_index.xml'));
  assert.ok(output(win).includes('User-agent: GPTBot'));
});

test('init keeps manual sitemap URL and auto flag false', function () {
  const { win, app } = boot({
    beforeInit: function (win) {
      win.localStorage.setItem('robots_state', JSON.stringify({
        siteUrl: 'https://example.com',
        sitemapUrl: 'https://cdn.example.com/custom.xml',
        addSitemap: true
      }));
    }
  });
  assert.equal(app.state.autoSitemap, false);
  assert.equal($(win, '#sitemapUrl').value, 'https://cdn.example.com/custom.xml');
  assert.ok(output(win).includes('Sitemap: https://cdn.example.com/custom.xml'));
});

test('init detects the default sitemap as auto mode', function () {
  const { win, app } = boot({
    beforeInit: function (win) {
      win.localStorage.setItem('robots_state', JSON.stringify({
        siteUrl: 'https://example.com',
        sitemapUrl: 'https://example.com/sitemap_index.xml',
        addSitemap: true
      }));
    }
  });
  assert.equal(app.state.autoSitemap, true);
});

test('init ignores an invalid saved payload', function () {
  const { win, app } = boot({
    beforeInit: function (win) {
      win.localStorage.setItem('robots_state', '{not json');
    }
  });
  assert.equal($(win, '#siteUrl').value, '');
  assert.equal($(win, '#security').value, 'rec');
  assert.equal(app.state.lang, 'en');
});

test('restore handles partial and hostile values', function () {
  const { win, app } = boot();

  win.localStorage.setItem('robots_state', JSON.stringify({
    engines: [],
    plugins: 'nope',
    security: 'broken',
    crawlDelay: null
  }));
  app.restore();
  assert.equal($(win, '#engines input[value="all"]').checked, true);
  assert.equal($(win, '#security').value, 'rec');
  assert.equal($(win, '#crawlDelay').value, '');
  assert.equal($(win, '#addSitemap').checked, true);

  win.localStorage.setItem('robots_state', JSON.stringify({
    engines: ['not-an-engine'],
    plugins: ['woocommerce'],
    crawlDelay: 3
  }));
  app.restore();
  assert.equal($(win, '#engines input[value="all"]').checked, true);
  assert.equal($(win, '#plugins input[value="woocommerce"]').checked, true);
  assert.equal($(win, '#crawlDelay').value, '3');

  win.localStorage.setItem('robots_state', JSON.stringify({
    engines: ['Googlebot'],
    plugins: ['woocommerce'],
    addSitemap: false
  }));
  app.restore();
  assert.equal($(win, '#engines input[value="Googlebot"]').checked, true);
  assert.equal($(win, '#engines input[value="all"]').checked, false);
  assert.equal($(win, '#addSitemap').checked, false);

  win.localStorage.setItem('robots_state', JSON.stringify({
    engines: ['all', 'Googlebot']
  }));
  app.restore();
  assert.equal($(win, '#engines input[value="all"]').checked, true);
  assert.equal($(win, '#engines input[value="Googlebot"]').checked, false);

  win.localStorage.setItem('robots_state', 'null');
  app.restore();
});

test('site input validates, auto-fills sitemap and debounces generation', function () {
  const { win, app } = boot();
  const site = $(win, '#siteUrl');
  const sitemap = $(win, '#sitemapUrl');

  setInput(win, site, 'http://insecure.example.com');
  assert.equal(site.getAttribute('aria-invalid'), 'true');
  assert.equal(site.closest('[data-field]').getAttribute('data-field'), 'error');
  assert.ok(win.__pendingTimers() > 0);

  setInput(win, site, '');
  assert.equal(site.getAttribute('aria-invalid'), 'false');

  setInput(win, site, 'https://example.com/blog/');
  assert.equal(site.getAttribute('aria-invalid'), 'false');
  assert.equal(sitemap.value, 'https://example.com/blog/sitemap_index.xml');
  assert.equal(app.state.autoSitemap, true);

  app.state.autoSitemap = false;
  sitemap.value = 'https://cdn.example.com/map.xml';
  setInput(win, site, 'https://example.com/other/');
  assert.equal(sitemap.value, 'https://cdn.example.com/map.xml');

  sitemap.value = '';
  setInput(win, site, 'https://example.com/third/');
  assert.equal(sitemap.value, 'https://example.com/third/sitemap_index.xml');

  flush(win);
  assert.ok(output(win).includes('Sitemap: https://example.com/third/sitemap_index.xml'));
});

test('sitemap input toggles auto mode', function () {
  const { win, app } = boot();
  const sitemap = $(win, '#sitemapUrl');

  setInput(win, sitemap, 'https://cdn.example.com/map.xml');
  assert.equal(app.state.autoSitemap, false);

  setInput(win, sitemap, '   ');
  assert.equal(app.state.autoSitemap, true);
  flush(win);
});

test('sitemap switch enables and disables the URL input', function () {
  const { win } = boot();
  const toggle = $(win, '#addSitemap');
  const sitemap = $(win, '#sitemapUrl');

  setChecked(win, toggle, false);
  assert.equal(sitemap.disabled, true);

  setChecked(win, toggle, true);
  assert.equal(sitemap.disabled, false);
});

test('engine checkboxes keep "all" and specific engines mutually exclusive', function () {
  const { win } = boot();
  const all = $(win, '#engines input[value="all"]');
  const google = $(win, '#engines input[value="Googlebot"]');
  const bing = $(win, '#engines input[value="Bingbot"]');

  setChecked(win, google, true);
  assert.equal(all.checked, false);
  assert.equal(google.checked, true);

  setChecked(win, google, false);
  assert.equal(all.checked, true);

  setChecked(win, bing, true);
  setChecked(win, all, true);
  assert.equal(bing.checked, false);
  assert.equal(all.checked, true);

  const fieldset = $(win, '#engines');
  fieldset.dispatchEvent(new win.Event('change', { bubbles: true }));
  assert.equal(all.checked, true);
});

test('advanced, plugin and security controls regenerate output', function () {
  const { win } = boot({
    beforeApp: function (win) {
      $(win, '#siteUrl').value = 'https://example.com';
    }
  });

  setChecked(win, $(win, '#blockAi'), true);
  assert.ok(output(win).includes('User-agent: GPTBot'));

  setChecked(win, $(win, '#useYandexHost'), true);
  assert.ok(output(win).includes('Host: example.com'));

  setChecked(win, $(win, '#yandexClean'), true);
  assert.ok(output(win).includes('Clean-param:'));

  setInput(win, $(win, '#crawlDelay'), '4');
  flush(win);
  assert.ok(output(win).includes('Crawl-delay: 4'));

  setChecked(win, $(win, '#plugins input[value="woocommerce"]'), true);
  assert.ok(output(win).includes('Disallow: /cart/'));

  const security = $(win, '#security');
  security.value = 'high';
  security.dispatchEvent(new win.Event('change', { bubbles: true }));
  assert.ok(output(win).includes('Disallow: /wp-json/'));

  assert.equal(output(win), $(win, '#robotsPreview').textContent);
});

test('language and theme buttons switch UI state', function () {
  const { win, app } = boot({
    beforeApp: function (win) {
      $(win, '#siteUrl').value = 'https://example.com';
    }
  });

  $(win, '#langRu').click();
  assert.equal(app.state.lang, 'ru');
  assert.equal(win.localStorage.getItem('lang'), 'ru');
  assert.equal(win.document.documentElement.lang, 'ru');
  assert.match($(win, '#lineCount').textContent, /^Строк: \d+$/);

  $(win, '#langEn').click();
  assert.equal(app.state.lang, 'en');
  assert.equal(win.localStorage.getItem('lang'), 'en');
  assert.match($(win, '#lineCount').textContent, /^Lines: \d+$/);
  assert.ok($(win, '#canonicalLink').getAttribute('href').endsWith('/en/'));
  assert.ok($(win, 'meta[property="og:image"]').getAttribute('content').endsWith('/assets/img/og-en.png'));
  assert.equal($(win, 'meta[property="og:locale"]').getAttribute('content'), 'en_US');
  assert.equal($(win, 'meta[property="og:locale:alternate"]').getAttribute('content'), 'ru_RU');
  assert.equal($(win, 'meta[property="og:image:alt"]').getAttribute('content'), 'robots.txt generator for WordPress by GLOBUS.studio');
  assert.equal($(win, 'meta[name="twitter:image:alt"]').getAttribute('content'), 'robots.txt generator for WordPress by GLOBUS.studio');

  const before = win.document.documentElement.getAttribute('data-theme');
  $(win, '#themeToggle').click();
  const after = win.document.documentElement.getAttribute('data-theme');
  assert.notEqual(before, after);
  assert.equal(win.localStorage.getItem('theme'), after === 'dark' ? 'dark' : 'light');
  assert.equal($(win, '#themeToggle').getAttribute('aria-pressed'), after === 'dark' ? 'true' : 'false');
});

test('setLang validates the input and tolerates forbidden history updates', function () {
  const { win, app } = boot();

  app.setLang('ru');
  assert.equal(app.state.lang, 'ru');

  app.setLang('de');
  assert.equal(app.state.lang, 'ru');

  app.setLang(null);
  assert.equal(app.state.lang, 'ru');

  win.history.replaceState = function () {
    throw new Error('blocked');
  };
  assert.doesNotThrow(function () {
    app.setLang('en');
  });
  assert.equal(app.state.lang, 'en');
});

test('renderJsonLd creates the JSON-LD element when it is missing', function () {
  const { win, app } = boot();
  $(win, '#ldJson').remove();

  app.renderJsonLd('en');
  const element = $(win, '#ldJson');
  assert.ok(element);
  assert.equal(element.type, 'application/ld+json');
  assert.equal(JSON.parse(element.textContent)['@graph'][0].inLanguage, 'en');
});

test('setLang falls back to English when the current state is corrupt', function () {
  const { app } = boot();
  app.state.lang = 'de';
  app.setLang('de');
  assert.equal(app.state.lang, 'en');
});

test('setLang ignores unknown translation keys', function () {
  const { win, app } = boot();
  const textNode = win.document.createElement('span');
  textNode.setAttribute('data-i18n', 'missingKey');
  textNode.textContent = 'keep me';
  win.document.body.appendChild(textNode);

  const ariaNode = win.document.createElement('button');
  ariaNode.setAttribute('data-i18n-aria', 'missingKey');
  win.document.body.appendChild(ariaNode);

  app.setLang('ru');
  assert.equal(textNode.textContent, 'keep me');
  assert.equal(ariaNode.hasAttribute('aria-label'), false);
});

test('theme initialization follows stored preference, system preference and fallback', function () {
  const darkBySystem = boot({ prefersDark: true });
  assert.equal(darkBySystem.win.document.documentElement.getAttribute('data-theme'), 'dark');
  assert.equal(darkBySystem.win.document.documentElement.style.colorScheme, 'dark');
  assert.equal($(darkBySystem.win, '#themeToggle').textContent, '\u2600');

  const lightBySystem = boot({ prefersDark: false });
  assert.equal(lightBySystem.win.document.documentElement.getAttribute('data-theme'), null);
  assert.equal(lightBySystem.win.document.documentElement.style.colorScheme, 'light');
  assert.equal($(lightBySystem.win, '#themeToggle').textContent, '\u263E');

  const savedDark = boot({
    prefersDark: false,
    beforeInit: function (win) { win.localStorage.setItem('theme', 'dark'); }
  });
  assert.equal(savedDark.win.document.documentElement.getAttribute('data-theme'), 'dark');

  const savedLight = boot({
    prefersDark: true,
    beforeInit: function (win) { win.localStorage.setItem('theme', 'light'); }
  });
  assert.equal(savedLight.win.document.documentElement.getAttribute('data-theme'), null);

  const invalidSaved = boot({
    prefersDark: true,
    beforeInit: function (win) { win.localStorage.setItem('theme', 'sepia'); }
  });
  assert.equal(invalidSaved.win.document.documentElement.getAttribute('data-theme'), 'dark');
});

test('toggleTheme flips both ways and updates the icon', function () {
  const { win, app } = boot({ prefersDark: false });

  assert.equal(app.toggleTheme(), 'dark');
  assert.equal(win.document.documentElement.getAttribute('data-theme'), 'dark');
  assert.equal($(win, '#themeToggle').textContent, '\u2600');

  assert.equal(app.toggleTheme(), 'light');
  assert.equal(win.document.documentElement.getAttribute('data-theme'), null);
  assert.equal($(win, '#themeToggle').textContent, '\u263E');
});

test('generate validates site URL and sitemap URL', function () {
  const { win, app } = boot();
  const site = $(win, '#siteUrl');
  const sitemap = $(win, '#sitemapUrl');
  const addSitemap = $(win, '#addSitemap');

  assert.equal(app.generate(), false);
  assert.equal(output(win), null);
  assert.equal(site.getAttribute('aria-invalid'), 'true');

  site.value = 'http://example.com';
  assert.equal(app.generate({ focus: true }), false);
  assert.equal(win.document.activeElement, site);

  site.value = 'https://example.com';
  addSitemap.checked = true;
  sitemap.value = 'http://insecure.example.com/map.xml';
  assert.equal(app.generate({ focus: true }), false);
  assert.equal(win.document.activeElement, sitemap);
  assert.equal(sitemap.getAttribute('aria-invalid'), 'true');

  addSitemap.checked = false;
  assert.equal(app.generate(), true);
  assert.ok(output(win));
  assert.equal(sitemap.getAttribute('aria-invalid'), 'false');
});

test('generate highlights output, counts lines and restarts the flash animation', function () {
  const { win, app } = boot();
  $(win, '#siteUrl').value = 'https://example.com';
  $(win, '#sitemapUrl').value = 'https://example.com/map.xml?a=1&b=2';

  assert.equal(app.generate(), true);
  const preview = $(win, '#robotsPreview');
  assert.ok(preview.innerHTML.includes('<span class="rb-dir">User-agent:</span>'));
  assert.ok(preview.innerHTML.includes('&amp;'));
  assert.ok(preview.closest('.output-wrap').classList.contains('flash'));
  assert.equal($(win, '#lineCount').textContent, 'Lines: ' + require('../assets/js/core.js').countLines(output(win)));
});

test('debouncedGenerate cancels the previous timer and generates once', function () {
  const { win, app } = boot({
    beforeApp: function (win) {
      $(win, '#siteUrl').value = 'https://example.com';
    }
  });

  const first = app.debouncedGenerate();
  const second = app.debouncedGenerate();
  assert.notEqual(first, second);
  assert.equal(win.__pendingTimers(), 1);

  flush(win);
  assert.ok(output(win));
  assert.equal(win.__pendingTimers(), 0);
});

test('copyToClipboard uses the modern API and reports success', async function () {
  const { win, app } = boot({
    beforeApp: function (win) {
      $(win, '#siteUrl').value = 'https://example.com';
    }
  });
  const writes = [];
  mockClipboard(win, {
    writeText: function (text) {
      writes.push(text);
      return Promise.resolve();
    }
  });

  assert.equal(app.copyToClipboard(), true);
  await new Promise(function (resolve) { setImmediate(resolve); });
  assert.equal(writes.length, 1);
  assert.ok(writes[0].includes('User-agent: *'));
  assert.equal(win.document.querySelector('[role="status"]').textContent, 'Copied');
});

test('copyToClipboard falls back when the modern API rejects', async function () {
  const { win, app } = boot({
    beforeApp: function (win) {
      $(win, '#siteUrl').value = 'https://example.com';
    }
  });
  mockClipboard(win, {
    writeText: function () {
      return Promise.reject(new Error('denied'));
    }
  });
  win.document.execCommand = function () { return true; };

  assert.equal(app.copyToClipboard(), true);
  await new Promise(function (resolve) { setImmediate(resolve); });
  assert.equal(win.document.querySelector('[role="status"]').textContent, 'Copied');
});

test('copyToClipboard falls back when writeText throws synchronously', function () {
  const { win, app } = boot({
    beforeApp: function (win) {
      $(win, '#siteUrl').value = 'https://example.com';
    }
  });
  mockClipboard(win, {
    writeText: function () {
      throw new Error('not allowed');
    }
  });
  win.document.execCommand = function () { return true; };

  assert.equal(app.copyToClipboard(), true);
  assert.equal(win.document.querySelector('[role="status"]').textContent, 'Copied');
});

test('copyToClipboard falls back without the Clipboard API', function () {
  const { win, app } = boot({
    beforeApp: function (win) {
      $(win, '#siteUrl').value = 'https://example.com';
    }
  });
  win.document.execCommand = function () { return true; };

  assert.equal(app.copyToClipboard(), true);
  assert.equal(win.document.querySelector('[role="status"]').textContent, 'Copied');
});

test('copyToClipboard reports failure and handles execCommand exceptions', function () {
  const { win, app } = boot({
    beforeApp: function (win) {
      $(win, '#siteUrl').value = 'https://example.com';
    }
  });

  win.document.execCommand = function () { return false; };
  assert.equal(app.copyToClipboard(), false);
  assert.equal(win.document.querySelector('[role="status"]').textContent, 'Copy failed');

  win.document.execCommand = function () { throw new Error('boom'); };
  assert.equal(app.copyToClipboard(), false);
  assert.equal(win.document.querySelectorAll('[role="status"]').length >= 1, true);
});

test('copyToClipboard returns false for empty output', function () {
  const { app } = boot();
  assert.equal(app.copyToClipboard(), false);
});

test('downloadFile uses an object URL and revokes it', function () {
  const { win, app } = boot({
    beforeApp: function (win) {
      $(win, '#siteUrl').value = 'https://example.com';
    }
  });
  const revoked = [];
  win.URL.createObjectURL = function () { return 'blob:robots'; };
  win.URL.revokeObjectURL = function (url) { revoked.push(url); };

  assert.equal(app.downloadFile(), true);
  assert.equal(win.__anchorClicks.length, 1);
  assert.equal(win.__anchorClicks[0].download, 'robots.txt');
  assert.equal(win.__anchorClicks[0].href, 'blob:robots');
  assert.deepEqual(revoked, ['blob:robots']);
});

test('downloadFile works without createObjectURL or revokeObjectURL', function () {
  const { win, app } = boot({
    beforeApp: function (win) {
      $(win, '#siteUrl').value = 'https://example.com';
    }
  });
  win.URL.createObjectURL = undefined;
  win.URL.revokeObjectURL = undefined;

  assert.equal(app.downloadFile(), true);
  assert.equal(win.__anchorClicks.length, 1);
  assert.ok(win.__anchorClicks[0].href.startsWith('data:text/plain;charset=utf-8,'));

  win.URL.createObjectURL = function () { return 'blob:robots'; };
  assert.equal(app.downloadFile(), true);
  assert.equal(win.__anchorClicks.length, 2);
});

test('downloadFile can use the global Blob constructor', function () {
  const { win, app } = boot({
    beforeApp: function (win) {
      $(win, '#siteUrl').value = 'https://example.com';
    }
  });
  win.Blob = undefined;
  win.URL.createObjectURL = undefined;

  assert.equal(app.downloadFile(), true);
  assert.ok(win.__anchorClicks[0].href.startsWith('data:text/plain;charset=utf-8,'));
});

test('downloadFile returns false for empty output', function () {
  const { app } = boot();
  assert.equal(app.downloadFile(), false);
});

test('build info falls back to dev when no build timestamp is provided', function () {
  const { win } = boot({
    beforeApp: function (win) {
      delete win.__BUILD_TIME__;
    }
  });
  assert.equal($(win, '#buildInfo').textContent, 'Build: dev');
});

test('toast renders a status message and removes itself', function () {
  const { win, app } = boot();

  app.toast('hello');
  const element = win.document.querySelector('[role="status"]');
  assert.equal(element.textContent, 'hello');
  assert.equal(win.__pendingTimers() > 0, true);

  flush(win);
  assert.equal(element.style.opacity, '0');
  assert.equal(win.document.querySelector('[role="status"]'), null);
});

test('toast supports an error variant', function () {
  const { win, app } = boot();

  app.toast('bad', 'error');
  const element = win.document.querySelector('[role="status"]');
  assert.equal(element.textContent, 'bad');
  assert.notEqual(element.style.background, '');
  flush(win);
});

test('toast falls back to setTimeout when requestAnimationFrame is missing', function () {
  const { win, app } = boot();
  win.requestAnimationFrame = undefined;

  app.toast('no raf');
  const element = win.document.querySelector('[role="status"]');
  assert.equal(element.style.opacity, '0');

  flush(win);
  assert.equal(element.style.opacity, '0');
  flush(win);
  assert.equal(win.document.querySelector('[role="status"]'), null);
});

test('reset clears saved state', function () {
  const { win } = boot({
    beforeApp: function (win) {
      $(win, '#siteUrl').value = 'https://example.com';
    }
  });
  win.localStorage.setItem('robots_state', '{}');

  $(win, '#btnReset').click();
  assert.equal(win.localStorage.getItem('robots_state'), null);
});

test('init is idempotent', function () {
  const { win, app } = boot();
  const before = win.document.querySelectorAll('#ldJson').length;
  app.init();
  app.initEvents();
  assert.equal(win.document.querySelectorAll('#ldJson').length, before);
});

test('copy and download buttons are wired to their actions', async function () {
  const { win } = boot({
    beforeApp: function (win) {
      $(win, '#siteUrl').value = 'https://example.com';
    }
  });
  win.document.execCommand = function () { return true; };
  win.URL.createObjectURL = function () { return 'blob:robots'; };
  win.URL.revokeObjectURL = function () {};

  $(win, '#btnCopy').click();
  await new Promise(function (resolve) { setImmediate(resolve); });
  assert.equal(win.document.querySelector('[role="status"]').textContent, 'Copied');

  $(win, '#btnDownload').click();
  assert.equal(win.__anchorClicks.length, 1);
});

test('Clicking Generate validates and focuses the first invalid field', function () {
  const { win } = boot();
  $(win, '#btnGenerate').click();
  assert.equal(win.document.activeElement, $(win, '#siteUrl'));
});

test('form submission is prevented and triggers generation', function () {
  const { win } = boot({
    beforeApp: function (win) {
      $(win, '#siteUrl').value = 'https://example.com';
    }
  });
  const event = new win.Event('submit', { bubbles: true, cancelable: true });
  $(win, '#generatorForm').dispatchEvent(event);

  assert.equal(event.defaultPrevented, true);
  assert.ok(output(win).includes('User-agent: *'));
});

test('prefillSitemap covers invalid sites and empty values', function () {
  const { win, app } = boot();
  $(win, '#siteUrl').value = 'http://invalid';
  app.state.autoSitemap = true;
  app.prefillSitemap();
  assert.equal(app.state.autoSitemap, false);
  assert.equal($(win, '#sitemapUrl').value, '');

  $(win, '#siteUrl').value = 'https://example.com';
  $(win, '#sitemapUrl').value = 'https://example.com/sitemap_index.xml';
  app.prefillSitemap();
  assert.equal(app.state.autoSitemap, true);

  $(win, '#sitemapUrl').value = 'https://example.com/custom.xml';
  app.prefillSitemap();
  assert.equal(app.state.autoSitemap, false);
});

test('readForm normalizes an invalid security value', function () {
  const { win, app } = boot();
  $(win, '#security').value = '';
  assert.equal(app.readForm().security, 'rec');
});

test('storage failures are swallowed and the app keeps working', function () {
  const { win, app } = boot({
    beforeApp: function (win) {
      $(win, '#siteUrl').value = 'https://example.com';
      Object.defineProperty(win, 'localStorage', {
        configurable: true,
        value: {
          getItem: function () { throw new Error('read denied'); },
          setItem: function () { throw new Error('write denied'); },
          removeItem: function () { throw new Error('remove denied'); }
        }
      });
    }
  });

  assert.ok(output(win).includes('User-agent: *'));
  assert.doesNotThrow(function () { app.setLang('ru'); });
  assert.doesNotThrow(function () { app.toggleTheme(); });
  assert.doesNotThrow(function () { app.generate(); });
  assert.doesNotThrow(function () { $(win, '#btnReset').click(); });
});

test('the app works when localStorage is unavailable', function () {
  const { win, app } = boot({
    beforeApp: function (win) {
      $(win, '#siteUrl').value = 'https://example.com';
      Object.defineProperty(win, 'localStorage', {
        configurable: true,
        value: null
      });
    }
  });

  assert.ok(output(win).includes('User-agent: *'));
  assert.doesNotThrow(function () { app.setLang('ru'); });
  assert.doesNotThrow(function () { app.toggleTheme(); });
  assert.doesNotThrow(function () { $(win, '#btnReset').click(); });
});

test('theme falls back to light when matchMedia is unavailable', function () {
  const { win, app } = boot({ prefersDark: true });
  win.matchMedia = undefined;
  app.initTheme();
  assert.equal(win.document.documentElement.getAttribute('data-theme'), null);
  assert.equal(win.document.documentElement.style.colorScheme, 'light');
});

test('reset tolerates a reload that throws', function () {
  const environment = createWindow();
  const win = environment.win;
  const fakeLocation = {
    href: win.location.href,
    search: win.location.search,
    origin: win.location.origin,
    pathname: win.location.pathname,
    reload: function () {
      throw new Error('navigation blocked');
    }
  };
  const proxiedWindow = new Proxy(win, {
    get: function (target, property) {
      if (property === 'location') return fakeLocation;
      return Reflect.get(target, property, target);
    }
  });

  const app = createApp(proxiedWindow);
  app.init();
  assert.doesNotThrow(function () {
    $(win, '#btnReset').click();
  });
});

test('boots from a file:// URL without storage or history support', function () {
  const { win, app } = boot({
    url: 'file:///D:/robots/index.html',
    beforeApp: function (win) {
      $(win, '#siteUrl').value = 'https://example.com';
    }
  });

  assert.ok(output(win).includes('User-agent: *'));
  assert.ok(output(win).includes('Sitemap: https://example.com/sitemap_index.xml'));
  assert.doesNotThrow(function () { app.setLang('ru'); });
});

test('browser UMD bootstrap runs without a CommonJS module', function () {
  const environment = createWindow({
    beforeInit: function (win) {
      $(win, '#siteUrl').value = 'https://example.com';
    }
  });
  const win = environment.win;

  win.eval(fs.readFileSync(path.join(ROOT, 'assets/js/core.js'), 'utf8'));
  assert.equal(typeof win.RobotsCore.buildRobots, 'function');

  win.eval(fs.readFileSync(path.join(ROOT, 'assets/js/app.js'), 'utf8'));
  assert.equal(typeof win.RobotsApp.createApp, 'function');
  assert.equal(typeof win.RobotsApp.instance.init, 'function');

  win.RobotsApp.instance.init();
  assert.ok(output(win).includes('User-agent: *'));
  assert.equal(win.document.querySelectorAll('#ldJson').length, 1);
});
