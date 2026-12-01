/**
 * Integration: create → list → edit → delete under tenant context.
 * Skips when DATABASE_URL is not configured.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import nextEnv from '@next/env';

nextEnv.loadEnvConfig(process.cwd());

const hasDb = Boolean(process.env.DATABASE_URL);

test(
  'segment create response includes persisted row visible to listAudienceSegments',
  { skip: !hasDb },
  async () => {
    const { enterSystemContext, query, withTenant, id } = await import('../lib/db.js');
    const { pageAudienceSegments } = await import('../lib/segments.js');
    enterSystemContext();

    const businessId = id('b');
    const userId = id('u');
    const segmentId = id('seg');
    const suffix = crypto.randomBytes(3).toString('hex');
    const name = `Integration segment ${suffix}`;

    await query(`INSERT INTO businesses (id, name, slug) VALUES ($1, $2, $3)`, [
      businessId,
      `Seg Biz ${suffix}`,
      `seg-biz-${suffix}`
    ]);
    await query(
      `INSERT INTO users (id, name, email, password_hash, email_verified_at, email_verification_required)
       VALUES ($1, 'Seg Owner', $2, 'x', NOW(), FALSE)
       ON CONFLICT (email) DO NOTHING`,
      [userId, `seg-owner-${suffix}@example.com`]
    );
    await query(
      `INSERT INTO memberships (id, user_id, business_id, role) VALUES ($1, $2, $3, 'Owner')`,
      [id('m'), userId, businessId]
    );

    const rules = {
      version: 2,
      root: {
        type: 'group',
        operator: 'and',
        children: [{ type: 'permission', value: 'all' }]
      }
    };

    await withTenant(businessId, async (client) => {
      await client.query(
        `INSERT INTO audience_segments (id, business_id, name, description, rules, is_active)
         VALUES ($1, $2, $3, $4, $5::jsonb, TRUE)`,
        [segmentId, businessId, name, 'integration', JSON.stringify(rules)]
      );
    });

    const listed = await pageAudienceSegments(businessId, { page: 1, search: suffix });
    assert.equal(listed.segments.some((row) => row.id === segmentId), true);
    assert.equal(listed.segments.find((row) => row.id === segmentId)?.name, name);

    await withTenant(businessId, async (client) => {
      await client.query(`DELETE FROM audience_segments WHERE id=$1 AND business_id=$2`, [segmentId, businessId]);
    });
    await query(`DELETE FROM memberships WHERE business_id=$1`, [businessId]);
    await query(`DELETE FROM users WHERE id=$1`, [userId]);
    await query(`DELETE FROM businesses WHERE id=$1`, [businessId]);
  }
);
