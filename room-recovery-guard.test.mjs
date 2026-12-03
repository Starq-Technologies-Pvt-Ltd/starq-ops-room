import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import {
  inspectRoomState,
  installRecovery,
  prepareRecovery,
} from './room-recovery-guard.mjs';

const UTILITY_COMMIT = 'a'.repeat(40);

function hash(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

function writeJson(file, value) {
  fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`, { flag: 'wx' });
}

function removeFixture(root) {
  if (!fs.existsSync(root)) return;
  const makeWritable = directory => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const target = path.join(directory, entry.name);
      if (entry.isDirectory()) makeWritable(target);
      else fs.chmodSync(target, 0o600);
    }
    fs.chmodSync(directory, 0o700);
  };
  makeWritable(root);
  fs.rmSync(root, { recursive: true, force: true });
}

function fixture(t) {
  const base = fs.mkdtempSync(path.join('D:\\StarqTech\\scratch\\', 'room-recovery-guard-test-'));
  t.after(() => removeFixture(base));
  const roomRoot = path.join(base, 'room');
  const artifactDir = path.join(base, 'artifacts');
  const epochDir = path.join(roomRoot, 'protocol', 'v1');
  fs.mkdirSync(path.join(roomRoot, 'locks'), { recursive: true });
  fs.mkdirSync(path.join(roomRoot, 'sqlite'), { recursive: true });
  fs.mkdirSync(epochDir, { recursive: true });
  fs.mkdirSync(artifactDir);

  const controlPath = path.join(roomRoot, 'locks', 'room-authority.json');
  const mirrorPath = path.join(roomRoot, 'room.jsonl');
  const databasePath = path.join(roomRoot, 'sqlite', 'room.db');
  const epochFile = path.join(epochDir, 'ledger-epoch.json');
  const epochModule = path.join(epochDir, 'ledger-epoch.mjs');
  fs.writeFileSync(path.join(epochDir, 'hashChain.mjs'), 'export const fixtureHashChain = true;\n');
  fs.writeFileSync(path.join(epochDir, 'envelope.mjs'), 'export const fixtureEnvelope = true;\n');
  const control = {
    version: 1,
    owner: 'VISION',
    authority: 'sqlite',
    maintenance: true,
    generation: 4,
  };
  fs.writeFileSync(controlPath, `${JSON.stringify(control)}\n`);
  writeJson(epochFile, { current: { epochId: 'epoch-fixture' } });
  fs.writeFileSync(epochModule, 'export const fixtureOnly = true;\n');

  const raw = JSON.stringify({
    brokerSequence: 21539,
    eventId: '1'.repeat(64),
    recordHash: '2'.repeat(64),
    previousRecordHash: '3'.repeat(64),
    ledgerEpochId: 'epoch-fixture',
    event: { eventId: '1'.repeat(64), senderHandle: 'fixture', type: 'fixture' },
  });
  const candidateBytes = Buffer.from(`${raw}\n`, 'utf8');
  const invalidSuffix = Buffer.from('untrusted-suffix-one\nuntrusted-suffix-two\n', 'utf8');
  const originalBytes = Buffer.concat([candidateBytes, invalidSuffix]);
  fs.writeFileSync(mirrorPath, originalBytes);

  const db = new DatabaseSync(databasePath);
  try {
    db.exec(`
      CREATE TABLE meta(key TEXT PRIMARY KEY,value TEXT) WITHOUT ROWID;
      CREATE TABLE lines(line_no INTEGER PRIMARY KEY,raw TEXT NOT NULL);
      CREATE TABLE records(
        ord INTEGER PRIMARY KEY,
        line_no INTEGER NOT NULL,
        kind TEXT NOT NULL,
        broker_seq INTEGER,
        event_id TEXT,
        record_hash TEXT,
        epoch_id TEXT
      );
    `);
    db.prepare('INSERT INTO meta(key,value) VALUES(?,?)').run('schema_version', '1');
    db.prepare('INSERT INTO lines(line_no,raw) VALUES(?,?)').run(1, raw);
    db.prepare(
      'INSERT INTO records(ord,line_no,kind,broker_seq,event_id,record_hash,epoch_id) VALUES(?,?,?,?,?,?,?)'
    ).run(1, 1, 'broker', 21539, '1'.repeat(64), '2'.repeat(64), 'epoch-fixture');
  } finally {
    db.close();
  }

  const verifyEpoch = file => ({
    ok: fs.readFileSync(file).equals(candidateBytes),
    epochId: 'epoch-fixture',
    anchor: { brokerSequence: 1, eventId: '4'.repeat(64), recordHash: '5'.repeat(64) },
    checked: 1,
    checkpointChecked: 0,
    firstNewOperationalSequence: null,
    failureCount: fs.readFileSync(file).equals(candidateBytes) ? 0 : 1,
  });
  const expectedState = inspectRoomState({ roomRoot, epochFile, epochModule });
  return {
    base,
    roomRoot,
    artifactDir,
    controlPath,
    mirrorPath,
    databasePath,
    epochFile,
    epochModule,
    candidateBytes,
    originalBytes,
    invalidSuffix,
    verifyEpoch,
    expectedState,
  };
}

function prepare(context, options = {}) {
  return prepareRecovery({
    roomRoot: context.roomRoot,
    artifactDir: context.artifactDir,
    expectedState: context.expectedState,
    epochFile: context.epochFile,
    epochModule: context.epochModule,
    verifyEpoch: options.verifyEpoch ?? context.verifyEpoch,
    utilityCommit: UTILITY_COMMIT,
    hooks: options.hooks,
  });
}

function authorize(context, prepared) {
  const review = {
    schemaVersion: 1,
    reviewer: 'codex',
    decision: 'PASS',
    utilityCommit: UTILITY_COMMIT,
    manifestSha256: prepared.manifestSha256,
  };
  const reviewPath = path.join(context.base, 'codex-review.json');
  const reviewBytes = Buffer.from(`${JSON.stringify(review, null, 2)}\n`);
  fs.writeFileSync(reviewPath, reviewBytes);
  const releasePath = path.join(context.base, 'vision-release.json');
  writeJson(releasePath, {
    schemaVersion: 1,
    owner: 'VISION',
    phase: 'install',
    executionRelease: true,
    utilityCommit: UTILITY_COMMIT,
    manifestSha256: prepared.manifestSha256,
    reviewSha256: hash(reviewBytes),
    expiresAtMs: Date.now() + 60_000,
  });
  return { reviewPath, releasePath };
}

function install(context, prepared, options = {}) {
  const authorization = authorize(context, prepared);
  return installRecovery({
    manifestPath: prepared.manifestPath,
    reviewPath: authorization.reviewPath,
    releasePath: authorization.releasePath,
    epochFile: context.epochFile,
    epochModule: context.epochModule,
    verifyEpoch: options.verifyEpoch ?? context.verifyEpoch,
    utilityCommit: UTILITY_COMMIT,
    hooks: options.hooks,
  });
}

function attemptAppendAsIngressWriter(context) {
  const lockPath = path.join(context.roomRoot, 'locks', 'ingress.lock');
  let fd;
  try {
    fd = fs.openSync(lockPath, 'wx');
  } catch (cause) {
    if (cause.code === 'EEXIST') return false;
    throw cause;
  }
  try {
    fs.appendFileSync(context.mirrorPath, Buffer.from('concurrent-writer\n'));
    return true;
  } finally {
    fs.closeSync(fd);
    fs.unlinkSync(lockPath);
  }
}

function assertIngressLockAvailable(context) {
  const lockPath = path.join(context.roomRoot, 'locks', 'ingress.lock');
  const fd = fs.openSync(lockPath, 'wx');
  fs.closeSync(fd);
  fs.unlinkSync(lockPath);
}

function assertIngressLockBusy(context) {
  const lockPath = path.join(context.roomRoot, 'locks', 'ingress.lock');
  let fd;
  try {
    fd = fs.openSync(lockPath, 'wx');
  } catch (cause) {
    assert.equal(cause.code, 'EEXIST');
    return;
  }
  fs.closeSync(fd);
  fs.unlinkSync(lockPath);
  assert.fail('concurrent ingress lock acquisition unexpectedly succeeded');
}

test('rejects mirror drift between prepare and install without overwriting it', t => {
  const context = fixture(t);
  const prepared = prepare(context);
  const drift = Buffer.concat([context.originalBytes, Buffer.from('later-change\n')]);
  fs.writeFileSync(context.mirrorPath, drift);

  assert.throws(() => install(context, prepared), { code: 'PRECONDITION_MISMATCH' });
  assert.deepEqual(fs.readFileSync(context.mirrorPath), drift);
  assert.deepEqual(fs.readFileSync(prepared.manifest.artifacts.quarantine.path), context.originalBytes);
});

test('rejects a stale generation precondition before changing the mirror', t => {
  const context = fixture(t);
  const prepared = prepare(context);
  const control = JSON.parse(fs.readFileSync(context.controlPath, 'utf8'));
  control.generation++;
  fs.writeFileSync(context.controlPath, `${JSON.stringify(control)}\n`);

  assert.throws(() => install(context, prepared), { code: 'PRECONDITION_MISMATCH' });
  assert.deepEqual(fs.readFileSync(context.mirrorPath), context.originalBytes);
});

test('refuses a mirror whose DB-derived candidate is not an exact prefix', t => {
  const context = fixture(t);
  const drift = Buffer.from(context.originalBytes);
  drift[0] = drift[0] === 0x7b ? 0x5b : 0x7b;
  fs.writeFileSync(context.mirrorPath, drift);
  context.expectedState = inspectRoomState({
    roomRoot: context.roomRoot,
    epochFile: context.epochFile,
    epochModule: context.epochModule,
  });

  assert.throws(() => prepare(context), { code: 'DATABASE_NOT_EXACT_MIRROR_PREFIX' });
  assert.deepEqual(fs.readFileSync(context.mirrorPath), drift);
  assert.deepEqual(fs.readFileSync(path.join(context.artifactDir, 'original-room.jsonl.quarantine')), drift);
});

test('refuses to proceed while another ingress writer holds the lock', t => {
  const context = fixture(t);
  const lockPath = path.join(context.roomRoot, 'locks', 'ingress.lock');
  fs.writeFileSync(lockPath, '999999\n1');

  assert.throws(() => prepare(context), { code: 'CONCURRENT_WRITER_OR_RECOVERY' });
  assert.deepEqual(fs.readFileSync(context.mirrorPath), context.originalBytes);
  assert.deepEqual(fs.readdirSync(context.artifactDir), []);
});

test('fails closed on database head/content drift after preparation', t => {
  const context = fixture(t);
  const prepared = prepare(context);
  const db = new DatabaseSync(context.databasePath);
  try {
    db.prepare('INSERT INTO lines(line_no,raw) VALUES(?,?)').run(2, '{"later":"write"}');
  } finally {
    db.close();
  }

  assert.throws(() => install(context, prepared), { code: 'PRECONDITION_MISMATCH' });
  assert.deepEqual(fs.readFileSync(context.mirrorPath), context.originalBytes);
  assert.ok(fs.existsSync(prepared.manifest.artifacts.databaseSnapshot.path));
});

test('rejects epoch mismatch before install and retains all captured evidence', t => {
  const context = fixture(t);
  const verifyEpoch = () => ({
    ok: false,
    epochId: 'epoch-fixture',
    failureCount: 1,
    failures: [{ seq: 21539, kind: 'INTEGRITY' }],
  });

  assert.throws(() => prepare(context, { verifyEpoch }), { code: 'EPOCH_MISMATCH' });
  assert.deepEqual(fs.readFileSync(context.mirrorPath), context.originalBytes);
  assert.ok(fs.existsSync(path.join(context.artifactDir, 'original-room.jsonl.quarantine')));
  assert.ok(fs.existsSync(path.join(context.artifactDir, 'database.snapshot.sqlite')));
  assert.ok(fs.existsSync(path.join(context.artifactDir, 'candidate-room.jsonl')));
  assert.equal(fs.existsSync(path.join(context.artifactDir, 'recovery-manifest.json')), false);
});

test('rolls back to the byte-exact quarantine after a partial install failure', t => {
  const context = fixture(t);
  const prepared = prepare(context);

  assert.throws(
    () => install(context, prepared, { hooks: { afterInstall() { throw new Error('injected failure'); } } }),
    { code: 'INSTALL_FAILED_ROLLED_BACK' }
  );
  assert.deepEqual(fs.readFileSync(context.mirrorPath), context.originalBytes);
  assert.deepEqual(fs.readFileSync(prepared.manifest.artifacts.quarantine.path), context.originalBytes);
  assert.deepEqual(fs.readFileSync(prepared.manifest.artifacts.candidate.path), context.candidateBytes);
  assert.ok(fs.existsSync(prepared.manifest.artifacts.databaseSnapshot.path));
});

test('installs only the DB-derived candidate and verifies readback with the fence retained', t => {
  const context = fixture(t);
  const prepared = prepare(context);
  const authorityBefore = fs.readFileSync(context.controlPath);
  const databaseBefore = prepared.manifest.expectedState.database.fingerprintSha256;

  const result = install(context, prepared);

  assert.equal(result.state, 'INSTALLED_AND_VERIFIED');
  assert.deepEqual(fs.readFileSync(context.mirrorPath), context.candidateBytes);
  assert.deepEqual(fs.readFileSync(prepared.manifest.artifacts.quarantine.path), context.originalBytes);
  assert.deepEqual(fs.readFileSync(context.controlPath), authorityBefore);
  assert.equal(inspectRoomState({
    roomRoot: context.roomRoot,
    epochFile: context.epochFile,
    epochModule: context.epochModule,
  }).database.fingerprintSha256, databaseBefore);
  assert.equal(result.databaseChanged, false);
  assert.equal(result.authorityChanged, false);
  assert.equal(result.epochMetadataChanged, false);
  assert.equal(result.maintenanceRemainsEnabled, true);
  assert.equal(result.removedSuffix.offset, context.candidateBytes.length);
  assert.equal(result.removedSuffix.bytes, context.invalidSuffix.length);
  assert.equal(result.removedSuffix.newlineCount, 2);
});

test('CLI inspect remains read-only and reports only guarded state metadata', t => {
  const context = fixture(t);
  const before = fs.readFileSync(context.mirrorPath);
  const output = execFileSync(process.execPath, [
    fileURLToPath(new URL('./room-recovery-guard.mjs', import.meta.url)),
    'inspect',
    '--room-root', context.roomRoot,
    '--epoch-file', context.epochFile,
    '--epoch-module', context.epochModule,
  ], { encoding: 'utf8', env: { ...process.env, NODE_NO_WARNINGS: '1' } });

  const report = JSON.parse(output);
  assert.equal(report.control.maintenance, true);
  assert.equal(report.database.head.sequence, 21539);
  assert.equal(report.mirror.sha256, hash(before));
  assert.deepEqual(fs.readFileSync(context.mirrorPath), before);
  assert.equal(fs.existsSync(path.join(context.roomRoot, 'locks', 'ingress.lock')), false);
});

test('holds one ingress lock across capture, snapshot, candidate, and validation', t => {
  const context = fixture(t);
  const lockPath = path.join(context.roomRoot, 'locks', 'ingress.lock');
  const phases = [
    'afterInitialInspection',
    'afterQuarantine',
    'afterSnapshot',
    'afterCandidate',
    'afterEpochAudit',
    'afterFinalValidation',
  ];
  const observed = [];
  const hooks = Object.fromEntries(phases.map(phase => [phase, assertHeld => {
    assertHeld();
    assertIngressLockBusy(context);
    assert.equal(attemptAppendAsIngressWriter(context), false);
    assert.deepEqual(fs.readFileSync(context.mirrorPath), context.originalBytes);
    observed.push(phase);
  }]));

  prepare(context, { hooks });

  assert.deepEqual(observed, phases);
  assert.equal(fs.existsSync(lockPath), false);
  assertIngressLockAvailable(context);
});

test('releases the ingress lock after both successful and failed preparation', t => {
  const successful = fixture(t);
  prepare(successful);
  assert.equal(fs.existsSync(path.join(successful.roomRoot, 'locks', 'ingress.lock')), false);
  assertIngressLockAvailable(successful);

  const failed = fixture(t);
  assert.throws(
    () => prepare(failed, { hooks: { afterSnapshot() { throw new Error('injected preparation failure'); } } }),
    /injected preparation failure/
  );
  assert.equal(fs.existsSync(path.join(failed.roomRoot, 'locks', 'ingress.lock')), false);
  assert.deepEqual(fs.readFileSync(failed.mirrorPath), failed.originalBytes);
  assertIngressLockAvailable(failed);
});
