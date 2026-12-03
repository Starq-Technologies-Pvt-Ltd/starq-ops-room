import { execFileSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath, pathToFileURL } from 'node:url';

const FORMAT = 1;
const EXPECTED_DB_HEAD_SEQUENCE = 21539;
const EXPECTED_SUSPECT_SUFFIX_LINES = 2;
const HEX_256 = /^[a-f0-9]{64}$/;
const HEX_160 = /^[a-f0-9]{40}$/;

function error(code, message = code) {
  return Object.assign(new Error(message), { code });
}

function requireThat(condition, code, message) {
  if (!condition) throw error(code, message);
}

function absolute(value, label) {
  requireThat(typeof value === 'string' && path.isAbsolute(value), 'ABSOLUTE_PATH_REQUIRED', label);
  return path.resolve(value);
}

function samePath(a, b) {
  const left = path.resolve(a);
  const right = path.resolve(b);
  return process.platform === 'win32'
    ? left.toLowerCase() === right.toLowerCase()
    : left === right;
}

function canonical(value) {
  if (typeof value === 'bigint') return { $bigint: value.toString() };
  if (value instanceof Uint8Array) return { $bytes: Buffer.from(value).toString('hex') };
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])]));
  }
  if (typeof value === 'number' && !Number.isFinite(value)) return { $number: String(value) };
  return value;
}

function stableJson(value) {
  return JSON.stringify(canonical(value));
}

function hashBytes(value) {
  return createHash('sha256').update(value).digest('hex');
}

function describeFile(file) {
  const fd = fs.openSync(file, 'r');
  const before = fs.fstatSync(fd);
  const hash = createHash('sha256');
  const chunk = Buffer.allocUnsafe(1024 * 1024);
  try {
    let read;
    while ((read = fs.readSync(fd, chunk, 0, chunk.length, null)) > 0) {
      hash.update(chunk.subarray(0, read));
    }
    const after = fs.fstatSync(fd);
    requireThat(
      before.size === after.size && before.mtimeMs === after.mtimeMs && before.ctimeMs === after.ctimeMs,
      'FILE_CHANGED_DURING_HASH',
      file
    );
    return { bytes: after.size, sha256: hash.digest('hex') };
  } finally {
    fs.closeSync(fd);
  }
}

function readStableFile(file) {
  const fd = fs.openSync(file, 'r');
  const before = fs.fstatSync(fd);
  const chunks = [];
  try {
    const chunk = Buffer.allocUnsafe(1024 * 1024);
    let read;
    while ((read = fs.readSync(fd, chunk, 0, chunk.length, null)) > 0) {
      chunks.push(Buffer.from(chunk.subarray(0, read)));
    }
    const after = fs.fstatSync(fd);
    requireThat(
      before.size === after.size && before.mtimeMs === after.mtimeMs && before.ctimeMs === after.ctimeMs,
      'FILE_CHANGED_DURING_READ',
      file
    );
    const bytes = Buffer.concat(chunks);
    requireThat(bytes.length === after.size, 'FILE_READBACK_MISMATCH', file);
    return { bytes, sha256: hashBytes(bytes) };
  } finally {
    fs.closeSync(fd);
  }
}

function requireRegularFile(file, code = 'REGULAR_FILE_REQUIRED') {
  let stat;
  try {
    stat = fs.lstatSync(file);
  } catch {
    throw error(code, file);
  }
  requireThat(stat.isFile() && !stat.isSymbolicLink(), code, file);
}

function requireRoomRoot(roomRoot) {
  const root = absolute(roomRoot, '--room-root');
  const stat = fs.lstatSync(root);
  requireThat(stat.isDirectory() && !stat.isSymbolicLink(), 'ROOM_ROOT_INVALID', root);
  return fs.realpathSync(root);
}

function pathsFor(roomRoot) {
  return {
    mirror: path.join(roomRoot, 'room.jsonl'),
    database: path.join(roomRoot, 'sqlite', 'room.db'),
    control: path.join(roomRoot, 'locks', 'room-authority.json'),
    ingressLock: path.join(roomRoot, 'locks', 'ingress.lock'),
  };
}

function readControl(file) {
  requireRegularFile(file, 'ROOM_AUTHORITY_UNAVAILABLE');
  const content = readStableFile(file);
  let control;
  try {
    control = JSON.parse(content.bytes.toString('utf8'));
  } catch {
    throw error('ROOM_AUTHORITY_INVALID');
  }
  requireThat(
    control?.version === 1 &&
      control.owner === 'VISION' &&
      control.authority === 'sqlite' &&
      control.maintenance === true &&
      Number.isSafeInteger(control.generation) &&
      control.generation > 0 &&
      Object.keys(control).sort().join(',') === 'authority,generation,maintenance,owner,version',
    'MAINTENANCE_FENCE_REQUIRED'
  );
  return { control, sha256: content.sha256 };
}

function quoteIdentifier(identifier) {
  return `"${identifier.replaceAll('"', '""')}"`;
}

function frame(hash, value) {
  const bytes = Buffer.from(value);
  const length = Buffer.allocUnsafe(8);
  length.writeBigUInt64BE(BigInt(bytes.length));
  hash.update(length).update(bytes);
}

function databaseFingerprint(databasePath) {
  requireRegularFile(databasePath, 'DATABASE_UNAVAILABLE');
  const db = new DatabaseSync(databasePath, { readOnly: true });
  try {
    db.exec('PRAGMA busy_timeout=10000');
    db.exec('BEGIN');
    const integrity = db.prepare('PRAGMA integrity_check').all().map(row => row.integrity_check);
    requireThat(integrity.length > 0 && integrity.every(result => result === 'ok'), 'DATABASE_INTEGRITY_FAILED');
    requireThat(db.prepare('PRAGMA foreign_key_check').all().length === 0, 'DATABASE_FOREIGN_KEY_FAILED');

    const hash = createHash('sha256');
    const schema = db.prepare(
      'SELECT type,name,tbl_name,sql FROM sqlite_master ORDER BY type,name,tbl_name'
    ).all();
    frame(hash, stableJson(schema));
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all();
    for (const { name } of tables) {
      const columns = db.prepare(`PRAGMA table_info(${quoteIdentifier(name)})`).all().map(row => row.name);
      if (!columns.length) continue;
      frame(hash, name);
      const orderBy = columns.map(quoteIdentifier).join(',');
      const statement = db.prepare(`SELECT * FROM ${quoteIdentifier(name)} ORDER BY ${orderBy}`);
      for (const row of statement.iterate()) frame(hash, stableJson(row));
    }

    const lineHash = createHash('sha256');
    let lineCount = 0;
    let lineBytes = 0;
    for (const row of db.prepare('SELECT line_no,raw FROM lines ORDER BY line_no').iterate()) {
      lineCount++;
      requireThat(row.line_no === lineCount, 'DATABASE_LINE_GAP');
      requireThat(typeof row.raw === 'string' && !row.raw.includes('\n'), 'DATABASE_LINE_INVALID');
      const bytes = Buffer.from(`${row.raw}\n`, 'utf8');
      lineHash.update(bytes);
      lineBytes += bytes.length;
    }

    const recordCount = db.prepare('SELECT count(*) AS count FROM records').get().count;
    const head = db.prepare(
      `SELECT ord,line_no,broker_seq AS sequence,event_id AS eventId,
              record_hash AS recordHash,epoch_id AS epochId
       FROM records WHERE kind='broker' ORDER BY ord DESC LIMIT 1`
    ).get() ?? null;
    db.exec('COMMIT');
    return {
      fingerprintSha256: hash.digest('hex'),
      lineSha256: lineHash.digest('hex'),
      lineBytes,
      lineCount,
      recordCount,
      head: canonical(head),
    };
  } catch (cause) {
    try { db.exec('ROLLBACK'); } catch {}
    throw cause;
  } finally {
    db.close();
  }
}

function readEpoch(epochFile) {
  requireRegularFile(epochFile, 'EPOCH_FILE_UNAVAILABLE');
  const content = readStableFile(epochFile);
  let parsed;
  try {
    parsed = JSON.parse(content.bytes.toString('utf8'));
  } catch {
    throw error('EPOCH_FILE_INVALID');
  }
  requireThat(typeof parsed.current?.epochId === 'string' && parsed.current.epochId.length > 0, 'EPOCH_ID_UNAVAILABLE');
  return { fileSha256: content.sha256, epochId: parsed.current.epochId };
}

export function inspectRoomState({ roomRoot, epochFile, epochModule }) {
  const root = requireRoomRoot(roomRoot);
  const files = pathsFor(root);
  const epochPath = absolute(epochFile, '--epoch-file');
  const modulePath = absolute(epochModule, '--epoch-module');
  const hashChainPath = path.join(root, 'protocol', 'v1', 'hashChain.mjs');
  const envelopePath = path.join(root, 'protocol', 'v1', 'envelope.mjs');
  requireRegularFile(files.mirror, 'ROOM_MIRROR_UNAVAILABLE');
  requireRegularFile(files.database, 'DATABASE_UNAVAILABLE');
  requireRegularFile(files.control, 'ROOM_AUTHORITY_UNAVAILABLE');
  requireRegularFile(epochPath, 'EPOCH_FILE_UNAVAILABLE');
  requireRegularFile(modulePath, 'EPOCH_MODULE_UNAVAILABLE');
  requireRegularFile(hashChainPath, 'EPOCH_DEPENDENCY_UNAVAILABLE');
  requireRegularFile(envelopePath, 'EPOCH_DEPENDENCY_UNAVAILABLE');
  const controlState = readControl(files.control);
  const mirrorMode = fs.statSync(files.mirror).mode & 0o777;
  return {
    schemaVersion: FORMAT,
    owner: 'VISION',
    roomRoot: root,
    control: { ...controlState.control, sha256: controlState.sha256 },
    mirror: describeFile(files.mirror),
    mirrorMode,
    database: databaseFingerprint(files.database),
    epoch: {
      ...readEpoch(epochPath),
      moduleSha256: describeFile(modulePath).sha256,
      hashChainSha256: describeFile(hashChainPath).sha256,
      envelopeSha256: describeFile(envelopePath).sha256,
    },
  };
}

function assertSameState(expected, actual) {
  requireThat(
    expected && expected.schemaVersion === FORMAT && expected.owner === 'VISION' &&
      stableJson(expected) === stableJson(actual),
    'PRECONDITION_MISMATCH'
  );
}

function withIngressLock(roomRoot, action) {
  const lockPath = pathsFor(roomRoot).ingressLock;
  const token = `${process.pid}\n${Date.now()}`;
  let fd;
  try {
    fd = fs.openSync(lockPath, 'wx');
  } catch (cause) {
    if (cause.code === 'EEXIST') throw error('CONCURRENT_WRITER_OR_RECOVERY');
    throw cause;
  }
  const assertHeld = () => requireThat(fs.readFileSync(lockPath, 'utf8') === token, 'INGRESS_LOCK_LOST');
  try {
    fs.writeSync(fd, token);
    fs.fsyncSync(fd);
    fs.closeSync(fd);
    fd = undefined;
    const result = action(assertHeld);
    assertHeld();
    return result;
  } finally {
    if (fd !== undefined) fs.closeSync(fd);
    try {
      if (fs.readFileSync(lockPath, 'utf8') === token) fs.unlinkSync(lockPath);
    } catch (cause) {
      if (cause.code !== 'ENOENT') throw cause;
    }
  }
}

function ensureArtifactDirectory(roomRoot, artifactDir) {
  const dir = absolute(artifactDir, '--artifact-dir');
  const stat = fs.lstatSync(dir);
  requireThat(stat.isDirectory() && !stat.isSymbolicLink(), 'ARTIFACT_DIRECTORY_INVALID');
  const realDir = fs.realpathSync(dir);
  const relative = path.relative(roomRoot, realDir);
  requireThat(path.isAbsolute(relative) || relative.startsWith('..'), 'ARTIFACT_DIRECTORY_INSIDE_ROOM_ROOT');
  requireThat(fs.statSync(path.dirname(pathsFor(roomRoot).mirror)).dev === fs.statSync(realDir).dev,
    'ARTIFACT_DIRECTORY_MUST_SHARE_VOLUME');
  requireThat(fs.readdirSync(realDir).length === 0, 'ARTIFACT_DIRECTORY_NOT_EMPTY');
  return realDir;
}

function writeAll(fd, buffer) {
  let offset = 0;
  while (offset < buffer.length) {
    offset += fs.writeSync(fd, buffer, offset, buffer.length - offset);
  }
}

function fsyncFile(file) {
  const fd = fs.openSync(file, 'r+');
  try { fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
}

function writeNewFile(file, bytes, { readOnly = false } = {}) {
  const fd = fs.openSync(file, 'wx');
  try {
    writeAll(fd, bytes);
    fs.fsyncSync(fd);
  } finally {
    fs.closeSync(fd);
  }
  if (readOnly) fs.chmodSync(file, 0o444);
  return describeFile(file);
}

function copyImmutable(source, destination, expected) {
  const before = describeFile(source);
  requireThat(stableJson(before) === stableJson(expected), 'ORIGINAL_MIRROR_DRIFT');
  fs.copyFileSync(source, destination, fs.constants.COPYFILE_EXCL);
  fsyncFile(destination);
  const copied = describeFile(destination);
  const after = describeFile(source);
  requireThat(stableJson(before) === stableJson(after) && stableJson(copied) === stableJson(before),
    'QUARANTINE_COPY_MISMATCH');
  fs.chmodSync(destination, 0o444);
  return copied;
}

function vacuumSnapshot(databasePath, snapshotPath) {
  requireThat(!fs.existsSync(snapshotPath), 'SNAPSHOT_PATH_EXISTS');
  const db = new DatabaseSync(databasePath, { readOnly: true });
  try {
    db.exec('PRAGMA busy_timeout=10000');
    const sqlPath = snapshotPath.replaceAll("'", "''");
    db.exec(`VACUUM INTO '${sqlPath}'`);
  } finally {
    db.close();
  }
  fsyncFile(snapshotPath);
  fs.chmodSync(snapshotPath, 0o444);
  return describeFile(snapshotPath);
}

function writeCandidate(snapshotPath, candidatePath) {
  const db = new DatabaseSync(snapshotPath, { readOnly: true });
  let fd;
  let lineCount = 0;
  try {
    fd = fs.openSync(candidatePath, 'wx');
    for (const row of db.prepare('SELECT line_no,raw FROM lines ORDER BY line_no').iterate()) {
      lineCount++;
      requireThat(row.line_no === lineCount && typeof row.raw === 'string' && !row.raw.includes('\n'),
        'SNAPSHOT_LINE_INVALID');
      writeAll(fd, Buffer.from(`${row.raw}\n`, 'utf8'));
    }
    fs.fsyncSync(fd);
  } finally {
    if (fd !== undefined) fs.closeSync(fd);
    db.close();
  }
  fs.chmodSync(candidatePath, 0o444);
  return describeFile(candidatePath);
}

function comparePrefix(candidatePath, originalPath) {
  const candidate = fs.openSync(candidatePath, 'r');
  const original = fs.openSync(originalPath, 'r');
  try {
    const candidateSize = fs.fstatSync(candidate).size;
    const originalSize = fs.fstatSync(original).size;
    requireThat(candidateSize > 0 && candidateSize < originalSize, 'MIRROR_NOT_AHEAD');
    const left = Buffer.allocUnsafe(1024 * 1024);
    const right = Buffer.allocUnsafe(1024 * 1024);
    for (let offset = 0; offset < candidateSize;) {
      const length = Math.min(left.length, candidateSize - offset);
      requireThat(fs.readSync(candidate, left, 0, length, offset) === length, 'CANDIDATE_READBACK_FAILED');
      requireThat(fs.readSync(original, right, 0, length, offset) === length, 'QUARANTINE_READBACK_FAILED');
      requireThat(left.subarray(0, length).equals(right.subarray(0, length)), 'DATABASE_NOT_EXACT_MIRROR_PREFIX');
      offset += length;
    }
    const prefixEnd = Buffer.alloc(1);
    const originalEnd = Buffer.alloc(1);
    requireThat(fs.readSync(candidate, prefixEnd, 0, 1, candidateSize - 1) === 1 &&
      prefixEnd[0] === 0x0a, 'CANDIDATE_NOT_LINE_ALIGNED');
    requireThat(fs.readSync(original, originalEnd, 0, 1, originalSize - 1) === 1 &&
      originalEnd[0] === 0x0a, 'QUARANTINE_SUFFIX_NOT_LINE_ALIGNED');
    let suffixLines = 0;
    const suffix = Buffer.allocUnsafe(1024 * 1024);
    for (let offset = candidateSize; offset < originalSize;) {
      const length = Math.min(suffix.length, originalSize - offset);
      const read = fs.readSync(original, suffix, 0, length, offset);
      requireThat(read === length, 'QUARANTINE_READBACK_FAILED');
      for (let index = 0; index < read; index++) if (suffix[index] === 0x0a) suffixLines++;
      offset += read;
    }
    requireThat(suffixLines > 0, 'QUARANTINE_SUFFIX_EMPTY');
    return { offset: candidateSize, bytes: originalSize - candidateSize, newlineCount: suffixLines };
  } finally {
    fs.closeSync(candidate);
    fs.closeSync(original);
  }
}

function verifyEpochResult(result, expectedEpochId) {
  requireThat(result?.ok === true && result.epochId === expectedEpochId &&
    Number.isSafeInteger(result.failureCount) && result.failureCount === 0, 'EPOCH_MISMATCH');
  return {
    ok: true,
    epochId: result.epochId,
    anchor: result.anchor ?? null,
    checked: result.checked ?? null,
    checkpointChecked: result.checkpointChecked ?? null,
    firstNewOperationalSequence: result.firstNewOperationalSequence ?? null,
    failureCount: result.failureCount,
  };
}

function immutableJson(file, value) {
  return writeNewFile(file, Buffer.from(`${JSON.stringify(value, null, 2)}\n`, 'utf8'), { readOnly: true });
}

export function prepareRecovery({
  roomRoot,
  artifactDir,
  expectedState,
  epochFile,
  epochModule,
  verifyEpoch,
  utilityCommit,
  hooks = {},
}) {
  requireThat(typeof verifyEpoch === 'function', 'EPOCH_VERIFIER_REQUIRED');
  requireThat(HEX_160.test(utilityCommit ?? ''), 'UTILITY_COMMIT_REQUIRED');
  const root = requireRoomRoot(roomRoot);
  const artifacts = ensureArtifactDirectory(root, artifactDir);
  const epochPath = absolute(epochFile, '--epoch-file');
  const modulePath = absolute(epochModule, '--epoch-module');
  const files = pathsFor(root);
  const quarantinePath = path.join(artifacts, 'original-room.jsonl.quarantine');
  const snapshotPath = path.join(artifacts, 'database.snapshot.sqlite');
  const candidatePath = path.join(artifacts, 'candidate-room.jsonl');
  const manifestPath = path.join(artifacts, 'recovery-manifest.json');

  return withIngressLock(root, assertHeld => {
    const checkpoint = name => {
      assertHeld();
      hooks[name]?.(assertHeld);
      assertHeld();
    };
    const state = inspectRoomState({ roomRoot: root, epochFile: epochPath, epochModule: modulePath });
    assertSameState(expectedState, state);
    requireThat(state.database.head?.sequence === EXPECTED_DB_HEAD_SEQUENCE, 'DATABASE_HEAD_MISMATCH');
    const initial = state;
    checkpoint('afterInitialInspection');

    const quarantine = copyImmutable(files.mirror, quarantinePath, initial.mirror);
    checkpoint('afterQuarantine');

    const snapshot = vacuumSnapshot(files.database, snapshotPath);
    const snapshotDatabase = databaseFingerprint(snapshotPath);
    requireThat(stableJson(snapshotDatabase) === stableJson(initial.database), 'DATABASE_SNAPSHOT_MISMATCH');
    checkpoint('afterSnapshot');

    const candidate = writeCandidate(snapshotPath, candidatePath);
    requireThat(candidate.sha256 === snapshotDatabase.lineSha256 && candidate.bytes === snapshotDatabase.lineBytes,
      'CANDIDATE_DATABASE_CONTENT_MISMATCH');
    checkpoint('afterCandidate');

    const suffix = comparePrefix(candidatePath, quarantinePath);
    requireThat(suffix.newlineCount === EXPECTED_SUSPECT_SUFFIX_LINES, 'SUSPECT_SUFFIX_COUNT_MISMATCH');
    const epochAudit = verifyEpoch(candidatePath);
    const verifiedEpoch = verifyEpochResult(epochAudit, initial.epoch.epochId);
    checkpoint('afterEpochAudit');

    const finalState = inspectRoomState({ roomRoot: root, epochFile: epochPath, epochModule: modulePath });
    assertSameState(initial, finalState);
    requireThat(stableJson(describeFile(quarantinePath)) === stableJson(initial.mirror), 'QUARANTINE_CHANGED');
    requireThat(stableJson(describeFile(snapshotPath)) === stableJson(snapshot), 'SNAPSHOT_CHANGED');
    requireThat(stableJson(describeFile(candidatePath)) === stableJson(candidate), 'CANDIDATE_CHANGED');
    requireThat(stableJson({
      ...readEpoch(epochPath),
      moduleSha256: describeFile(modulePath).sha256,
      hashChainSha256: describeFile(path.join(root, 'protocol', 'v1', 'hashChain.mjs')).sha256,
      envelopeSha256: describeFile(path.join(root, 'protocol', 'v1', 'envelope.mjs')).sha256,
    }) === stableJson(initial.epoch), 'EPOCH_METADATA_CHANGED');
    checkpoint('afterFinalValidation');

    const manifest = {
      schemaVersion: FORMAT,
      owner: 'VISION',
      builder: 'copilot',
      utilityCommit,
      preparedAt: new Date().toISOString(),
      roomRoot: root,
      expectedState: initial,
      artifacts: {
        quarantine: { path: quarantinePath, ...quarantine },
        databaseSnapshot: { path: snapshotPath, ...snapshot, fingerprintSha256: snapshotDatabase.fingerprintSha256 },
        candidate: { path: candidatePath, ...candidate },
      },
      removedSuffix: suffix,
      epochAudit: verifiedEpoch,
      installRule: 'replace mirror only; database, authority, and epoch metadata remain unchanged',
    };
    immutableJson(manifestPath, manifest);
    return {
      manifestPath,
      manifestSha256: describeFile(manifestPath).sha256,
      manifest,
    };
  });
}

function readJson(file, code) {
  requireRegularFile(file, code);
  const bytes = readStableFile(file).bytes;
  try {
    return JSON.parse(bytes.toString('utf8'));
  } catch {
    throw error(code);
  }
}

function assertArtifact(file, expected) {
  const real = absolute(file, 'artifact path');
  requireRegularFile(real, 'ARTIFACT_UNAVAILABLE');
  requireThat(stableJson(describeFile(real)) === stableJson(expected), 'ARTIFACT_HASH_MISMATCH');
}

function assertArtifactSet(manifest) {
  const { quarantine, databaseSnapshot, candidate } = manifest.artifacts ?? {};
  for (const item of [quarantine, databaseSnapshot, candidate]) {
    requireThat(item && path.isAbsolute(item.path) && HEX_256.test(item.sha256 ?? '') &&
      Number.isSafeInteger(item.bytes) && item.bytes >= 0, 'MANIFEST_ARTIFACT_INVALID');
  }
  assertArtifact(quarantine.path, { sha256: quarantine.sha256, bytes: quarantine.bytes });
  assertArtifact(databaseSnapshot.path, { sha256: databaseSnapshot.sha256, bytes: databaseSnapshot.bytes });
  assertArtifact(candidate.path, { sha256: candidate.sha256, bytes: candidate.bytes });
  requireThat(databaseSnapshot.fingerprintSha256 === manifest.expectedState.database.fingerprintSha256,
    'SNAPSHOT_FINGERPRINT_MISMATCH');
}

function assertManifestArtifactPaths(manifest, manifestDirectory) {
  const required = [
    ['quarantine', 'original-room.jsonl.quarantine'],
    ['databaseSnapshot', 'database.snapshot.sqlite'],
    ['candidate', 'candidate-room.jsonl'],
  ];
  for (const [key, name] of required) {
    const file = manifest.artifacts?.[key]?.path;
    requireThat(typeof file === 'string' && path.isAbsolute(file) &&
      samePath(path.dirname(file), manifestDirectory) && path.basename(file) === name,
    'MANIFEST_ARTIFACT_PATH_INVALID');
  }
}

function sameExceptMirror(actual, expected) {
  return stableJson({ ...actual, mirror: null }) === stableJson({ ...expected, mirror: null });
}

function atomicReplaceFrom(source, destination, expected, expectedDestination, assertHeld) {
  const temporary = `${destination}.room-recovery-${randomUUID()}.tmp`;
  const destinationBefore = describeFile(destination);
  requireThat(stableJson(destinationBefore) === stableJson(expectedDestination), 'INSTALL_DESTINATION_DRIFT');
  fs.copyFileSync(source, temporary, fs.constants.COPYFILE_EXCL);
  fs.chmodSync(temporary, fs.statSync(destination).mode & 0o777);
  fsyncFile(temporary);
  requireThat(stableJson(describeFile(temporary)) === stableJson(expected), 'INSTALL_COPY_HASH_MISMATCH');
  requireThat(stableJson(describeFile(destination)) === stableJson(destinationBefore), 'INSTALL_DESTINATION_DRIFT');
  assertHeld();
  fs.renameSync(temporary, destination);
  return temporary;
}

function restoreQuarantine({ quarantinePath, mirrorPath, expectedMirror, expectedDestination, hooks, assertHeld }) {
  const expected = describeFile(quarantinePath);
  requireThat(stableJson(expected) === stableJson(expectedMirror), 'QUARANTINE_HASH_MISMATCH');
  atomicReplaceFrom(quarantinePath, mirrorPath, expected, expectedDestination, assertHeld);
  hooks.afterRollback?.();
  const restored = describeFile(mirrorPath);
  requireThat(stableJson(restored) === stableJson(expectedMirror), 'ROLLBACK_READBACK_FAILED');
  return restored;
}

function validateRelease({ manifest, manifestSha256, review, reviewSha256, release, utilityCommit }) {
  // These exact-reference files are procedural gates, not cryptographic credentials.
  requireThat(manifest.schemaVersion === FORMAT && manifest.owner === 'VISION' &&
    manifest.builder === 'copilot' && manifest.utilityCommit === utilityCommit, 'MANIFEST_IDENTITY_MISMATCH');
  requireThat(review.schemaVersion === FORMAT && review.reviewer === 'codex' &&
    review.decision === 'PASS' && review.utilityCommit === utilityCommit &&
    review.manifestSha256 === manifestSha256, 'INDEPENDENT_REVIEW_REQUIRED');
  requireThat(release.schemaVersion === FORMAT && release.owner === 'VISION' &&
    release.phase === 'install' && release.executionRelease === true &&
    release.utilityCommit === utilityCommit && release.manifestSha256 === manifestSha256 &&
    release.reviewSha256 === reviewSha256 && Number.isSafeInteger(release.expiresAtMs) &&
    Date.now() < release.expiresAtMs, 'VISION_EXECUTION_RELEASE_REQUIRED');
}

export function installRecovery({
  manifestPath,
  reviewPath,
  releasePath,
  epochFile,
  epochModule,
  verifyEpoch,
  utilityCommit,
  hooks = {},
}) {
  requireThat(typeof verifyEpoch === 'function', 'EPOCH_VERIFIER_REQUIRED');
  requireThat(HEX_160.test(utilityCommit ?? ''), 'UTILITY_COMMIT_REQUIRED');
  const manifestFile = absolute(manifestPath, '--manifest');
  const reviewFile = absolute(reviewPath, '--review');
  const releaseFile = absolute(releasePath, '--release');
  requireRegularFile(manifestFile, 'MANIFEST_INVALID');
  requireRegularFile(reviewFile, 'REVIEW_INVALID');
  requireRegularFile(releaseFile, 'RELEASE_INVALID');
  const manifestContent = readStableFile(manifestFile);
  const manifestSha256 = manifestContent.sha256;
  const manifest = JSON.parse(manifestContent.bytes.toString('utf8'));
  const reviewContent = readStableFile(reviewFile);
  const reviewSha256 = reviewContent.sha256;
  const review = JSON.parse(reviewContent.bytes.toString('utf8'));
  const release = readJson(releaseFile, 'RELEASE_INVALID');
  validateRelease({ manifest, manifestSha256, review, reviewSha256, release, utilityCommit });
  assertManifestArtifactPaths(manifest, path.dirname(manifestFile));
  assertArtifactSet(manifest);

  const root = requireRoomRoot(manifest.roomRoot);
  const files = pathsFor(root);
  const epochPath = absolute(epochFile, '--epoch-file');
  const modulePath = absolute(epochModule, '--epoch-module');
  requireThat(samePath(epochPath, path.join(root, 'protocol', 'v1', 'ledger-epoch.json')) &&
    samePath(modulePath, path.join(root, 'protocol', 'v1', 'ledger-epoch.mjs')),
  'CANONICAL_EPOCH_PATH_REQUIRED');
  const artifactsDir = path.dirname(manifest.artifacts.quarantine.path);
  requireThat(fs.statSync(path.dirname(files.mirror)).dev === fs.statSync(artifactsDir).dev,
    'ARTIFACT_DIRECTORY_MUST_SHARE_VOLUME');

  return withIngressLock(root, assertHeld => {
    const current = inspectRoomState({ roomRoot: root, epochFile: epochPath, epochModule: modulePath });
    assertSameState(manifest.expectedState, current);
    requireThat(stableJson(describeFile(manifest.artifacts.quarantine.path)) ===
      stableJson(manifest.expectedState.mirror), 'QUARANTINE_CHANGED');
    requireThat(stableJson(databaseFingerprint(manifest.artifacts.databaseSnapshot.path)) ===
      stableJson(manifest.expectedState.database), 'SNAPSHOT_CONTENT_CHANGED');
    const suffix = comparePrefix(manifest.artifacts.candidate.path, manifest.artifacts.quarantine.path);
    requireThat(stableJson(suffix) === stableJson(manifest.removedSuffix), 'QUARANTINE_SUFFIX_CHANGED');
    const candidateEpoch = verifyEpoch(manifest.artifacts.candidate.path);
    requireThat(stableJson(verifyEpochResult(candidateEpoch, current.epoch.epochId)) ===
      stableJson(manifest.epochAudit), 'CANDIDATE_EPOCH_AUDIT_CHANGED');

    let installed = false;
    try {
      atomicReplaceFrom(manifest.artifacts.candidate.path, files.mirror, {
        sha256: manifest.artifacts.candidate.sha256,
        bytes: manifest.artifacts.candidate.bytes,
      }, manifest.expectedState.mirror, assertHeld);
      installed = true;
      assertHeld();
      hooks.afterInstall?.();
      const readback = describeFile(files.mirror);
      requireThat(readback.sha256 === manifest.artifacts.candidate.sha256 &&
        readback.bytes === manifest.artifacts.candidate.bytes, 'INSTALLED_READBACK_MISMATCH');
      const postInstall = inspectRoomState({ roomRoot: root, epochFile: epochPath, epochModule: modulePath });
      requireThat(sameExceptMirror(postInstall, manifest.expectedState), 'POST_INSTALL_STATE_DRIFT');
      const installedEpoch = verifyEpoch(files.mirror);
      requireThat(stableJson(verifyEpochResult(installedEpoch, current.epoch.epochId)) ===
        stableJson(manifest.epochAudit), 'INSTALLED_EPOCH_READBACK_MISMATCH');
      assertHeld();
      return {
        state: 'INSTALLED_AND_VERIFIED',
        mirror: readback,
        removedSuffix: manifest.removedSuffix,
        databaseChanged: false,
        authorityChanged: false,
        epochMetadataChanged: false,
        maintenanceRemainsEnabled: true,
      };
    } catch (cause) {
      if (!installed) {
        try {
          installed = describeFile(files.mirror).sha256 === manifest.artifacts.candidate.sha256;
        } catch {}
      }
      if (!installed) throw cause;
      try {
        const restored = restoreQuarantine({
          quarantinePath: manifest.artifacts.quarantine.path,
          mirrorPath: files.mirror,
          expectedMirror: manifest.expectedState.mirror,
          expectedDestination: {
            sha256: manifest.artifacts.candidate.sha256,
            bytes: manifest.artifacts.candidate.bytes,
          },
          hooks,
          assertHeld,
        });
        throw error('INSTALL_FAILED_ROLLED_BACK',
          `Install verification failed; original mirror restored (${restored.sha256}). ${cause.message}`);
      } catch (rollbackCause) {
        if (rollbackCause.code === 'INSTALL_FAILED_ROLLED_BACK') throw rollbackCause;
        throw error('INSTALL_FAILED_ROLLBACK_FAILED',
          `Install failed (${cause.message}); original quarantine retained; rollback failed (${rollbackCause.message}).`);
      }
    }
  });
}

function repositoryCommit() {
  const repository = path.dirname(fileURLToPath(import.meta.url));
  try {
    return execFileSync('git', ['-C', repository, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  } catch {
    throw error('UTILITY_COMMIT_UNAVAILABLE');
  }
}

function parseArgs(argv) {
  const [command, ...args] = argv;
  const options = {};
  for (let index = 0; index < args.length; index++) {
    const token = args[index];
    requireThat(token.startsWith('--'), 'ARGUMENT_INVALID', token);
    const key = token.slice(2);
    requireThat(!Object.hasOwn(options, key), 'ARGUMENT_DUPLICATE', key);
    const value = args[index + 1];
    requireThat(typeof value === 'string' && !value.startsWith('--'), 'ARGUMENT_VALUE_REQUIRED', key);
    options[key] = value;
    index++;
  }
  return { command, options };
}

async function loadEpochVerifier(roomRoot, epochFile, epochModule) {
  const root = requireRoomRoot(roomRoot);
  const expectedModule = path.join(root, 'protocol', 'v1', 'ledger-epoch.mjs');
  const expectedFile = path.join(root, 'protocol', 'v1', 'ledger-epoch.json');
  const dependencies = [
    path.join(root, 'protocol', 'v1', 'hashChain.mjs'),
    path.join(root, 'protocol', 'v1', 'envelope.mjs'),
  ];
  requireThat(samePath(absolute(epochModule, '--epoch-module'), expectedModule) &&
    samePath(absolute(epochFile, '--epoch-file'), expectedFile), 'CANONICAL_EPOCH_PATH_REQUIRED');
  process.env.LEDGER_EPOCH_FILE = expectedFile;
  process.env.LEDGER_EPOCH_ROOM = path.join(root, 'room.jsonl');
  const moduleHashes = [expectedModule, ...dependencies].map(file => describeFile(file).sha256);
  const module = await import(pathToFileURL(expectedModule).href);
  requireThat([expectedModule, ...dependencies].every((file, index) =>
    describeFile(file).sha256 === moduleHashes[index]), 'EPOCH_MODULE_CHANGED_DURING_LOAD');
  return file => module.verifyCurrentEpoch({ epoch: module.readCurrentEpoch(), roomPath: file });
}

function option(options, key) {
  requireThat(typeof options[key] === 'string' && options[key].length > 0, 'ARGUMENT_REQUIRED', `--${key}`);
  return options[key];
}

async function main() {
  const { command, options } = parseArgs(process.argv.slice(2));
  const root = option(options, 'room-root');
  const epochFile = option(options, 'epoch-file');
  const epochModule = option(options, 'epoch-module');
  const verifyEpoch = await loadEpochVerifier(root, epochFile, epochModule);
  if (command === 'inspect') {
    console.log(JSON.stringify(inspectRoomState({ roomRoot: root, epochFile, epochModule }), null, 2));
  } else if (command === 'prepare') {
    const expectedState = readJson(option(options, 'preconditions'), 'PRECONDITIONS_INVALID');
    console.log(JSON.stringify(prepareRecovery({
      roomRoot: root,
      artifactDir: option(options, 'artifact-dir'),
      expectedState,
      epochFile,
      epochModule,
      verifyEpoch,
      utilityCommit: repositoryCommit(),
    }), null, 2));
  } else if (command === 'install') {
    console.log(JSON.stringify(installRecovery({
      manifestPath: option(options, 'manifest'),
      reviewPath: option(options, 'review'),
      releasePath: option(options, 'release'),
      epochFile,
      epochModule,
      verifyEpoch,
      utilityCommit: repositoryCommit(),
    }), null, 2));
  } else {
    throw error('COMMAND_INVALID', 'Usage: room-recovery-guard.mjs <inspect|prepare|install> [options]');
  }
}

if (process.argv[1] && samePath(process.argv[1], fileURLToPath(import.meta.url))) {
  main().catch(cause => {
    console.error(JSON.stringify({ error: cause.code ?? 'RECOVERY_FAILED', message: cause.message }));
    process.exitCode = 1;
  });
}
