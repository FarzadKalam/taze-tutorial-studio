import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { browserPath, scenario } from '../lib/runtime.mjs';
import { installFixtureNetwork } from '../fixture-network.mjs';
import { startFixtureServer } from '../fixture-server.mjs';
import { locatorFor, applyTutorialAction } from '../capture.mjs';

// Test the live components with synthetic data. No capture, audio or screenshots.
const flow = scenario('module-record-list');
const { server, url } = await startFixtureServer(5212);
let browser;
try {
  browser = await chromium.launch({ executablePath: browserPath(), headless: true });
  const context = await browser.newContext({ viewport: { width: 1600, height: 1000 }, serviceWorkers: 'block', locale: 'fa-IR' });
  const network = await installFixtureNetwork(context, flow.fixture.id);
  const page = await context.newPage();
  page.setDefaultTimeout(18000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.goto(`${url}/?fixture=${flow.fixture.id}`, { waitUntil: 'domcontentloaded', timeout: 120000 });
    await locatorFor(page, flow.fixture.ready).waitFor({ timeout: 90000 });
    await page.locator('tr[data-row-key="31000000-0000-4000-8000-000000000015"]').waitFor();
    const rowCount = await page.locator('tr[data-row-key]').count();
    assert.equal(rowCount, 15);
    const locked = page.locator('tr[data-row-key="31000000-0000-4000-8000-000000000003"]');
    await locked.locator('.smart-table-lock-cell').waitFor();
    const response = await page.request.get(`${url}/tutorial-media/customer-sample.pdf`);
    assert.equal(response.status(), 200);
    assert.match(response.headers()['content-type'], /application\/pdf/);
    for (const step of flow.steps.filter(item => !item.requiresRehearsal)) {
      for (const action of step.actions) await applyTutorialAction(page, action);
      if (step.expect) await locatorFor(page, step.expect).waitFor();
      console.log(`PASS ${step.id}`);
    }
    assert.deepEqual(network.calls.filter(call => call.kind === 'edit-training-field'), []);
    console.log(`Training fixture: ${rowCount} rows, lock and PDF verified.`);
    assert.deepEqual(network.failures, []);
    assert.deepEqual(errors, []);
  } catch (error) {
    console.error(JSON.stringify({ errors, network: network.failures.slice(0, 20), preview: (await page.locator('body').innerText({ timeout: 1000 }).catch(() => '')).slice(0, 1500) }));
    throw error;
  }
} finally { if (browser) await browser.close(); await server.close(); }
