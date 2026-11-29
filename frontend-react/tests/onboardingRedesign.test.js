import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test, { after, before, describe } from 'node:test';
import { fileURLToPath } from 'node:url';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { createServer } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const frontendRoot = path.resolve(__dirname, '..');
const srcRoot = path.join(frontendRoot, 'src');

describe('Onboarding Redesign — Split-Canvas Live Workspace Blueprint & Obsidian-Zinc Craft', () => {
  let viteServer;

  before(async () => {
    viteServer = await createServer({
      root: frontendRoot,
      server: { middlewareMode: true, hmr: false },
      appType: 'custom',
      optimizeDeps: { noDiscovery: true },
      logLevel: 'silent',
    });
  });

  after(async () => {
    if (viteServer) {
      await viteServer.close();
    }
  });

  test('getWorkspaceMonogram deterministically derives 2-letter monogram from business or industry name', async () => {
    const { getWorkspaceMonogram } = await viteServer.ssrLoadModule('/src/utils/format.js');

    assert.equal(getWorkspaceMonogram('SKG Agro Food & Co', 'Food & Beverage'), 'SA');
    assert.equal(getWorkspaceMonogram('Sharma Polymers Pvt. Ltd.', 'Plastic Manufacturing'), 'SP');
    assert.equal(getWorkspaceMonogram('Reliance', 'FMCG'), 'RE');
    assert.equal(getWorkspaceMonogram('', 'Packaged Drinking Water'), 'PD');
    assert.equal(getWorkspaceMonogram('', ''), 'AM');
  });

  test('renders full-width AMIA chrome bar, precision stepper, split-canvas blueprint, and Indian B2B placeholders in SSR without AuthProvider', async () => {
    const { OnboardingPage } = await viteServer.ssrLoadModule('/src/pages/OnboardingPage.jsx');

    const html = renderToStaticMarkup(
      React.createElement(MemoryRouter, null, React.createElement(OnboardingPage))
    );

    // Top chrome bar & AMIA branding
    assert.ok(html.includes('ob-topbar'), 'Must render full-width top chrome bar');
    assert.ok(html.includes('AI Market Intelligence Agent'), 'Must include full AMIA wordmark');
    assert.ok(html.includes('>AMIA<'), 'Must include compact AMIA mark for < 480px mobile');
    assert.ok(html.includes('WORKSPACE SETUP'), 'Must include mono WORKSPACE SETUP label');
    assert.ok(html.includes('id="onboarding-signout-btn"') && html.includes('Sign out'), 'Must provide Sign out escape hatch');

    // Precision horizontal stepper
    assert.ok(html.includes('id="indicator-1"') && html.includes('01') && html.includes('Industry'));
    assert.ok(html.includes('id="indicator-2"') && html.includes('02') && html.includes('Business Profile'));
    assert.ok(html.includes('id="indicator-3"') && html.includes('03') && html.includes('Ready'));

    // Split canvas + Step 1 + Step 2 Indian B2B placeholders
    assert.ok(html.includes('ob-split'), 'Must render split-canvas layout container');
    assert.ok(html.includes('Configure your market desk'), 'Must render Step 1 editorial heading');
    assert.ok(html.includes('id="industry-grid"'), 'Must preserve #industry-grid');
    assert.ok(html.includes('id="step1-continue-btn"'), 'Must preserve #step1-continue-btn');
    assert.ok(html.includes('e.g. Sharma Polymers Pvt. Ltd.'), 'Must use Indian SME company placeholder');
    assert.ok(html.includes('procurement@sharmapolymers.in'), 'Must use Indian procurement email placeholder');
    assert.ok(html.includes('+91 98765 43210'), 'Must use +91 phone placeholder');
    assert.ok(html.includes('Plot 14, Sector 62, Noida, UP 201309'), 'Must use Indian industrial address placeholder');
    assert.ok(html.includes('Used for 7:00 AM WhatsApp morning digests'), 'Must include WhatsApp digest helper copy');
    assert.ok(!html.includes('+1 555 000 0000'), 'Must NOT retain generic US phone placeholder');

    // Live Workspace Blueprint aside
    assert.ok(html.includes('YOUR AMIA DESK'), 'Must render YOUR AMIA DESK header');
    assert.ok(html.includes('LIVE BLUEPRINT'), 'Must render LIVE BLUEPRINT tag');
    assert.ok(html.includes('Untitled Workspace'), 'Must render live business name fallback');
    assert.ok(html.includes('AUTO-WIRED MATERIAL FEEDS'), 'Must render Auto-Wired Material Feeds panel');
    assert.ok(html.includes('Email Digest') && html.includes('WhatsApp Alerts &amp; Copilot'), 'Must render Alert & Digest routing footer');

    // Step 3 dossier fallback in non-active SSR check (ensure no unguarded window/Date.now)
    assert.ok(!html.includes('app-layout'), 'Must NOT wrap in sidebar-based app-layout that pins content left');
  });

  test('renders signed-in user email safely in topbar when AuthContext is provided', async () => {
    const { OnboardingPage } = await viteServer.ssrLoadModule('/src/pages/OnboardingPage.jsx');
    const { AuthContext } = await viteServer.ssrLoadModule('/src/context/AuthContext.jsx');

    const html = renderToStaticMarkup(
      React.createElement(
        MemoryRouter,
        null,
        React.createElement(
          AuthContext.Provider,
          {
            value: {
              user: { userId: 7, email: 'buyer@sharmapolymers.in', businessId: null },
              business: null,
              logout: () => {},
              refreshUser: () => {},
              setBusiness: () => {},
            },
          },
          React.createElement(OnboardingPage)
        )
      )
    );

    assert.ok(html.includes('buyer@sharmapolymers.in'), 'Top chrome bar must display signed-in user email');
    assert.ok(html.includes('id="onboarding-signout-btn"'));
  });

  test('enforces strict Obsidian-Zinc CSS token contracts, reduced motion, and zero AI-slop', () => {
    const jsxSrc = fs.readFileSync(path.join(srcRoot, 'pages/OnboardingPage.jsx'), 'utf-8');
    const cssSrc = fs.readFileSync(path.join(srcRoot, 'styles/pages/onboarding.css'), 'utf-8');
    const varsSrc = fs.readFileSync(path.join(srcRoot, 'styles/variables.css'), 'utf-8');

    // Strict token rules
    for (const forbidden of ['--color-surface-subtle', '--color-border-subtle', '#f9fafb', '#f3f4f6', 'text-muted', 'Date.now(', 'Math.random(']) {
      assert.equal(jsxSrc.includes(forbidden), false, `OnboardingPage.jsx must never include ${forbidden}`);
    }
    assert.ok(jsxSrc.includes('var(--color-bg-elevated)'));
    assert.ok(jsxSrc.includes('var(--color-border)'));

    const definedTokens = new Set(Array.from(varsSrc.matchAll(/(--[a-z0-9-]+)\s*:/g), (m) => m[1]));
    for (const match of jsxSrc.matchAll(/var\((--[a-z0-9-]+)/g)) {
      assert.equal(definedTokens.has(match[1]), true, `Undefined variable ${match[1]} in OnboardingPage.jsx`);
    }

    // CSS split-canvas, responsive, dossier & reduced-motion contracts
    assert.ok(cssSrc.includes('grid-template-columns: minmax(0, 1.35fr) minmax(340px, 0.95fr)'));
    assert.ok(cssSrc.includes('@media (max-width: 959px)'));
    assert.ok(cssSrc.includes('@media (max-width: 479px)'));
    assert.ok(cssSrc.includes('grid-column: 1 / -1'));
    assert.ok(cssSrc.includes('.ob-dossier'));
    assert.ok(cssSrc.includes('prefers-reduced-motion: reduce'));
    assert.equal(cssSrc.includes('border-left: 3px solid'), false);
  });
});
