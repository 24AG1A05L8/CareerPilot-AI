import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_DEMO_PROFILE, INITIAL_RESUME } from '../data/demoData';

test('Initial demo profile has complete required fields and valid role', () => {
  assert.ok(INITIAL_DEMO_PROFILE.uid);
  assert.ok(INITIAL_DEMO_PROFILE.fullName);
  assert.ok(INITIAL_DEMO_PROFILE.email);
  assert.equal(INITIAL_DEMO_PROFILE.role, 'student');
  assert.ok(INITIAL_DEMO_PROFILE.skills.length > 0);
  assert.ok(INITIAL_DEMO_PROFILE.targetCareer);
  assert.equal(typeof INITIAL_DEMO_PROFILE.onboardingCompleted, 'boolean');
});

test('Initial resume data is well-formed with personal info and education', () => {
  assert.ok(INITIAL_RESUME.id);
  assert.ok(INITIAL_RESUME.personal.fullName);
  assert.ok(INITIAL_RESUME.personal.email);
  assert.ok(INITIAL_RESUME.education.length > 0);
  assert.ok(INITIAL_RESUME.skills.length > 0);
});

test('Profile skill proficiency validation boundary check', () => {
  for (const skill of INITIAL_DEMO_PROFILE.skills) {
    assert.ok(skill.proficiency >= 0 && skill.proficiency <= 100);
    assert.ok(['Beginner', 'Intermediate', 'Advanced'].includes(skill.level));
  }
});
