import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

test('SavedSegments applies save response before success toast and syncs list state', () => {
  const source = read('components/workspace-app.js');
  assert.match(source, /applyServerSegments/);
  assert.match(source, /handleSaved/);
  assert.match(source, /Segment saved/);
  assert.match(source, /Delete segment/);
  assert.doesNotMatch(source, /reload\(Promise\.resolve\(\),\s*editing \? 'Segment updated' : 'Segment saved'\)/);
  assert.match(source, /segmentListSignature/);
  assert.match(source, /window\.confirm/);
});

test('composer hides campaign finder until engagement rules are used and previews matches', () => {
  const source = read('components/audience-segment-composer.js');
  assert.match(source, /showCampaignFinder/);
  assert.match(source, /\/api\/segments\/preview/);
  assert.match(source, /matching contact/);
  assert.match(source, /onSaved\(result\)/);
  assert.doesNotMatch(source, /<legend>Campaign finder<\/legend>/);
});

test('segments API exposes preview route and save returns created segment', () => {
  assert.equal(fs.existsSync(path.join(root, 'app/api/segments/preview/route.js')), true);
  const lib = read('lib/segments.js');
  assert.match(lib, /previewAudienceSegment/);
  assert.match(lib, /segment:\s*\{\s*\.\.\.mapSegment\(savedRow\)/);
  assert.match(lib, /ok:\s*true/);
  assert.match(lib, /withTenant/);
});

test('Free catalogue still allows segments while campaigns stay Pro', async () => {
  const { builtInSubscriptionPlans } = await import('../lib/default-plans.js');
  const { planAllowsFeature } = await import('../lib/plan-features.js');
  const plans = builtInSubscriptionPlans();
  const free = plans.find((plan) => plan.code === 'free');
  const pro = plans.find((plan) => plan.code === 'pro');
  assert.equal(planAllowsFeature(free.features, 'segments'), true);
  assert.equal(planAllowsFeature(free.features, 'campaigns'), false);
  assert.equal(planAllowsFeature(pro.features, 'segments'), true);
  assert.equal(planAllowsFeature(pro.features, 'campaigns'), true);
});
