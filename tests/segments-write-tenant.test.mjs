import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

test('segment save/delete bind tenant GUC via withTenant after body parse', () => {
  const source = fs.readFileSync(path.join(process.cwd(), 'lib/segments.js'), 'utf8');
  assert.match(source, /withTenant\(/);
  assert.match(source, /Body\/await can drop ALS tenant context/);
  assert.match(source, /enterTenantContext\(businessId\)/);
  assert.doesNotMatch(
    source,
    /await query\(\s*`INSERT INTO audience_segments/
  );
});
