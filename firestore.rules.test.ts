import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const blueprint = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'firebase-blueprint.json'), 'utf8')
);
const rulesText = fs.readFileSync(
  path.resolve(process.cwd(), 'firestore.rules'),
  'utf8'
);

test('firestore.rules contains safety net, rules_version 2, and all blueprint collections', () => {
  assert.match(rulesText, /rules_version = '2';/);
  assert.match(rulesText, /match \/\{document=\*\*\} \{\s*allow read, write: if false;\s*\}/);

  const requiredCollections = [
    'match /users/{userId}',
    'match /private/{docId}',
    'match /preferences/{docId}',
    'match /meetings/{meetingId}',
    'match /actionItems/{taskId}',
  ];
  for (const col of requiredCollections) {
    assert.ok(rulesText.includes(col), `Missing match block: ${col}`);
  }
});

test('firestore.rules enforces email_verified, email allowlist, request.time, and no blanket reads', () => {
  assert.match(rulesText, /request\.auth\.token\.email_verified == true/);
  assert.match(rulesText, /request\.auth\.token\.email\.lower\(\) in \['alamsah\.anas@gmail\.com'\]/);
  assert.match(rulesText, /request\.time/);
  assert.doesNotMatch(rulesText, /allow (read|list|get):\s*if\s*isSignedIn\(\)\s*;/);
  assert.match(rulesText, /allow list:\s*if\s*isVerifiedOwner\(userId\)\s*&&\s*existing\(\)\.ownerId == request\.auth\.uid;/);
});

test('Dirty Dozen payload guards align with firebase-blueprint.json constraints', () => {
  const idPattern = new RegExp(blueprint.entities.MeetingRecord.properties.id.pattern);

  // Valid IDs pass
  assert.equal(idPattern.test('mtg-1734393600000'), true);
  assert.equal(idPattern.test('mtg-1734393600000-act-1'), true);

  // Dirty Dozen #7: ID poisoning fails
  assert.equal(idPattern.test('../bad$id'), false);
  assert.equal(idPattern.test('id with spaces'), false);
  assert.equal(idPattern.test(''), false);

  // Dirty Dozen #11: Invalid status enum fails
  const allowedStatuses = blueprint.entities.ActionItemRecord.properties.status.enum;
  assert.equal(allowedStatuses.includes('Selesai'), true);
  assert.equal(allowedStatuses.includes('Hacked'), false);

  // Dirty Dozen #12: Boundary checks match blueprint maxLength
  assert.equal(blueprint.entities.MeetingRecord.properties.rawSource.maxLength, 150000);
  assert.equal(blueprint.entities.ActionItemRecord.properties.task.maxLength, 1000);
});
