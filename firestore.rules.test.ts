import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('Firestore rules enforce default deny, validation helpers, and admin checks', () => {
  const rules = fs.readFileSync('firestore.rules', 'utf-8');
  assert.match(rules, /rules_version = '2';/);
  assert.match(rules, /match \/\{document=\*\*\} \{\s*allow read, write: if false;\s*\}/);
  assert.match(rules, /isValidId\(/);
  assert.match(rules, /isValidUserProfile\(/);
  assert.match(rules, /isValidRoadmap\(/);
  assert.match(rules, /isValidProject\(/);
  assert.match(rules, /isValidApplication\(/);
  assert.match(rules, /isValidResumeDoc\(/);
  assert.match(rules, /isValidLearningEntry\(/);
  assert.match(rules, /isValidInterviewSession\(/);
  assert.match(rules, /isValidPublicPortfolio\(/);
  assert.match(rules, /assessmentCompleted/);
  assert.match(rules, /'Planned'/);
  assert.match(rules, /email_verified == true/);
  assert.match(rules, /incoming\(\)\.role == existing\(\)\.role/);
  assert.match(rules, /existing\(\)\.status != 'completed'/);
  assert.doesNotMatch(rules, /allow read:\s*if\s*isSignedIn\(\);/);
});

