import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildAggregatedUpdatesFeed,
  recordPlatformUpdate,
  updatesFeedBus,
} from '../serverUpdatesFeedService.ts';

function testAggregatedFeedWindowingAndRoles() {
  console.log('1. Testing Updates Feed Time-Window Math (1h vs 24h) & Role Scoping...');
  const dataFile = path.join(process.cwd(), 'data', 'app_updates_feed.json');
  const hadOriginal = fs.existsSync(dataFile);
  const originalRaw = hadOriginal ? fs.readFileSync(dataFile, 'utf-8') : null;

  try {
    const nowMs = Date.now();
    const publicFeed = buildAggregatedUpdatesFeed({ includeAdmin: false, nowMs });
    assert.ok(publicFeed.items.length >= 4, 'Should include seeded feature releases');
    assert.ok(
      publicFeed.lastHourCount <= publicFeed.lastDayCount,
      '1-hour count must never exceed 24-hour count'
    );
    assert.ok(publicFeed.latestTimestamp, 'latestTimestamp should be populated');

    // Verify newest-first ordering
    for (let i = 1; i < publicFeed.items.length; i += 1) {
      const prevMs = Date.parse(publicFeed.items[i - 1].timestamp);
      const currMs = Date.parse(publicFeed.items[i].timestamp);
      assert.ok(prevMs >= currMs, 'Updates feed items must be sorted newest-first');
    }

    // Record a public update & verify real-time bus + counts increment
    let busFired = false;
    const onEvt = (evt: any) => {
      if (evt?.type === 'UPDATES_CHANGED' && evt?.newestEntry?.id === 'test_upd_public') {
        busFired = true;
      }
    };
    updatesFeedBus.on('event', onEvt);

    const createdPublic = recordPlatformUpdate({
      id: 'test_upd_public',
      title: 'Test Feature Beacon Release',
      summary: 'Automated verification update pointing to Linked Clubs.',
      category: 'NEW_FEATURE',
      viewTarget: 'linked_clubs',
      accentHue: 'cyan',
      adminOnly: false,
    });
    updatesFeedBus.off('event', onEvt);

    assert.equal(busFired, true, 'recordPlatformUpdate must emit UPDATES_CHANGED event');
    assert.equal(createdPublic.viewTarget, 'linked_clubs');

    // Record an admin-only update & ensure public feed omits it while admin feed includes it
    recordPlatformUpdate({
      id: 'test_upd_admin_only',
      title: 'Admin Internal Audit Notice',
      summary: 'Visible only when includeAdmin is true.',
      category: 'SYSTEM_UPGRADE',
      viewTarget: 'app_admin_hub',
      accentHue: 'amber',
      adminOnly: true,
    });

    const afterPublic = buildAggregatedUpdatesFeed({ includeAdmin: false });
    const afterAdmin = buildAggregatedUpdatesFeed({ includeAdmin: true });

    assert.ok(
      afterPublic.items.some((i) => i.id === 'test_upd_public'),
      'Public feed should contain new public update'
    );
    assert.ok(
      !afterPublic.items.some((i) => i.id === 'test_upd_admin_only'),
      'Public feed must exclude adminOnly updates'
    );
    assert.ok(
      afterAdmin.items.some((i) => i.id === 'test_upd_admin_only'),
      'Admin feed should include adminOnly updates'
    );

    // Check 1h vs 24h shift when simulating nowMs 2 hours in the future
    const twoHoursLater = buildAggregatedUpdatesFeed({
      includeAdmin: false,
      nowMs: Date.now() + 2 * 60 * 60 * 1000,
    });
    assert.equal(twoHoursLater.lastHourCount, 0, 'After 2 hours with no updates, 1h count should be 0');
    assert.ok(twoHoursLater.lastDayCount >= 1, 'After 2 hours, 24h count should still include recent items');

    console.log('   OK: Feed counts, role scoping, real-time bus, and ordering verified.');
  } finally {
    if (hadOriginal && originalRaw !== null) {
      fs.writeFileSync(dataFile, originalRaw, 'utf-8');
    } else if (!hadOriginal && fs.existsSync(dataFile)) {
      fs.unlinkSync(dataFile);
    }
  }
}

function testBeaconComponentDesignAndRules() {
  console.log('2. Testing AppUpdatesBeacon UI Rules & Auto-Hide Safeguards...');
  const beaconPath = path.join(process.cwd(), 'src', 'components', 'common', 'AppUpdatesBeacon.tsx');
  const src = fs.readFileSync(beaconPath, 'utf-8');

  assert.ok(src.includes('AUTO_HIDE_TIMEOUT_MS'), 'Auto-hide timeout should be defined');
  assert.ok(src.includes('hasUnseenUpdates'), 'Beacon must appear automatically only for unseen/new updates');
  assert.ok(src.includes('Last 1 Hour'), 'Should render 1-hour summary label');
  assert.ok(src.includes('Today (24h)'), 'Should render 24-hour daily summary label');
  assert.ok(src.includes('tabular-nums'), 'Numeric counts and timestamps must use tabular-nums');
  assert.ok(src.includes('onNavigateToFeature'), 'Should navigate users directly to the highlighted feature');

  assert.ok(src.includes('Flame'), 'Should use vibrant Flame symbol inside minimized beacon');
  assert.ok(src.includes('w-9 h-9'), 'Should use compact minimized w-9 h-9 jewel icon');
  assert.equal(/\bSparkles\b/.test(src), false, 'Must not use Sparkles (Gemini-like star) symbol in popup icon');
  assert.equal(/border-l-4/.test(src), false, 'Should not use border-l-4 accent borders');
  assert.equal(/animate-pulse/.test(src), false, 'Should not use animate-pulse utility');
  assert.equal(/crickslab/i.test(src), false, 'Must not contain banned brand text');
  assert.equal(/spotlight/i.test(src), false, 'Must not contain banned text');
  assert.equal(/[\u0600-\u06FF]/.test(src), false, 'Rendered UI must not contain Urdu script strings');
  console.log('   OK: Component UI rules and safeguards verified.');
}

async function testLiveHttpUpdatesEndpoint() {
  console.log('3. Testing Live GET /api/app/updates-feed Endpoint...');
  const res = await fetch('http://localhost:3000/api/app/updates-feed', {
    cache: 'no-store',
  });
  assert.equal(res.status, 200, `Expected 200 from /api/app/updates-feed, got ${res.status}`);
  const json = await res.json();
  assert.equal(json.success, true);
  assert.ok(json.data);
  assert.ok(Array.isArray(json.data.items));
  assert.equal(typeof json.data.lastHourCount, 'number');
  assert.equal(typeof json.data.lastDayCount, 'number');
  assert.ok(json.data.items.every((item: any) => !item.adminOnly), 'Unauthenticated endpoint must never return adminOnly entries');
  console.log(
    `   OK: Live updates feed responded (1h: ${json.data.lastHourCount}, 24h: ${json.data.lastDayCount}, items: ${json.data.items.length}).`
  );
}

async function main() {
  testAggregatedFeedWindowingAndRoles();
  testBeaconComponentDesignAndRules();
  await testLiveHttpUpdatesEndpoint();
  console.log('\nALL APP UPDATES BEACON TESTS PASSED SUCCESSFULLY!');
}

main().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
