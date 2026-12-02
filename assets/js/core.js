/*
 * Pure business logic for the robots.txt generator.
 * No DOM access here, so the module can be unit-tested in Node.js.
 */
(function (root, factory) {
  /* node:coverage disable */
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.RobotsCore = factory();
  }
  /* node:coverage enable */
})(globalThis, function () {
  'use strict';

  const LANGS = ['ru', 'en'];
  const SECURITY_LEVELS = ['low', 'rec', 'high'];
  const ENGINES = ['all', 'Googlebot', 'Bingbot', 'Yandex', 'DuckDuckBot', 'Baiduspider'];
  const PLUGINS = ['woocommerce', 'edd', 'wpml', 'wpforms', 'buddypress'];

  const AI_BOTS = [
    'GPTBot',
    'ChatGPT-User',
    'ClaudeBot',
    'Claude-Web',
    'CCBot',
    'Bytespider',
    'anthropic-ai',
    'Google-Extended',
    'FacebookBot',
    'PerplexityBot',
    'OAI-SearchBot',
    'Applebot-Extended',
    'Amazonbot',
    'cohere-ai',
    'meta-externalagent',
    'Diffbot'
  ];

  const DIRECTIVES = new Set([
    'User-agent:',
    'Disallow:',
    'Allow:',
    'Sitemap:',
    'Host:',
    'Crawl-delay:',
    'Clean-param:'
  ]);

  const PLUGIN_RULES = {
    woocommerce: [
      'Disallow: /cart/',
      'Disallow: /checkout/',
      'Disallow: /my-account/',
      'Disallow: /*add-to-cart=*'
    ],
    edd: [
      'Disallow: /cart/',
      'Disallow: /checkout/',
      'Disallow: /purchase-confirmation/',
      'Disallow: /*edd_action=*'
    ],
    wpml: [
      'Disallow: /*lang=*',
      'Disallow: /wp-admin/admin.php?page=wpml*'
    ],
    wpforms: ['Disallow: /*wpforms*'],
    buddypress: [
      'Disallow: /members/',
      'Disallow: /activity/',
      'Disallow: /groups/'
    ]
  };

  const ESCAPE_MAP = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  };

  /**
   * Normalize a language tag (`ru-RU`, `EN`, `ru`) to a supported language.
   * Returns null for unsupported values.
   */
  function normalizeLang(value) {
    if (typeof value !== 'string') return null;
    const base = value.trim().toLowerCase().split(/[-_]/)[0];
    return LANGS.includes(base) ? base : null;
  }

  /**
   * Pick language with this priority: URL ?lang=, saved value, browser language.
   */
  function detectLang(params, storedLang, navigatorLanguage) {
    let fromParams = null;
    if (params && typeof params.get === 'function') {
      fromParams = normalizeLang(params.get('lang'));
    }
    return fromParams || normalizeLang(storedLang) || normalizeLang(navigatorLanguage) || 'en';
  }

  /** Parse a value as an absolute URL; never throws. */
  function parseUrl(value) {
    if (typeof value !== 'string') return null;
    const trimmed = value.trim();
    if (!trimmed) return null;
    try {
      return new URL(trimmed);
    } catch (e) {
      return null;
    }
  }

  /**
   * Return a URL only when it is a safe HTTPS URL:
   * HTTPS protocol and no embedded credentials.
   */
  function toHttpsUrl(value) {
    const url = parseUrl(value);
    if (!url || url.protocol !== 'https:') return null;
    if (url.username || url.password) return null;
    return url;
  }

  function isHttpsUrl(value) {
    return toHttpsUrl(value) !== null;
  }

  /** Origin + path without a trailing slash (supports WordPress subdirectories). */
  function siteBase(value) {
    const url = toHttpsUrl(value);
    if (!url) return '';
    const path = url.pathname.replace(/\/+$/, '');
    return url.origin + path;
  }

  /** Value for the Yandex `Host` directive (hostname plus a non-default port). */
  function hostFromUrl(value) {
    const url = toHttpsUrl(value);
    return url ? url.host : '';
  }

  function defaultSitemap(value) {
    const base = siteBase(value);
    return base ? base + '/sitemap_index.xml' : '';
  }

  /** Crawl-delay is a positive integer from 1 to 20, or null when disabled. */
  function normalizeCrawlDelay(value) {
    if (typeof value === 'boolean' || value === null || value === undefined) return null;
    const raw = typeof value === 'string' ? value.trim() : value;
    if (raw === '') return null;
    const number = Number(raw);
    if (!Number.isFinite(number) || number <= 0) return null;
    return Math.min(20, Math.max(1, Math.round(number)));
  }

  function normalizeSecurity(value) {
    return SECURITY_LEVELS.includes(value) ? value : 'rec';
  }

  function buildRules(config) {
    const cfg = config || {};
    const level = normalizeSecurity(cfg.security);
    const plugins = Array.isArray(cfg.plugins) ? cfg.plugins : [];

    const lines = [
      'Disallow: /wp-admin/',
      'Allow: /wp-admin/admin-ajax.php',
      'Disallow: /wp-login.php',
      'Disallow: /readme.html'
    ];

    if (level !== 'low') {
      lines.push(
        'Disallow: /?s=',
        'Disallow: /search/',
        'Disallow: /feed/',
        'Disallow: /trackback/'
      );
    }

    if (level === 'high') {
      lines.push(
        'Disallow: /wp-includes/',
        'Disallow: /wp-content/cache/',
        'Disallow: /wp-json/',
        'Disallow: /xmlrpc.php',
        'Disallow: /comments/',
        'Disallow: /author/',
        'Disallow: /*?replytocom=*'
      );
    }

    const seen = new Set(lines);
    PLUGINS.forEach(function (plugin) {
      if (!plugins.includes(plugin)) return;
      PLUGIN_RULES[plugin].forEach(function (rule) {
        if (seen.has(rule)) return;
        seen.add(rule);
        lines.push(rule);
      });
    });

    return lines;
  }

  function buildRobots(config, nowMs) {
    const cfg = config || {};
    const siteUrl = typeof cfg.siteUrl === 'string' ? cfg.siteUrl : '';
    const requestedEngines = Array.isArray(cfg.engines) ? cfg.engines : [];
    const engines = requestedEngines.filter(function (engine) {
      return ENGINES.includes(engine);
    });
    const security = normalizeSecurity(cfg.security);
    const requestedPlugins = Array.isArray(cfg.plugins) ? cfg.plugins : [];
    const plugins = requestedPlugins.filter(function (plugin) {
      return PLUGINS.includes(plugin);
    });

    const crawlDelay = normalizeCrawlDelay(cfg.crawlDelay);
    const useWildcard = engines.length === 0 || engines.includes('all');
    const targetsYandex = useWildcard || engines.includes('Yandex');

    const date = new Date(Number.isFinite(nowMs) ? nowMs : Date.now());
    const header = [
      '# robots.txt generated by GLOBUS.studio',
      '# ' + date.toISOString(),
      '# https://globus.studio'
    ];

    const rules = buildRules({ security: security, plugins: plugins });
    const blocks = [];

    if (useWildcard) {
      const block = ['User-agent: *'].concat(rules);
      if (crawlDelay !== null) block.push('Crawl-delay: ' + crawlDelay);
      blocks.push(block);
    } else {
      engines.forEach(function (engine) {
        const block = ['User-agent: ' + engine].concat(rules);
        if (crawlDelay !== null && (engine === 'Bingbot' || engine === 'Yandex')) {
          block.push('Crawl-delay: ' + crawlDelay);
        }
        blocks.push(block);
      });
    }

    if (cfg.blockAi) {
      blocks.push(
        AI_BOTS.map(function (bot) {
          return 'User-agent: ' + bot;
        }).concat(['Disallow: /'])
      );
    }

    const tail = [];
    if (cfg.addSitemap) {
      const custom = typeof cfg.sitemapUrl === 'string' ? cfg.sitemapUrl.trim() : '';
      const sitemap = custom && isHttpsUrl(custom) ? custom : defaultSitemap(siteUrl);
      if (sitemap) tail.push('Sitemap: ' + sitemap);
    }

    const host = hostFromUrl(siteUrl);
    if (targetsYandex && cfg.useYandexHost && host) {
      tail.push('Host: ' + host);
    }
    if (targetsYandex && cfg.yandexClean) {
      tail.push('Clean-param: utm_source&utm_medium&utm_campaign&utm_term&utm_content&yclid&gclid');
    }

    const parts = [
      header.join('\n'),
      '',
      blocks.map(function (block) {
        return block.join('\n');
      }).join('\n\n')
    ];
    if (tail.length) parts.push('', tail.join('\n'));

    return parts.join('\n').trim() + '\n';
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (char) {
      return ESCAPE_MAP[char];
    });
  }

  /** Highlight robots.txt directives while escaping every character safely. */
  function highlightRobots(text) {
    const source = typeof text === 'string' ? text : '';
    return source.split('\n').map(function (line) {
      if (line.charAt(0) === '#') {
        return '<span class="rb-comment">' + escapeHtml(line) + '</span>';
      }
      const match = /^([A-Za-z-]+:)(.*)$/.exec(line);
      if (match && DIRECTIVES.has(match[1])) {
        return '<span class="rb-dir">' + match[1] + '</span>' +
          '<span class="rb-val">' + escapeHtml(match[2]) + '</span>';
      }
      return escapeHtml(line);
    }).join('\n');
  }

  /** Number of logical lines, ignoring the single trailing newline. */
  function countLines(text) {
    if (typeof text !== 'string' || text === '') return 0;
    const normalized = text.replace(/\r\n/g, '\n').replace(/\n$/, '');
    return normalized === '' ? 0 : normalized.split('\n').length;
  }

  return {
    LANGS: LANGS,
    SECURITY_LEVELS: SECURITY_LEVELS,
    ENGINES: ENGINES,
    PLUGINS: PLUGINS,
    AI_BOTS: AI_BOTS,
    normalizeLang: normalizeLang,
    detectLang: detectLang,
    parseUrl: parseUrl,
    isHttpsUrl: isHttpsUrl,
    siteBase: siteBase,
    hostFromUrl: hostFromUrl,
    defaultSitemap: defaultSitemap,
    normalizeCrawlDelay: normalizeCrawlDelay,
    normalizeSecurity: normalizeSecurity,
    buildRules: buildRules,
    buildRobots: buildRobots,
    escapeHtml: escapeHtml,
    highlightRobots: highlightRobots,
    countLines: countLines
  };
});
