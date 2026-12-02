'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const Core = require('../assets/js/core.js');

test('exports supported values', function () {
  assert.deepEqual(Core.LANGS, ['ru', 'en']);
  assert.deepEqual(Core.SECURITY_LEVELS, ['low', 'rec', 'high']);
  assert.ok(Core.ENGINES.includes('Googlebot'));
  assert.ok(Core.PLUGINS.includes('woocommerce'));
  assert.ok(Core.AI_BOTS.includes('GPTBot'));
});

test('normalizeLang accepts only supported language tags', function () {
  assert.equal(Core.normalizeLang('ru'), 'ru');
  assert.equal(Core.normalizeLang('RU'), 'ru');
  assert.equal(Core.normalizeLang('ru-RU'), 'ru');
  assert.equal(Core.normalizeLang('en_US'), 'en');
  assert.equal(Core.normalizeLang('  en  '), 'en');
  assert.equal(Core.normalizeLang('de'), null);
  assert.equal(Core.normalizeLang(''), null);
  assert.equal(Core.normalizeLang(null), null);
  assert.equal(Core.normalizeLang(42), null);
});

test('detectLang uses URL, storage, browser and fallback in order', function () {
  const params = new URLSearchParams('lang=ru');

  assert.equal(Core.detectLang(params, 'en', 'en-US'), 'ru');
  assert.equal(Core.detectLang(new URLSearchParams('lang=de'), 'ru', 'en-US'), 'ru');
  assert.equal(Core.detectLang(new URLSearchParams('lang=de'), 'de', 'ru-RU'), 'ru');
  assert.equal(Core.detectLang(new URLSearchParams('lang=de'), 'de', 'de-DE'), 'en');
  assert.equal(Core.detectLang(null, 'en', undefined), 'en');
  assert.equal(Core.detectLang({}, null, null), 'en');
});

test('parseUrl never throws', function () {
  assert.equal(Core.parseUrl(null), null);
  assert.equal(Core.parseUrl(42), null);
  assert.equal(Core.parseUrl(''), null);
  assert.equal(Core.parseUrl('   '), null);
  assert.equal(Core.parseUrl('not a url'), null);
  assert.equal(Core.parseUrl(' https://example.com/path ').pathname, '/path');
  assert.equal(Core.parseUrl('http://example.com').protocol, 'http:');
});

test('isHttpsUrl requires HTTPS without credentials', function () {
  assert.equal(Core.isHttpsUrl('https://example.com'), true);
  assert.equal(Core.isHttpsUrl('https://example.com:8443/blog'), true);
  assert.equal(Core.isHttpsUrl('http://example.com'), false);
  assert.equal(Core.isHttpsUrl('ftp://example.com'), false);
  assert.equal(Core.isHttpsUrl('https://user:pass@example.com'), false);
  assert.equal(Core.isHttpsUrl('https://user@example.com'), false);
  assert.equal(Core.isHttpsUrl('https://'), false);
  assert.equal(Core.isHttpsUrl(''), false);
  assert.equal(Core.isHttpsUrl(undefined), false);
});

test('siteBase preserves a WordPress subdirectory and drops trailing slash', function () {
  assert.equal(Core.siteBase('https://example.com'), 'https://example.com');
  assert.equal(Core.siteBase('https://example.com/'), 'https://example.com');
  assert.equal(Core.siteBase('https://example.com/blog/'), 'https://example.com/blog');
  assert.equal(Core.siteBase('https://example.com/blog/?a=1#x'), 'https://example.com/blog');
  assert.equal(Core.siteBase('http://example.com'), '');
  assert.equal(Core.siteBase('https://user@example.com'), '');
  assert.equal(Core.siteBase('nope'), '');
});

test('hostFromUrl returns a valid Yandex host value', function () {
  assert.equal(Core.hostFromUrl('https://example.com/'), 'example.com');
  assert.equal(Core.hostFromUrl('https://example.com:8443/'), 'example.com:8443');
  assert.equal(Core.hostFromUrl('http://example.com'), '');
  assert.equal(Core.hostFromUrl('bad'), '');
});

test('defaultSitemap uses the site base', function () {
  assert.equal(Core.defaultSitemap('https://example.com'), 'https://example.com/sitemap_index.xml');
  assert.equal(Core.defaultSitemap('https://example.com/blog/'), 'https://example.com/blog/sitemap_index.xml');
  assert.equal(Core.defaultSitemap('http://example.com'), '');
  assert.equal(Core.defaultSitemap(''), '');
});

test('normalizeCrawlDelay clamps to an integer between 1 and 20', function () {
  assert.equal(Core.normalizeCrawlDelay(undefined), null);
  assert.equal(Core.normalizeCrawlDelay(null), null);
  assert.equal(Core.normalizeCrawlDelay(true), null);
  assert.equal(Core.normalizeCrawlDelay(''), null);
  assert.equal(Core.normalizeCrawlDelay('   '), null);
  assert.equal(Core.normalizeCrawlDelay('abc'), null);
  assert.equal(Core.normalizeCrawlDelay('0'), null);
  assert.equal(Core.normalizeCrawlDelay(-1), null);
  assert.equal(Core.normalizeCrawlDelay('1'), 1);
  assert.equal(Core.normalizeCrawlDelay('5.6'), 6);
  assert.equal(Core.normalizeCrawlDelay(7), 7);
  assert.equal(Core.normalizeCrawlDelay('20'), 20);
  assert.equal(Core.normalizeCrawlDelay('999'), 20);
});

test('normalizeSecurity falls back to Recommended', function () {
  assert.equal(Core.normalizeSecurity('low'), 'low');
  assert.equal(Core.normalizeSecurity('rec'), 'rec');
  assert.equal(Core.normalizeSecurity('high'), 'high');
  assert.equal(Core.normalizeSecurity('nope'), 'rec');
  assert.equal(Core.normalizeSecurity(undefined), 'rec');
});

test('buildRules respects security levels', function () {
  const low = Core.buildRules({ security: 'low', plugins: [] });
  assert.ok(low.includes('Disallow: /wp-admin/'));
  assert.ok(low.includes('Allow: /wp-admin/admin-ajax.php'));
  assert.ok(low.includes('Disallow: /wp-login.php'));
  assert.ok(low.includes('Disallow: /readme.html'));
  assert.ok(!low.includes('Disallow: /search/'));

  const rec = Core.buildRules({ security: 'rec', plugins: [] });
  assert.ok(rec.includes('Disallow: /?s='));
  assert.ok(rec.includes('Disallow: /search/'));
  assert.ok(rec.includes('Disallow: /feed/'));
  assert.ok(rec.includes('Disallow: /trackback/'));
  assert.ok(!rec.includes('Disallow: /wp-json/'));

  const high = Core.buildRules({ security: 'high', plugins: [] });
  assert.ok(high.includes('Disallow: /wp-includes/'));
  assert.ok(high.includes('Disallow: /wp-content/cache/'));
  assert.ok(high.includes('Disallow: /wp-json/'));
  assert.ok(high.includes('Disallow: /xmlrpc.php'));
  assert.ok(high.includes('Disallow: /comments/'));
  assert.ok(high.includes('Disallow: /author/'));
  assert.ok(high.includes('Disallow: /*?replytocom=*'));

  const fallback = Core.buildRules({ security: 'invalid' });
  assert.deepEqual(fallback, rec);
});

test('buildRules adds all plugin presets without duplicates', function () {
  const rules = Core.buildRules({
    security: 'rec',
    plugins: ['woocommerce', 'edd', 'wpml', 'wpforms', 'buddypress', 'unknown']
  });

  assert.equal(rules.filter(function (rule) { return rule === 'Disallow: /cart/'; }).length, 1);
  assert.equal(rules.filter(function (rule) { return rule === 'Disallow: /checkout/'; }).length, 1);
  assert.ok(rules.includes('Disallow: /my-account/'));
  assert.ok(rules.includes('Disallow: /*add-to-cart=*'));
  assert.ok(rules.includes('Disallow: /purchase-confirmation/'));
  assert.ok(rules.includes('Disallow: /*edd_action=*'));
  assert.ok(rules.includes('Disallow: /*lang=*'));
  assert.ok(rules.includes('Disallow: /wp-admin/admin.php?page=wpml*'));
  assert.ok(rules.includes('Disallow: /*wpforms*'));
  assert.ok(rules.includes('Disallow: /members/'));
  assert.ok(rules.includes('Disallow: /activity/'));
  assert.ok(rules.includes('Disallow: /groups/'));

  assert.deepEqual(Core.buildRules({ security: 'low' }), Core.buildRules({ security: 'low', plugins: null }));
  assert.deepEqual(Core.buildRules(), Core.buildRules({ security: 'rec', plugins: [] }));
});

test('buildRobots creates a deterministic wildcard file', function () {
  const output = Core.buildRobots({
    siteUrl: 'https://example.com',
    engines: ['all'],
    security: 'rec',
    plugins: [],
    addSitemap: false,
    sitemapUrl: '',
    useYandexHost: false,
    crawlDelay: '',
    yandexClean: false,
    blockAi: false
  }, 0);

  assert.ok(output.startsWith('# robots.txt generated by GLOBUS.studio\n# 1970-01-01T00:00:00.000Z\n'));
  assert.ok(output.includes('\nUser-agent: *\nDisallow: /wp-admin/\n'));
  assert.ok(!output.includes('Sitemap:'));
  assert.ok(!output.includes('Host:'));
  assert.ok(!output.includes('Clean-param:'));
  assert.ok(output.endsWith('\n'));
  assert.ok(!output.endsWith('\n\n'));
});

test('buildRobots handles an empty config', function () {
  const output = Core.buildRobots();
  assert.ok(output.includes('User-agent: *'));
  assert.ok(output.includes('Disallow: /wp-admin/'));
});

test('buildRobots targets specific engines and adds Crawl-delay only when supported', function () {
  const output = Core.buildRobots({
    siteUrl: 'https://example.com',
    engines: ['Googlebot', 'Bingbot', 'Yandex', 'nonsense'],
    security: 'low',
    crawlDelay: '7'
  }, 0);

  assert.ok(output.includes('User-agent: Googlebot'));
  assert.ok(output.includes('User-agent: Bingbot'));
  assert.ok(output.includes('User-agent: Yandex'));
  assert.ok(!output.includes('User-agent: nonsense'));
  assert.equal((output.match(/Crawl-delay: 7/g) || []).length, 2);
  assert.ok(!output.includes('User-agent: *'));
});

test('buildRobots treats "all" and an empty engine list as wildcard', function () {
  const withAll = Core.buildRobots({ engines: ['all', 'Googlebot'] }, 0);
  assert.ok(withAll.includes('User-agent: *'));
  assert.ok(!withAll.includes('User-agent: Googlebot'));

  const empty = Core.buildRobots({ engines: [] }, 0);
  assert.ok(empty.includes('User-agent: *'));
});

test('buildRobots ignores an invalid Crawl-delay', function () {
  const output = Core.buildRobots({ crawlDelay: 'abc' }, 0);
  assert.ok(!output.includes('Crawl-delay:'));
});

test('buildRobots blocks AI crawlers', function () {
  const output = Core.buildRobots({ blockAi: true }, 0);
  Core.AI_BOTS.forEach(function (bot) {
    assert.ok(output.includes('User-agent: ' + bot), bot);
  });
  assert.ok(output.includes('\nDisallow: /\n'));
});

test('buildRobots resolves Sitemap URLs defensively', function () {
  const custom = Core.buildRobots({
    siteUrl: 'https://example.com',
    addSitemap: true,
    sitemapUrl: 'https://cdn.example.com/map.xml'
  }, 0);
  assert.ok(custom.includes('Sitemap: https://cdn.example.com/map.xml'));

  const invalidCustom = Core.buildRobots({
    siteUrl: 'https://example.com',
    addSitemap: true,
    sitemapUrl: 'http://insecure.example.com/map.xml'
  }, 0);
  assert.ok(invalidCustom.includes('Sitemap: https://example.com/sitemap_index.xml'));

  const noSite = Core.buildRobots({
    siteUrl: 'not-a-site',
    addSitemap: true
  }, 0);
  assert.ok(!noSite.includes('Sitemap:'));

  const subdirectory = Core.buildRobots({
    siteUrl: 'https://example.com/blog/',
    addSitemap: true
  }, 0);
  assert.ok(subdirectory.includes('Sitemap: https://example.com/blog/sitemap_index.xml'));

  const customNonString = Core.buildRobots({
    siteUrl: 'https://example.com',
    addSitemap: true,
    sitemapUrl: 42
  }, 0);
  assert.ok(customNonString.includes('Sitemap: https://example.com/sitemap_index.xml'));
});

test('buildRobots adds Yandex directives only for Yandex targets', function () {
  const wildcard = Core.buildRobots({
    siteUrl: 'https://example.com:8443',
    engines: ['all'],
    useYandexHost: true,
    yandexClean: true
  }, 0);
  assert.ok(wildcard.includes('Host: example.com:8443'));
  assert.ok(wildcard.includes('Clean-param: utm_source'));

  const yandex = Core.buildRobots({
    siteUrl: 'https://example.com',
    engines: ['Yandex'],
    useYandexHost: true,
    yandexClean: true
  }, 0);
  assert.ok(yandex.includes('Host: example.com'));

  const google = Core.buildRobots({
    siteUrl: 'https://example.com',
    engines: ['Googlebot'],
    useYandexHost: true,
    yandexClean: true
  }, 0);
  assert.ok(!google.includes('Host:'));
  assert.ok(!google.includes('Clean-param:'));

  const badSite = Core.buildRobots({
    siteUrl: 'http://example.com',
    engines: ['all'],
    useYandexHost: true
  }, 0);
  assert.ok(!badSite.includes('Host:'));
});

test('buildRobots accepts a non-numeric timestamp fallback', function () {
  const fromString = Core.buildRobots({}, 'ignored');
  assert.match(fromString, /^# robots\.txt generated by GLOBUS\.studio\n# \d{4}-\d{2}-\d{2}T/);

  const fromNaN = Core.buildRobots({}, NaN);
  assert.match(fromNaN, /^# robots\.txt generated by GLOBUS\.studio\n# \d{4}-\d{2}-\d{2}T/);
});

test('escapeHtml escapes all dangerous characters', function () {
  assert.equal(Core.escapeHtml('<>&"\''), '&lt;&gt;&amp;&quot;&#39;');
  assert.equal(Core.escapeHtml(123), '123');
});

test('highlightRobots escapes input and highlights known directives', function () {
  const html = Core.highlightRobots(
    'User-agent: *\n' +
    'Disallow: /x?a=<b>&"c"\n' +
    'Weird: value\n' +
    '# <script>alert(1)</script>\n' +
    'Sitemap: https://example.com/<map>.xml'
  );

  assert.ok(html.includes('<span class="rb-dir">User-agent:</span><span class="rb-val"> *</span>'));
  assert.ok(html.includes('<span class="rb-dir">Disallow:</span><span class="rb-val"> /x?a=&lt;b&gt;&amp;&quot;c&quot;</span>'));
  assert.ok(html.includes('Weird: value'));
  assert.ok(html.includes('<span class="rb-comment"># &lt;script&gt;alert(1)&lt;/script&gt;</span>'));
  assert.ok(html.includes('<span class="rb-dir">Sitemap:</span><span class="rb-val"> https://example.com/&lt;map&gt;.xml</span>'));
  assert.ok(!html.includes('<script>'));
  assert.equal(Core.highlightRobots(null), '');
  assert.equal(Core.highlightRobots(42), '');
});

test('countLines ignores one trailing newline', function () {
  assert.equal(Core.countLines(''), 0);
  assert.equal(Core.countLines('\n'), 0);
  assert.equal(Core.countLines('a'), 1);
  assert.equal(Core.countLines('a\n'), 1);
  assert.equal(Core.countLines('a\nb'), 2);
  assert.equal(Core.countLines('a\nb\n'), 2);
  assert.equal(Core.countLines('a\n\n'), 2);
  assert.equal(Core.countLines('a\r\nb\r\n'), 2);
  assert.equal(Core.countLines(null), 0);
});
