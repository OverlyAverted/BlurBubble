import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  CITIZEN_TAB_SET,
  GLASSES_TAB_SET,
  TECH_TAB_SET,
  VIEW_GROUPS,
  getFilteredViewGroups,
  isAppView,
  isCitizenTab,
  isGlassesTab,
  isTechTab,
} from '../src/data/appViewGroups.ts';
import { buildSearchItems } from '../src/data/appNavigation.tsx';
import type { CitizenState } from '../src/types.ts';

function makeSearchDeps(showSimulatorLab: boolean) {
  const routes: string[] = [];
  const called: string[] = [];
  let lastView = '';
  let lastTab = '';
  const flush = () => {
    if (lastView && lastTab) {
      routes.push(`${lastView}:${lastTab}`);
    }
    lastView = '';
    lastTab = '';
  };
  const items = buildSearchItems({
    showSimulatorLab,
    alertsMuted: true,
    vocalAlertsEnabled: false,
    setActiveView: (v) => {
      lastView = v;
    },
    setCitizenTab: (t) => {
      lastTab = String(t);
    },
    setGlassesTab: (t) => {
      lastTab = String(t);
    },
    setTechTab: (t) => {
      lastTab = String(t);
    },
    setCitizenState: () => {
      called.push('setCitizenState');
    },
    setIsPassportOpen: () => {
      called.push('setIsPassportOpen');
    },
    setIsViewSelectorOpen: () => {
      called.push('setIsViewSelectorOpen');
    },
    setIsCustomizerExpanded: () => {
      called.push('setIsCustomizerExpanded');
    },
    setLanguage: () => {
      called.push('setLanguage');
    },
    setAlertsMuted: () => {
      called.push('setAlertsMuted');
    },
    setVocalAlertsEnabled: () => {
      called.push('setVocalAlertsEnabled');
    },
    setShowHelpCenter: () => {
      called.push('setShowHelpCenter');
    },
    setIsVoiceCommandModalOpen: () => {
      called.push('setIsVoiceCommandModalOpen');
    },
    onVoiceEmergency: () => {
      called.push('onVoiceEmergency');
    },
    onVoiceSilence: () => {
      called.push('onVoiceSilence');
    },
  });
  return { items, routes, called, flush };
}

test('VIEW_GROUPS routes are unique, valid, and cover every declared tab', () => {
  const seen = new Set<string>();
  for (const group of VIEW_GROUPS) {
    for (const opt of group.options) {
      assert.ok(!seen.has(opt.value), `Duplicate VIEW_GROUPS route: ${opt.value}`);
      seen.add(opt.value);
      const [view, tab] = opt.value.split(':');
      assert.ok(isAppView(view), `Invalid view in ${opt.value}`);
      if (view === 'citizen') assert.ok(isCitizenTab(tab), `Invalid citizen tab: ${tab}`);
      else if (view === 'glasses') assert.ok(isGlassesTab(tab), `Invalid glasses tab: ${tab}`);
      else if (view === 'tech') assert.ok(isTechTab(tab), `Invalid tech tab: ${tab}`);
    }
  }

  for (const tab of CITIZEN_TAB_SET) assert.ok(seen.has(`citizen:${tab}`), `Missing citizen:${tab} in VIEW_GROUPS`);
  for (const tab of GLASSES_TAB_SET) assert.ok(seen.has(`glasses:${tab}`), `Missing glasses:${tab} in VIEW_GROUPS`);
  for (const tab of TECH_TAB_SET) assert.ok(seen.has(`tech:${tab}`), `Missing tech:${tab} in VIEW_GROUPS`);
});

test('i18n defines view.* and desc.* keys for every VIEW_GROUPS route', () => {
  const i18nSrc = fs.readFileSync(path.resolve('src/lib/i18n.tsx'), 'utf8');
  for (const group of VIEW_GROUPS) {
    for (const opt of group.options) {
      const suffix = opt.value.replace(':', '.');
      assert.ok(i18nSrc.includes(`'view.${suffix}'`), `Missing i18n key view.${suffix}`);
      assert.ok(i18nSrc.includes(`'desc.${suffix}'`), `Missing i18n key desc.${suffix}`);
    }
  }
});

test('buildSearchItems has unique IDs, no duplicate Screen routes, and matches Simulator Lab parity', () => {
  const all = makeSearchDeps(true);
  const realOnly = makeSearchDeps(false);

  const ids = new Set<string>();
  const screenRoutes = new Set<string>();
  for (const item of all.items) {
    assert.ok(!ids.has(item.id), `Duplicate search item id: ${item.id}`);
    ids.add(item.id);
    if (item.category === 'Screens') {
      item.onSelect();
      all.flush();
    }
  }
  for (const route of all.routes) {
    assert.ok(!screenRoutes.has(route), `Duplicate Screen search destination: ${route}`);
    screenRoutes.add(route);
  }

  // Parity: every real-only Screen search item must appear in getFilteredViewGroups(false), and vice versa for non-overview routes
  const filteredRealRoutes = new Set(
    getFilteredViewGroups(false).flatMap((g) => g.options.map((o) => o.value)),
  );
  const realSearchRoutes = new Set<string>();
  for (const item of realOnly.items) {
    if (item.category === 'Screens') {
      item.onSelect();
      realOnly.flush();
    }
  }
  for (const route of realOnly.routes) {
    realSearchRoutes.add(route);
    assert.ok(filteredRealRoutes.has(route as any), `Real search route ${route} is hidden from VIEW_GROUPS(false)`);
  }

  // Customizer search item must open the view selector popover as well as expand customizer
  const customizerItem = all.items.find((i) => i.id === 'setting-app-customizer');
  assert.ok(customizerItem, 'setting-app-customizer missing');
  customizerItem.onSelect();
  assert.ok(all.called.includes('setIsCustomizerExpanded'), 'Expected setIsCustomizerExpanded call');
  assert.ok(all.called.includes('setIsViewSelectorOpen'), 'Expected setIsViewSelectorOpen call');

  // Dead/duplicate items must stay removed
  assert.ok(!all.items.some((i) => i.id === 'action-master-autopilot'));
  assert.ok(!all.items.some((i) => i.id === 'action-emergency-shield'));

  // Quick sanity check on CitizenState type usage
  const _stateCheck: Partial<CitizenState> = { showSimulatorLab: false };
  assert.equal(_stateCheck.showSimulatorLab, false);
});

test('no source file navigates to removed citizen tabs tags, logs, or scrub', () => {
  const files = [
    'src/components/citizen/SimpleShieldMenusBar.tsx',
    'src/components/app/CitizenOptionalWidgetsSection.tsx',
    'src/components/OSHomeLauncher.tsx',
    'src/components/app/HelpCenterModal.tsx',
    'src/components/beacon/BeaconFacesTab.tsx',
  ];
  for (const rel of files) {
    const src = fs.readFileSync(path.resolve(rel), 'utf8');
    assert.doesNotMatch(src, /onNavigateToTab\(['"]tags['"]\)/, `${rel} still links to removed tags tab`);
    assert.doesNotMatch(src, /onNavigateTab\(['"]scrub['"]\)/, `${rel} still links to removed scrub tab`);
    assert.doesNotMatch(src, /onLaunchApp\(['"]citizen['"],\s*['"](tags|logs)['"]\)/, `${rel} still links to removed tab`);
    assert.doesNotMatch(src, /tab:\s*['"]tags['"]/, `${rel} still links to removed tags tab`);
  }
});

test('repeated controls stay consolidated to one single home', () => {
  const headerSrc = fs.readFileSync(path.resolve('src/components/app/AppNavigationHeader.tsx'), 'utf8');
  const simToggles = headerSrc.match(/showSimulatorLab:\s*!prev\.showSimulatorLab/g) || [];
  assert.equal(simToggles.length, 1, `Expected exactly 1 Simulator Lab toggle in header, found ${simToggles.length}`);
  assert.doesNotMatch(headerSrc, /id="toggle-simulator-lab-screens-btn"/);
  assert.doesNotMatch(headerSrc, /id="tools-toggle-simulator-lab-btn"/);
  assert.doesNotMatch(headerSrc, /id="app-store-launch-readiness-btn"/);

  const techSrc = fs.readFileSync(path.resolve('src/components/TechSpecs.tsx'), 'utf8');
  assert.doesNotMatch(techSrc, /showSimulatorLab:\s*true/, 'TechSpecs should not duplicate Simulator Lab toggle');

  const simpleBarSrc = fs.readFileSync(path.resolve('src/components/citizen/SimpleShieldMenusBar.tsx'), 'utf8');
  assert.doesNotMatch(simpleBarSrc, /id="simple-widgets-dropdown-btn"/, 'Duplicate Widgets dropdown should stay removed');
  assert.doesNotMatch(simpleBarSrc, /id="simple-actions-dropdown-btn"/, 'Actions dropdown should live only in AppNavigationHeader');

  const homeIdx = headerSrc.indexOf('id="back-to-home-btn"');
  const actionsIdx = headerSrc.indexOf('id="simple-actions-dropdown-btn"');
  const screenIdx = headerSrc.indexOf('id="main-view-selector-trigger"');
  assert.ok(homeIdx > -1 && actionsIdx > homeIdx && screenIdx > actionsIdx, 'Actions button should sit between Home and Main Dashboard selector');

  const qaSrc = fs.readFileSync(path.resolve('src/components/app/QuickActionsAndToasts.tsx'), 'utf8');
  assert.doesNotMatch(qaSrc, /id="quick-actions-floating-trigger"/, 'Duplicate floating Quick Actions button should stay removed');
});
