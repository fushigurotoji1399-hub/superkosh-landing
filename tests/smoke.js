"use strict";

const assert = require("assert");

const CDP_URL = process.env.CDP_URL || "http://127.0.0.1:9223";
const BASE_URL = process.env.BASE_URL || "http://127.0.0.1:4173/";
const CTA_URL =
  "https://antecipa.superkosh.site/identity/account/login?ReturnUrl=%2FAutenticacao%2FHome";

function sleep(ms) {
  return new Promise(function (resolve) {
    setTimeout(resolve, ms);
  });
}

async function connect() {
  const targets = await (await fetch(CDP_URL + "/json")).json();
  const target = targets.find(function (item) {
    return item.type === "page";
  });
  if (!target) throw new Error("Nenhum target de página encontrado no Edge.");

  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise(function (resolve, reject) {
    ws.addEventListener("open", resolve, { once: true });
    ws.addEventListener("error", reject, { once: true });
  });

  let nextId = 1;
  const pending = new Map();
  const eventWaiters = [];
  const errors = [];

  ws.addEventListener("message", function (event) {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      const waiter = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) waiter.reject(new Error(JSON.stringify(message.error)));
      else waiter.resolve(message.result);
    }
    if (message.method === "Runtime.exceptionThrown") {
      errors.push(message.params.exceptionDetails.text || "Exceção de runtime");
    }
    if (message.method === "Log.entryAdded" && message.params.entry.level === "error") {
      errors.push(message.params.entry.text);
    }
    for (let i = eventWaiters.length - 1; i >= 0; i -= 1) {
      const waiter = eventWaiters[i];
      if (waiter.method === message.method) {
        eventWaiters.splice(i, 1);
        clearTimeout(waiter.timer);
        waiter.resolve(message.params);
      }
    }
  });

  function send(method, params) {
    return new Promise(function (resolve, reject) {
      const id = nextId++;
      pending.set(id, { resolve: resolve, reject: reject });
      ws.send(JSON.stringify({ id: id, method: method, params: params || {} }));
    });
  }

  function waitEvent(method, timeoutMs) {
    return new Promise(function (resolve, reject) {
      const waiter = {
        method: method,
        resolve: resolve,
        timer: setTimeout(function () {
          const index = eventWaiters.indexOf(waiter);
          if (index !== -1) eventWaiters.splice(index, 1);
          reject(new Error("Timeout aguardando evento " + method));
        }, timeoutMs || 10000)
      };
      eventWaiters.push(waiter);
    });
  }

  async function evaluate(expression) {
    const result = await send("Runtime.evaluate", {
      expression: expression,
      returnByValue: true,
      awaitPromise: true
    });
    if (result.exceptionDetails) {
      throw new Error(result.exceptionDetails.text || "Erro ao avaliar JavaScript.");
    }
    return result.result.value;
  }

  return {
    ws: ws,
    send: send,
    waitEvent: waitEvent,
    evaluate: evaluate,
    errors: errors
  };
}

async function navigate(cdp, url) {
  const loaded = cdp.waitEvent("Page.loadEventFired", 10000);
  await cdp.send("Page.navigate", { url: url });
  await loaded;
  await sleep(700);
}

async function run() {
  const cdp = await connect();
  try {
    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");
    await cdp.send("Log.enable");
    await cdp.send("Network.enable");
    await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 1440,
      height: 1000,
      deviceScaleFactor: 1,
      mobile: false
    });

    await navigate(cdp, BASE_URL);

    const desktop = await cdp.evaluate(
      "(() => ({" +
        "title: document.title," +
        "h1: document.querySelector('h1') ? document.querySelector('h1').textContent.trim() : ''," +
        "ctas: Array.from(document.querySelectorAll('a')).filter(a => a.href === " +
        JSON.stringify(CTA_URL) +
        ").length," +
        "overflow: document.documentElement.scrollWidth - window.innerWidth," +
        "imagesOk: Array.from(document.images).every(img => img.complete && img.naturalWidth > 0)," +
        "reveals: document.querySelectorAll('.reveal.is-visible').length" +
      "}))()"
    );

    assert.ok(desktop.title.includes("Superkosh"));
    assert.ok(desktop.h1.includes("Seu caixa não precisa"));
    assert.ok(desktop.ctas >= 5);
    assert.ok(desktop.overflow <= 1);
    assert.strictEqual(desktop.imagesOk, true);
    assert.ok(desktop.reveals > 0);

    const faqOpen = await cdp.evaluate(
      "(() => {" +
        "const d = document.querySelector('.faq-list details');" +
        "d.querySelector('summary').click();" +
        "return d.open;" +
      "})()"
    );
    assert.strictEqual(faqOpen, true);

    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true
    });
    await navigate(cdp, BASE_URL);

    const mobile = await cdp.evaluate(
      "(() => ({" +
        "overflow: document.documentElement.scrollWidth - window.innerWidth," +
        "toggleVisible: getComputedStyle(document.querySelector('.nav-toggle')).display !== 'none'," +
        "mobileCtaVisible: getComputedStyle(document.querySelector('.mobile-cta')).display !== 'none'," +
        "menuHidden: !document.querySelector('.site-header').classList.contains('nav-open')" +
      "}))()"
    );

    assert.ok(mobile.overflow <= 1);
    assert.strictEqual(mobile.toggleVisible, true);
    assert.strictEqual(mobile.mobileCtaVisible, true);
    assert.strictEqual(mobile.menuHidden, true);

    const menuOpened = await cdp.evaluate(
      "(() => {" +
        "document.querySelector('.nav-toggle').click();" +
        "return document.querySelector('.site-header').classList.contains('nav-open');" +
      "})()"
    );
    assert.strictEqual(menuOpened, true);

    assert.deepStrictEqual(cdp.errors, []);
    console.log("OK: smoke test da landing Superkosh passou em desktop e mobile.");
  } finally {
    cdp.ws.close();
  }
}

run().catch(function (err) {
  console.error(err);
  process.exit(1);
});
