'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { JSDOM, VirtualConsole } = require('jsdom');

const ROOT = path.resolve(__dirname, '..');
const HTML = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

function installScheduler(win) {
  const timers = [];
  let sequence = 0;

  function push(fn, ms) {
    sequence += 1;
    timers.push({ id: sequence, fn: fn, ms: ms, cancelled: false });
    return sequence;
  }

  win.setTimeout = function (fn, ms) {
    return push(fn, ms);
  };
  win.clearTimeout = function (id) {
    timers.forEach(function (timer) {
      if (timer.id === id) timer.cancelled = true;
    });
  };
  win.requestAnimationFrame = function (fn) {
    return push(fn, 0);
  };
  win.cancelAnimationFrame = win.clearTimeout;

  win.__timers = timers;
  win.__pendingTimers = function () {
    return timers.filter(function (timer) { return !timer.cancelled; }).length;
  };
  win.__flush = function () {
    const batch = timers.splice(0, timers.length);
    batch.forEach(function (timer) {
      if (!timer.cancelled) timer.fn();
    });
    return batch.length;
  };
  win.__flushAll = function () {
    let guard = 0;
    while (timers.length > 0 && guard < 100) {
      win.__flush();
      guard += 1;
    }
  };
}

function createWindow(options) {
  const opts = options || {};
  const virtualConsole = new VirtualConsole();
  const jsdomErrors = [];
  virtualConsole.on('jsdomError', function (error) {
    jsdomErrors.push(error);
  });

  const dom = new JSDOM(HTML, {
    url: opts.url || 'https://example.com/',
    runScripts: 'outside-only',
    pretendToBeVisual: true,
    virtualConsole: virtualConsole
  });
  const win = dom.window;

  win.__BUILD_TIME__ = 'test-build';
  win.matchMedia = function (query) {
    return {
      matches: Boolean(opts.prefersDark),
      media: query,
      onchange: null,
      addListener: function () {},
      removeListener: function () {},
      addEventListener: function () {},
      removeEventListener: function () {},
      dispatchEvent: function () { return false; }
    };
  };

  Object.defineProperty(win.navigator, 'language', {
    configurable: true,
    value: opts.language || 'en-US'
  });

  installScheduler(win);

  const anchorClicks = [];
  win.HTMLAnchorElement.prototype.click = function () {
    anchorClicks.push({ href: this.href, download: this.download });
  };
  win.__anchorClicks = anchorClicks;

  if (opts.beforeInit) opts.beforeInit(win, dom);

  return { dom: dom, win: win, jsdomErrors: jsdomErrors };
}

function boot(options) {
  const Core = require('../assets/js/core.js');
  const { createApp } = require('../assets/js/app.js');
  const environment = createWindow(options);
  const app = createApp(environment.win);
  if (options && options.beforeApp) options.beforeApp(environment.win, app);
  app.init();
  return {
    dom: environment.dom,
    win: environment.win,
    jsdomErrors: environment.jsdomErrors,
    app: app,
    Core: Core
  };
}

function mockClipboard(win, implementation) {
  Object.defineProperty(win.navigator, 'clipboard', {
    configurable: true,
    value: implementation
  });
}

module.exports = {
  ROOT: ROOT,
  HTML: HTML,
  createWindow: createWindow,
  boot: boot,
  mockClipboard: mockClipboard
};
