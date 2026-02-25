import test from 'node:test';
import assert from 'node:assert/strict';
import { getTargetLocationId } from './location.js';

test('always returns configured fixed branch id', async () => {
  const original = process.env.SINGLE_BRANCH_LOCATION_ID;
  process.env.SINGLE_BRANCH_LOCATION_ID = '7';

  const req = {
    headers: { 'x-location-id': '99' },
    query: { location_id: '88' },
    user: { id: 2, role: 'manager', location_id: 5 },
  };

  const locationId = await getTargetLocationId(req, async () => ({ rows: [{ id: 7 }] }));
  assert.equal(locationId, 7);

  if (original === undefined) {
    delete process.env.SINGLE_BRANCH_LOCATION_ID;
  } else {
    process.env.SINGLE_BRANCH_LOCATION_ID = original;
  }
});

test('throws 500 when SINGLE_BRANCH_LOCATION_ID is missing', async () => {
  const original = process.env.SINGLE_BRANCH_LOCATION_ID;
  delete process.env.SINGLE_BRANCH_LOCATION_ID;

  await assert.rejects(() => getTargetLocationId({ headers: {}, query: {}, user: { id: 1 } }, async () => ({ rows: [] })), (err) => {
    assert.equal(err.status, 500);
    return true;
  });

  if (original === undefined) {
    delete process.env.SINGLE_BRANCH_LOCATION_ID;
  } else {
    process.env.SINGLE_BRANCH_LOCATION_ID = original;
  }
});
