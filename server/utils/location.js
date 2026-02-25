let fixedLocationValidated = false;

function resolveSingleBranchLocationId() {
  const id = Number(process.env.SINGLE_BRANCH_LOCATION_ID);
  if (!Number.isInteger(id) || id <= 0) {
    const configError = new Error('SINGLE_BRANCH_LOCATION_ID must be set to a positive integer.');
    configError.status = 500;
    throw configError;
  }
  return id;
}

async function ensureFixedLocationExists(locationId, dbQuery) {
  if (fixedLocationValidated || typeof dbQuery !== 'function') {
    return;
  }

  const result = await dbQuery(
    'SELECT id FROM locations WHERE id = $1 AND is_active = true',
    [locationId]
  );

  if (result.rows.length === 0) {
    const missingError = new Error(`Configured SINGLE_BRANCH_LOCATION_ID ${locationId} was not found as an active location.`);
    missingError.status = 500;
    throw missingError;
  }

  fixedLocationValidated = true;
}

export async function getTargetLocationId(req, dbQuery) {
  const locationId = resolveSingleBranchLocationId();
  await ensureFixedLocationExists(locationId, dbQuery);
  return locationId;
}
