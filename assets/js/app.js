/*
 * UI controller for the WordPress robots.txt generator.
 * Exposed as a factory so the DOM logic can be tested with jsdom.
 */
(function (root, factory) {
  /* node:coverage disable */
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./core.js'));
  } else {
    root.RobotsApp = factory(root.RobotsCore);
    const app = root.RobotsApp.createApp(root);
    root.RobotsApp.instance = app;
    const boot = function () {
      app.init();
    };
    if (root.document.readyState === 'loading') {
      root.document.addEventListener('DOMContentLoaded', boot, { once: true });
    } else {
      boot();
    }
  }
  /* node:coverage enable */
})(globalThis, function (Core) {
  'use strict';

  function createApp(win) {
    const document = win.document;

    const $ = function (selector, context) {
      return (context || document).querySelector(selector);
    };
    const $$ = function (selector, context) {
      return Array.from((context || document).querySelectorAll(selector));
    };

    const i18n = {
      ru: {
        appTitle: 'Генератор robots.txt для WordPress',
        appSubtitle: 'Соберите корректный robots.txt за минуты',
        skipToGenerator: 'Перейти к генератору',
        statusClient: 'Без трекинга',
        heroEyebrow: 'robots.txt для WordPress',
        heroTitle: 'Создайте идеальный robots.txt для WordPress',
        heroSub: 'Умный генератор с поддержкой Google, Yandex, Bing и AI-краулеров. Выберите нужные параметры и получите готовый файл за секунды.',
        badgeFree: 'Бесплатно',
        uspHttps: 'HTTPS-валидация',
        uspClientSide: '100% в браузере',
        uspWordPress: 'WordPress-правила',
        btnStart: 'Собрать robots.txt',
        btnLearn: 'Как это работает',
        sectionSetup: 'Настройки',
        setupTitle: 'Настройте под свой сайт',
        setupIntro: 'Все параметры сохраняются локально. Результат обновляется сразу и готов к загрузке на сервер.',
        sectionOutput: 'Результат',
        labelSiteUrl: 'Адрес сайта (https://example.com)',
        hintSiteUrl: 'Введите HTTPS-адрес, нужен для Host/Yandex и Sitemap',
        labelEngines: 'Целевые поисковые системы',
        engineAll: 'Все',
        labelSecurity: 'Уровень безопасности',
        secLow: 'Низкий — минимум запретов',
        secRec: 'Рекомендуется — баланс',
        secHigh: 'Высокий — строже',
        hintSecurity: 'Строже правила могут помешать индексации ресурсов темы/плагинов',
        labelPlugins: 'Плагины WordPress',
        labelSitemap: 'Добавить Sitemap',
        labelSitemapUrl: 'Адрес Sitemap',
        hintSitemap: 'Если используете Yoast/RankMath - обычно sitemap_index.xml',
        labelAdvanced: 'Дополнительно',
        optYandexHost: 'Директива Host для Yandex',
        optCrawlDelay: 'Crawl-delay (Bing/Yandex)',
        hintCrawlDelay: 'От 1 до 20 секунд. Влияет только на Bing и Yandex.',
        optYandexClean: 'Yandex Clean-param (utm_* и др.)',
        labelAiBlock: 'Блокировать AI-краулеры',
        hintAiBlock: 'GPTBot, ClaudeBot, CCBot и другие AI-боты',
        btnGenerate: 'Сгенерировать',
        btnReset: 'Сброс',
        btnCopy: 'Копировать',
        btnDownload: 'Скачать',
        disclaimer: 'Важно: чрезмерные ограничения могут ухудшить индексацию. Проверяйте правила в Google Search Console и Яндекс.Вебмастер.',
        devBy: 'Разработчик',
        orderDev: 'Заказать разработку',
        seoTitle: 'Генератор robots.txt для WordPress - онлайн инструмент | GLOBUS.studio',
        seoDesc: 'Умный генератор robots.txt для WordPress: Google, Yandex, Bing. Уровни безопасности, карта сайта, поддержка плагинов. Быстро и бесплатно.',
        seoKicker: 'Практический гид',
        ogImageAlt: 'Генератор robots.txt для WordPress от GLOBUS.studio',
        ogLocale: 'ru_RU',
        seoHeading: 'Как составить идеальный robots.txt для WordPress',
        seoIntro: 'Правильный robots.txt помогает поисковым системам эффективнее обходить сайт, экономить краулинговый бюджет и избегать индексации служебных страниц. Ниже - практические советы и частые вопросы.',
        seoBest: 'Лучшие практики',
        seoBest1: 'Не закрывайте CSS/JS ассеты темы и плагинов - иначе ухудшится рендеринг и оценка качества страниц.',
        seoBest2: 'Закрывайте административные и персональные разделы (wp-admin, корзина/checkout), чтобы не засорять индекс.',
        seoBest3: 'Добавляйте корректный Sitemap для быстрой переиндексации и обнаружения новых страниц.',
        seoBest4: 'Используйте умеренный уровень ограничений («Рекомендуется») и проверяйте файл в Search Console/Вебмастере.',
        faqHeading: 'FAQ',
        faqQ1: 'Нужно ли добавлять директиву Host для Яндекса?',
        faqA1: 'Host помогает указать основное зеркало - добавляйте, если используете Яндекс и у сайта есть зеркала с www/без www.',
        faqQ2: 'Можно ли закрыть /wp-content/ и /wp-includes/?',
        faqA2: 'Не рекомендуется - там находятся необходимые стили и скрипты. Строгое закрытие может повредить индексации.',
        faqQ3: 'Что такое Crawl-delay и когда его использовать?',
        faqA3: 'Директива замедляет скорость краулинга для отдельных ботов (например Bing/Yandex). Используйте, если сервер перегружается от обхода.',
        faqQ4: 'Как проверить robots.txt?',
        faqA4: 'Используйте инструмент проверки robots.txt в Google Search Console или Яндекс.Вебмастер. Также можно просто открыть yoursite.com/robots.txt в браузере.',
        faqQ5: 'Зачем блокировать AI-краулеры?',
        faqA5: 'AI-боты (GPTBot, ClaudeBot, CCBot) скачивают контент для обучения моделей. Блокировка защищает авторские права и снижает нагрузку на сервер.',
        faqQ6: 'Что будет, если удалить robots.txt?',
        faqA6: 'Без robots.txt поисковые системы будут обходить все доступные страницы, включая служебные. Это может засорить индекс техническими страницами.',
        lineCount: 'Строк',
        outputNote: 'Обновляется автоматически',
        previewEmpty: 'Введите адрес сайта — здесь появится robots.txt',
        footerTagline: 'Бесплатный генератор robots.txt для WordPress. Работает полностью в браузере.',
        themeToggle: 'Переключить тему',
        langSwitch: 'Переключение языка',
        copied: 'Скопировано',
        copyFailed: 'Не удалось скопировать'
      },
      en: {
        appTitle: 'robots.txt Generator for WordPress',
        appSubtitle: 'Build a proper robots.txt in minutes',
        skipToGenerator: 'Skip to the generator',
        statusClient: 'No tracking',
        heroEyebrow: 'robots.txt for WordPress',
        heroTitle: 'Build the perfect robots.txt for WordPress',
        heroSub: 'Smart generator supporting Google, Yandex, Bing, and AI crawlers. Configure your settings and get a ready file in seconds.',
        badgeFree: 'Free',
        uspHttps: 'HTTPS validation',
        uspClientSide: '100% client-side',
        uspWordPress: 'WordPress-aware',
        btnStart: 'Build robots.txt',
        btnLearn: 'How it works',
        sectionSetup: 'Setup',
        setupTitle: 'Configure it for your site',
        setupIntro: 'Every setting is saved locally. The result updates instantly and is ready to upload.',
        sectionOutput: 'Output',
        labelSiteUrl: 'Site URL (https://example.com)',
        hintSiteUrl: 'Enter HTTPS site URL. Used for Host and Sitemap',
        labelEngines: 'Target search engines',
        engineAll: 'All',
        labelSecurity: 'Security level',
        secLow: 'Low — minimal blocks',
        secRec: 'Recommended — balanced',
        secHigh: 'High — stricter',
        hintSecurity: 'Stricter rules can hurt indexing of theme/plugin assets',
        labelPlugins: 'WordPress plugins',
        labelSitemap: 'Add Sitemap',
        labelSitemapUrl: 'Sitemap URL',
        hintSitemap: 'For Yoast/RankMath it is usually sitemap_index.xml',
        labelAdvanced: 'Advanced',
        optYandexHost: 'Yandex Host directive',
        optCrawlDelay: 'Crawl-delay (Bing/Yandex)',
        hintCrawlDelay: '1 to 20 seconds. Affects Bing and Yandex only.',
        optYandexClean: 'Yandex Clean-param (utm_* etc.)',
        labelAiBlock: 'Block AI crawlers',
        hintAiBlock: 'GPTBot, ClaudeBot, CCBot and other AI bots',
        btnGenerate: 'Generate',
        btnReset: 'Reset',
        btnCopy: 'Copy',
        btnDownload: 'Download',
        disclaimer: 'Note: overly strict rules can harm indexing. Validate in Search Console and Yandex.Webmaster.',
        devBy: 'Built by',
        orderDev: 'Hire us',
        seoTitle: 'robots.txt Generator for WordPress - online tool | GLOBUS.studio',
        seoDesc: 'Smart robots.txt generator for WordPress: Google, Yandex, Bing. Security levels, sitemap, plugin-aware. Fast and free.',
        seoKicker: 'Practical guide',
        ogImageAlt: 'robots.txt generator for WordPress by GLOBUS.studio',
        ogLocale: 'en_US',
        seoHeading: 'How to craft a perfect robots.txt for WordPress',
        seoIntro: 'A proper robots.txt guides crawlers, saves crawl budget, and avoids indexing utility pages. Below are practical tips and FAQs.',
        seoBest: 'Best practices',
        seoBest1: 'Do not block theme/plugin CSS/JS assets - this degrades rendering and quality signals.',
        seoBest2: 'Block administrative and personal areas (wp-admin, cart/checkout) to keep the index clean.',
        seoBest3: 'Add a correct Sitemap to speed up reindexing and discovery.',
        seoBest4: 'Use a balanced restrictions level (Recommended) and verify in Search Console.',
        faqHeading: 'FAQ',
        faqQ1: 'Should I add Yandex Host?',
        faqA1: 'Host helps specify the main mirror. Add it when using Yandex and you have www/non-www mirrors.',
        faqQ2: 'Can I block /wp-content/ and /wp-includes/?',
        faqA2: 'Not recommended - they contain required CSS/JS. Strict blocking harms indexing.',
        faqQ3: 'What is Crawl-delay and when to use it?',
        faqA3: 'It slows crawl rate for specific bots (e.g., Bing/Yandex). Use if crawling overloads your server.',
        faqQ4: 'How to verify robots.txt?',
        faqA4: 'Use the robots.txt tester in Google Search Console or Yandex.Webmaster. You can also open yoursite.com/robots.txt directly in a browser.',
        faqQ5: 'Why block AI crawlers?',
        faqA5: 'AI bots (GPTBot, ClaudeBot, CCBot) download content to train models. Blocking them protects copyrights and reduces server load.',
        faqQ6: 'What happens if I delete robots.txt?',
        faqA6: 'Without robots.txt, search engines will crawl all accessible pages, including utility ones. This can clutter the index with technical pages.',
        lineCount: 'Lines',
        outputNote: 'Updates automatically',
        previewEmpty: 'Enter your site URL — your robots.txt will appear here',
        footerTagline: 'Free robots.txt generator for WordPress. Runs entirely in your browser.',
        themeToggle: 'Toggle theme',
        langSwitch: 'Language switch',
        copied: 'Copied',
        copyFailed: 'Copy failed'
      }
    };

    const state = {
      lang: 'en',
      autoSitemap: true
    };

    let debounceTimer = null;
    let eventsBound = false;
    let initialized = false;

    function readStorage(key) {
      try {
        return win.localStorage ? win.localStorage.getItem(key) : null;
      } catch (e) {
        return null;
      }
    }

    function writeStorage(key, value) {
      try {
        if (win.localStorage) win.localStorage.setItem(key, value);
      } catch (e) {
        /* Storage can be unavailable in private/incognito mode. */
      }
    }

    function removeStorage(key) {
      try {
        if (win.localStorage) win.localStorage.removeItem(key);
      } catch (e) {
        /* Ignore. */
      }
    }

    function parseStored(key) {
      const raw = readStorage(key);
      if (!raw) return null;
      try {
        return JSON.parse(raw);
      } catch (e) {
        return null;
      }
    }

    function setFieldError(input, invalid) {
      input.setAttribute('aria-invalid', invalid ? 'true' : 'false');
      input.closest('[data-field]').setAttribute('data-field', invalid ? 'error' : '');
    }

    function siteRootUrl() {
      const url = new win.URL(win.location.href);
      url.hash = '';
      url.search = '';
      let path = url.pathname;
      path = path.replace(/\/(?:ru|en)\/(?:index\.html)?$/, '/');
      path = path.replace(/\/index\.html$/, '/');
      if (!path.endsWith('/')) path = path.replace(/[^/]*$/, '');
      url.pathname = path;
      return url.toString();
    }

    function languageUrl(lang) {
      if (win.location.protocol === 'file:') {
        const url = new win.URL(win.location.href);
        url.hash = '';
        url.searchParams.set('lang', lang);
        return url.toString();
      }
      return new win.URL(lang + '/', siteRootUrl()).toString();
    }

    function ogImageUrl(lang) {
      return new win.URL('assets/img/og-' + lang + '.png', siteRootUrl()).toString();
    }

    function renderJsonLd(lang, pageUrl) {
      const dict = i18n[lang];
      const currentUrl = pageUrl || languageUrl(lang);
      const siteRoot = siteRootUrl();
      const faqs = [
        { q: dict.faqQ1, a: dict.faqA1 },
        { q: dict.faqQ2, a: dict.faqA2 },
        { q: dict.faqQ3, a: dict.faqA3 },
        { q: dict.faqQ4, a: dict.faqA4 },
        { q: dict.faqQ5, a: dict.faqA5 },
        { q: dict.faqQ6, a: dict.faqA6 }
      ];

      const graph = {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'SoftwareApplication',
            name: dict.appTitle,
            applicationCategory: 'DeveloperApplication',
            operatingSystem: 'Web',
            url: currentUrl,
            isAccessibleForFree: true,
            featureList: ['WordPress rules', 'Yandex directives', 'AI crawler blocking', 'Sitemap', 'Plugin presets'],
            offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' },
            author: { '@type': 'Organization', name: 'GLOBUS.studio', url: 'https://globus.studio' },
            inLanguage: lang
          },
          {
            '@type': 'FAQPage',
            mainEntity: faqs.map(function (faq) {
              return {
                '@type': 'Question',
                name: faq.q,
                acceptedAnswer: { '@type': 'Answer', text: faq.a }
              };
            })
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'GLOBUS.studio', item: 'https://globus.studio' },
              { '@type': 'ListItem', position: 2, name: dict.appTitle, item: currentUrl }
            ]
          },
          {
            '@type': 'WebSite',
            '@id': siteRoot + '#website',
            url: siteRoot,
            name: dict.appTitle,
            inLanguage: lang
          }
        ]
      };

      let element = document.getElementById('ldJson');
      if (!element) {
        element = document.createElement('script');
        element.type = 'application/ld+json';
        element.id = 'ldJson';
        document.head.appendChild(element);
      }
      element.textContent = JSON.stringify(graph);
    }

    function setLang(value, options) {
      const opts = options || {};
      const lang = Core.normalizeLang(value) || Core.normalizeLang(state.lang) || 'en';
      state.lang = lang;
      if (opts.persist !== false) writeStorage('lang', lang);

      document.documentElement.lang = lang;
      const dict = i18n[lang];

      $$('[data-i18n]').forEach(function (element) {
        const key = element.getAttribute('data-i18n');
        const translation = dict[key];
        if (typeof translation === 'string') element.textContent = translation;
      });

      $$('[data-i18n-aria]').forEach(function (element) {
        const key = element.getAttribute('data-i18n-aria');
        const translation = dict[key];
        if (typeof translation === 'string') element.setAttribute('aria-label', translation);
      });

      document.title = dict.seoTitle;
      $$('meta[name="description"]').forEach(function (element) {
        element.setAttribute('content', dict.seoDesc);
      });
      $$('meta[property="og:title"]').forEach(function (element) {
        element.setAttribute('content', dict.appTitle + ' - GLOBUS.studio');
      });
      $$('meta[property="og:description"]').forEach(function (element) {
        element.setAttribute('content', dict.seoDesc);
      });
      $$('meta[name="twitter:title"]').forEach(function (element) {
        element.setAttribute('content', dict.appTitle);
      });
      $$('meta[name="twitter:description"]').forEach(function (element) {
        element.setAttribute('content', dict.seoDesc);
      });

      const ruUrl = languageUrl('ru');
      const enUrl = languageUrl('en');
      const selfUrl = lang === 'ru' ? ruUrl : enUrl;
      const ogImage = ogImageUrl(lang);
      $$('meta[property="og:image"]').forEach(function (element) {
        element.setAttribute('content', ogImage);
      });
      $$('meta[property="og:image:alt"]').forEach(function (element) {
        element.setAttribute('content', dict.ogImageAlt);
      });
      $$('meta[property="og:locale"]').forEach(function (element) {
        element.setAttribute('content', dict.ogLocale);
      });
      $$('meta[property="og:locale:alternate"]').forEach(function (element) {
        element.setAttribute('content', lang === 'ru' ? 'en_US' : 'ru_RU');
      });
      $$('meta[name="twitter:image"]').forEach(function (element) {
        element.setAttribute('content', ogImage);
      });
      $$('meta[name="twitter:image:alt"]').forEach(function (element) {
        element.setAttribute('content', dict.ogImageAlt);
      });
      $$('#canonicalLink').forEach(function (element) {
        element.setAttribute('href', selfUrl);
      });
      $$('#ogUrl').forEach(function (element) {
        element.setAttribute('content', selfUrl);
      });
      $$('#altRu').forEach(function (element) {
        element.setAttribute('href', ruUrl);
      });
      $$('#altEn').forEach(function (element) {
        element.setAttribute('href', enUrl);
      });
      $$('#altDefault').forEach(function (element) {
        element.setAttribute('href', enUrl);
      });

      const langRu = $('#langRu');
      langRu.setAttribute('aria-pressed', lang === 'ru' ? 'true' : 'false');
      langRu.classList.toggle('outline', lang !== 'ru');
      const langEn = $('#langEn');
      langEn.setAttribute('aria-pressed', lang === 'en' ? 'true' : 'false');
      langEn.classList.toggle('outline', lang !== 'en');

      renderJsonLd(lang, selfUrl);
      const preview = $('#robotsPreview');
      updateOutputState(preview.getAttribute('data-plain') !== null);

      try {
        win.history.replaceState(null, '', selfUrl);
      } catch (e) {
        /* file:// and sandboxed contexts may forbid history updates. */
      }
    }

    function systemPrefersDark() {
      if (typeof win.matchMedia !== 'function') return false;
      return win.matchMedia('(prefers-color-scheme: dark)').matches;
    }

    function updateThemeIcon() {
      const button = $('#themeToggle');
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      button.textContent = isDark ? '\u2600' : '\u263E';
      button.setAttribute('aria-pressed', isDark ? 'true' : 'false');
    }

    function applyTheme(theme) {
      const isDark = theme === 'dark';
      if (isDark) {
        document.documentElement.setAttribute('data-theme', 'dark');
        document.documentElement.style.colorScheme = 'dark';
      } else {
        document.documentElement.removeAttribute('data-theme');
        document.documentElement.style.colorScheme = 'light';
      }
      updateThemeIcon();
    }

    function initTheme() {
      const saved = readStorage('theme');
      let theme;
      if (saved === 'dark' || saved === 'light') {
        theme = saved;
      } else {
        theme = systemPrefersDark() ? 'dark' : 'light';
      }
      applyTheme(theme);
    }

    function toggleTheme() {
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      const next = isDark ? 'light' : 'dark';
      applyTheme(next);
      writeStorage('theme', next);
      return next;
    }

    function readForm() {
      return {
        siteUrl: $('#siteUrl').value.trim(),
        engines: $$('#engines input[type="checkbox"]').filter(function (input) {
          return input.checked;
        }).map(function (input) {
          return input.value;
        }),
        security: Core.normalizeSecurity($('#security').value),
        plugins: $$('#plugins input[type="checkbox"]').filter(function (input) {
          return input.checked;
        }).map(function (input) {
          return input.value;
        }),
        addSitemap: $('#addSitemap').checked,
        sitemapUrl: $('#sitemapUrl').value.trim(),
        useYandexHost: $('#useYandexHost').checked,
        crawlDelay: $('#crawlDelay').value.trim(),
        yandexClean: $('#yandexClean').checked,
        blockAi: $('#blockAi').checked
      };
    }

    function validateSiteUrl() {
      const input = $('#siteUrl');
      const ok = Core.isHttpsUrl(input.value.trim());
      setFieldError(input, !ok);
      return ok;
    }

    function validateSitemapUrl() {
      const input = $('#sitemapUrl');
      if (!$('#addSitemap').checked) {
        setFieldError(input, false);
        return true;
      }
      const raw = input.value.trim();
      if (!raw) {
        setFieldError(input, false);
        return true;
      }
      const ok = Core.isHttpsUrl(raw);
      setFieldError(input, !ok);
      return ok;
    }

    function updateOutputState(hasContent) {
      const preview = $('#robotsPreview');
      const copyButton = $('#btnCopy');
      const downloadButton = $('#btnDownload');
      copyButton.disabled = !hasContent;
      downloadButton.disabled = !hasContent;

      const counter = $('#lineCount');
      if (!hasContent) {
        counter.textContent = '';
        return;
      }
      const lines = Core.countLines(preview.textContent);
      counter.textContent = i18n[state.lang].lineCount + ': ' + lines;
    }

    function clearOutput() {
      const preview = $('#robotsPreview');
      preview.innerHTML = '';
      preview.removeAttribute('data-plain');
      updateOutputState(false);
    }

    function generate(options) {
      const opts = options || {};
      const siteOk = validateSiteUrl();
      const sitemapOk = validateSitemapUrl();

      if (!siteOk || !sitemapOk) {
        clearOutput();
        if (opts.focus) {
          const target = siteOk ? $('#sitemapUrl') : $('#siteUrl');
          target.focus();
        }
        return false;
      }

      const config = readForm();
      const robots = Core.buildRobots(config, Date.now());
      const preview = $('#robotsPreview');
      preview.setAttribute('data-plain', robots);
      preview.innerHTML = Core.highlightRobots(robots);
      updateOutputState(true);

      const wrap = preview.closest('.output-wrap');
      if (wrap) {
        wrap.classList.remove('flash');
        void wrap.offsetWidth; // force reflow so the animation restarts
        wrap.classList.add('flash');
      }

      writeStorage('robots_state', JSON.stringify(config));
      return true;
    }

    function prefillSitemap() {
      const siteUrl = $('#siteUrl').value.trim();
      const sitemapInput = $('#sitemapUrl');
      if (!Core.isHttpsUrl(siteUrl)) {
        state.autoSitemap = false;
        return;
      }
      const generated = Core.defaultSitemap(siteUrl);
      const current = sitemapInput.value.trim();
      if (!current) {
        sitemapInput.value = generated;
        state.autoSitemap = true;
        return;
      }
      state.autoSitemap = current === generated;
    }

    function applySavedBoolean(input, value) {
      if (typeof value === 'boolean') input.checked = value;
    }

    function restore() {
      const saved = parseStored('robots_state');
      if (!saved || typeof saved !== 'object') return;

      $('#siteUrl').value = typeof saved.siteUrl === 'string' ? saved.siteUrl : '';

      const savedEngines = Array.isArray(saved.engines) ? saved.engines : [];
      const useWildcard = savedEngines.length === 0 || savedEngines.includes('all');
      const engineBoxes = $$('#engines input[type="checkbox"]');
      engineBoxes.forEach(function (input) {
        input.checked = useWildcard
          ? input.value === 'all'
          : savedEngines.includes(input.value);
      });
      if (!engineBoxes.some(function (input) { return input.checked; })) {
        const all = $('#engines input[value="all"]');
        if (all) all.checked = true;
      }

      $('#security').value = Core.normalizeSecurity(saved.security);
      $$('#plugins input[type="checkbox"]').forEach(function (input) {
        input.checked = Array.isArray(saved.plugins) && saved.plugins.includes(input.value);
      });
      applySavedBoolean($('#addSitemap'), saved.addSitemap);
      $('#sitemapUrl').value = typeof saved.sitemapUrl === 'string' ? saved.sitemapUrl : '';
      applySavedBoolean($('#useYandexHost'), saved.useYandexHost);
      applySavedBoolean($('#yandexClean'), saved.yandexClean);
      applySavedBoolean($('#blockAi'), saved.blockAi);

      const delay = saved.crawlDelay;
      $('#crawlDelay').value =
        typeof delay === 'number' || typeof delay === 'string' ? String(delay) : '';
    }

    function syncSitemapDisabled() {
      $('#sitemapUrl').disabled = !$('#addSitemap').checked;
    }

    function debouncedGenerate() {
      if (debounceTimer !== null) win.clearTimeout(debounceTimer);
      debounceTimer = win.setTimeout(function () {
        debounceTimer = null;
        generate();
      }, 180);
      return debounceTimer;
    }

    function getOutputText() {
      const preview = $('#robotsPreview');
      const plain = preview.getAttribute('data-plain');
      return plain === null ? preview.textContent : plain;
    }

    function toast(message, variant) {
      const isError = variant === 'error';
      const element = document.createElement('div');
      element.textContent = message;
      element.setAttribute('role', 'status');
      Object.assign(element.style, {
        position: 'fixed',
        bottom: '1.5rem',
        left: '50%',
        transform: 'translateX(-50%)',
        background: isError ? '#ea4335' : '#182735',
        color: '#fff',
        padding: '10px 18px',
        border: '1px solid rgba(255,255,255,.14)',
        borderRadius: '10px',
        fontFamily: 'Montserrat, system-ui, sans-serif',
        fontSize: '12px',
        fontWeight: '600',
        letterSpacing: '.01em',
        boxShadow: '0 18px 40px rgba(11,20,29,.28)',
        zIndex: '9999',
        opacity: '0',
        transition: 'opacity .2s'
      });
      document.body.appendChild(element);

      const schedule = typeof win.requestAnimationFrame === 'function'
        ? function (callback) { win.requestAnimationFrame(callback); }
        : function (callback) { win.setTimeout(callback, 0); };

      schedule(function () {
        element.style.opacity = '1';
      });
      win.setTimeout(function () {
        element.style.opacity = '0';
        win.setTimeout(function () {
          element.remove();
        }, 250);
      }, 1500);
    }

    function legacyCopy(text) {
      let copied = false;
      try {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.top = '-9999px';
        document.body.appendChild(textarea);
        textarea.select();
        if (typeof textarea.setSelectionRange === 'function') {
          textarea.setSelectionRange(0, textarea.value.length);
        }
        copied = typeof document.execCommand === 'function' && document.execCommand('copy');
        textarea.remove();
      } catch (e) {
        copied = false;
      }
      toast(
        copied ? i18n[state.lang].copied : i18n[state.lang].copyFailed,
        copied ? 'success' : 'error'
      );
      return copied;
    }

    function copyToClipboard() {
      const text = getOutputText();
      if (!text) return false;

      const clipboard = win.navigator && win.navigator.clipboard;
      if (clipboard && typeof clipboard.writeText === 'function') {
        try {
          Promise.resolve(clipboard.writeText(text)).then(function () {
            toast(i18n[state.lang].copied);
          }, function () {
            legacyCopy(text);
          });
          return true;
        } catch (e) {
          return legacyCopy(text);
        }
      }
      return legacyCopy(text);
    }

    function downloadFile() {
      const text = getOutputText();
      if (!text) return false;

      const BlobCtor = typeof win.Blob === 'function' ? win.Blob : Blob;
      const blob = new BlobCtor([text], { type: 'text/plain;charset=utf-8' });
      const canCreateObjectUrl =
        win.URL && typeof win.URL.createObjectURL === 'function';
      const url = canCreateObjectUrl
        ? win.URL.createObjectURL(blob)
        : 'data:text/plain;charset=utf-8,' + encodeURIComponent(text);

      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'robots.txt';
      anchor.rel = 'noopener';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();

      if (canCreateObjectUrl && typeof win.URL.revokeObjectURL === 'function') {
        win.URL.revokeObjectURL(url);
      }
      return true;
    }

    function initEvents() {
      if (eventsBound) return;
      eventsBound = true;

      $('#langRu').addEventListener('click', function () {
        setLang('ru');
      });
      $('#langEn').addEventListener('click', function () {
        setLang('en');
      });
      $('#themeToggle').addEventListener('click', toggleTheme);

      $('#siteUrl').addEventListener('input', function (event) {
        const value = event.target.value.trim();
        const httpsOk = Core.isHttpsUrl(value);
        setFieldError(event.target, !httpsOk && value.length > 0);

        if (httpsOk) {
          const sitemapInput = $('#sitemapUrl');
          if (state.autoSitemap || !sitemapInput.value.trim()) {
            sitemapInput.value = Core.defaultSitemap(value);
            state.autoSitemap = true;
          }
        }
        debouncedGenerate();
      });

      $('#addSitemap').addEventListener('change', function () {
        syncSitemapDisabled();
        generate();
      });

      $('#sitemapUrl').addEventListener('input', function (event) {
        state.autoSitemap = event.target.value.trim() === '';
        debouncedGenerate();
      });

      $('#engines').addEventListener('change', function (event) {
        if (event.target.type === 'checkbox') {
          const all = $('#engines input[value="all"]');
          const others = $$('#engines input[type="checkbox"]').filter(function (input) {
            return input.value !== 'all';
          });
          if (event.target.value === 'all' && event.target.checked) {
            others.forEach(function (input) { input.checked = false; });
          } else if (others.some(function (input) { return input.checked; })) {
            all.checked = false;
          } else {
            all.checked = true;
          }
        }
        generate();
      });

      $('#generatorForm').addEventListener('submit', function (event) {
        event.preventDefault();
        generate({ focus: true });
      });
      $('#btnCopy').addEventListener('click', copyToClipboard);
      $('#btnDownload').addEventListener('click', downloadFile);
      $('#btnReset').addEventListener('click', function () {
        removeStorage('robots_state');
        try {
          win.location.reload();
        } catch (e) {
          /* jsdom and embedded previews may disallow reload. */
        }
      });

      $('#useYandexHost').addEventListener('change', generate);
      $('#crawlDelay').addEventListener('input', debouncedGenerate);
      $('#yandexClean').addEventListener('change', generate);
      $('#blockAi').addEventListener('change', generate);

      $$('#plugins input[type="checkbox"]').forEach(function (input) {
        input.addEventListener('change', generate);
      });
      $('#security').addEventListener('change', generate);
    }

    function init() {
      if (initialized) return;
      initialized = true;
      initEvents();

      const params = new win.URLSearchParams(win.location.search);
      const pageLang = Core.normalizeLang(document.documentElement.getAttribute('data-page-lang'));
      state.lang = pageLang || Core.detectLang(params, readStorage('lang'), win.navigator.language);
      initTheme();
      setLang(state.lang, { persist: false });
      restore();
      syncSitemapDisabled();
      prefillSitemap();
      if ($('#siteUrl').value.trim()) {
        generate({ focus: false });
      } else {
        clearOutput();
      }

      $$('#buildInfo').forEach(function (element) {
        element.textContent = 'Build: ' + (win.__BUILD_TIME__ || 'dev');
      });
    }

    return {
      init: init,
      initEvents: initEvents,
      setLang: setLang,
      generate: generate,
      readForm: readForm,
      restore: restore,
      prefillSitemap: prefillSitemap,
      initTheme: initTheme,
      toggleTheme: toggleTheme,
      updateThemeIcon: updateThemeIcon,
      copyToClipboard: copyToClipboard,
      downloadFile: downloadFile,
      toast: toast,
      debouncedGenerate: debouncedGenerate,
      renderJsonLd: renderJsonLd,
      state: state
    };
  }

  return { createApp: createApp };
});
