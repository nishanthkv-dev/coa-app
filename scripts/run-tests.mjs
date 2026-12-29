/**
 * Repeatable automated QA, Security, Content-Integrity & Engagement test runner
 * for COA Exam DoTE Prep. Zero external test dependencies (uses Node built-ins + esbuild).
 */
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import esbuild from 'esbuild';

const require = createRequire(import.meta.url);
const ROOT = process.cwd();
const BACKEND_COA_PATH = 'D:/Users/Nishanth/Desktop/mobile app/backend/services/coaService.js';
const BACKEND_PHONEPE_PATH = 'D:/Users/Nishanth/Desktop/mobile app/backend/services/phonepeService.js';
const BACKEND_SERVER_PATH = 'D:/Users/Nishanth/Desktop/mobile app/backend/server.js';
const BACKEND_DOCS_DIR = 'D:/Users/Nishanth/Desktop/mobile app/docs';

let passed = 0;
let failed = 0;
const failures = [];

async function test(suite, name, fn) {
  try {
    await fn();
    passed += 1;
    console.log(`  PASS [${suite}] ${name}`);
  } catch (err) {
    failed += 1;
    failures.push({ suite, name, error: err?.message || String(err) });
    console.error(`  FAIL [${suite}] ${name}: ${err?.message || err}`);
  }
}

// ---------- Minimal localStorage polyfill for Node unit tests ----------
const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
  clear: () => store.clear(),
  key: (i) => [...store.keys()][i] ?? null,
  get length() {
    return store.size;
  },
};

// ---------- Compile TS modules cleanly via esbuild into temp dir ----------
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'coa-tests-'));
async function loadTsModule(relPath) {
  const outfile = path.join(tmpDir, relPath.replace(/[\\/]/g, '_') + '.mjs');
  await esbuild.build({
    entryPoints: [path.join(ROOT, relPath)],
    outfile,
    bundle: true,
    platform: 'node',
    format: 'esm',
    external: ['@capacitor/core', '@capacitor/local-notifications'],
    define: { 'import.meta.env': '{}' },
  });
  return import(pathToFileURL(outfile).href);
}

try {
  // Stub Capacitor packages via Node resolver? Simpler: provide tiny virtual alias plugin for esbuild.
  async function loadTsWithMocks(relPath) {
    const outfile = path.join(tmpDir, relPath.replace(/[\\/]/g, '_') + '.mjs');
    const mockPlugin = {
      name: 'mock-cap',
      setup(build) {
        build.onResolve({ filter: /firebaseService$/ }, (args) => ({
          path: args.path,
          namespace: 'mock-fb',
        }));
        build.onLoad({ filter: /.*/, namespace: 'mock-fb' }, () => ({
          contents: `
            export const COA_API_BASE = 'https://example.invalid';
            export const getCurrentFirebaseIdToken = async () => null;
            export const fetchWithAuthRefresh = async () => { throw new Error('mocked'); };
          `,
          loader: 'js',
        }));
        build.onResolve({ filter: /^@capacitor\// }, (args) => ({
          path: args.path,
          namespace: 'mock-cap',
        }));
        build.onLoad({ filter: /.*/, namespace: 'mock-cap' }, () => ({
          contents: `
            export const Capacitor = { isNativePlatform: () => false };
            export const registerPlugin = () => ({});
            export const WebPlugin = class {};
            export const LocalNotifications = {
              createChannel: async () => {},
              getPending: async () => ({ notifications: [] }),
              cancel: async () => {},
              checkPermissions: async () => ({ display: 'granted' }),
              requestPermissions: async () => ({ display: 'granted' }),
              schedule: async () => {},
              addListener: async () => ({ remove: async () => {} }),
            };
          `,
          loader: 'js',
        }));
      },
    };
    await esbuild.build({
      entryPoints: [path.join(ROOT, relPath)],
      outfile,
      bundle: true,
      platform: 'node',
      format: 'esm',
      plugins: [mockPlugin],
      define: { 'import.meta.env': '{}' },
    });
    return import(pathToFileURL(outfile).href);
  }

  console.log('\n=== 1. CONTENT & ASSET INTEGRITY ===');
  const manifest = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public/coa_question_bank/bank_manifest.json'), 'utf8'),
  );
  await test('Content', '62 quizzes and 2,030 valid questions with 0 errors', () => {
    const allEntries = [
      ...manifest.modules.units,
      ...manifest.modules.pyq,
      ...manifest.modules.govt_model,
      ...manifest.modules.model_tests,
    ];
    assert.equal(allEntries.length, 62);
    const seen = new Set();
    const cache = new Map();
    let count = 0;
      for (const e of allEntries) {
        const fp = path.join(ROOT, 'public/coa_question_bank', e.json_path);
        assert.ok(fs.existsSync(fp), `Missing file ${e.json_path}`);
        if (!cache.has(fp)) cache.set(fp, JSON.parse(fs.readFileSync(fp, 'utf8')));
        const qs = cache.get(fp).questions.filter((q) => q.quiz_id === e.quiz_id);
        assert.equal(qs.length, e.question_count, `Count mismatch ${e.quiz_id}`);
        assert.equal(
          qs.reduce((s, q) => s + q.marks, 0),
          e.max_marks,
          `Marks mismatch ${e.quiz_id}`,
        );
        for (const q of qs) {
          count += 1;
          assert.ok(!seen.has(q.id), `Duplicate ID ${q.id}`);
          seen.add(q.id);
          assert.ok(q.question_text?.trim(), `Empty question ${q.id}`);
          assert.ok(String(q.correct_answer ?? '').trim(), `Empty answer ${q.id}`);
          const exp = String(q.explanation ?? '').trim();
          assert.ok(exp.length >= 45, `Explanation too short (${exp.length}c) on ${q.id}: ${exp}`);
          assert.ok(
            !/\b(wait[—\- ]|for balance|make key|below for|fix this|todo|fixme|oops|placeholder)\b|units\.ts|sri-kalaimagal|nishanth|kvn\s*techno|[A-Z]:\//i.test(exp),
            `Authoring-note or internal leak in explanation of ${q.id}: ${exp}`,
          );
          if (q.question_type === 'mcq' || q.question_type === 'two_statement') {
            assert.ok(q.options?.[q.correct_answer], `Missing option ${q.id}`);
            assert.ok(Object.keys(q.options).length >= 2, `Too few options ${q.id}`);
          } else if (q.question_type === 'true_false') {
            assert.ok(['true', 'false'].includes(String(q.correct_answer).toLowerCase()));
          } else if (q.question_type === 'match') {
            assert.ok(q.match_pair?.left && q.match_pair?.right_text);
          }
        }
      }
    assert.equal(count, 2030);
  });

  await test('Content', '31/31 theory notes, diagrams, short titles, and subtopic quizzes match', () => {
    const notesSrc = fs.readFileSync(path.join(ROOT, 'src/data/theoryNotes.ts'), 'utf8');
    const noteIds = [...notesSrc.matchAll(/id:\s*'(U[1-7]-ST\d+)'/g)].map((m) => m[1]);
    const diagSrc = fs.readFileSync(path.join(ROOT, 'src/components/TheoryVisualDiagrams.tsx'), 'utf8');
    const diagIds = [...diagSrc.matchAll(/case\s+'(U[1-7]-ST\d+)'/g)].map((m) => m[1]);
    const shortSrc = fs.readFileSync(path.join(ROOT, 'src/lib/theoryVisuals.ts'), 'utf8');
    const shortIds = [...shortSrc.matchAll(/'(U[1-7]-ST\d+)':/g)].map((m) => m[1]);
    const subQuizIds = manifest.modules.units
      .filter((q) => q.quiz_type === 'subtopic')
      .map((q) => q.quiz_id);
    assert.equal(noteIds.length, 31);
    assert.deepEqual(noteIds.filter((x) => !diagIds.includes(x)), []);
    assert.deepEqual(noteIds.filter((x) => !shortIds.includes(x)), []);
    assert.deepEqual(subQuizIds.filter((x) => !noteIds.includes(x)), []);
  });

  await test('Content', 'Practical & Theory PDFs exist, are non-empty, genuine Theory Book, and pass 0-hit promo scan', () => {
    const practicalPath = path.join(ROOT, 'public/pdfs/coa_practical.pdf');
    const theoryPath = path.join(ROOT, 'public/pdfs/coa_theory.pdf');
    const pSize = fs.statSync(practicalPath).size;
    const tSize = fs.statSync(theoryPath).size;
    assert.ok(pSize > 1_000_000, 'coa_practical.pdf must be > 1 MB');
    assert.ok(tSize > 1_000_000, 'coa_theory.pdf must be > 1 MB');
    assert.ok(tSize <= 26 * 1024 * 1024, `coa_theory.pdf should be mobile-optimized <= 26 MB (got ${tSize})`);
    const tRaw = fs.readFileSync(theoryPath);
    const pRaw = fs.readFileSync(practicalPath);
    assert.notEqual(tSize, pSize, 'coa_theory.pdf must NOT be a copy of coa_practical.pdf');
    assert.ok(
      tRaw.includes(Buffer.from('COA THEORY BOOK')) || tRaw.includes(Buffer.from('Theory & Study Material')),
      'coa_theory.pdf must be the genuine COA Theory Book',
    );
    const promoTerms = ['buy-course', 'pages.dev', 'sri-kalaimagal', 'in.srikalaimagal', 'play.google', '9384510098'];
    const tLower = tRaw.toString('latin1').toLowerCase();
    const pLower = pRaw.toString('latin1').toLowerCase();
    for (const term of promoTerms) {
      assert.ok(!tLower.includes(term), `Promo term "${term}" leaked (raw) in coa_theory.pdf`);
      assert.ok(!pLower.includes(term), `Promo term "${term}" leaked (raw) in coa_practical.pdf`);
    }
  });

  console.log('\n=== 2. ANDROID & PLAY COMPLIANCE STATIC AUDIT ===');
  await test('Android', 'Manifest disables backup, blocks cleartext, strips SCHEDULE_EXACT_ALARM, minimal perms', () => {
    const xml = fs.readFileSync(path.join(ROOT, 'android/app/src/main/AndroidManifest.xml'), 'utf8');
    assert.ok(xml.includes('android:allowBackup="false"'));
    assert.ok(xml.includes('android:usesCleartextTraffic="false"'));
    assert.ok(xml.includes('android:networkSecurityConfig="@xml/network_security_config"'));
    assert.ok(xml.includes('android:launchMode="singleTask"'));
    assert.ok(xml.includes('android:scheme="coaprep"'));
    assert.ok(
      xml.includes('android.permission.SCHEDULE_EXACT_ALARM" tools:node="remove"'),
      'Must strip transitive SCHEDULE_EXACT_ALARM permission',
    );
    assert.ok(!xml.includes('USE_EXACT_ALARM'));
    assert.ok(!xml.includes('ACCESS_FINE_LOCATION'));
    assert.ok(!xml.includes('CAMERA'));
    const nsc = fs.readFileSync(
      path.join(ROOT, 'android/app/src/main/res/xml/network_security_config.xml'),
      'utf8',
    );
    assert.ok(nsc.includes('cleartextTrafficPermitted="false"'));
  });

  await test('Android', 'targetSdkVersion >= 36 and google-services.json matches package + SHA-1', () => {
    const vars = fs.readFileSync(path.join(ROOT, 'android/variables.gradle'), 'utf8');
    const targetMatch = vars.match(/targetSdkVersion\s*=\s*(\d+)/);
    assert.ok(targetMatch && Number(targetMatch[1]) >= 36);
    const gsj = JSON.parse(fs.readFileSync(path.join(ROOT, 'android/app/google-services.json'), 'utf8'));
    const coa = gsj.client.find(
      (c) => c.client_info?.android_client_info?.package_name === 'com.typingthalaiva.coaprep',
    );
    assert.ok(coa, 'Missing com.typingthalaiva.coaprep in google-services.json');
    assert.ok(
      coa.oauth_client.some(
        (o) =>
          o.client_type === 1 &&
          String(o.android_info?.certificate_hash || '').toLowerCase() ===
            'b1448440636373bb7c9b114ba02d13e230c4733d',
      ),
    );
    assert.ok(coa.oauth_client.some((o) => o.client_type === 3));
  });

  await test('PlayPolicy', 'Reader Mode guards checkout, refund link, receipts copy, and price leaks across app', () => {
    const appSrc = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf8').replace(/\r\n/g, '\n');
    assert.ok(appSrc.includes('if (PLAY_STORE_READER_MODE) return;'), 'App must short-circuit checkout & payment links in Reader Mode');
    assert.ok(appSrc.includes("res.unlocked !== false && !res.isExpired"), 'Expired/superseded PAID txn must never display unlocked or clear isExpired');
    assert.ok(appSrc.includes("isVerifiedPaid\n            ? { isExpired: false }"), 'Verified renewal must clear stale isExpired flag');
    assert.ok(appSrc.includes("isQuizUnlocked('MISTAKE-DRILL', progress.unlockedModules)"), 'Mistake drill must use isQuizUnlocked');

    const profileSrc = fs.readFileSync(path.join(ROOT, 'src/components/ProfileTab.tsx'), 'utf8');
    assert.ok(profileSrc.includes('PLAY_STORE_READER_MODE') && profileSrc.includes('coa-refund-policy.html'), 'ProfileTab must guard Refund Policy link in Reader Mode');

    const theorySrc = fs.readFileSync(path.join(ROOT, 'src/components/TheoryNotesTab.tsx'), 'utf8');
    assert.ok(theorySrc.includes("PLAY_STORE_READER_MODE ? 'Locked' : 'Unlock'"), 'TheoryNotesTab must not show Unlock CTA in Reader Mode');

    const modalSrc = fs.readFileSync(path.join(ROOT, 'src/components/CompleteProfileModal.tsx'), 'utf8');
    assert.ok(modalSrc.includes('PLAY_STORE_READER_MODE'), 'CompleteProfileModal must guard payment receipts copy in Reader Mode');

    const mobileInputSrc = fs.readFileSync(path.join(ROOT, 'src/components/MobileDigitInput.tsx'), 'utf8');
    assert.ok(mobileInputSrc.includes('PLAY_STORE_READER_MODE'), 'MobileDigitInput must guard receipts copy in Reader Mode');

    const quizzesSrc = fs.readFileSync(path.join(ROOT, 'src/components/QuizzesTab.tsx'), 'utf8').replace(/\r\n/g, '\n');
    assert.ok(/PLAY_STORE_READER_MODE\s*\?\s*'Account Access'/.test(quizzesSrc));
    assert.ok(quizzesSrc.includes("PLAY_STORE_READER_MODE\n                  ? 'Unit 1 Subtopic 1"));

    const notifSrc = fs.readFileSync(path.join(ROOT, 'src/lib/notificationService.ts'), 'utf8');
    assert.ok(notifSrc.includes("extra.targetTab === 'courses' && !PLAY_STORE_READER_MODE"));
  });

  await test('Android', 'Merged manifests strip SCHEDULE_EXACT_ALARM and swap in CoaBootRestoreReceiver', () => {
    const srcXml = fs.readFileSync(path.join(ROOT, 'android/app/src/main/AndroidManifest.xml'), 'utf8');
    assert.ok(srcXml.includes('LocalNotificationRestoreReceiver') && srcXml.includes('tools:node="remove"'));
    assert.ok(srcXml.includes('com.typingthalaiva.coaprep.CoaBootRestoreReceiver'));
    assert.ok(fs.existsSync(path.join(ROOT, 'android/app/src/main/java/com/typingthalaiva/coaprep/CoaBootRestoreReceiver.java')));
    const capCfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'capacitor.config.json'), 'utf8'));
    assert.equal(capCfg.loggingBehavior, 'none');
    const aabYml = fs.readFileSync(path.join(ROOT, '.github/workflows/build-release-aab.yml'), 'utf8');
    assert.ok(!aabYml.includes('platforms;android-36'), 'CI fallback must match compileSdkVersion 37');
    assert.ok(aabYml.includes('platforms;android-37'));
    for (const variant of ['debug', 'release']) {
      const capTask = variant === 'debug' ? 'processDebugMainManifest' : 'processReleaseMainManifest';
      const mergedPath = path.join(
        ROOT,
        `android/app/build/intermediates/merged_manifest/${variant}/${capTask}/AndroidManifest.xml`,
      );
      if (fs.existsSync(mergedPath)) {
        const merged = fs.readFileSync(mergedPath, 'utf8');
        assert.ok(!merged.includes('SCHEDULE_EXACT_ALARM'), `${variant} merged manifest must not contain SCHEDULE_EXACT_ALARM`);
        assert.ok(!merged.includes('LocalNotificationRestoreReceiver'), `${variant} merged manifest must replace plugin boot receiver`);
        assert.ok(merged.includes('CoaBootRestoreReceiver'), `${variant} merged manifest must include CoaBootRestoreReceiver`);
        assert.ok(merged.includes('android:allowBackup="false"'));
        assert.ok(merged.includes('android:usesCleartextTraffic="false"'));
      }
    }
  });

  await test('UIAndTheory', '31/31 theory visuals, titles, and captions semantically match manifest; design tokens & P3 fixes intact', async () => {
    const visuals = await loadTsWithMocks('src/lib/theoryVisuals.ts');
    assert.equal(Object.keys(visuals.SUBTOPIC_SHORT_TITLES).length, 31);
    assert.match(visuals.SUBTOPIC_SHORT_TITLES['U3-ST5'], /Writer/i);
    assert.match(visuals.SUBTOPIC_SHORT_TITLES['U4-ST3'], /Format|Freeze|Security/i);
    assert.match(visuals.SUBTOPIC_SHORT_TITLES['U4-ST5'], /Calc/i);
    assert.match(visuals.SUBTOPIC_SHORT_TITLES['U6-ST2'], /Receipt|Tapal/i);
    assert.match(visuals.SUBTOPIC_SHORT_TITLES['U6-ST3'], /Green|Yellow|Draft/i);
    assert.match(visuals.SUBTOPIC_SHORT_TITLES['U7-ST1'], /Network/i);
    assert.match(visuals.SUBTOPIC_SHORT_TITLES['U7-ST2'], /Internet|URL|HTTPS|HTML/i);
    assert.match(visuals.SUBTOPIC_SHORT_TITLES['U7-ST3'], /Email/i);
    assert.match(visuals.SUBTOPIC_SHORT_TITLES['U7-ST4'], /Google Workspace/i);

    const css = fs.readFileSync(path.join(ROOT, 'src/index.css'), 'utf8');
    assert.ok(css.includes('Noto Sans Tamil') && css.includes('.reading-comfort'));
    const navSrc = fs.readFileSync(path.join(ROOT, 'src/components/BottomNav.tsx'), 'utf8');
    assert.ok(navSrc.includes("label: 'Library'") && navSrc.includes('PLAY_STORE_READER_MODE'));
    const qeSrc = fs.readFileSync(path.join(ROOT, 'src/components/QuizEngine.tsx'), 'utf8');
    assert.ok(qeSrc.includes("'text-amber-800'") && qeSrc.includes('Skipped'));
    const appSrc = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf8').replace(/\r\n/g, '\n');
    assert.ok(appSrc.includes('Clock') && appSrc.includes('paymentMessageKind') && appSrc.includes('lazy('));
    const tnSrc = fs.readFileSync(path.join(ROOT, 'src/components/TheoryNotesTab.tsx'), 'utf8');
    assert.ok(tnSrc.includes('min-h-[48px]') && tnSrc.includes('Reset text size') && tnSrc.includes('Enlarged visual diagram'));
  });

  console.log('\n=== 3. STORAGE & STREAK UNIT TESTS ===');
  const storage = await loadTsWithMocks('src/lib/storage.ts');
  await test('Storage', 'advanceStreak handles first day, same day, consecutive day, gap, and clock skew', () => {
    const s1 = storage.advanceStreak({ current: 0, best: 0, lastStudyDate: null }, new Date(2026, 11, 20));
    assert.deepEqual(s1, { current: 1, best: 1, lastStudyDate: '2026-12-20' });
    const sSame = storage.advanceStreak(s1, new Date(2026, 11, 20, 23, 59));
    assert.equal(sSame.current, 1);
    const sNext = storage.advanceStreak(sSame, new Date(2026, 11, 21, 0, 1));
    assert.deepEqual(sNext, { current: 2, best: 2, lastStudyDate: '2026-12-21' });
    const sSkew = storage.advanceStreak(sNext, new Date(2026, 11, 19));
    assert.equal(sSkew.current, 2); // never wiped by backwards clock skew
    const sGap = storage.advanceStreak(sNext, new Date(2026, 11, 24));
    assert.deepEqual(sGap, { current: 1, best: 2, lastStudyDate: '2026-12-24' });
  });

  await test('Storage', 'Toggling same lesson off/on does NOT double-count XP or daily lessons', () => {
    localStorage.clear();
    const p1 = storage.toggleTheoryCompleted('U1-ST1');
    assert.equal(p1.xp, 15);
    assert.equal(p1.completedTheorySubtopics.includes('U1-ST1'), true);
    storage.toggleTheoryCompleted('U1-ST1'); // untoggle
    const p3 = storage.toggleTheoryCompleted('U1-ST1'); // re-toggle
    assert.equal(p3.xp, 15);
    const today = storage.localDateKey();
    assert.equal(p3.dailyActivity[today].lessons, 1);
  });

  await test('Storage', 'Cross-account sign-in resets local learning state cleanly', () => {
    localStorage.clear();
    storage.saveProfile({
      uid: 'uid_alice',
      email: 'alice@example.com',
      name: 'Alice',
      areaName: 'Chennai',
      mobileNumber: '9876543210',
      updatedAt: new Date().toISOString(),
    });
    storage.toggleTheoryCompleted('U1-ST1');
    const bob = storage.saveProfile({
      uid: 'uid_bob',
      email: 'bob@example.com',
      name: 'Bob',
      areaName: 'Madurai',
      mobileNumber: '9123456780',
      updatedAt: new Date().toISOString(),
    });
    assert.equal(bob.completedTheorySubtopics.length, 0);
    assert.equal(bob.xp, 0);
  });

  await test('Storage', 'recordAttempt clears mastered mistakes and tracks personal bests', () => {
    localStorage.clear();
    const a1 = storage.recordAttempt({
      quiz_id: 'U1-ST1',
      title: 'Test',
      mode: 'practice',
      score: 10,
      max_marks: 30,
      passed: false,
      attempted_at: new Date().toISOString(),
      duration_seconds: 120,
      section_scores: {},
      unit_breakdown: { U1: { earned: 10, total: 30 } },
      wrong_question_ids: ['U1-ST1-001', 'U1-ST1-002'],
      correct_question_ids: ['U1-ST1-003'],
    });
    assert.equal(Object.keys(a1.mistakes).length, 2);
    const a2 = storage.recordAttempt({
      quiz_id: 'U1-ST1',
      title: 'Test',
      mode: 'practice',
      score: 25,
      max_marks: 30,
      passed: true,
      attempted_at: new Date().toISOString(),
      duration_seconds: 100,
      section_scores: {},
      unit_breakdown: { U1: { earned: 25, total: 30 } },
      wrong_question_ids: ['U1-ST1-002'],
      correct_question_ids: ['U1-ST1-001', 'U1-ST1-003'],
    });
    assert.equal(Object.keys(a2.mistakes).length, 1);
    assert.equal(a2.masteredMistakesCount, 1);
    assert.equal(a2.personalBestCount, 1);
  });

  console.log('\n=== 4. ENGAGEMENT ENGINE & NOTIFICATION TESTS ===');
  const engagement = await loadTsWithMocks('src/lib/engagementEngine.ts');
  const notif = await loadTsWithMocks('src/lib/notificationService.ts');

  await test('Engagement', 'Daily goal, weekly summary, achievements, and explainable rec work accurately', () => {
    localStorage.clear();
    const p = storage.toggleTheoryCompleted('U1-ST1');
    const goal = engagement.computeDailyGoalStatus(p);
    assert.equal(goal.met, true);
    assert.equal(goal.lessonsToday, 1);
    const weekly = engagement.computeWeeklySummary(p);
    assert.equal(weekly.days.length, 7);
    assert.equal(weekly.activeDays, 1);
    const badges = engagement.evaluateAchievements(manifest, p);
    assert.equal(badges.find((b) => b.id === 'first_lesson')?.unlocked, true);
    assert.equal(badges.find((b) => b.id === 'first_quiz')?.unlocked, false);
    const rec = engagement.computeExplainableRecommendation(manifest, p);
    assert.equal(rec?.kind, 'take_quiz');
    assert.ok(rec?.reason.includes('finished reading'));
  });

  await test('Notifications', 'Quiet hours, daily-goal-met skip, max 1/day, and zero shame copy', () => {
    assert.equal(notif.isHourInQuietHours(22, 21, 7), true);
    assert.equal(notif.isHourInQuietHours(6, 21, 7), true);
    assert.equal(notif.isHourInQuietHours(19, 21, 7), false);
    assert.equal(notif.clampHourOutsideQuietHours(23, 21, 7), 7);

    localStorage.clear();
    const base = storage.readProgress();
    const morningNow = new Date(2026, 11, 25, 9, 0, 0);
    const planUnmet = notif.planUpcomingNotifications(base, morningNow);
    const dailyOnly = planUnmet.filter((n) => n.id < 91020);
    // Max 1 per day across 7 days
    assert.equal(dailyOnly.length, 7);
    const daysSet = new Set(dailyOnly.map((n) => storage.localDateKey(n.at)));
    assert.equal(daysSet.size, 7);

    // Zero guilt/shame language
    const banned = /in danger|don't let today slip|pathetic|last chance|hurry|limited time/i;
    for (const item of planUnmet) {
      assert.ok(!banned.test(item.template.title), `Shame wording in title: ${item.template.title}`);
      assert.ok(!banned.test(item.template.body), `Shame wording in body: ${item.template.body}`);
      assert.equal(notif.isHourInQuietHours(item.at.getHours(), 21, 7), false);
    }

    // Completing daily goal skips today's reminder!
    const doneToday = storage.toggleTheoryCompleted('U1-ST1');
    const planMet = notif.planUpcomingNotifications(doneToday, new Date());
    const todayStr = storage.localDateKey(new Date());
    assert.equal(
      planMet.filter((n) => n.id < 91020 && storage.localDateKey(n.at) === todayStr).length,
      0,
    );

    // Pausing returns 0 reminders
    const paused = storage.saveNotificationPref({
      ...doneToday.notificationPref,
      pausedUntil: '2099-12-31',
    });
    assert.equal(notif.planUpcomingNotifications(paused, morningNow).length, 0);

    // Reboot quiet-hours filter drops past missed alerts and shifts quiet-hour alerts to 07:00
    const bootNow = new Date(2026, 11, 25, 2, 30, 0);
    const restored = notif.filterAndAdjustRestoredNotifications(
      [
        { id: 91001, at: new Date(2026, 11, 24, 19, 0, 0), template: { title: 'a', body: 'b', targetTab: 'home', category: 'dailyGoal' }, channelId: 'coa_daily_coach' },
        { id: 91002, at: new Date(2026, 11, 25, 3, 15, 0), template: { title: 'a', body: 'b', targetTab: 'home', category: 'dailyGoal' }, channelId: 'coa_daily_coach' },
        { id: 91003, at: new Date(2026, 11, 25, 22, 30, 0), template: { title: 'a', body: 'b', targetTab: 'home', category: 'dailyGoal' }, channelId: 'coa_daily_coach' },
        { id: 91004, at: new Date(2026, 11, 25, 19, 0, 0), template: { title: 'a', body: 'b', targetTab: 'home', category: 'dailyGoal' }, channelId: 'coa_daily_coach' },
      ],
      bootNow,
      21,
      7,
    );
    assert.equal(restored.length, 3); // missed 91001 dropped
    assert.equal(restored[0].id, 91002);
    assert.equal(restored[0].at.getHours(), 7);
    assert.equal(restored[0].at.getDate(), 25);
    assert.equal(restored[1].id, 91003);
    assert.equal(restored[1].at.getHours(), 7);
    assert.equal(restored[1].at.getDate(), 26); // overnight shifted to next morning
    assert.equal(restored[2].id, 91004);
    assert.equal(restored[2].at.getHours(), 19);
  });

  await test('Notifications', 'Zomato+Duolingo pool (30+ templates, Tamil/Tanglish, COA hooks, 14/14 unique, 0 leaks, length & route guards)', () => {
    const base = storage.readProgress();
    const worstCase = {
      ...base,
      profile: {
        ...(base.profile || {}),
        name: 'Sundarapandianathan Subramanian',
      },
      streak: { current: 147, best: 180, lastStudyDate: storage.localDateKey(new Date()) },
      completedTheorySubtopics: Array.from({ length: 15 }, (_, i) => `U${Math.min(7, Math.floor(i / 2) + 1)}-ST${(i % 2) + 1}`),
      mistakes: Object.fromEntries(
        Array.from({ length: 125 }, (_, i) => [`Q-${i}`, { unit: 'U1', count: 1, lastWrongAt: new Date().toISOString() }]),
      ),
      notificationPref: {
        ...base.notificationPref,
        enabled: true,
        pausedUntil: null,
        maxPerDay: 2,
        reminderHour: 19,
        reminderMinute: 0,
        quietStartHour: 21,
        quietEndHour: 7,
        categories: {
          dailyGoal: true,
          weakTopics: true,
          streakMilestones: true,
          weeklySummary: true,
        },
      },
    };
    const zeroCase = {
      ...base,
      profile: { ...(base.profile || {}), name: '' },
      streak: { current: 0, best: 0, lastStudyDate: null },
      completedTheorySubtopics: [],
      mistakes: {},
      notificationPref: {
        ...worstCase.notificationPref,
      },
    };

    const morning = notif.buildMorningMessages(worstCase);
    const evening = notif.buildEveningMessages(worstCase, false);
    const studied = notif.buildStudiedTodayMessages(worstCase);
    const milestones = notif.buildMilestoneMessages(worstCase);

    assert.ok(morning.length >= 12, `Expected >=12 morning templates, got ${morning.length}`);
    assert.ok(evening.length >= 12, `Expected >=12 evening templates, got ${evening.length}`);
    assert.ok(studied.length >= 6, `Expected >=6 studied-today templates, got ${studied.length}`);
    assert.ok(milestones.length >= 6, `Expected >=6 milestone templates, got ${milestones.length}`);

    const allWorst = [...morning, ...evening, ...studied, ...milestones];
    const allZero = [
      ...notif.buildMorningMessages(zeroCase),
      ...notif.buildEveningMessages(zeroCase, false),
      ...notif.buildStudiedTodayMessages(zeroCase),
      ...notif.buildMilestoneMessages(zeroCase),
    ];

    const distinctIds = new Set(allWorst.map((t) => t.id).filter(Boolean));
    assert.ok(distinctIds.size >= 30, `Expected 30+ distinct template IDs, got ${distinctIds.size}`);

    // Verify 14/14 distinct planned slots for maxPerDay=2
    const morningNow = new Date(2026, 11, 25, 6, 30, 0);
    const planMax2 = notif.planUpcomingNotifications(zeroCase, morningNow);
    const dailyMax2 = planMax2.filter((n) => n.id < 91020);
    assert.equal(dailyMax2.length, 14, `Expected 14 planned daily slots for maxPerDay=2, got ${dailyMax2.length}`);
    const plannedIds = new Set(dailyMax2.map((n) => n.template.id).filter(Boolean));
    assert.equal(plannedIds.size, 14, `Expected 14/14 distinct templates for maxPerDay=2, got ${plannedIds.size}`);
    for (const item of planMax2) {
      assert.equal(notif.isHourInQuietHours(item.at.getHours(), 21, 7), false, `Quiet hour violated: ${item.at.toISOString()}`);
    }

    // Tamil, Tanglish & thinkable COA exam hooks
    const joinedText = allWorst.map((t) => `${t.title} ${t.body}`).join('\n');
    assert.ok(/[\u0B80-\u0BFF]/.test(joinedText), 'Notification pool must include valid UTF-8 Tamil characters');
    assert.ok(/pannu|irukku|kidaikkum|podhum|maarum/i.test(joinedText), 'Notification pool must include Tanglish copy');
    for (const hook of [/chmod/i, /Ctrl\+H/i, /VLOOKUP/i, /e-Office|Green Note/i]) {
      assert.ok(hook.test(joinedText), `Missing expected COA exam hook: ${hook}`);
    }

    // Forbidden price/payment/promo/brand strings + placeholder leaks + UTF-16 length caps
    const forbidden = /₹|\bRs\.?\b|\bINR\b|\bprice\b|\boffer\b|\bdiscount\b|\bbuy\b|\bpay\b|PhonePe|\bUPI\b|\bKVN\b|coa-buy-course|COA Exam DoTE Prep/i;
    const badPlaceholder = /\bundefined\b|\bnull\b|\bNaN\b|\{|\}/;
    const validTargets = new Set(['quizzes', 'theory', 'performance', 'shortcuts', 'cbt', 'home']);
    for (const t of [...allWorst, ...allZero, ...planMax2.map((p) => p.template)]) {
      assert.ok(t.title.length <= 60, `Title > 60 UTF-16 chars (${t.title.length}): ${t.title}`);
      assert.ok(t.body.length <= 140, `Body > 140 UTF-16 chars (${t.body.length}): ${t.body}`);
      assert.ok(!forbidden.test(t.title), `Forbidden string in title: ${t.title}`);
      assert.ok(!forbidden.test(t.body), `Forbidden string in body: ${t.body}`);
      assert.ok(!badPlaceholder.test(t.title), `Bad placeholder in title: ${t.title}`);
      assert.ok(!badPlaceholder.test(t.body), `Bad placeholder in body: ${t.body}`);
      const resolved = notif.resolveNotificationTarget({ targetTab: t.targetTab, targetRoute: t.targetRoute, subtopicId: t.subtopicId }, true);
      assert.ok(validTargets.has(resolved.route || resolved.tab), `Invalid resolved route for ${t.id}: ${JSON.stringify(resolved)}`);
    }

    // Milestone builder helper
    for (const key of ['streak_3', 'streak_7', 'streak_14', 'cbt_first', 'revision_zero', 'topics_halfway']) {
      const m = notif.buildMilestoneNotification(worstCase, key);
      assert.equal(m.milestoneKey, key, `buildMilestoneNotification mismatch for ${key}`);
      assert.ok(m.title.length > 0 && m.body.length > 0);
    }

    // Smart tap routing & Reader Mode blocking courses
    assert.equal(notif.resolveNotificationTarget({ targetTab: 'quizzes' }, true).tab, 'quizzes');
    assert.equal(notif.resolveNotificationTarget({ targetTab: 'theory', subtopicId: 'U2-ST5' }, true).subtopicId, 'U2-ST5');
    assert.equal(notif.resolveNotificationTarget({ targetTab: 'performance' }, true).tab, 'performance');
    assert.equal(notif.resolveNotificationTarget({ targetTab: 'home', targetRoute: 'shortcuts' }, true).route, 'shortcuts');
    assert.equal(notif.resolveNotificationTarget({ targetTab: 'home', targetRoute: 'cbt' }, true).route, 'cbt');
    assert.equal(notif.resolveNotificationTarget({ targetTab: 'home' }, true).tab, 'home');
    assert.equal(notif.resolveNotificationTarget({ targetTab: 'courses' }, false).tab, 'courses');
    assert.equal(notif.resolveNotificationTarget({ targetTab: 'courses' }, true).tab, 'home');

    // Static check: inexact scheduling + quiet hours 21:00-07:00
    const notifSrc = fs.readFileSync(path.join(ROOT, 'src/lib/notificationService.ts'), 'utf8');
    assert.ok(notifSrc.includes('isExactNotification: false'), 'notificationService.ts must set isExactNotification: false');
    assert.ok(/quietStart\s*=\s*pref\.quietStartHour\s*\?\?\s*21/.test(notifSrc), 'Default quiet start must be 21');
    assert.ok(/quietEnd\s*=\s*pref\.quietEndHour\s*\?\?\s*7/.test(notifSrc), 'Default quiet end must be 7');
  });

  await test('Notifications', 'Duolingo-style studied-today helper, streak tiers & deep links stay shame-free', () => {
    const banned = /in danger|don't let today slip|pathetic|last chance|hurry|limited time|guilt|lazy|failing/i;
    const base = storage.readProgress();
    const fullCats = {
      dailyGoal: true,
      weakTopics: true,
      streakMilestones: true,
      weeklySummary: true,
    };
    const scenarios = [
      { ...base, streak: { current: 0, best: 0, lastStudyDate: null }, mistakes: {} },
      {
        ...base,
        streak: { current: 3, best: 3, lastStudyDate: '2026-12-25' },
        mistakes: {
          'U1-ST1-001': { questionId: 'U1-ST1-001', unit: 'U1', wrongCount: 2, lastWrongAt: '2026-12-25T10:00:00Z' },
        },
      },
      { ...base, streak: { current: 7, best: 7, lastStudyDate: '2026-12-25' }, mistakes: {} },
    ];
    for (const sc of scenarios) {
      const pool = notif.buildSupportiveMessages(sc, fullCats, new Date(2026, 11, 26, 9, 0, 0));
      assert.ok(pool.length >= 4);
      for (const tpl of pool) {
        assert.ok(!banned.test(tpl.title), `Shame wording in title: ${tpl.title}`);
        assert.ok(!banned.test(tpl.body), `Shame wording in body: ${tpl.body}`);
        assert.ok(['home', 'quizzes', 'theory', 'performance'].includes(tpl.targetTab));
      }
      const celebration = notif.buildStudiedTodayMessage(sc, new Date(2026, 11, 26, 19, 0, 0));
      assert.ok(!banned.test(celebration.title) && !banned.test(celebration.body));
      assert.equal(celebration.targetTab, Object.keys(sc.mistakes).length > 0 ? 'performance' : 'home');
    }
  });

  console.log('\n=== 5. BACKEND COA SECURITY, EXPIRY & REPURCHASE TESTS ===');
  if (fs.existsSync(BACKEND_COA_PATH)) {
    const coaMod = require(BACKEND_COA_PATH);
    const makeMockFirestore = () => {
      const cols = new Map();
      const getCol = (name) => {
        if (!cols.has(name)) cols.set(name, new Map());
        return cols.get(name);
      };
      return {
        _cols: cols,
        collection: (name) => ({
          doc: (id) => ({
            get: async () => {
              const data = getCol(name).get(id);
              return { exists: data !== undefined, id, data: () => (data ? structuredClone(data) : undefined) };
            },
            set: async (obj, opts) => {
              const prev = opts?.merge ? getCol(name).get(id) || {} : {};
              getCol(name).set(id, { ...prev, ...structuredClone(obj) });
            },
            delete: async () => getCol(name).delete(id),
          }),
          get: async () => {
            const entries = [...getCol(name).entries()].map(([id, data]) => ({
              id,
              data: () => structuredClone(data),
            }));
            return { forEach: (cb) => entries.forEach(cb) };
          },
        }),
      };
    };

    const callRoute = async (handler, method, pathname, { headers = {}, body = null } = {}) => {
      let status = 200;
      let payload = null;
      const req = { headers };
      const res = {};
      await handler(req, res, pathname, method, new URLSearchParams());
      return { status, payload };
    };

    let harnessSeq = 0;
    const makeHarness = (overrides = {}) => {
      harnessSeq += 1;
      const db = makeMockFirestore();
      let lastRes = { status: 0, body: null };
      const authMock = {
        createCustomToken: async (uid) => `ct_${uid}`,
        deleteUser: overrides.deleteUserFn || (async () => {}),
        revokeRefreshTokens: overrides.revokeRefreshTokensFn || (async () => {}),
      };
      const jwtSecret = overrides.jwtSecret || `TEST_AUDIT_JWT_SECRET_${harnessSeq}`;
      const handler = coaMod.createCoaRouteHandler({
        config: {
          jwtSecret,
          phonepeSaltKey: 'TEST_SALT_KEY',
          phonepeSaltIndex: '1',
          phonepeBridgeSecret: 'TEST_BRIDGE_SECRET',
          phonepeBridgeUrl: 'https://example-bridge.invalid',
          appPublicUrl: 'https://example-api.invalid',
        },
        firebaseAdmin: {
          getFirestore: () => db,
          getAuth: () => authMock,
        },
        verifyIncomingFirebaseToken: async (tok) => {
          if (tok === 'tok_stu1') return { uid: 'stu_1', email: 's1@example.com', name: 'Student One' };
          if (tok === 'tok_stu2') return { uid: 'stu_2', email: 's2@example.com', name: 'Student Two' };
          throw new Error('Invalid token');
        },
        requireAdmin: overrides.requireAdmin || (async () => ({ id: 'adm_1', email: 'admin1@example.com' })),
        readJsonBody: async (req) => req._body || {},
        sendJson: (_res, code, data) => {
          lastRes = { status: code, body: data };
          return lastRes;
        },
        paginateList: (items) => ({ items, pagination: { total: items.length } }),
        initiatePaymentFn: overrides.initiatePaymentFn || (async ({ amountPaise }) => ({
          configured: true,
          ok: true,
          redirectUrl: `https://pay.invalid/checkout?amt=${amountPaise}`,
        })),
        checkOrderStatusFn: overrides.checkOrderStatusFn || (async () => ({
          configured: true,
          blocked: false,
          status: 'PAID',
          amountPaise: 14900,
          gatewayTxnId: 'PP_123',
        })),
        sendCoaEmailFn: overrides.sendCoaEmailFn || (async () => ({ sent: true })),
      });

      const invoke = async (method, pathname, opts = {}) => {
        try {
          await handler({ headers: opts.headers || {}, _body: opts.body || {} }, {}, pathname, method, new URLSearchParams());
          return lastRes;
        } catch (err) {
          return { status: err.statusCode || 500, body: { error: err.message, code: err.code } };
        }
      };
      return { db, invoke, jwtSecret };
    };

    await test('BackendSecurity', 'sync strips client-sent unlockedModules & paymentStatus and preserves mistakes/streak', async () => {
      const h = makeHarness();
      const r1 = await h.invoke('POST', '/api/coa/student/sync', {
        headers: { authorization: 'Bearer tok_stu1' },
        body: {
          email: 's1@example.com',
          unlockedModules: { complete_pass: true, quiz: true },
          paymentStatus: 'paid',
          bestStreak: 9,
          topMistakes: [{ questionId: 'U1-ST1-001', unit: 'U1', wrongCount: 2 }],
          unitStats: { U1: { earned: 20, total: 30, attempts: 2 } },
        },
      });
      assert.equal(r1.status, 200);
      assert.equal(r1.body.student.unlockedModules.complete_pass, false);
      assert.equal(r1.body.student.paymentStatus, 'free');

      // Reinstall sync with empty mistakes & lower bestStreak must NOT wipe cloud history
      const r2 = await h.invoke('POST', '/api/coa/student/sync', {
        headers: { authorization: 'Bearer tok_stu1' },
        body: {
          email: 's1@example.com',
          bestStreak: 1,
          topMistakes: [],
          unitStats: { U1: { earned: 5, total: 10, attempts: 1 } },
        },
      });
      assert.equal(r2.body.student.bestStreak, 9);
      assert.equal(r2.body.student.topMistakes.length, 1);
      assert.equal(r2.body.student.unitStats.U1.total, 30);
    });

    await test('BackendSecurity', 'initiate ignores client amount tampering & forged callback returns 401', async () => {
      let seenPaise = 0;
      const h = makeHarness({
        initiatePaymentFn: async ({ amountPaise }) => {
          seenPaise = amountPaise;
          return { configured: true, ok: true, redirectUrl: 'https://pay.invalid/ok' };
        },
      });
      // Tampered client amount is strictly rejected with 409 AMOUNT_MISMATCH (fail closed)
      const rTamper = await h.invoke('POST', '/api/coa/payments/initiate', {
        headers: { authorization: 'Bearer tok_stu1' },
        body: { moduleKey: 'complete_pass', amount: 1, price: 1 },
      });
      assert.equal(rTamper.status, 409);
      assert.equal(rTamper.body.code, 'AMOUNT_MISMATCH');

      // Valid initiate enforces server-side 14900 paise
      const rInit = await h.invoke('POST', '/api/coa/payments/initiate', {
        headers: { authorization: 'Bearer tok_stu1' },
        body: { moduleKey: 'complete_pass' },
      });
      assert.equal(rInit.status, 200);
      assert.equal(seenPaise, 14900);

      // Unsigned & forged callbacks rejected
      const rUnsigned = await h.invoke('POST', '/api/coa/payments/callback', {
        body: { txnId: rInit.body.payment.txnId, status: 'PAID' },
      });
      assert.equal(rUnsigned.status, 401);

      const rawB64 = Buffer.from(JSON.stringify({ data: { merchantOrderId: rInit.body.payment.txnId, state: 'COMPLETED' } })).toString('base64');
      const rForged = await h.invoke('POST', '/api/coa/payments/callback', {
        headers: { 'x-verify': 'deadbeef###1' },
        body: { response: rawB64 },
      });
      assert.equal(rForged.status, 401);

      // Unauthenticated status leaks ZERO PII
      const rStatus = await h.invoke('GET', `/api/coa/payments/status/${rInit.body.payment.txnId}`);
      assert.equal('email' in rStatus.body.payment, false);
      assert.equal('mobile' in rStatus.body.payment, false);
      assert.equal('uid' in rStatus.body.payment, false);
    });

    await test('BackendSecurity', 'AMOUNT_MISMATCH fails closed and never unlocks', async () => {
      const h = makeHarness({
        checkOrderStatusFn: async () => ({ configured: true, blocked: false, status: 'PAID', amountPaise: 100 }),
      });
      const rInit = await h.invoke('POST', '/api/coa/payments/initiate', {
        headers: { authorization: 'Bearer tok_stu1' },
        body: { moduleKey: 'complete_pass' },
      });
      const txnId = rInit.body.payment.txnId;
      const rSt = await h.invoke('GET', `/api/coa/payments/status/${txnId}`, {
        headers: { authorization: 'Bearer tok_stu1' },
      });
      assert.equal(rSt.body.status, 'FAILED');
      assert.equal(rSt.body.code, 'AMOUNT_MISMATCH');
      assert.equal(rSt.body.unlocked, false);
    });

    await test('BackendSecurity', 'Non-COA txnId rejected with 400', async () => {
      const h = makeHarness();
      const rBad = await h.invoke('GET', '/api/coa/payments/status/TYPING_FAKE_123');
      assert.equal(rBad.status, 400);
    });

    await test('BackendExpiry', 'Expiry revokes access preserving history; repurchase restores access & history; old txn cannot re-unlock', async () => {
      const h = makeHarness({
        checkOrderStatusFn: async () => ({ configured: true, blocked: false, status: 'PAID', amountPaise: 14900, gatewayTxnId: 'PP_1' }),
      });
      // Sync learning history
      await h.invoke('POST', '/api/coa/student/sync', {
        headers: { authorization: 'Bearer tok_stu1' },
        body: {
          email: 's1@example.com',
          quizScores: { 'U1-ST1': { bestScore: 28, maxMarks: 30, attempts: 2 } },
          completedTheorySubtopics: ['U1-ST1'],
          bestStreak: 5,
        },
      });
      // Buy #1
      const buy1 = await h.invoke('POST', '/api/coa/payments/initiate', {
        headers: { authorization: 'Bearer tok_stu1' },
        body: { moduleKey: 'complete_pass' },
      });
      const txn1 = buy1.body.payment.txnId;
      await h.invoke('GET', `/api/coa/payments/status/${txn1}`, { headers: { authorization: 'Bearer tok_stu1' } });
      // Expire student
      const stuMap = h.db._cols.get('coa_students');
      stuMap.set('stu_1', { ...stuMap.get('stu_1'), accessExpiresAt: '2020-01-01T00:00:00.000Z', expiresAt: '2020-01-01T00:00:00.000Z' });
      // /me must revoke effective access while keeping history!
      const meExp = await h.invoke('GET', '/api/coa/student/me', { headers: { authorization: 'Bearer tok_stu1' } });
      assert.equal(meExp.body.student.isExpired, true);
      assert.equal(meExp.body.student.unlockedModules.complete_pass, false);
      assert.equal(meExp.body.student.quizScores['U1-ST1'].bestScore, 28);
      assert.equal(meExp.body.student.completedTheorySubtopics[0], 'U1-ST1');
      assert.equal(meExp.body.student.bestStreak, 5);
      // Old PAID txn poll must NOT re-unlock expired account!
      const oldPoll = await h.invoke('GET', `/api/coa/payments/status/${txn1}`, { headers: { authorization: 'Bearer tok_stu1' } });
      assert.equal(oldPoll.body.unlocked, false);
      assert.equal(oldPoll.body.unlockedModules.complete_pass, false);
      // Repurchase succeeds (no 409) & restores access + history!
      const buy2 = await h.invoke('POST', '/api/coa/payments/initiate', {
        headers: { authorization: 'Bearer tok_stu1' },
        body: { moduleKey: 'complete_pass' },
      });
      assert.equal(buy2.status, 200);
      await h.invoke('GET', `/api/coa/payments/status/${buy2.body.payment.txnId}`, { headers: { authorization: 'Bearer tok_stu1' } });
      const meRenew = await h.invoke('GET', '/api/coa/student/me', { headers: { authorization: 'Bearer tok_stu1' } });
      assert.equal(meRenew.body.student.isExpired, false);
      assert.equal(meRenew.body.student.unlockedModules.complete_pass, true);
      assert.equal(meRenew.body.student.quizScores['U1-ST1'].bestScore, 28);
    });

    await test('BackendDeletion', 'self-service deletion requires confirm, deletes auth+student, anonymizes payments, evicts handoff, writes PII-free audit, is idempotent', async () => {
      const deletedUsers = [];
      let failMissing = false;
      const h = makeHarness({
        checkOrderStatusFn: async () => ({ configured: true, blocked: false, status: 'PAID', amountPaise: 14900, gatewayTxnId: 'PP_DEL' }),
        deleteUserFn: async (uid) => {
          deletedUsers.push(uid);
          if (failMissing) {
            const e = new Error('User not found');
            e.code = 'auth/user-not-found';
            throw e;
          }
        },
      });
      // Seed profile + handoff code + paid order
      await h.invoke('POST', '/api/coa/student/sync', {
        headers: { authorization: 'Bearer tok_stu1' },
        body: { email: 's1@example.com', fullName: 'Student One', mobile: '9876543210', city: 'Chennai' },
      });
      const ho = await h.invoke('POST', '/api/coa/auth/web-handoff', {
        headers: { authorization: 'Bearer tok_stu1' },
      });
      assert.equal(ho.status, 200);
      const buy = await h.invoke('POST', '/api/coa/payments/initiate', {
        headers: { authorization: 'Bearer tok_stu1' },
        body: { moduleKey: 'complete_pass' },
      });
      const txnId = buy.body.payment.txnId;
      await h.invoke('GET', `/api/coa/payments/status/${txnId}`, { headers: { authorization: 'Bearer tok_stu1' } });

      // Missing auth -> 401; missing confirm -> 400
      const noAuth = await h.invoke('DELETE', '/api/coa/student/account', { body: { confirm: 'DELETE_MY_ACCOUNT' } });
      assert.equal(noAuth.status, 401);
      const badConfirm = await h.invoke('DELETE', '/api/coa/student/account', {
        headers: { authorization: 'Bearer tok_stu1' },
        body: { confirm: 'WRONG' },
      });
      assert.equal(badConfirm.status, 400);

      // Valid self-delete ignores forged target uid in body and deletes ONLY caller's uid
      const del = await h.invoke('DELETE', '/api/coa/student/account', {
        headers: { authorization: 'Bearer tok_stu1' },
        body: { confirm: 'DELETE_MY_ACCOUNT', uid: 'victim_uid_999' },
      });
      assert.equal(del.status, 200);
      assert.equal(del.body.ok, true);
      assert.equal(del.body.firestoreDeleted, true);
      assert.equal(del.body.paymentsAnonymized, 1);
      assert.equal(del.body.handoffsEvicted, 1);
      assert.equal(del.body.authDeleted, true);
      assert.equal(del.body.retentionYears, 8);
      assert.deepEqual(deletedUsers, ['stu_1']);

      // Profile deleted, payment PII anonymized while ledger + statutory retention metadata retained
      assert.equal(h.db._cols.get('coa_students').has('stu_1'), false);
      const payRec = h.db._cols.get('coa_payments').get(txnId);
      assert.ok(payRec.retainUntil && payRec.incomeTaxRetainUntil && payRec.financialYear);
      assert.equal(payRec.cgstApplicable, false);
      assert.equal(payRec.cgstRetainUntil, null);
      assert.equal(payRec.email, '[redacted]');
      assert.equal(payRec.fullName, '[deleted]');
      assert.equal(payRec.mobile, '[redacted]');
      assert.ok(String(payRec.uid).startsWith('DELETED_'));
      assert.equal(payRec.amountPaise, 14900);
      assert.equal(payRec.status, 'PAID');

      // Handoff code evicted (cannot be exchanged)
      const exch = await h.invoke('POST', '/api/coa/auth/exchange-handoff', { body: { code: ho.body.code } });
      assert.equal(exch.status, 401);

      // PII-free audit entry written
      const logs = Array.from(h.db._cols.get('coa_deletion_logs').values());
      assert.equal(logs.length, 1);
      const logJson = JSON.stringify(logs[0]);
      assert.ok(!logJson.includes('s1@example.com') && !logJson.includes('9876543210') && !logJson.includes('stu_1'));

      // Idempotent second call when auth user already missing
      failMissing = true;
      const del2 = await h.invoke('DELETE', '/api/coa/student/account', {
        headers: { authorization: 'Bearer tok_stu1' },
        body: { confirm: 'DELETE_MY_ACCOUNT' },
      });
      assert.equal(del2.status, 200);
      assert.equal(del2.body.authAlreadyMissing, true);
      assert.equal(del2.body.paymentsAnonymized, 0);
    });

    await test('PlayPolicy', 'VITE_PLAY_STORE_READER_MODE env toggle defaults false and ProfileTab supports typed DELETE confirmation', () => {
      const pp = fs.readFileSync(path.join(ROOT, 'src/lib/phonepeService.ts'), 'utf8');
      assert.ok(pp.includes("VITE_PLAY_STORE_READER_MODE ===\n  'true'") || pp.includes('VITE_PLAY_STORE_READER_MODE'));
      const prof = fs.readFileSync(path.join(ROOT, 'src/components/ProfileTab.tsx'), 'utf8');
      assert.ok(prof.includes('deleteCoaAccountSelf') && prof.includes("'DELETE'") && prof.includes('8 years'));
    });

    await test('BackendPricing', 'approved catalog enforced server-side: complete_pass 149, practical 99, combo 99, quiz 49, upgrades 50/100 (every path totals 149)', async () => {
      const seen = [];
      const h = makeHarness({
        initiatePaymentFn: async ({ amountPaise }) => {
          seen.push(amountPaise);
          return { configured: true, ok: true, redirectUrl: 'https://pay.invalid/ok' };
        },
      });
      // Tampered amount: 1 must be strictly rejected with 409 AMOUNT_MISMATCH
      const rTampered = await h.invoke('POST', '/api/coa/payments/initiate', { headers: { authorization: 'Bearer tok_stu1' }, body: { moduleKey: 'complete_pass', amount: 1 } });
      assert.equal(rTampered.status, 409);
      await h.invoke('POST', '/api/coa/payments/initiate', { headers: { authorization: 'Bearer tok_stu1' }, body: { moduleKey: 'complete_pass' } });
      await h.invoke('POST', '/api/coa/payments/initiate', { headers: { authorization: 'Bearer tok_stu1' }, body: { moduleKey: 'practical' } });
      await h.invoke('POST', '/api/coa/payments/initiate', { headers: { authorization: 'Bearer tok_stu1' }, body: { moduleKey: 'theory_quiz_combo' } });
      await h.invoke('POST', '/api/coa/payments/initiate', { headers: { authorization: 'Bearer tok_stu1' }, body: { moduleKey: 'quiz' } });
      assert.deepEqual(seen, [14900, 9900, 9900, 4900]);

      // Quiz (49) -> Combo (50) = 99; Quiz (49) -> Complete Pass (100) = 149
      seen.length = 0;
      const stuMap = h.db._cols.get('coa_students');
      stuMap.set('stu_1', { unlockedModules: { quiz: true } });
      await h.invoke('POST', '/api/coa/payments/initiate', { headers: { authorization: 'Bearer tok_stu1' }, body: { moduleKey: 'theory_quiz_combo' } });
      await h.invoke('POST', '/api/coa/payments/initiate', { headers: { authorization: 'Bearer tok_stu1' }, body: { moduleKey: 'complete_pass' } });
      assert.deepEqual(seen, [5000, 10000]);

      // Practical (99) -> Complete Pass (50) = 149; Combo (99) -> Complete Pass (50) = 149
      seen.length = 0;
      stuMap.set('stu_1', { unlockedModules: { practical: true } });
      await h.invoke('POST', '/api/coa/payments/initiate', { headers: { authorization: 'Bearer tok_stu1' }, body: { moduleKey: 'complete_pass' } });
      stuMap.set('stu_1', { unlockedModules: { theory: true, quiz: true, theory_quiz_combo: true } });
      await h.invoke('POST', '/api/coa/payments/initiate', { headers: { authorization: 'Bearer tok_stu1' }, body: { moduleKey: 'complete_pass' } });
      assert.deepEqual(seen, [5000, 5000]);

      // Verify zero legacy conflicting prices (₹397 / ₹248 / ₹169 / ₹150 / ₹120 / ₹70 / ₹249 / ₹499 / ₹597) and valid strikethrough MRP anchors
      const pp = fs.readFileSync(path.join(ROOT, 'src/lib/phonepeService.ts'), 'utf8');
      const buyHtml = fs.readFileSync('D:/Users/Nishanth/Desktop/mobile app/docs/coa-buy-course.html', 'utf8');
      for (const bad of ['₹397', '₹248', '₹169', '₹150', '₹120', '₹70', '₹249', '₹499', '₹597']) {
        assert.ok(!pp.includes(bad) && !buyHtml.includes(bad), `Unexpected legacy price ${bad}`);
      }
      assert.ok(
        pp.includes('mrp: 299') &&
          pp.includes('mrp: 199') &&
          pp.includes('mrp: 99') &&
          pp.includes('mrpInr: DEFAULT_COA_PRICING_SNAPSHOT.products.complete_pass.mrp') &&
          pp.includes('mrpInr: DEFAULT_COA_PRICING_SNAPSHOT.products.theory_quiz_combo.mrp') &&
          pp.includes('mrpInr: DEFAULT_COA_PRICING_SNAPSHOT.products.quiz.mrp'),
      );
      assert.ok(buyHtml.includes('SAVE 50%') && buyHtml.includes('Upgrade Credit Applied'));
    });

    console.log('\n=== 6. SECURITY HARDENING REGRESSION SUITE (F-01 – F-18) ===');

    await test('F-03', 'sync omits entitlement writes, uses runTransaction safely, and returns 410 after account deletion', async () => {
      const h = makeHarness();
      const writtenPayloads = [];
      let injectedPaid = false;
      const origCol = h.db.collection.bind(h.db);
      h.db.runTransaction = async (fn) => {
        const tx = {
          get: async (ref) => ref.get(),
          set: (ref, obj, opts) => {
            writtenPayloads.push(structuredClone(obj));
            return ref.set(obj, opts);
          },
        };
        if (!injectedPaid) {
          injectedPaid = true;
          // Simulate concurrent payment settlement committing PAID before sync writes
          await origCol('coa_students').doc('stu_1').set({
            unlockedModules: { practical: true, theory: true, quiz: true, theory_quiz_combo: true, complete_pass: true },
            paymentStatus: 'paid',
          }, { merge: true });
        }
        return fn(tx);
      };

      const rSync = await h.invoke('POST', '/api/coa/student/sync', {
        headers: { authorization: 'Bearer tok_stu1' },
        body: { fullName: 'Alice', unlockedModules: { complete_pass: false }, paymentStatus: 'free' },
      });
      assert.equal(rSync.status, 200);
      assert.equal(rSync.body.student.unlockedModules.complete_pass, true);
      assert.equal(rSync.body.student.paymentStatus, 'paid');
      assert.equal('unlockedModules' in writtenPayloads[0], false);
      assert.equal('paymentStatus' in writtenPayloads[0], false);
      assert.equal(h.db._cols.get('coa_students').get('stu_1').paymentStatus, 'paid');

      // Delete account -> subsequent sync returns 410 ACCOUNT_DELETED and does NOT recreate doc
      delete h.db.runTransaction;
      const del = await h.invoke('DELETE', '/api/coa/student/account', {
        headers: { authorization: 'Bearer tok_stu1' },
        body: { confirm: 'DELETE_MY_ACCOUNT' },
      });
      assert.equal(del.status, 200);
      const resurrect = await h.invoke('POST', '/api/coa/student/sync', {
        headers: { authorization: 'Bearer tok_stu1' },
        body: { fullName: 'Zombie' },
      });
      assert.equal(resurrect.status, 410);
      assert.equal(resurrect.body.code, 'ACCOUNT_DELETED');
      assert.equal(h.db._cols.get('coa_students').has('stu_1'), false);

      // Fresh valid user sync still succeeds
      const rFresh = await h.invoke('POST', '/api/coa/student/sync', {
        headers: { authorization: 'Bearer tok_stu2' },
        body: { fullName: 'Bob', unlockedModules: { complete_pass: true }, paymentStatus: 'paid' },
      });
      assert.equal(rFresh.status, 200);
      assert.equal(rFresh.body.student.paymentStatus, 'free');
      assert.equal(rFresh.body.student.unlockedModules.complete_pass, false);
    });

    await test('F-04', 'stale upgrade orders fail closed when prerequisite expires; active upgrade & idempotent re-poll succeed', async () => {
      let paidAmt = 5000;
      const h = makeHarness({
        checkOrderStatusFn: async () => ({
          configured: true,
          blocked: false,
          status: 'PAID',
          amountPaise: paidAmt,
          gatewayTxnId: 'PP_UPG',
        }),
      });
      const stuCol = h.db._cols.get('coa_students') || new Map();
      h.db._cols.set('coa_students', stuCol);

      // 1) practical -> complete_pass (₹50) expires before settlement
      stuCol.set('stu_1', { unlockedModules: { practical: true } });
      const u1 = await h.invoke('POST', '/api/coa/payments/initiate', {
        headers: { authorization: 'Bearer tok_stu1' },
        body: { moduleKey: 'complete_pass' },
      });
      assert.equal(u1.body.payment.upgradeBasis, 'practical');
      stuCol.set('stu_1', { unlockedModules: { practical: true }, accessExpiresAt: '2020-01-01T00:00:00.000Z' });
      const s1 = await h.invoke('GET', `/api/coa/payments/status/${u1.body.payment.txnId}`, {
        headers: { authorization: 'Bearer tok_stu1' },
      });
      assert.equal(s1.body.status, 'FAILED');
      assert.equal(s1.body.code, 'UPGRADE_PREREQ_EXPIRED');
      assert.equal(s1.body.unlocked, false);

      // 2) quiz -> combo (₹50) expires before settlement
      stuCol.set('stu_1', { unlockedModules: { quiz: true } });
      const u2 = await h.invoke('POST', '/api/coa/payments/initiate', {
        headers: { authorization: 'Bearer tok_stu1' },
        body: { moduleKey: 'theory_quiz_combo' },
      });
      assert.equal(u2.body.payment.upgradeBasis, 'quiz');
      stuCol.set('stu_1', { unlockedModules: {} });
      const s2 = await h.invoke('GET', `/api/coa/payments/status/${u2.body.payment.txnId}`, {
        headers: { authorization: 'Bearer tok_stu1' },
      });
      assert.equal(s2.body.status, 'FAILED');
      assert.equal(s2.body.code, 'UPGRADE_PREREQ_EXPIRED');

      // 3) quiz -> complete_pass (₹100) expires before settlement
      paidAmt = 10000;
      stuCol.set('stu_1', { unlockedModules: { quiz: true } });
      const u3 = await h.invoke('POST', '/api/coa/payments/initiate', {
        headers: { authorization: 'Bearer tok_stu1' },
        body: { moduleKey: 'complete_pass' },
      });
      stuCol.set('stu_1', { unlockedModules: { quiz: true }, accessExpiresAt: '2020-01-01T00:00:00.000Z' });
      const s3 = await h.invoke('GET', `/api/coa/payments/status/${u3.body.payment.txnId}`, {
        headers: { authorization: 'Bearer tok_stu1' },
      });
      assert.equal(s3.body.status, 'FAILED');
      assert.equal(s3.body.code, 'UPGRADE_PREREQ_EXPIRED');

      // 4) Valid active practical -> ₹50 complete_pass unlocks & clears expiry; idempotent re-poll stays PAID
      paidAmt = 5000;
      stuCol.set('stu_1', { unlockedModules: { practical: true }, accessExpiresAt: null });
      const u4 = await h.invoke('POST', '/api/coa/payments/initiate', {
        headers: { authorization: 'Bearer tok_stu1' },
        body: { moduleKey: 'complete_pass', forceNew: true },
      });
      const s4 = await h.invoke('GET', `/api/coa/payments/status/${u4.body.payment.txnId}`, {
        headers: { authorization: 'Bearer tok_stu1' },
      });
      assert.equal(s4.body.status, 'PAID');
      assert.equal(s4.body.unlocked, true);
      assert.equal(s4.body.unlockedModules.complete_pass, true);
      const s4Repoll = await h.invoke('GET', `/api/coa/payments/status/${u4.body.payment.txnId}`, {
        headers: { authorization: 'Bearer tok_stu1' },
      });
      assert.equal(s4Repoll.body.status, 'PAID');
      assert.equal(s4Repoll.body.unlocked, true);
    });

    await test('F-14', 'cross-account switch clears quiz drafts and ProfileTab saves profile before merging & reads fresh storage', () => {
      localStorage.clear();
      storage.saveProfile({
        uid: 'uid_alice',
        email: 'alice@example.com',
        name: 'Alice',
        areaName: 'Chennai',
        mobileNumber: '9876543210',
        updatedAt: new Date().toISOString(),
      });
      storage.saveQuizDraft({
        quizId: 'U1-ST1',
        answers: { q1: 'A' },
        flagged: {},
        stepIndex: 1,
        secondsLeft: 600,
        savedAt: new Date().toISOString(),
      });
      assert.ok(localStorage.getItem('coa_quiz_draft_v1_U1-ST1'));
      storage.saveProfile({
        uid: 'uid_bob',
        email: 'bob@example.com',
        name: 'Bob',
        areaName: 'Madurai',
        mobileNumber: '9123456780',
        updatedAt: new Date().toISOString(),
      });
      assert.equal(localStorage.getItem('coa_quiz_draft_v1_U1-ST1'), null);

      const profileSrc = fs.readFileSync(path.join(ROOT, 'src/components/ProfileTab.tsx'), 'utf8');
      const saveIdx = profileSrc.indexOf('onSaveProfile(merged);');
      const mergeIdx = profileSrc.indexOf('const mergedProgress = mergeCloudProgress(cloud);');
      const mergeScoresIdx = profileSrc.indexOf('onMergeCloudScores(mergedProgress.bestScores);');
      const unlockIdx = profileSrc.indexOf('onUpdateUnlockedModules(cloud.unlockedModules');
      assert.ok(saveIdx > 0 && saveIdx < mergeIdx && mergeIdx < mergeScoresIdx && mergeScoresIdx < unlockIdx);
      assert.ok(!profileSrc.includes('cloudExtra'));
      assert.ok(!profileSrc.includes('syncCoaProfileToCloud(merged, progress.bestScores'));
      assert.ok(!profileSrc.includes('syncCoaProfileToCloud(updated, progress.bestScores'));
      const appSrc = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf8');
      assert.ok(appSrc.includes('clearAllQuizDrafts();'));
    });

    await test('F-05', 'client body.email cannot override verified decodedToken.email in sync, initiate, or receipt email', async () => {
      const sentEmails = [];
      const h = makeHarness({
        sendCoaEmailFn: async ({ payment }) => {
          sentEmails.push(payment.email);
          return { sent: true };
        },
      });
      const rSync = await h.invoke('POST', '/api/coa/student/sync', {
        headers: { authorization: 'Bearer tok_stu1' },
        body: { email: 'victim@evil.com', fullName: 'S1' },
      });
      assert.equal(rSync.body.student.email, 's1@example.com');
      const rInit = await h.invoke('POST', '/api/coa/payments/initiate', {
        headers: { authorization: 'Bearer tok_stu1' },
        body: { moduleKey: 'complete_pass', email: 'victim@evil.com' },
      });
      assert.equal(rInit.body.payment.email, 's1@example.com');
      await h.invoke('GET', `/api/coa/payments/status/${rInit.body.payment.txnId}`, {
        headers: { authorization: 'Bearer tok_stu1' },
      });
      assert.deepEqual(sentEmails, ['s1@example.com']);
    });

    await test('F-06', 'strict https:// validation on redirectUrl in backend initiate and mobile helper', async () => {
      const phonepeTs = await loadTsWithMocks('src/lib/phonepeService.ts');
      for (const bad of ['javascript:alert(1)', 'http://pay.invalid/ok', 'intent://pay#Intent;end', 'https://user:pass@pay.invalid/ok']) {
        assert.equal(phonepeTs.getSafeHttpsRedirectUrl(bad), null, `Expected reject for ${bad}`);
        assert.equal(coaMod.getSafeHttpsRedirectUrl(bad), null, `Expected backend reject for ${bad}`);
        const h = makeHarness({
          initiatePaymentFn: async () => ({ configured: true, ok: true, redirectUrl: bad }),
        });
        const r = await h.invoke('POST', '/api/coa/payments/initiate', {
          headers: { authorization: 'Bearer tok_stu1' },
          body: { moduleKey: 'quiz', forceNew: true },
        });
        assert.equal(r.status, 502);
        assert.equal(r.body.ok, false);
        assert.equal(r.body.gateway.initiated, false);
        assert.equal(r.body.gateway.redirectUrl, null);
        assert.equal('redirectUrl' in h.db._cols.get('coa_payments').get(r.body.payment?.txnId || [...h.db._cols.get('coa_payments').keys()][0]), false);
      }
      assert.equal(
        phonepeTs.getSafeHttpsRedirectUrl('https://mercury-t2.phonepe.com/transact/pg'),
        'https://mercury-t2.phonepe.com/transact/pg',
      );
    });

    await test('F-07', 'docs/coa-*.html have no-referrer meta, SRI hashes, and COA-scoped vercel.json headers', () => {
      const htmlFiles = [
        'coa-buy-course.html',
        'coa-payment-return.html',
        'coa-privacy-policy.html',
        'coa-terms.html',
        'coa-refund-policy.html',
        'coa-account-deletion.html',
      ];
      for (const f of htmlFiles) {
        const html = fs.readFileSync(path.join(BACKEND_DOCS_DIR, f), 'utf8');
        const metaIdx = html.indexOf('<meta name="referrer" content="no-referrer" />');
        assert.ok(metaIdx > 0, `Missing no-referrer meta in ${f}`);
        for (const tag of ['<link ', '<script ', '<img ']) {
          const extIdx = html.indexOf(tag);
          if (extIdx !== -1) {
            assert.ok(metaIdx < extIdx, `no-referrer must precede ${tag} in ${f}`);
          }
        }
      }
      const buyHtml = fs.readFileSync(path.join(BACKEND_DOCS_DIR, 'coa-buy-course.html'), 'utf8');
      assert.match(buyHtml, /firebase-app-compat\.js"\s+integrity="sha384-[A-Za-z0-9+/=]{64}"\s+crossorigin="anonymous"/);
      assert.match(buyHtml, /firebase-auth-compat\.js"\s+integrity="sha384-[A-Za-z0-9+/=]{64}"\s+crossorigin="anonymous"/);

      const vercel = JSON.parse(fs.readFileSync(path.join(BACKEND_DOCS_DIR, 'vercel.json'), 'utf8'));
      assert.equal(vercel.headers.length, 1);
      const re = new RegExp(`^${vercel.headers[0].source}$`);
      assert.ok(re.test('/coa-buy-course.html') && re.test('/coa-payment-return.html'));
      assert.ok(!re.test('/index.html'));
      const keys = new Set(vercel.headers[0].headers.map((h) => h.key));
      for (const k of ['X-Content-Type-Options', 'X-Frame-Options', 'Referrer-Policy', 'Permissions-Policy', 'Strict-Transport-Security', 'Content-Security-Policy']) {
        assert.ok(keys.has(k), `Missing header ${k}`);
      }
    });

    await test('F-08', 'handoff stores sha256 keys, rejects malformed codes, caps per-UID, emits #handoff=, and guards login-CSRF', async () => {
      coaMod._debugWebHandoffCodes.clear();
      const h = makeHarness();
      const badCode = await h.invoke('POST', '/api/coa/auth/exchange-handoff', { body: { code: 'not-hex-64' } });
      assert.equal(badCode.status, 401);

      const s2Code = (await h.invoke('POST', '/api/coa/auth/web-handoff', { headers: { authorization: 'Bearer tok_stu2' } })).body.code;
      const a1 = (await h.invoke('POST', '/api/coa/auth/web-handoff', { headers: { authorization: 'Bearer tok_stu1' } })).body.code;
      const a2 = (await h.invoke('POST', '/api/coa/auth/web-handoff', { headers: { authorization: 'Bearer tok_stu1' } })).body.code;
      const a3 = (await h.invoke('POST', '/api/coa/auth/web-handoff', { headers: { authorization: 'Bearer tok_stu1' } })).body.code;

      // Raw code is never stored; sha256 hash is stored
      assert.equal(coaMod._debugWebHandoffCodes.has(s2Code), false);
      assert.equal(coaMod._debugWebHandoffCodes.has(coaMod.hashHandoffCode(s2Code)), true);
      // stu_1 requesting 3 codes evicted only stu_1's oldest (a1), NOT stu_2's live code!
      assert.equal((await h.invoke('POST', '/api/coa/auth/exchange-handoff', { body: { code: a1 } })).status, 401);
      assert.equal((await h.invoke('POST', '/api/coa/auth/exchange-handoff', { body: { code: s2Code } })).status, 200);
      assert.equal((await h.invoke('POST', '/api/coa/auth/exchange-handoff', { body: { code: s2Code } })).status, 401); // single-use
      assert.equal((await h.invoke('POST', '/api/coa/auth/exchange-handoff', { body: { code: a2 } })).status, 200);
      assert.equal((await h.invoke('POST', '/api/coa/auth/exchange-handoff', { body: { code: a3 } })).status, 200);

      // Test saturation returns 429 without evicting existing live entries
      for (let i = 0; i < 500; i += 1) {
        coaMod._debugWebHandoffCodes.set(coaMod.hashHandoffCode(`dummy_${i}`), { uid: `u_${i}`, expiresAt: Date.now() + 60_000 });
      }
      const sat = await h.invoke('POST', '/api/coa/auth/web-handoff', { headers: { authorization: 'Bearer tok_stu1' } });
      assert.equal(sat.status, 429);
      assert.equal(coaMod._debugWebHandoffCodes.size, 500);
      coaMod._debugWebHandoffCodes.clear();

      // Verify phonepeService.ts emits #handoff= (not ?handoff= or &handoff=)
      const openedUrls = [];
      const prevWin = globalThis.window;
      const prevFetch = globalThis.fetch;
      try {
        const outfile = path.join(tmpDir, 'phonepe_handoff_test.mjs');
        await esbuild.build({
          entryPoints: [path.join(ROOT, 'src/lib/phonepeService.ts')],
          outfile,
          bundle: true,
          platform: 'node',
          format: 'esm',
          plugins: [{
            name: 'mock-fb-handoff',
            setup(build) {
              build.onResolve({ filter: /firebaseService$/ }, (args) => ({ path: args.path, namespace: 'mfb' }));
              build.onLoad({ filter: /.*/, namespace: 'mfb' }, () => ({
                contents: `
                  export const COA_API_BASE = 'https://example.invalid';
                  export const getCurrentFirebaseIdToken = async () => 'fake_tok';
                  export const fetchWithAuthRefresh = async () => ({ ok: true, status: 200, json: async () => ({ code: '${'a'.repeat(64)}' }) });
                `,
                loader: 'js',
              }));
              build.onResolve({ filter: /^@capacitor\// }, (args) => ({ path: args.path, namespace: 'mc' }));
              build.onLoad({ filter: /.*/, namespace: 'mc' }, () => ({ contents: `export const Capacitor = { isNativePlatform: () => false };`, loader: 'js' }));
            },
          }],
          define: { 'import.meta.env': '{}' },
        });
        const ppHandoff = await import(pathToFileURL(outfile).href);
        globalThis.window = { open: (u) => openedUrls.push(u) };
        await ppHandoff.openCoaWebCheckoutWithAutoLogin('complete_pass');
        assert.equal(openedUrls.length, 1);
        assert.ok(openedUrls[0].includes('#handoff=' + 'a'.repeat(64)));
        assert.ok(!openedUrls[0].includes('?handoff=') && !openedUrls[0].includes('&handoff='));
      } finally {
        globalThis.window = prevWin;
        globalThis.fetch = prevFetch;
      }

      // Check coa-buy-course.html defers exchange to onAuthStateChanged & shows confirmation bar
      const buyHtml = fs.readFileSync(path.join(BACKEND_DOCS_DIR, 'coa-buy-course.html'), 'utf8');
      assert.ok(buyHtml.includes('handoffConfirmBar') && buyHtml.includes('hashParams.get(\'handoff\')'));
      assert.ok(buyHtml.includes('onAuthStateChanged') && !buyHtml.includes('\n    tryExchangeHandoff();'));
      assert.equal((buyHtml.match(/if \(!handoffHandled\)/g) || []).length, 1);
    });

    await test('F-09', 'anonymization failure preserves student+auth for safe retry; HMAC uidHash differs from unsalted SHA-256 and stays stable', async () => {
      const deleted = [];
      let failPayWrite = true;
      const h = makeHarness({
        deleteUserFn: async (uid) => deleted.push(uid),
      });
      await h.invoke('POST', '/api/coa/student/sync', { headers: { authorization: 'Bearer tok_stu1' }, body: { fullName: 'A' } });
      await h.invoke('POST', '/api/coa/payments/initiate', { headers: { authorization: 'Bearer tok_stu1' }, body: { moduleKey: 'quiz' } });

      const origCollection = h.db.collection.bind(h.db);
      h.db.collection = (name) => {
        const col = origCollection(name);
        if (name !== 'coa_payments') return col;
        const origDoc = col.doc.bind(col);
        return {
          ...col,
          doc: (id) => {
            const d = origDoc(id);
            return {
              ...d,
              set: async (obj, opts) => {
                if (failPayWrite && obj.anonymizedAt) throw new Error('SECRET_DB_TIMEOUT');
                return d.set(obj, opts);
              },
            };
          },
        };
      };

      const failRes = await h.invoke('DELETE', '/api/coa/student/account', {
        headers: { authorization: 'Bearer tok_stu1' },
        body: { confirm: 'DELETE_MY_ACCOUNT' },
      });
      assert.equal(failRes.status, 500);
      assert.equal(failRes.body.code, 'PAYMENT_ANONYMIZATION_FAILED');
      assert.ok(!String(failRes.body.error).includes('SECRET_DB_TIMEOUT')); // F-12 sanitized
      assert.equal(h.db._cols.get('coa_students').has('stu_1'), true);
      assert.equal(deleted.length, 0);

      failPayWrite = false;
      const okRes = await h.invoke('DELETE', '/api/coa/student/account', {
        headers: { authorization: 'Bearer tok_stu1' },
        body: { confirm: 'DELETE_MY_ACCOUNT' },
      });
      assert.equal(okRes.status, 200);
      const unsalted = crypto.createHash('sha256').update('stu_1').digest('hex').slice(0, 32);
      assert.notEqual(okRes.body.uidHash, unsalted);
      assert.equal(okRes.body.uidHash.length, 32);
      assert.equal(coaMod.hashUidForAudit('stu_1', { jwtSecret: h.jwtSecret }), okRes.body.uidHash);
    });

    await test('F-10', '96-bit txnId entropy, legacy 8-hex accepted, pending checkout dedup & forceNew', async () => {
      let calls = 0;
      const h = makeHarness({
        initiatePaymentFn: async () => {
          calls += 1;
          return { configured: true, ok: true, redirectUrl: 'https://pay.invalid/checkout' };
        },
      });
      const r1 = await h.invoke('POST', '/api/coa/payments/initiate', {
        headers: { authorization: 'Bearer tok_stu1' },
        body: { moduleKey: 'quiz' },
      });
      assert.match(r1.body.payment.txnId, /^COA_\d+_[A-F0-9]{24}$/);
      assert.ok(r1.body.payment.txnId.length <= 63);
      assert.equal(calls, 1);

      const r2 = await h.invoke('POST', '/api/coa/payments/initiate', {
        headers: { authorization: 'Bearer tok_stu1' },
        body: { moduleKey: 'quiz' },
      });
      assert.equal(r2.body.reused, true);
      assert.equal(r2.body.payment.txnId, r1.body.payment.txnId);
      assert.equal(calls, 1);

      const r3 = await h.invoke('POST', '/api/coa/payments/initiate', {
        headers: { authorization: 'Bearer tok_stu1' },
        body: { moduleKey: 'quiz', forceNew: true },
      });
      assert.notEqual(r3.body.payment.txnId, r1.body.payment.txnId);
      assert.equal(calls, 2);

      // Legacy 8-hex txnId still accepted (404 not 400)
      const rLegacy = await h.invoke('GET', '/api/coa/payments/status/COA_1700000000000_DEADBEEF');
      assert.equal(rLegacy.status, 404);
    });

    await test('F-11', 'phonepeService fetchWithTimeout aborts hanging requests and preserves 429 retry', async () => {
      const ppMod = require(BACKEND_PHONEPE_PATH);
      const hangFetch = (_url, opts) => new Promise((_resolve, reject) => {
        opts.signal.addEventListener('abort', () => {
          const e = new Error('aborted');
          e.name = 'AbortError';
          reject(e);
        });
      });
      await assert.rejects(
        () => ppMod.initiatePhonePePayment({
          config: { phonepeBridgeUrl: 'https://bridge.invalid', phonepeBridgeSecret: 's', phonepeTimeoutMs: 40 },
          merchantOrderId: 'COA_1234567890_ABCDEF01',
          amountPaise: 4900,
          fetchImpl: hangFetch,
        }),
        /abort|timed out/i,
      );

      let attempts = 0;
      const retryFetch = async () => {
        attempts += 1;
        if (attempts === 1) {
          return { ok: false, status: 429, headers: { get: () => '0' }, json: async () => ({ error: 'rate_limit' }) };
        }
        return { ok: true, status: 200, headers: { get: () => null }, json: async () => ({ redirectUrl: 'https://pay.invalid/ok' }) };
      };
      const ok = await ppMod.initiatePhonePePayment({
        config: { phonepeBridgeUrl: 'https://bridge.invalid', phonepeBridgeSecret: 's', phonepeTimeoutMs: 2000 },
        merchantOrderId: 'COA_1234567890_ABCDEF02',
        amountPaise: 4900,
        fetchImpl: retryFetch,
      });
      assert.equal(ok.ok, true);
      assert.equal(attempts, 2);
    });

    await test('F-12', 'initiate omits bridgeBase and sanitizes gateway/auth internal errors', async () => {
      const h = makeHarness({
        initiatePaymentFn: async () => { throw new Error('SECRET_BRIDGE_STACK gs://bucket/key'); },
        deleteUserFn: async () => {
          const e = new Error('Firebase secret raw detail');
          e.code = 'auth/internal-error';
          throw e;
        },
      });
      const rInit = await h.invoke('POST', '/api/coa/payments/initiate', {
        headers: { authorization: 'Bearer tok_stu1' },
        body: { moduleKey: 'quiz' },
      });
      assert.equal('bridgeBase' in rInit.body.gateway, false);
      assert.ok(!String(rInit.body.gateway.error).includes('SECRET_BRIDGE_STACK'));

      const del = await h.invoke('DELETE', '/api/coa/student/account', {
        headers: { authorization: 'Bearer tok_stu1' },
        body: { confirm: 'DELETE_MY_ACCOUNT' },
      });
      assert.equal(del.status, 500);
      assert.equal(del.body.authError, 'auth/internal-error');
      assert.ok(!String(del.body.authError).includes('Firebase secret'));
    });

    await test('F-15 & F-16', 'malformed/traversal UID returns 400, admin attribution uses id/email, bulk-delete ignores skipAuthDelete, expiry logs audit', async () => {
      const deletedUsers = [];
      let currentAdmin = { id: 'adm_alpha', email: 'alpha@example.com' };
      const h = makeHarness({
        requireAdmin: async () => currentAdmin,
        deleteUserFn: async (uid) => deletedUsers.push(uid),
      });
      await h.invoke('POST', '/api/coa/student/sync', { headers: { authorization: 'Bearer tok_stu1' }, body: { fullName: 'A' } });
      await h.invoke('POST', '/api/coa/student/sync', { headers: { authorization: 'Bearer tok_stu2' }, body: { fullName: 'B' } });

      for (const badPath of [
        ['GET', '/api/admin/coa/students/%E0%A4%A'],
        ['PATCH', '/api/admin/coa/students/%E0%A4%A/expiry'],
        ['DELETE', '/api/admin/coa/students/%E0%A4%A'],
        ['DELETE', '/api/admin/coa/students/foo/expiry'],
        ['GET', '/api/admin/coa/students/..%2Fx'],
      ]) {
        const r = await h.invoke(badPath[0], badPath[1], { body: {} });
        assert.equal(r.status, 400, `Expected 400 for ${badPath[0]} ${badPath[1]}`);
        assert.equal(r.body.code, 'INVALID_UID');
      }
      const badBulk = await h.invoke('POST', '/api/admin/coa/students/bulk-delete', { body: { uids: ['../x'] } });
      assert.equal(badBulk.status, 400);

      // Expiry update writes PII-free audit entry
      const expRes = await h.invoke('PATCH', '/api/admin/coa/students/stu_1/expiry', { body: { expiryDate: '2027-01-01' } });
      assert.equal(expRes.status, 200);
      const logs1 = Array.from(h.db._cols.get('coa_deletion_logs').values());
      assert.equal(logs1[0].action, 'expiry_updated');
      assert.ok(!JSON.stringify(logs1[0]).includes('stu_1') && !JSON.stringify(logs1[0]).includes('alpha@example.com'));
      const alphaHash = logs1[0].deletedByHash;

      // bulk-delete ignores skipAuthDelete: true and uses distinct admin email/id hash
      currentAdmin = { id: 'adm_beta', email: 'beta@example.com' };
      const bd = await h.invoke('POST', '/api/admin/coa/students/bulk-delete', {
        body: { uids: ['stu_1', 'stu_2'], skipAuthDelete: true },
      });
      assert.equal(bd.status, 200);
      assert.deepEqual(deletedUsers.sort(), ['stu_1', 'stu_2']);
      const logs2 = Array.from(h.db._cols.get('coa_deletion_logs').values()).filter((l) => l.source === 'admin_bulk');
      assert.equal(logs2.length, 2);
      assert.notEqual(logs2[0].deletedByHash, alphaHash);
      assert.notEqual(logs2[0].deletedByHash, coaMod.hashUidForAudit('admin', { jwtSecret: h.jwtSecret }));
    });

    await test('F-01, F-02, F-12 & F-17 (HTTP server)', 'CORS allowlist, COA rate limiting + XFF spoofing defense, 500 redaction, and strict redirect parser', async () => {
      const { createServer } = require(BACKEND_SERVER_PATH);
      const srv = createServer({
        dbDriver: 'json',
        dbPath: path.join(tmpDir, 'srv-store.json'),
        allowedOrigins: 'https://admin.example.test',
        appPublicUrl: 'https://api.example.test',
        verifyFirebaseTokenFn: async () => ({ uid: 'u_500', email: 'u500@example.com' }),
      });
      // Force a real 500 on COA student/me to verify raw internal error messages are redacted
      srv.firebaseAdmin.getFirestore = () => ({
        collection: () => ({
          doc: () => ({
            get: async () => { throw new Error('Firestore gs://secret-bucket/creds.json'); },
          }),
        }),
      });
      const { baseUrl } = await srv.start(0);
      try {
        // F-02 CORS tests
        for (const badOrigin of ['https://evil.vercel.app', 'https://localhost.evil.com', 'capacitor://evil.com']) {
          const rCoa = await fetch(`${baseUrl}/api/coa/student/me`, { method: 'OPTIONS', headers: { Origin: badOrigin } });
          assert.equal(rCoa.headers.get('access-control-allow-origin'), null, `COA must block ${badOrigin}`);
          const rAdm = await fetch(`${baseUrl}/api/admin/coa/overview`, { method: 'OPTIONS', headers: { Origin: badOrigin } });
          assert.equal(rAdm.headers.get('access-control-allow-origin'), null, `Admin must block ${badOrigin}`);
        }
        for (const goodCoa of ['https://typing-app-docs.vercel.app', 'https://localhost', 'capacitor://localhost']) {
          const r = await fetch(`${baseUrl}/api/coa/student/me`, { method: 'OPTIONS', headers: { Origin: goodCoa } });
          assert.equal(r.headers.get('access-control-allow-origin'), goodCoa);
          assert.equal(r.headers.get('access-control-allow-credentials'), null);
        }
        const rDocsOnAdmin = await fetch(`${baseUrl}/api/admin/coa/overview`, { method: 'OPTIONS', headers: { Origin: 'https://typing-app-docs.vercel.app' } });
        assert.equal(rDocsOnAdmin.headers.get('access-control-allow-origin'), null);
        const rGoodAdmin = await fetch(`${baseUrl}/api/admin/coa/overview`, { method: 'OPTIONS', headers: { Origin: 'https://admin.example.test' } });
        assert.equal(rGoodAdmin.headers.get('access-control-allow-origin'), 'https://admin.example.test');
        assert.equal(rGoodAdmin.headers.get('access-control-allow-credentials'), 'true');
        // Typing App CORS unchanged
        const rTyping = await fetch(`${baseUrl}/api/courses`, { headers: { Origin: 'https://other.vercel.app' } });
        assert.equal(rTyping.status, 200);
        assert.equal(rTyping.headers.get('access-control-allow-origin'), 'https://other.vercel.app');
        assert.equal(rTyping.headers.get('access-control-allow-credentials'), 'true');

        // F-17 Redirect parser strictness & drop untrusted statusParam/moduleKey
        const rClean = await fetch(`${baseUrl}/api/coa/payments/return?txnId=COA_1700000000000_ABCDEF01&moduleKey=quiz&status=PAID`, { redirect: 'manual' });
        assert.equal(rClean.status, 302);
        const loc = rClean.headers.get('location');
        assert.ok(loc.includes('txnId=COA_1700000000000_ABCDEF01'));
        assert.ok(loc.includes('moduleKey=quiz'));
        assert.ok(!loc.includes('status=PAID'));

        const rBadMod = await fetch(`${baseUrl}/api/coa/payments/return?txnId=COA_1700000000000_ABCDEF01&moduleKey=evil&status=PAID`, { redirect: 'manual' });
        assert.equal(rBadMod.status, 302);
        assert.ok(!rBadMod.headers.get('location').includes('moduleKey='));

        const rBadTxn = await fetch(`${baseUrl}/api/coa/payments/return?txnId=${encodeURIComponent('COA_bad<script>')}`, { redirect: 'manual' });
        assert.equal(rBadTxn.status, 302);
        assert.equal(rBadTxn.headers.get('location'), 'https://typing-app-docs.vercel.app/coa-payment-return.html');

        // F-12 Server 500 error redaction on COA routes
        const r500 = await fetch(`${baseUrl}/api/coa/student/me`, {
          method: 'GET',
          headers: { Authorization: 'Bearer tok' },
        });
        assert.equal(r500.status, 500);
        const body500 = await r500.json();
        assert.equal(body500.error, 'Internal server error.');
        assert.ok(!JSON.stringify(body500).includes('secret-bucket'));

        // F-17 oversized body triggers req.destroy() cleanly
        const bigBody = 'x=' + 'A'.repeat(70 * 1024);
        await fetch(`${baseUrl}/api/coa/payments/return`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: bigBody,
          redirect: 'manual',
        }).catch(() => {});

        // F-01 Rate limiting resists rotating leading spoofed X-Forwarded-For values
        let hit429 = false;
        let retryAfter = null;
        for (let i = 0; i < 16; i += 1) {
          const rEx = await fetch(`${baseUrl}/api/coa/auth/exchange-handoff`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Forwarded-For': `203.0.113.${i}, 198.51.100.7`,
            },
            body: JSON.stringify({ code: 'invalid' }),
          });
          if (rEx.status === 429) {
            hit429 = true;
            retryAfter = rEx.headers.get('retry-after');
            break;
          }
        }
        assert.equal(hit429, true);
        assert.ok(Number(retryAfter) >= 1);
      } finally {
        await srv.stop();
      }
    });

    await test('F-18', 'strict deep-link parsing, banner guard, dead /api/auth/verify removed, CI grep & Reader Mode legal footers', () => {
      const appSrc = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf8');
      assert.ok(appSrc.includes("parsed.protocol !== 'coaprep:' || parsed.hostname !== 'payment-return'"));
      assert.ok(appSrc.includes('if (isVerifiedPaid && Boolean(res.unlockedModules))'));
      const evilParsed = new URL('coaprep://payment-return.evil/?txnId=COA_1');
      assert.notEqual(evilParsed.hostname, 'payment-return');

      const fbSrc = fs.readFileSync(path.join(ROOT, 'src/lib/firebaseService.ts'), 'utf8');
      assert.ok(!fbSrc.includes('/api/auth/verify'));

      const yml = fs.readFileSync(path.join(ROOT, '.github/workflows/build-release-aab.yml'), 'utf8');
      for (const token of ['₹50', '₹100', '₹299', 'Chicken Roll', 'Teas & Snacks', 'coa-payment-return', 'exchange-handoff']) {
        assert.ok(yml.includes(token), `Missing CI grep token: ${token}`);
      }

      for (const legal of ['coa-privacy-policy.html', 'coa-terms.html', 'coa-account-deletion.html']) {
        const html = fs.readFileSync(path.join(BACKEND_DOCS_DIR, legal), 'utf8');
        assert.ok(!html.includes('coa-buy-course.html'), `Unexpected checkout footer link in ${legal}`);
      }
    });

    await test('QA-Fixes', 'no truncated key-concept titles, PDF SOON pill, Courses dup-error guard, Verify Pending Payment copy, Practical top align', async () => {
      const visuals = await loadTsWithMocks('src/lib/theoryVisuals.ts');
      const notesMod = await loadTsWithMocks('src/data/theoryNotes.ts');
      assert.equal(notesMod.THEORY_NOTES.length, 31);
      const u1Cards = visuals.buildVisualTheoryData(notesMod.THEORY_NOTES_BY_ID['U1-ST1']).concepts;
      assert.notEqual(u1Cards[0].term, 'Computer follows the');
      assert.equal(u1Cards[0].term, 'Key Point');
      for (const note of notesMod.THEORY_NOTES) {
        const cards = visuals.buildVisualTheoryData(note).concepts;
        for (const c of cards) {
          assert.ok(c.term && c.term.length >= 2, `Empty concept term in ${note.id}`);
          assert.ok(
            !/(?:^|\s)(?:the|a|an|is|are|in|at|for|to|of|with|by|=|\/|\()$/i.test(c.term),
            `Truncated concept term "${c.term}" in ${note.id}`,
          );
          assert.ok(!/\($|\,$/.test(c.term), `Dangling punctuation in "${c.term}" (${note.id})`);
        }
      }

      const tnSrc = fs.readFileSync(path.join(ROOT, 'src/components/TheoryNotesTab.tsx'), 'utf8');
      assert.ok(tnSrc.includes('Theory PDF') && tnSrc.includes('304p') && !tnSrc.includes('SOON'));

      const appSrc = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf8');
      assert.ok(appSrc.includes("!(activeTab === 'courses' && !activePdf && paymentError)"));
      assert.ok(appSrc.includes('<div className="p-4 pt-5">'));
      assert.ok(!appSrc.includes('Recheck Status') && appSrc.includes('Verify Pending Payment'));

      const ppTs = fs.readFileSync(path.join(ROOT, 'src/lib/phonepeService.ts'), 'utf8');
      assert.ok(!ppTs.includes('Recheck Status') && ppTs.includes('Verify Pending Payment'));

      const coaJs = fs.readFileSync(BACKEND_COA_PATH, 'utf8');
      assert.ok(!coaJs.includes('Recheck Status') && coaJs.includes('Verify Pending Payment'));
    });

    await test('QA-429-And-FailureCopy', 'single-layer 429 retry, User-Agent, HTTP-date Retry-After, status 429 cache, no-orphan 429 doc, FAILED vs CANCELLED copy', async () => {
      const ppMod = require(BACKEND_PHONEPE_PATH);

      // 1) Backend initiate sends User-Agent, honors HTTP-date Retry-After, caps retries at 1 (2 total calls)
      let initCalls = 0;
      let seenUA = '';
      const r429 = await ppMod.initiatePhonePePayment({
        config: { phonepeBridgeUrl: 'https://bridge.invalid', phonepeBridgeSecret: 's', phonepeTimeoutMs: 2000 },
        merchantOrderId: 'COA_1700000000000_RETRY429',
        amountPaise: 4900,
        fetchImpl: async (_url, opts) => {
          initCalls += 1;
          seenUA = opts.headers['User-Agent'] || '';
          const retryVal = initCalls === 1 ? '0' : new Date(Date.now() + 3500).toUTCString();
          return {
            ok: false,
            status: 429,
            headers: { get: (k) => (String(k).toLowerCase() === 'retry-after' ? retryVal : null) },
            json: async () => ({ error: 'rate_limit' }),
          };
        },
      });
      assert.equal(initCalls, 2); // maxRetries = 1 => 2 total bridge calls
      assert.equal(seenUA, 'TypingThalaiva-COA-Backend/1.0');
      assert.equal(r429.ok, false);
      assert.equal(r429.httpStatus, 429);
      assert.ok(r429.retryAfterSec >= 1);

      // 2) Backend status caches 429 briefly so repeated polls don't hammer the bridge
      let statusCalls = 0;
      const stOrderId = `COA_1700000000000_ST429_${Date.now()}`;
      const stFetch = async () => {
        statusCalls += 1;
        return {
          ok: false,
          status: 429,
          headers: { get: (k) => (String(k).toLowerCase() === 'retry-after' ? '0' : null) },
          json: async () => ({ error: 'rate_limit' }),
        };
      };
      const st1 = await ppMod.checkPhonePeOrderStatus({
        config: { phonepeBridgeUrl: 'https://bridge.invalid', phonepeBridgeSecret: 's', phonepeTimeoutMs: 2000 },
        merchantOrderId: stOrderId,
        fetchImpl: stFetch,
      });
      assert.equal(st1.blocked, true);
      assert.equal(st1.httpStatus, 429);
      const callsAfterFirst = statusCalls;
      const st2 = await ppMod.checkPhonePeOrderStatus({
        config: { phonepeBridgeUrl: 'https://bridge.invalid', phonepeBridgeSecret: 's', phonepeTimeoutMs: 2000 },
        merchantOrderId: stOrderId,
        fetchImpl: stFetch,
      });
      assert.equal(st2.blocked, true);
      assert.equal(statusCalls, callsAfterFirst); // served from 429 cooldown cache

      // 3) coaService returns HTTP 429 ok:false and marks doc FAILED (no orphan PENDING doc)
      const h429 = makeHarness({
        initiatePaymentFn: async () => ({
          configured: true,
          ok: false,
          httpStatus: 429,
          retryAfterSec: 2,
          code: 'BRIDGE_HTTP_429',
          redirectUrl: null,
          error: 'Payment gateway is momentarily busy. Please tap Retry in a few seconds.',
        }),
      });
      const init429 = await h429.invoke('POST', '/api/coa/payments/initiate', {
        headers: { authorization: 'Bearer tok_stu1' },
        body: { moduleKey: 'quiz' },
      });
      assert.equal(init429.status, 429);
      assert.equal(init429.body.ok, false);
      assert.equal(init429.body.code, 'GATEWAY_RATE_LIMITED');
      assert.equal(init429.body.retryAfterSec, 2);
      assert.equal(init429.body.payment.status, 'FAILED');
      const stored429 = h429.db._cols.get('coa_payments').get(init429.body.payment.txnId);
      assert.equal(stored429.status, 'FAILED');

      // 4) Gateway failure (non-429) returns HTTP 502 ok:false
      const h502 = makeHarness({
        initiatePaymentFn: async () => { throw new Error('SECRET_DOWN'); },
      });
      const init502 = await h502.invoke('POST', '/api/coa/payments/initiate', {
        headers: { authorization: 'Bearer tok_stu1' },
        body: { moduleKey: 'quiz' },
      });
      assert.equal(init502.status, 502);
      assert.equal(init502.body.ok, false);
      assert.ok(!String(init502.body.error).includes('SECRET_DOWN'));

      // 5) Frontend initiateCoaPhonePeCheckout does NOT auto-retry 429 (1 call), still retries 502 (2 calls)
      const prevFetch = globalThis.fetch;
      try {
        const outfile = path.join(tmpDir, 'phonepe_429_test.mjs');
        await esbuild.build({
          entryPoints: [path.join(ROOT, 'src/lib/phonepeService.ts')],
          outfile,
          bundle: true,
          platform: 'node',
          format: 'esm',
          plugins: [{
            name: 'mock-fb-429',
            setup(build) {
              build.onResolve({ filter: /firebaseService$/ }, (args) => ({ path: args.path, namespace: 'mfb429' }));
              build.onLoad({ filter: /.*/, namespace: 'mfb429' }, () => ({
                contents: `
                  export const COA_API_BASE = 'https://example.invalid';
                  export const getCurrentFirebaseIdToken = async () => 'fake_tok';
                  export const fetchWithAuthRefresh = async (url, init) => globalThis.fetch(url, init);
                `,
                loader: 'js',
              }));
              build.onResolve({ filter: /^@capacitor\// }, (args) => ({ path: args.path, namespace: 'mc429' }));
              build.onLoad({ filter: /.*/, namespace: 'mc429' }, () => ({ contents: `export const Capacitor = { isNativePlatform: () => false };`, loader: 'js' }));
            },
          }],
          define: { 'import.meta.env': '{}' },
        });
        const ppClient = await import(pathToFileURL(outfile).href);

        let fe429Calls = 0;
        globalThis.fetch = async () => {
          fe429Calls += 1;
          return { ok: false, status: 429, json: async () => ({ ok: false, error: 'Bridge HTTP 429' }) };
        };
        const fe429Res = await ppClient.initiateCoaPhonePeCheckout({
          moduleKey: 'quiz',
          email: 'a@b.com',
          name: 'A',
          mobile: '9999999999',
        });
        assert.equal(fe429Calls, 1);
        assert.equal(fe429Res.ok, false);
        assert.match(fe429Res.error, /momentarily busy/i);

        let fe502Calls = 0;
        globalThis.fetch = async () => {
          fe502Calls += 1;
          if (fe502Calls === 1) {
            return { ok: false, status: 502, json: async () => ({ ok: false, error: 'Bad gateway' }) };
          }
          return { ok: true, status: 200, json: async () => ({ ok: true, payment: { txnId: 'COA_1_AB' }, gateway: { redirectUrl: 'https://pay.invalid/ok' } }) };
        };
        const fe502Res = await ppClient.initiateCoaPhonePeCheckout({
          moduleKey: 'quiz',
          email: 'a@b.com',
          name: 'A',
          mobile: '9999999999',
        });
        assert.equal(fe502Calls, 2);
        assert.equal(fe502Res.ok, true);
      } finally {
        globalThis.fetch = prevFetch;
      }

      // 6) FAILED vs CANCELLED vs AMOUNT_MISMATCH copy in coaService.js & coa-payment-return.html
      let mockCode = 'USER_CANCELLED';
      const hFail = makeHarness({
        checkOrderStatusFn: async () => ({ configured: true, blocked: false, status: 'FAILED', code: mockCode }),
      });
      const buyC = await hFail.invoke('POST', '/api/coa/payments/initiate', { headers: { authorization: 'Bearer tok_stu1' }, body: { moduleKey: 'quiz', forceNew: true } });
      const resC = await hFail.invoke('GET', `/api/coa/payments/status/${buyC.body.payment.txnId}`, { headers: { authorization: 'Bearer tok_stu1' } });
      assert.equal(resC.body.code, 'USER_CANCELLED');
      assert.match(resC.body.message, /cancelled/i);

      mockCode = 'PAYMENT_DECLINED';
      const buyF = await hFail.invoke('POST', '/api/coa/payments/initiate', { headers: { authorization: 'Bearer tok_stu1' }, body: { moduleKey: 'quiz', forceNew: true } });
      const resF = await hFail.invoke('GET', `/api/coa/payments/status/${buyF.body.payment.txnId}`, { headers: { authorization: 'Bearer tok_stu1' } });
      assert.equal(resF.body.code, 'PAYMENT_DECLINED');
      assert.match(resF.body.message, /Payment failed/i);
      assert.ok(!/cancelled/i.test(resF.body.message));

      const retHtml = fs.readFileSync(path.join(BACKEND_DOCS_DIR, 'coa-payment-return.html'), 'utf8');
      assert.ok(retHtml.includes('Payment Was Cancelled'));
      assert.ok(retHtml.includes('Payment Failed'));
      assert.ok(retHtml.includes('Amount Mismatch — Not Unlocked'));
    });

    await test('PlayReadiness-Fixes', 'PaywallCard empty-highlights, ProfileTab purchases, App appUrlOpen & retry catch, firebaseService timeouts/8y, MainActivity nav contrast, CI zlib/payment-return, My Library & Account Access', () => {
      const pwSrc = fs.readFileSync(path.join(ROOT, 'src/components/PaywallCard.tsx'), 'utf8');
      assert.ok(pwSrc.includes('spec.highlights.length > 0 &&'), 'PaywallCard must guard empty highlights list in Reader Mode');

      const profSrc = fs.readFileSync(path.join(ROOT, 'src/components/ProfileTab.tsx'), 'utf8');
      assert.ok(profSrc.includes('PLAY_STORE_READER_MODE') && profSrc.includes('progress & account access'), 'ProfileTab must hide purchases copy in Reader Mode');

      const appSrc = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf8');
      assert.ok(/if\s*\(!PLAY_STORE_READER_MODE\)\s*\{\s*urlSubPromise\s*=\s*CapApp\.addListener\('appUrlOpen'/.test(appSrc), 'App.tsx must guard appUrlOpen listener behind !PLAY_STORE_READER_MODE');
      assert.ok(/handleRetryMistakes[\s\S]*?loadQuestionsByIds[\s\S]*?catch\s*\(err\)/.test(appSrc), 'handleRetryMistakes must catch load errors');

      const fbSrc = fs.readFileSync(path.join(ROOT, 'src/lib/firebaseService.ts'), 'utf8');
      const abortMatches = fbSrc.match(/new AbortController\(\)/g) || [];
      assert.ok(abortMatches.length >= 3, 'firebaseService must use AbortController timeouts in sync, pull, and delete');
      assert.ok(fbSrc.includes('12_000'), 'sync & pull must use 12s AbortController timeout');
      assert.ok(fbSrc.includes('Number(data.retentionYears) || 8'), 'deleteCoaAccountSelf retentionYears fallback must align to 8 years');

      const maSrc = fs.readFileSync(path.join(ROOT, 'android/app/src/main/java/com/typingthalaiva/coaprep/MainActivity.java'), 'utf8');
      assert.ok(maSrc.includes('setAppearanceLightNavigationBars(false)'), 'MainActivity must use white nav bar icons over navy inset');

      const mcSrc = fs.readFileSync(path.join(ROOT, 'src/components/MyCoursesTab.tsx'), 'utf8');
      assert.ok(mcSrc.includes("PLAY_STORE_READER_MODE ? 'My Library' : 'My Courses'"), 'MyCoursesTab must show My Library in Reader Mode');

      const qtSrc = fs.readFileSync(path.join(ROOT, 'src/components/QuizzesTab.tsx'), 'utf8');
      assert.ok(/PLAY_STORE_READER_MODE\s*\?\s*'Account Access'/.test(qtSrc), 'QuizzesTab must show Account Access in Reader Mode');

      const ymlSrc = fs.readFileSync(path.join(ROOT, '.github/workflows/build-release-aab.yml'), 'utf8');
      assert.ok((ymlSrc.match(/\|payment-return\|/g) || []).length >= 2, 'CI grep must catch bare payment-return in both dist and AAB scans');
      assert.ok(ymlSrc.includes('zlib.decompress'), 'CI PDF scan must decompress FlateDecode streams via zlib');
    });

    await test('TheoryBookVisuals', '31/31 subtopics mapped to valid WebP files (<= 8 MB total) and spoiler-free Quiz/Revision gating', async () => {
      const tbv = await loadTsWithMocks('src/lib/theoryBookVisuals.ts');
      const notesMod = await loadTsWithMocks('src/data/theoryNotes.ts');
      const noteIds = notesMod.THEORY_NOTES.map((n) => n.id);
      assert.equal(noteIds.length, 31);
      let totalBytes = 0;
      const seenFiles = new Set();
      for (const id of noteIds) {
        const list = tbv.getTheoryBookVisuals(id);
        assert.ok(list.length >= 2, `Subtopic ${id} must have at least 2 mapped visuals (got ${list.length})`);
        for (const v of list) {
          assert.ok(v.src.startsWith('./visuals/') && v.src.endsWith('.webp'), `Invalid visual src: ${v.src}`);
          assert.ok(v.bookPage >= 1 && v.bookPage <= 304, `Invalid bookPage ${v.bookPage} for ${v.id}`);
          const diskPath = path.join(ROOT, 'public', v.src.replace(/^\.\//, ''));
          assert.ok(fs.existsSync(diskPath), `Missing visual file: ${diskPath}`);
          if (!seenFiles.has(diskPath)) {
            seenFiles.add(diskPath);
            const sz = fs.statSync(diskPath).size;
            assert.ok(sz > 5_000, `Visual file suspiciously small: ${v.src} (${sz} B)`);
            totalBytes += sz;
          }
        }
      }
      assert.equal(seenFiles.size, 62, `Expected 62 mapped WebP visuals (2 per subtopic × 31), got ${seenFiles.size}`);
      const diskWebps = fs.readdirSync(path.join(ROOT, 'public/visuals')).filter((f) => f.endsWith('.webp'));
      assert.equal(diskWebps.length, seenFiles.size, `Orphan WebP files in public/visuals/: disk=${diskWebps.length} mapped=${seenFiles.size}`);
      assert.ok(totalBytes <= 8 * 1024 * 1024, `public/visuals/ exceeds 8 MB budget (${totalBytes} B)`);
      assert.equal(tbv.resolveSubtopicIdFromQuestion('U1_S1_intro_history_types', 'PYQ-FEB26-B1'), 'U1-ST1');
      assert.equal(tbv.resolveSubtopicIdFromQuestion('U7_S4_cloud_gadgets', 'MOCK-1'), 'U7-ST4');
      assert.equal(tbv.resolveSubtopicIdFromQuestion(undefined, 'U4-ST2'), 'U4-ST2');

      // Spoiler-free gating check: active quiz view must NEVER call getTheoryBookVisuals
      const qeSrc = fs.readFileSync(path.join(ROOT, 'src/components/QuizEngine.tsx'), 'utf8');
      const activeIdx = qeSrc.indexOf('// 3. Active Quiz View');
      assert.ok(activeIdx > 0);
      assert.ok(qeSrc.slice(0, activeIdx).includes('getTheoryBookVisuals'));
      assert.ok(!qeSrc.slice(activeIdx).includes('getTheoryBookVisuals'), 'Active quiz view must remain 100% spoiler-free');

      // Smart Revision Bank gating check: visual renders only inside isExpanded && q
      const ptSrc = fs.readFileSync(path.join(ROOT, 'src/components/PerformanceTab.tsx'), 'utf8');
      assert.ok(/\{isExpanded && q && \([\s\S]*?getTheoryBookVisuals/.test(ptSrc), 'Revision Bank visual must render only after Reveal Answer');
      assert.ok(ptSrc.includes('registerBackHandler') && ptSrc.includes('setLightboxVisual(null)'), 'PerformanceTab must dismiss lightbox via Android Back');

      // Deep audit regression guards: strict 112-page Practical copy, PdfReader timer cleanup, legacy 90vh modal fallback
      const ppSrc = fs.readFileSync(path.join(ROOT, 'src/lib/phonepeService.ts'), 'utf8');
      assert.ok(!/113-Page|113 pages/i.test(ppSrc), 'phonepeService.ts must match cleaned 112-page Practical PDF');
      const buyHtml = fs.readFileSync(path.join(BACKEND_DOCS_DIR, 'coa-buy-course.html'), 'utf8');
      assert.ok(!/113-Page|113 pages/i.test(buyHtml), 'coa-buy-course.html must match cleaned 112-page Practical PDF');
      const pdfSrc = fs.readFileSync(path.join(ROOT, 'src/components/PdfReaderTab.tsx'), 'utf8');
      assert.ok(pdfSrc.includes('clearTimeout(scrollTimer)'), 'PdfReaderTab must clear scroll timeout on unmount');
      const cssSrc = fs.readFileSync(path.join(ROOT, 'src/index.css'), 'utf8');
      assert.ok(/\.modal-max-h\s*\{\s*max-height:\s*90vh;\s*max-height:\s*90dvh;/.test(cssSrc), 'index.css must provide 90vh fallback before 90dvh');

      // Strict PDF entitlement matrix check
      const ppMod = await loadTsWithMocks('src/lib/phonepeService.ts');
      const mk = (overrides = {}) => ({ practical: false, theory: false, quiz: false, theory_quiz_combo: false, complete_pass: false, ...overrides });
      assert.equal(ppMod.isPdfUnlocked('theory', mk()), false);
      assert.equal(ppMod.isPdfUnlocked('theory', mk({ quiz: true })), false);
      assert.equal(ppMod.isPdfUnlocked('theory', mk({ practical: true })), false);
      assert.equal(ppMod.isPdfUnlocked('theory', mk({ theory_quiz_combo: true })), true);
      assert.equal(ppMod.isPdfUnlocked('theory', mk({ complete_pass: true })), true);
      assert.equal(ppMod.isPdfUnlocked('practical', mk()), false);
      assert.equal(ppMod.isPdfUnlocked('practical', mk({ quiz: true })), false);
      assert.equal(ppMod.isPdfUnlocked('practical', mk({ theory_quiz_combo: true })), false);
      assert.equal(ppMod.isPdfUnlocked('practical', mk({ practical: true })), true);
      assert.equal(ppMod.isPdfUnlocked('practical', mk({ complete_pass: true })), true);
    });

    console.log('\n=== 7. MASTER UPGRADE SUITE (Dynamic Pricing, Search, Flashcards, Glossary, CBT) ===');

    await test('DynamicPricing-Security', 'auth guards (401/403), validation (400), ₹149->₹199 mid-checkout snapshot safety, reset, and historical immutability', async () => {
      const authErr = Object.assign(new Error('Unauthorized'), { statusCode: 401 });
      const hNoAuth = makeHarness({
        requireAdmin: async () => { throw authErr; },
      });
      const rUnauthPut = await hNoAuth.invoke('PUT', '/api/admin/coa/pricing', {
        body: { products: { complete_pass: { amount: 199, mrp: 299 }, theory_quiz_combo: { amount: 99, mrp: 199 }, practical: { amount: 99, mrp: 199 }, quiz: { amount: 49, mrp: 99 } } },
      });
      assert.ok(rUnauthPut.status === 401 || rUnauthPut.status === 403, `Expected 401/403, got ${rUnauthPut.status}`);
      const rUnauthReset = await hNoAuth.invoke('POST', '/api/admin/coa/pricing/reset', { body: {} });
      assert.ok(rUnauthReset.status === 401 || rUnauthReset.status === 403, `Expected 401/403, got ${rUnauthReset.status}`);

      // Also verify 403 propagates cleanly
      const hForbid = makeHarness({
        requireAdmin: async () => { throw Object.assign(new Error('Forbidden'), { statusCode: 403 }); },
      });
      const rForbidPut = await hForbid.invoke('PUT', '/api/admin/coa/pricing', { body: {} });
      assert.equal(rForbidPut.status, 403);

      let statusAmtPaise = 14900;
      const seenInitiatePaise = [];
      const h = makeHarness({
        initiatePaymentFn: async ({ amountPaise }) => {
          seenInitiatePaise.push(amountPaise);
          return { configured: true, ok: true, redirectUrl: `https://pay.invalid/checkout?amt=${amountPaise}` };
        },
        checkOrderStatusFn: async () => ({
          configured: true,
          blocked: false,
          status: 'PAID',
          amountPaise: statusAmtPaise,
          gatewayTxnId: 'PP_DYN',
        }),
      });

      // Reset cache before asserting defaults
      coaMod.bustCoaPricingCache?.(h.db);

      // Invalid payloads -> 400
      const baseProducts = {
        complete_pass: { amount: 149, mrp: 299 },
        theory_quiz_combo: { amount: 99, mrp: 199 },
        practical: { amount: 99, mrp: 199 },
        quiz: { amount: 49, mrp: 99 },
      };
      const badPayloads = [
        { ...baseProducts, quiz: { amount: 0, mrp: 99 } },
        { ...baseProducts, practical: { amount: -5, mrp: 199 } },
        { ...baseProducts, complete_pass: { amount: 250, mrp: 199 } }, // mrp < amount
        { ...baseProducts, quiz: { amount: 180, mrp: 199 } }, // quiz > complete_pass
      ];
      for (const bad of badPayloads) {
        const rBad = await h.invoke('PUT', '/api/admin/coa/pricing', { body: { products: bad } });
        assert.equal(rBad.status, 400, `Expected 400 for payload ${JSON.stringify(bad)}`);
      }

      // Seed an existing historical PAID student + payment before any price change
      await h.invoke('POST', '/api/coa/student/sync', { headers: { authorization: 'Bearer tok_stu1' }, body: { fullName: 'Hist' } });
      const histPay = await h.invoke('POST', '/api/coa/payments/initiate', { headers: { authorization: 'Bearer tok_stu1' }, body: { moduleKey: 'complete_pass' } });
      const histTxn = histPay.body.payment.txnId;
      await h.invoke('GET', `/api/coa/payments/status/${histTxn}`, { headers: { authorization: 'Bearer tok_stu1' } });
      const histSnapBefore = structuredClone(h.db._cols.get('coa_payments').get(histTxn));
      const histEntBefore = structuredClone(h.db._cols.get('coa_students').get('stu_1').unlockedModules);

      // Start an in-flight ₹149 order for stu_2 BEFORE price bump
      const inflight = await h.invoke('POST', '/api/coa/payments/initiate', {
        headers: { authorization: 'Bearer tok_stu2' },
        body: { moduleKey: 'complete_pass' },
      });
      const inflightTxn = inflight.body.payment.txnId;
      assert.equal(h.db._cols.get('coa_payments').get(inflightTxn).expectedAmountPaise, 14900);

      // Admin updates complete_pass to ₹199 (MRP ₹399)
      const rUpd = await h.invoke('PUT', '/api/admin/coa/pricing', {
        body: {
          products: {
            complete_pass: { amount: 199, mrp: 399 },
            theory_quiz_combo: { amount: 99, mrp: 199 },
            practical: { amount: 99, mrp: 199 },
            quiz: { amount: 49, mrp: 99 },
          },
        },
      });
      assert.equal(rUpd.status, 200);

      // Public GET /api/coa/pricing reflects ₹199 and Quiz -> Complete Pass = ₹150 (no PII/history leak)
      const rPub = await h.invoke('GET', '/api/coa/pricing');
      assert.equal(rPub.status, 200);
      assert.equal(rPub.body.products.complete_pass.amount, 199);
      assert.equal(rPub.body.upgrades.quiz_to_complete, 150);
      assert.equal('history' in rPub.body, false);
      assert.equal('updatedBy' in rPub.body, false);

      // New order enforces 19900 paise (rejects tampered client amount: 149)
      const rNew = await h.invoke('POST', '/api/coa/payments/initiate', {
        headers: { authorization: 'Bearer tok_stu2' },
        body: { moduleKey: 'complete_pass', amount: 149, forceNew: true },
      });
      assert.equal(rNew.status, 409); // tampered amount rejected
      const rNewOk = await h.invoke('POST', '/api/coa/payments/initiate', {
        headers: { authorization: 'Bearer tok_stu2' },
        body: { moduleKey: 'complete_pass', forceNew: true },
      });
      assert.equal(rNewOk.status, 200);
      assert.equal(rNewOk.body.payment.amount, 199);
      assert.equal(seenInitiatePaise[seenInitiatePaise.length - 1], 19900);

      // In-flight ₹149 order STILL verifies cleanly at 14900 paise (NO AMOUNT_MISMATCH!)
      statusAmtPaise = 14900;
      const rInflightVerify = await h.invoke('GET', `/api/coa/payments/status/${inflightTxn}`, {
        headers: { authorization: 'Bearer tok_stu2' },
      });
      assert.equal(rInflightVerify.body.status, 'PAID');
      assert.notEqual(rInflightVerify.body.code, 'AMOUNT_MISMATCH');
      assert.equal(rInflightVerify.body.unlocked, true);

      // Reset restores exact defaults: 149 / 99 / 99 / 49
      const rReset = await h.invoke('POST', '/api/admin/coa/pricing/reset', { body: {} });
      assert.equal(rReset.status, 200);
      const rPubAfter = await h.invoke('GET', '/api/coa/pricing');
      assert.equal(rPubAfter.body.products.complete_pass.amount, 149);
      assert.equal(rPubAfter.body.products.theory_quiz_combo.amount, 99);
      assert.equal(rPubAfter.body.products.practical.amount, 99);
      assert.equal(rPubAfter.body.products.quiz.amount, 49);
      assert.equal(rPubAfter.body.upgrades.quiz_to_complete, 100);

      // Historical payment & student entitlements untouched
      assert.deepEqual(h.db._cols.get('coa_payments').get(histTxn), histSnapBefore);
      assert.deepEqual(h.db._cols.get('coa_students').get('stu_1').unlockedModules, histEntBefore);
    });

    await test('DynamicPricing-ClientAndReader', 'live pricing cache/fallback/subscription works in Normal Mode and suppresses /api/coa/pricing in Reader Mode', async () => {
      localStorage.clear();
      const prevFetch = globalThis.fetch;
      try {
        const buildPpWithMode = async (readerMode, tag) => {
          const outfile = path.join(tmpDir, `pp_dyn_${tag}.mjs`);
          await esbuild.build({
            entryPoints: [path.join(ROOT, 'src/lib/phonepeService.ts')],
            outfile,
            bundle: true,
            platform: 'node',
            format: 'esm',
            plugins: [{
              name: `mock-fb-${tag}`,
              setup(build) {
                build.onResolve({ filter: /firebaseService$/ }, (args) => ({ path: args.path, namespace: `mfb-${tag}` }));
                build.onLoad({ filter: /.*/, namespace: `mfb-${tag}` }, () => ({
                  contents: `
                    export const COA_API_BASE = 'https://example.invalid';
                    export const getCurrentFirebaseIdToken = async () => null;
                    export const fetchWithAuthRefresh = async (u, i) => globalThis.fetch(u, i);
                  `,
                  loader: 'js',
                }));
                build.onResolve({ filter: /^@capacitor\// }, (args) => ({ path: args.path, namespace: `mc-${tag}` }));
                build.onLoad({ filter: /.*/, namespace: `mc-${tag}` }, () => ({
                  contents: `export const Capacitor = { isNativePlatform: () => false };`,
                  loader: 'js',
                }));
              },
            }],
            define: {
              'import.meta.env': JSON.stringify({
                VITE_PLAY_STORE_READER_MODE: readerMode ? 'true' : 'false',
              }),
            },
          });
          return import(pathToFileURL(outfile).href);
        };

        const normal = await buildPpWithMode(false, 'normal');
        assert.equal(normal.getCachedCoaPricing().products.complete_pass.amount, 149);

        // Offline failure falls back cleanly to cached/default snapshot
        globalThis.fetch = async () => { throw new Error('offline'); };
        const fbSnap = await normal.fetchLiveCoaPricing(true);
        assert.equal(fbSnap.products.complete_pass.amount, 149);

        // Live fetch updates subscribers, localStorage cache & effective price helper
        let notified = null;
        const unsub = normal.subscribeCoaPricing((s) => { notified = s; });
        globalThis.fetch = async () => ({
          ok: true,
          status: 200,
          json: async () => ({
            ok: true,
            products: {
              complete_pass: { key: 'complete_pass', amount: 199, mrp: 399, discountPct: 50, savingsBadge: 'SAVE 50%' },
              theory_quiz_combo: { key: 'theory_quiz_combo', amount: 99, mrp: 199, discountPct: 50, savingsBadge: 'SAVE 50%' },
              practical: { key: 'practical', amount: 99, mrp: 199, discountPct: 50, savingsBadge: 'SAVE 50%' },
              quiz: { key: 'quiz', amount: 49, mrp: 99, discountPct: 50, savingsBadge: 'SAVE 50%' },
            },
            separateTotal: 198,
            bundleSavings: 0,
            upgrades: { practical_to_complete: 100, combo_to_complete: 100, quiz_to_complete: 150, quiz_to_combo: 50 },
            updatedAt: '2026-12-28T00:00:00.000Z',
            isDefault: false,
            version: 2,
          }),
        });
        const live = await normal.fetchLiveCoaPricing(true);
        unsub();
        assert.equal(live.products.complete_pass.amount, 199);
        assert.equal(notified?.products?.complete_pass?.amount, 199);
        const eff = normal.getEffectiveCompletePassPrice({ quiz: true });
        assert.equal(eff.price, 150);
        assert.equal(eff.isUpgrade, true);
        assert.equal(eff.creditAmount, 49);
        assert.ok(localStorage.getItem('coa_live_pricing_v1'));

        // Reader Mode MUST suppress /api/coa/pricing network fetch completely
        let readerFetchCalls = 0;
        globalThis.fetch = async () => { readerFetchCalls += 1; throw new Error('must not fetch'); };
        const reader = await buildPpWithMode(true, 'reader');
        assert.equal(reader.PLAY_STORE_READER_MODE, true);
        const rSnap = await reader.fetchLiveCoaPricing(true);
        assert.equal(readerFetchCalls, 0);
        assert.equal(rSnap.products.complete_pass.amount, 0);
      } finally {
        globalThis.fetch = prevFetch;
      }
    });

    await test('SearchFlashcardsGlossary', '68 shortcuts (15 free / 53 paid), 68 glossary terms (Unit 1 free / Units 2-7 paid), and GlobalSearchModal covers all 5 sources', async () => {
      const sc = await loadTsWithMocks('src/lib/shortcutFlashcards.ts');
      const gl = await loadTsWithMocks('src/lib/bilingualGlossary.ts');

      assert.ok(sc.SHORTCUT_FLASHCARDS.length >= 60, `Expected >= 60 shortcuts, got ${sc.SHORTCUT_FLASHCARDS.length}`);
      const freeSc = sc.SHORTCUT_FLASHCARDS.filter((c) => c.isFree);
      const paidSc = sc.SHORTCUT_FLASHCARDS.filter((c) => !c.isFree);
      assert.equal(freeSc.length, 15, 'Exactly 15 shortcuts must be free');
      assert.ok(paidSc.length >= 45);
      const mk = (o = {}) => ({ practical: false, theory: false, quiz: false, theory_quiz_combo: false, complete_pass: false, ...o });
      assert.equal(sc.isShortcutUnlocked(freeSc[0], mk()), true);
      assert.equal(sc.isShortcutUnlocked(paidSc[0], mk()), false);
      assert.equal(sc.isShortcutUnlocked(paidSc[0], mk({ practical: true })), false);
      assert.equal(sc.isShortcutUnlocked(paidSc[0], mk({ quiz: true })), true);
      assert.equal(sc.isShortcutUnlocked(paidSc[0], mk({ theory_quiz_combo: true })), true);
      assert.equal(sc.isShortcutUnlocked(paidSc[0], mk({ complete_pass: true })), true);

      // Unique IDs & populated MS/LO keys
      assert.equal(new Set(sc.SHORTCUT_FLASHCARDS.map((c) => c.id)).size, sc.SHORTCUT_FLASHCARDS.length);
      for (const c of sc.SHORTCUT_FLASHCARDS) {
        assert.ok(c.action && c.msKeys && c.loKeys, `Incomplete shortcut ${c.id}`);
      }

      // Glossary freemium: Unit 1 free, Units 2-7 paid
      assert.ok(gl.BILINGUAL_GLOSSARY.length >= 60, `Expected >= 60 glossary terms, got ${gl.BILINGUAL_GLOSSARY.length}`);
      const u1Terms = gl.BILINGUAL_GLOSSARY.filter((t) => t.unit === 1);
      const paidTerms = gl.BILINGUAL_GLOSSARY.filter((t) => t.unit >= 2);
      assert.ok(u1Terms.length >= 8 && paidTerms.length >= 48);
      assert.equal(gl.isGlossaryTermUnlocked(u1Terms[0], mk()), true);
      assert.equal(gl.isGlossaryTermUnlocked(paidTerms[0], mk()), false);
      assert.equal(gl.isGlossaryTermUnlocked(paidTerms[0], mk({ quiz: true })), false);
      assert.equal(gl.isGlossaryTermUnlocked(paidTerms[0], mk({ practical: true })), false);
      assert.equal(gl.isGlossaryTermUnlocked(paidTerms[0], mk({ theory_quiz_combo: true })), true);
      assert.equal(gl.isGlossaryTermUnlocked(paidTerms[0], mk({ complete_pass: true })), true);
      for (const t of gl.BILINGUAL_GLOSSARY) {
        assert.ok(t.english && t.tamil && t.tanglish, `Incomplete bilingual term ${t.id}`);
      }

      // GlobalSearchModal covers Notes, Visuals, Quizzes, Shortcuts, Glossary with EN/Tamil/Tanglish + Back handler in App.tsx
      const gsmSrc = fs.readFileSync(path.join(ROOT, 'src/components/GlobalSearchModal.tsx'), 'utf8');
      const appSrcForSearch = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf8');
      for (const tok of ['THEORY_NOTES', 'SHORTCUT_FLASHCARDS', 'BILINGUAL_GLOSSARY', 'THEORY_BOOK_VISUALS', 'modal-max-h']) {
        assert.ok(gsmSrc.includes(tok), `GlobalSearchModal missing ${tok}`);
      }
      assert.ok(
        gsmSrc.includes('registerBackHandler') ||
          /if\s*\(\s*searchOpen\s*\)\s*\{\s*setSearchOpen\(false\)/.test(appSrcForSearch),
        'GlobalSearchModal must be handled by Android Back button (registerBackHandler or App.tsx searchOpen guard)',
      );
      assert.ok(gsmSrc.includes('tamil') && gsmSrc.includes('tanglish'));
    });

    await test('CBT-Simulator', 'Mock #1 free & deterministic, 40Q/50M/60m balanced 7/7 units, strict submit-only reveal, scoring & Back handler', async () => {
      const cbt = await loadTsWithMocks('src/lib/cbtPaperBuilder.ts');
      const allQs = [];
      const seenFiles = new Set();
      const allEntries = [
        ...manifest.modules.units,
        ...manifest.modules.pyq,
        ...manifest.modules.govt_model,
        ...manifest.modules.model_tests,
      ];
      for (const e of allEntries) {
        const fp = path.join(ROOT, 'public/coa_question_bank', e.json_path);
        if (!seenFiles.has(fp)) {
          seenFiles.add(fp);
          const data = JSON.parse(fs.readFileSync(fp, 'utf8'));
          allQs.push(...data.questions);
        }
      }

      const mk = (o = {}) => ({ practical: false, theory: false, quiz: false, theory_quiz_combo: false, complete_pass: false, ...o });
      assert.equal(cbt.isCbtMockUnlocked(1, mk()), true);
      assert.equal(cbt.isCbtMockUnlocked(2, mk()), false);
      assert.equal(cbt.isCbtMockUnlocked(2, mk({ practical: true })), false);
      assert.equal(cbt.isCbtMockUnlocked(2, mk({ quiz: true })), true);
      assert.equal(cbt.isCbtMockUnlocked(3, mk({ theory_quiz_combo: true })), true);
      assert.equal(cbt.isCbtMockUnlocked(4, mk({ complete_pass: true })), true);

      const p1a = cbt.buildCbtPaperFromPool(allQs, { mockNumber: 1 });
      const p1b = cbt.buildCbtPaperFromPool(allQs, { mockNumber: 1 });
      assert.equal(p1a.questions.length, 40);
      assert.equal(new Set(p1a.questions.map((q) => q.id)).size, 40);
      assert.equal(p1a.maxMarks, 50);
      assert.equal(p1a.durationSeconds, 3600);
      assert.equal(p1a.questions.reduce((s, q) => s + q.marks, 0), 50);
      assert.equal(Object.keys(p1a.unitCounts).length, 7);
      assert.deepEqual(p1a.questions.map((q) => q.id), p1b.questions.map((q) => q.id));

      const byType = p1a.questions.reduce((acc, q) => ({ ...acc, [q.question_type]: (acc[q.question_type] || 0) + 1 }), {});
      assert.equal(byType.mcq, 10);
      assert.equal(byType.two_statement, 10);
      assert.equal(byType.match, 10);
      assert.equal(byType.true_false, 10);

      // Pure scoring: 1 wrong, 1 correct (2-mark), 38 skipped -> score 2, wrong_question_ids length === 1
      const twoStmtQ = p1a.questions.find((q) => q.question_type === 'two_statement');
      const mcqQ = p1a.questions.find((q) => q.question_type === 'mcq');
      const wrongOpt = Object.keys(mcqQ.options).find((k) => k !== mcqQ.correct_answer);
      const partial = cbt.computeCbtAttempt(
        p1a,
        { [twoStmtQ.id]: twoStmtQ.correct_answer, [mcqQ.id]: wrongOpt },
        300,
      );
      assert.equal(partial.score, 2);
      assert.equal(partial.max_marks, 50);
      assert.equal(partial.passed, false);
      assert.equal(partial.wrong_question_ids.length, 1);
      assert.equal(partial.wrong_question_ids[0], mcqQ.id);

      // Verdict boundaries
      assert.equal(cbt.getCbtVerdict(38, 50).tier, 'distinction');
      assert.equal(cbt.getCbtVerdict(37, 50).tier, 'first_class');
      assert.equal(cbt.getCbtVerdict(30, 50).tier, 'first_class');
      assert.equal(cbt.getCbtVerdict(20, 50).tier, 'pass');
      assert.equal(cbt.getCbtVerdict(19, 50).tier, 'needs_revision');

      // Strict submit-only reveal & Back handler check in CbtExamSimulator.tsx
      const cbtSrc = fs.readFileSync(path.join(ROOT, 'src/components/CbtExamSimulator.tsx'), 'utf8');
      assert.ok(cbtSrc.includes('showFeedback={false}'), 'MatchBlockCard during CBT exam must keep showFeedback={false}');
      assert.ok(cbtSrc.includes('registerBackHandler'), 'CbtExamSimulator must register Android Back handler');
      assert.ok(cbtSrc.includes('modal-max-h'), 'CbtExamSimulator modals/drawer must use .modal-max-h');
      const examBlockStart = cbtSrc.indexOf("phase === 'exam'");
      const reviewBlockStart = cbtSrc.indexOf("phase === 'review'");
      assert.ok(examBlockStart > 0 && reviewBlockStart > examBlockStart);
      assert.ok(!cbtSrc.slice(examBlockStart, reviewBlockStart).includes('getTheoryBookVisuals'), 'Active CBT exam must NOT render visual flowcharts');
      assert.ok(cbtSrc.slice(reviewBlockStart).includes('getTheoryBookVisuals'), 'Post-submit Review must include Visual Concept Refresh');
    });
  }

  console.log('\n=== 8. PERF, CLOUD SYNC, A11Y & PACKAGING HYGIENE SUITE ===');

  await test('CloudSync-UnionMerge', 'completedTheorySubtopics union merge, shortcut got_it precedence, non-regressing quizScores, and firebaseService sync paths', () => {
    localStorage.clear();
    // Cross-account switch wipes shortcut flashcard progress too
    storage.saveProfile({
      uid: 'uid_alice',
      email: 'alice@example.com',
      name: 'Alice',
      areaName: 'Chennai',
      mobileNumber: '9876543210',
      updatedAt: new Date().toISOString(),
    });
    storage.toggleTheoryCompleted('U1-ST1');
    storage.toggleTheoryCompleted('U2-ST1');
    localStorage.setItem(
      'coa_shortcut_flashcards_v1',
      JSON.stringify({ SC01: 'got_it', SC02: 'practice' }),
    );
    storage.recordAttempt({
      quiz_id: 'CBT-MOCK-1',
      title: 'Mock 1',
      mode: 'exam',
      score: 36,
      max_marks: 50,
      passed: true,
      attempted_at: '2026-12-28T10:00:00.000Z',
      duration_seconds: 1800,
      section_scores: {},
      unit_breakdown: { U1: { earned: 8, total: 10 } },
      wrong_question_ids: [],
      correct_question_ids: ['U1-ST1-001'],
    });

    // Union merge with overlapping & stale cloud snapshot must never wipe newer local progress
    const merged = storage.mergeCloudProgress({
      completedTheorySubtopics: ['U1-ST1', 'U3-ST2', '  ', 'U3-ST2'],
      shortcutFlashcards: { SC01: 'practice', SC02: 'got_it', SC03: 'practice' },
      bestScores: {
        'CBT-MOCK-1': {
          score: 22,
          latestScore: 22,
          maxMarks: 50,
          attempts: 1,
          lastMode: 'exam',
          lastAt: '2026-12-20T10:00:00.000Z',
        },
        'U1-ST2': {
          score: 25,
          latestScore: 25,
          maxMarks: 30,
          attempts: 2,
          lastMode: 'practice',
          lastAt: '2026-12-27T10:00:00.000Z',
        },
      },
    });
    assert.deepEqual(merged.completedTheorySubtopics, ['U1-ST1', 'U2-ST1', 'U3-ST2']);
    assert.deepEqual(merged.rewardedTheorySubtopics, ['U1-ST1', 'U2-ST1', 'U3-ST2']);
    assert.equal(merged.bestScores['CBT-MOCK-1'].score, 36);
    assert.equal(merged.bestScores['CBT-MOCK-1'].latestScore, 36);
    assert.equal(merged.bestScores['U1-ST2'].score, 25);
    const scAfter = storage.readStoredShortcutProgress();
    assert.equal(scAfter.SC01, 'got_it');
    assert.equal(scAfter.SC02, 'got_it');
    assert.equal(scAfter.SC03, 'practice');

    // Dedicated mergeCompletedTheory helper also unions cleanly
    const merged2 = storage.mergeCompletedTheory(['U4-ST1', 'U1-ST1']);
    assert.deepEqual(merged2.completedTheorySubtopics, ['U1-ST1', 'U2-ST1', 'U3-ST2', 'U4-ST1']);

    // Cross-account switch clears shortcut flashcards along with local progress
    storage.saveProfile({
      uid: 'uid_bob',
      email: 'bob@example.com',
      name: 'Bob',
      areaName: 'Madurai',
      mobileNumber: '9123456780',
      updatedAt: new Date().toISOString(),
    });
    assert.equal(localStorage.getItem('coa_shortcut_flashcards_v1'), null);

    // firebaseService.ts uses union merge in BOTH API sync and Firestore fallback
    const fbSrc = fs.readFileSync(path.join(ROOT, 'src/lib/firebaseService.ts'), 'utf8');
    assert.ok(fbSrc.includes('arrayUnion'), 'firebaseService must use Firestore arrayUnion for completedTheorySubtopics');
    assert.ok(fbSrc.includes('completedTheorySubtopics: arrayUnion(...cleanCompletedTheory)'));
    assert.ok((fbSrc.match(/completedTheorySubtopics:/g) || []).length >= 4, 'Both sync & pull paths must carry completedTheorySubtopics');
    assert.ok(fbSrc.includes('mergeShortcutMaps') && fbSrc.includes('shortcutFlashcards'));
    assert.ok(fbSrc.includes("if (merged[k] === 'got_it') continue;"));
  });

  await test('BundleSplitting', 'vite.config.ts manualChunks and App.tsx React.lazy heavy chunks configured', () => {
    const viteSrc = fs.readFileSync(path.join(ROOT, 'vite.config.ts'), 'utf8');
    assert.ok(viteSrc.includes('manualChunks'), 'vite.config.ts must configure manualChunks');
    assert.ok(viteSrc.includes("return 'pdfjs-dist'"), 'manualChunks must split pdfjs-dist');
    assert.ok(viteSrc.includes("return 'firebase'"), 'manualChunks must split firebase');
    assert.ok(viteSrc.includes("return 'lucide-react'"), 'manualChunks must split lucide-react');
    assert.ok(viteSrc.includes("target: ['es2019', 'chrome79']"), 'Must preserve low-WebView build target');

    const appSrc = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf8');
    for (const chunkName of [
      'CbtExamSimulator',
      'ShortcutFlashcardsModal',
      'GlobalSearchModal',
      'PdfReaderTab',
    ]) {
      assert.ok(
        new RegExp(`const\\s+${chunkName}\\s*=\\s*lazy\\(`).test(appSrc),
        `App.tsx must React.lazy-load ${chunkName}`,
      );
    }
    assert.ok(appSrc.includes('Suspense'), 'App.tsx must wrap lazy chunks in Suspense');
  });

  await test('PdfLowRam', 'PdfReaderTab enforces adaptive DPR cap (<=1.5 low-RAM, <=2 default) and full cleanup/destroy', () => {
    const pdfSrc = fs.readFileSync(path.join(ROOT, 'src/components/PdfReaderTab.tsx'), 'utf8');
    assert.ok(/deviceMemory[\s\S]{0,120}<=\s*3\s*\)\s*\?\s*1\.5\s*:\s*2/.test(pdfSrc), 'Must cap DPR to <=1.5 when deviceMemory <= 3, else <=2');
    assert.ok(pdfSrc.includes('Math.min(window.devicePixelRatio || 1, maxDpr)'));
    assert.ok((pdfSrc.match(/\.destroy\(\)/g) || []).length >= 3, 'Must destroy loadingTask and pdfDoc on cancel/unmount');
    assert.ok(pdfSrc.includes('pdfDoc.destroy()'));
    assert.ok(pdfSrc.includes('renderTaskRef.current?.cancel()'));
    assert.ok(pdfSrc.includes('canvas.width = 0') && pdfSrc.includes('canvas.height = 0'));
  });

  await test('ProfileMountGuard', 'ProfileTab guards async state updates with isMountedRef and permission effect cancellation', () => {
    const profSrc = fs.readFileSync(path.join(ROOT, 'src/components/ProfileTab.tsx'), 'utf8');
    assert.ok(profSrc.includes('const isMountedRef = useRef(true);'));
    assert.ok(profSrc.includes('isMountedRef.current = false;'));
    const guardCount = (profSrc.match(/isMountedRef\.current/g) || []).length;
    assert.ok(guardCount >= 8, `Expected >= 8 isMountedRef guards across async handlers, got ${guardCount}`);
    assert.ok(/let cancelled = false;[\s\S]*?!cancelled && isMountedRef\.current/.test(profSrc));
    assert.ok(profSrc.includes('mergeCloudProgress(cloud)'));
  });

  await test('TheoryA11y', 'TheoryNotesTab interactive control buttons enforce min-h-[44px] (card/image wrappers excluded)', () => {
    const tnSrc = fs.readFileSync(path.join(ROOT, 'src/components/TheoryNotesTab.tsx'), 'utf8');
    const tags = [];
    let i = 0;
    while (i < tnSrc.length) {
      const idx = tnSrc.indexOf('<button', i);
      if (idx === -1) break;
      const nc = tnSrc[idx + 7];
      if (nc && /[A-Za-z0-9_]/.test(nc)) { i = idx + 7; continue; }
      let j = idx + 7, depth = 0, quote = null;
      while (j < tnSrc.length) {
        const ch = tnSrc[j];
        if (quote) {
          if (ch === '\\') { j += 2; continue; }
          if (ch === quote) quote = null;
        } else {
          if (ch === '"' || ch === "'" || ch === '`') quote = ch;
          else if (ch === '{') depth++;
          else if (ch === '}') depth--;
          else if (ch === '>' && depth === 0) break;
        }
        j++;
      }
      const line = tnSrc.slice(0, idx).split(/\r?\n/).length;
      tags.push({ line, tag: tnSrc.slice(idx, j + 1).replace(/\s+/g, ' ') });
      i = j + 1;
    }
    assert.ok(tags.length >= 25, `Expected >= 25 buttons in TheoryNotesTab.tsx, got ${tags.length}`);
    const under44 = tags.filter((b) => {
      if (/min-h-\[(4[4-9]|[5-9]\d)px\]|\bh-(11|12|14)\b/.test(b.tag)) return false;
      // Exclude full-width tall card/accordion/image wrappers (naturally >= 56–250px high)
      if (/Zoom into /.test(b.tag)) return false;
      if (/w-full/.test(b.tag) && /\bp-3(?:\.5)?\b/.test(b.tag) && /text-left/.test(b.tag)) return false;
      return true;
    });
    assert.deepEqual(
      under44.map((b) => `L${b.line}: ${b.tag.slice(0, 80)}`),
      [],
      'Found interactive control button(s) without min-h-[44px] in TheoryNotesTab.tsx',
    );
  });

  await test('PricingAndAssetsHygiene', 'zero hardcoded rupee+digit runtime literals in src/, zero old prices/KVN Techno, and play_store_assets outside public/', () => {
    const walkSrc = (dir) => {
      let out = [];
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) out = out.concat(walkSrc(p));
        else if (/\.(ts|tsx|css|html)$/.test(e.name)) out.push(p);
      }
      return out;
    };
    const files = [...walkSrc(path.join(ROOT, 'src')), path.join(ROOT, 'index.html')];
    const rupeeViolations = [];
    const oldOrKvnViolations = [];
    const oldRe = /\u20B9\s*(?:397|248|169|150|120|70|249|499|597|999)\b|\b(?:397|248|169|150|120|70|249|499|597|999)\s*(?:\/-|INR|Rs)\b|113-?Page|113\s+pages|KVN\s*Techno|KVN\s*Tech/gi;
    for (const fp of files) {
      const rel = path.relative(ROOT, fp).replace(/\\/g, '/');
      const lines = fs.readFileSync(fp, 'utf8').split(/\r?\n/);
      lines.forEach((ln, idx) => {
        const t = ln.trim();
        const isComment = t.startsWith('//') || t.startsWith('*') || t.startsWith('/*') || t.startsWith('{/*');
        if (!isComment && /\u20B9\s*\d+/.test(ln)) {
          rupeeViolations.push(`${rel}:${idx + 1}`);
        }
        const scrubbed = ln.replace(/support\.kvntech@gmail\.com/gi, '');
        if (rel === 'src/lib/storage.ts' && /return\s+999\b/.test(scrubbed)) return;
        if (oldRe.test(scrubbed) || /\bkvn\b/i.test(scrubbed)) {
          oldOrKvnViolations.push(`${rel}:${idx + 1}`);
        }
        oldRe.lastIndex = 0;
      });
    }
    assert.deepEqual(rupeeViolations, [], 'Hardcoded rupee+digit literals must stay inside DEFAULT_COA_PRICING_SNAPSHOT numeric fields');
    assert.deepEqual(oldOrKvnViolations, [], 'Found legacy price, 113-Page, or KVN brand string in src/');

    const ppSrc = fs.readFileSync(path.join(ROOT, 'src/lib/phonepeService.ts'), 'utf8');
    assert.ok(ppSrc.includes('DEFAULT_COA_PRICING_SNAPSHOT.products.complete_pass.amount'));
    assert.ok(ppSrc.includes('DEFAULT_COA_PRICING_SNAPSHOT.products.practical.amount'));
    assert.ok(ppSrc.includes('DEFAULT_COA_PRICING_SNAPSHOT.products.theory_quiz_combo.amount'));
    assert.ok(ppSrc.includes('DEFAULT_COA_PRICING_SNAPSHOT.products.quiz.amount'));

    assert.equal(fs.existsSync(path.join(ROOT, 'public/play_store_assets')), false, 'play_store_assets/ must NOT be inside public/');
    assert.equal(fs.existsSync(path.join(ROOT, 'public/img/logo-dark.png')), false, 'Unused logo-dark.png must stay deleted');
    assert.equal(fs.existsSync(path.join(ROOT, 'public/img/logo-light.png')), false, 'Unused logo-light.png must stay deleted');
  });

  console.log('\n=== 9. STAGE 3 REGRESSION TESTS ===');

  await test('Stage3-DistinctionConst', 'COA_DISTINCTION_PCT === 75 shared across types, cbtPaperBuilder, QuizEngine, and HomeDashboard', async () => {
    const typesMod = await loadTsWithMocks('src/types/coa.ts');
    assert.equal(typesMod.COA_DISTINCTION_PCT, 75);
    for (const rel of [
      'src/lib/cbtPaperBuilder.ts',
      'src/components/QuizEngine.tsx',
      'src/components/HomeDashboard.tsx',
    ]) {
      const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
      assert.ok(src.includes('COA_DISTINCTION_PCT'), `${rel} must import/use COA_DISTINCTION_PCT`);
    }
  });

  await test('Stage3-StorageHardening', 'saveProfile(null) wipes state & legacy keys, savePdfPage short-circuits, isExpired locks all 3 paths, wrong_question_units & draft filtering work', () => {
    localStorage.clear();
    // 1) saveProfile(null) wipes learning state + shortcut & legacy keys while keeping prefs
    storage.saveNotificationPref({ ...storage.DEFAULT_NOTIFICATION_PREF, reminderHour: 8 });
    storage.saveDailyGoalTarget(3);
    storage.saveProfile({
      uid: 'uid_signout',
      email: 'so@example.com',
      name: 'Sign Out User',
      areaName: 'Chennai',
      mobileNumber: '9876543210',
      updatedAt: new Date().toISOString(),
    });
    storage.toggleTheoryCompleted('U1-ST1');
    storage.saveQuizDraft({
      quizId: 'U1-ST1',
      answers: { 'U1-ST1-001': 'A' },
      flagged: {},
      stepIndex: 0,
      secondsLeft: 600,
      savedAt: new Date().toISOString(),
    });
    localStorage.setItem('coa_shortcut_flashcards_v1', JSON.stringify({ 'SC-01': 'got_it' }));
    localStorage.setItem('coa_prep_progress_v1', JSON.stringify({ xp: 999 }));
    const wiped = storage.saveProfile(null);
    assert.equal(wiped.profile, null);
    assert.equal(wiped.profileUid, null);
    assert.equal(wiped.xp, 0);
    assert.equal(wiped.completedTheorySubtopics.length, 0);
    assert.equal(wiped.notificationPref.reminderHour, 8);
    assert.equal(wiped.dailyGoalTarget, 3);
    assert.equal(localStorage.getItem('coa_shortcut_flashcards_v1'), null);
    assert.equal(localStorage.getItem('coa_prep_progress_v1'), null);
    assert.equal(storage.readQuizDraft('U1-ST1'), null);

    // 2) savePdfPage skips redundant write when page & tab match
    storage.savePdfPage('practical', 5);
    let setCalls = 0;
    const origSet = localStorage.setItem;
    localStorage.setItem = (k, v) => {
      setCalls += 1;
      origSet(k, v);
    };
    try {
      storage.savePdfPage('practical', 5);
      assert.equal(setCalls, 0, 'Duplicate savePdfPage must not rewrite localStorage');
      storage.savePdfPage('practical', 6);
      assert.equal(setCalls, 1, 'Changed savePdfPage must persist');
    } finally {
      localStorage.setItem = origSet;
    }

    // 3) isExpired: true forces DEFAULT_UNLOCKED in readProgress, saveUnlockedModules, mergeCloudProgress
    localStorage.clear();
    localStorage.setItem(
      'coa_prep_progress_v2',
      JSON.stringify({
        isExpired: true,
        unlockedModules: { practical: true, theory: true, quiz: true, theory_quiz_combo: true, complete_pass: true },
      }),
    );
    const readExp = storage.readProgress();
    assert.equal(readExp.isExpired, true);
    assert.deepEqual(readExp.unlockedModules, storage.DEFAULT_UNLOCKED);

    const savedWhileExp = storage.saveUnlockedModules({ complete_pass: true }, true);
    assert.deepEqual(savedWhileExp.unlockedModules, storage.DEFAULT_UNLOCKED);

    const mergedWhileExp = storage.mergeCloudProgress({
      unlockedModules: { practical: true, theory: true, quiz: true, theory_quiz_combo: true, complete_pass: true },
      isExpired: true,
    });
    assert.deepEqual(mergedWhileExp.unlockedModules, storage.DEFAULT_UNLOCKED);

    // Renewal with isExpired: false unlocks cleanly
    const renewed = storage.saveUnlockedModules({ complete_pass: true }, true, { isExpired: false });
    assert.equal(renewed.isExpired, false);
    assert.equal(renewed.unlockedModules.complete_pass, true);

    // 4) recordAttempt prefers wrong_question_units over regex fallback (and corrects old misattribution)
    localStorage.clear();
    storage.recordAttempt({
      quiz_id: 'PYQ-FEB26-B1',
      title: 'PYQ',
      mode: 'exam',
      score: 0,
      max_marks: 10,
      passed: false,
      attempted_at: new Date().toISOString(),
      duration_seconds: 60,
      section_scores: {},
      wrong_question_ids: ['PYQ-FEB26-001', 'MOCK-01-002'],
      wrong_question_units: { 'PYQ-FEB26-001': 'U6' },
      correct_question_ids: [],
    });
    let st = storage.readProgress();
    assert.equal(st.mistakes['PYQ-FEB26-001'].unit, 'U6');
    assert.equal(st.mistakes['MOCK-01-002'].unit, 'U1'); // fallback when missing

    storage.recordAttempt({
      quiz_id: 'CBT-MOCK-1',
      title: 'CBT',
      mode: 'exam',
      score: 0,
      max_marks: 50,
      passed: false,
      attempted_at: new Date().toISOString(),
      duration_seconds: 60,
      section_scores: {},
      wrong_question_ids: ['MOCK-01-002'],
      wrong_question_units: { 'MOCK-01-002': 'U4' },
      correct_question_ids: [],
    });
    st = storage.readProgress();
    assert.equal(st.mistakes['MOCK-01-002'].unit, 'U4');

    // 5) findLatestQuizDraft filters by allowedQuizIds so CBT-MOCK-* doesn't hide unit drafts
    localStorage.clear();
    storage.saveQuizDraft({
      quizId: 'U1-ST1',
      answers: { 'U1-ST1-001': 'A' },
      flagged: {},
      stepIndex: 0,
      secondsLeft: 500,
      savedAt: new Date(Date.now() - 3600_000).toISOString(),
    });
    storage.saveQuizDraft({
      quizId: 'CBT-MOCK-1',
      answers: { 'MOCK-01-001': 'B' },
      flagged: {},
      stepIndex: 1,
      secondsLeft: 3200,
      savedAt: new Date(Date.now() - 60_000).toISOString(),
    });
    assert.equal(storage.findLatestQuizDraft()?.quizId, 'CBT-MOCK-1');
    assert.equal(storage.findLatestQuizDraft(new Set(['U1-ST1']))?.quizId, 'U1-ST1');
    const engSrc = fs.readFileSync(path.join(ROOT, 'src/lib/engagementEngine.ts'), 'utf8');
    assert.ok(engSrc.includes('findLatestQuizDraft(new Set(allQuizzes.map((q) => q.quiz_id)))'));
  });

  await test('Stage3-PricingAndPhonePe', 'sanitizePricingSnapshot rejects coerced types, quiz upgrade mentions 304-Page Theory Book PDF, catalog highlights match SKUs', async () => {
    localStorage.clear();
    const prevFetch = globalThis.fetch;
    try {
      const outfile = path.join(tmpDir, 'pp_stage3_test.mjs');
      await esbuild.build({
        entryPoints: [path.join(ROOT, 'src/lib/phonepeService.ts')],
        outfile,
        bundle: true,
        platform: 'node',
        format: 'esm',
        plugins: [{
          name: 'mock-fb-s3',
          setup(build) {
            build.onResolve({ filter: /firebaseService$/ }, (args) => ({ path: args.path, namespace: 'mfb-s3' }));
            build.onLoad({ filter: /.*/, namespace: 'mfb-s3' }, () => ({
              contents: `
                export const COA_API_BASE = 'https://example.invalid';
                export const getCurrentFirebaseIdToken = async () => null;
                export const fetchWithAuthRefresh = async (u, i) => globalThis.fetch(u, i);
              `,
              loader: 'js',
            }));
            build.onResolve({ filter: /^@capacitor\// }, (args) => ({ path: args.path, namespace: 'mc-s3' }));
            build.onLoad({ filter: /.*/, namespace: 'mc-s3' }, () => ({
              contents: `export const Capacitor = { isNativePlatform: () => false };`,
              loader: 'js',
            }));
          },
        }],
        define: { 'import.meta.env': '{}' },
      });
      const pp = await import(pathToFileURL(outfile).href);

      for (const badVal of ['149', true, [149]]) {
        globalThis.fetch = async () => ({
          ok: true,
          status: 200,
          json: async () => ({
            products: {
              complete_pass: { amount: badVal, mrp: 299 },
              theory_quiz_combo: { amount: 99, mrp: 199 },
              practical: { amount: 99, mrp: 199 },
              quiz: { amount: 49, mrp: 99 },
            },
          }),
        });
        const snap = await pp.fetchLiveCoaPricing(true);
        assert.equal(snap.isDefault, true, `sanitizePricingSnapshot must reject amount=${JSON.stringify(badVal)}`);
        assert.equal(localStorage.getItem('coa_live_pricing_v1'), null);
      }

      const quizUpgrade = pp.getEffectiveCompletePassPrice({
        practical: false,
        theory: false,
        quiz: true,
        theory_quiz_combo: false,
        complete_pass: false,
      });
      assert.ok(quizUpgrade.label.includes('304-Page Theory Book PDF'));
      assert.ok(quizUpgrade.label.includes('31 Visual Theory Notes'));
      assert.ok(quizUpgrade.label.includes('112-Page Practical Workbook PDF'));

      const cat = pp.COA_MODULE_CATALOG;
      for (const sku of ['complete_pass', 'theory_quiz_combo']) {
        assert.ok(cat[sku].highlights.includes('60-Min Timed CBT Mocks'));
        assert.ok(cat[sku].highlights.includes('68 MS↔LibreOffice Shortcuts'));
        assert.ok(cat[sku].highlights.includes('68 EN/தமிழ் Glossary Terms'));
      }
      assert.ok(cat.quiz.highlights.includes('60-Min Timed CBT Mocks'));
      assert.ok(cat.quiz.highlights.includes('68 MS↔LibreOffice Shortcuts'));
      assert.ok(!cat.quiz.highlights.includes('68 EN/தமிழ் Glossary Terms'));
      assert.ok(!cat.practical.highlights.includes('60-Min Timed CBT Mocks'));
      assert.ok(!cat.practical.highlights.includes('68 MS↔LibreOffice Shortcuts'));
      assert.ok(!cat.practical.highlights.includes('68 EN/தமிழ் Glossary Terms'));
    } finally {
      globalThis.fetch = prevFetch;
    }

    const fbSrc = fs.readFileSync(path.join(ROOT, 'src/lib/firebaseService.ts'), 'utf8');
    assert.ok((fbSrc.match(/withTimeout\(\s*getCurrentFirebaseIdToken\(/g) || []).length >= 3);
    assert.ok(fbSrc.includes("withTimeout(getDoc(ref), 12_000, 'Firestore getDoc')"));
    assert.ok(fbSrc.includes("'Firestore setDoc'") && fbSrc.includes("'Firestore pull getDoc'"));
    assert.ok(fbSrc.includes('return false;'));
    assert.ok(fbSrc.includes('8y ledger retention') && !fbSrc.includes('7y ledger retention'));

    const mainSrc = fs.readFileSync(path.join(ROOT, 'src/main.tsx'), 'utf8');
    const mountIdx = mainSrc.indexOf('createRoot(');
    assert.ok(mountIdx > 0);
    const preamble = mainSrc.slice(0, mountIdx);
    for (const poly of ["'hasOwn'", "'at'", "'replaceAll'"]) {
      assert.ok(preamble.includes(poly), `src/main.tsx must guard ${poly} before createRoot`);
    }
    assert.ok(!preamble.includes("globalThis.structuredClone ="));
  });

  await test('Stage3-CbtWrongUnits', 'computeCbtAttempt populates wrong_question_units from each wrong question unit', async () => {
    const cbt = await loadTsWithMocks('src/lib/cbtPaperBuilder.ts');
    const fakePaper = {
      mockNumber: 1,
      quizId: 'CBT-MOCK-1',
      title: 'Mock 1',
      isRandomized: false,
      seed: 1,
      durationSeconds: 3600,
      maxMarks: 2,
      matchBlockId: 'M',
      unitCounts: { U5: 1, U7: 1 },
      questions: [
        { id: 'Q-A', unit: 'U5', subtopic: 'S', quiz_type: 'model_test', quiz_id: 'CBT-MOCK-1', question_type: 'mcq', marks: 1, platform_tag: 'general', difficulty: 'easy', source_tag: 'T', question_text: 'A?', options: { A: '1', B: '2' }, correct_answer: 'A', explanation: 'E' },
        { id: 'Q-B', unit: 'U7', subtopic: 'S', quiz_type: 'model_test', quiz_id: 'CBT-MOCK-1', question_type: 'mcq', marks: 1, platform_tag: 'general', difficulty: 'easy', source_tag: 'T', question_text: 'B?', options: { A: '1', B: '2' }, correct_answer: 'A', explanation: 'E' },
      ],
    };
    const attempt = cbt.computeCbtAttempt(fakePaper, { 'Q-A': 'B', 'Q-B': 'A' }, 120);
    assert.deepEqual(attempt.wrong_question_ids, ['Q-A']);
    assert.deepEqual(attempt.wrong_question_units, { 'Q-A': 'U5' });
  });

  await test('Stage3-UIAndContentFixes', 'TheoryNotesTab glossary routing, PerformanceTab spoiler/statements.II, SC-18/19/45, glossary backticks, Search +/கணினி, PdfReader legacy & canvas, safe-pt/pb @layer', async () => {
    const tnSrc = fs.readFileSync(path.join(ROOT, 'src/components/TheoryNotesTab.tsx'), 'utf8');
    assert.ok(tnSrc.includes('getEffectiveCompletePassPrice'), 'TheoryNotesTab must compute complete pass upgrade price for glossary');
    assert.ok(
      /isPracticalOnly\s*=\s*Boolean\(\s*progress\.unlockedModules\.practical\s*&&\s*!progress\.unlockedModules\.theory/.test(tnSrc) &&
        tnSrc.includes("onBuyModule(isPracticalOnly ? 'complete_pass' : 'theory_quiz_combo')"),
      'TheoryNotesTab glossary must route practical-only owners to complete_pass',
    );

    const ptSrc = fs.readFileSync(path.join(ROOT, 'src/components/PerformanceTab.tsx'), 'utf8');
    assert.ok(!ptSrc.includes('Match: ${q.match_pair.left} → ${q.match_pair.right_text}'), 'Revision Bank front must not spoil match_pair.right_text');
    assert.ok(ptSrc.includes('q.statements.II'), 'Revision Bank must render statements.II');

    const sc = await loadTsWithMocks('src/lib/shortcutFlashcards.ts');
    const byId = new Map(sc.SHORTCUT_FLASHCARDS.map((c) => [c.id, c]));
    const sc18 = byId.get('SC-18');
    const sc19 = byId.get('SC-19');
    const sc45 = byId.get('SC-45');
    assert.match(`${sc18.loKeys} ${sc18.examTip}`, /not\b|does\s*not|doesn't|no default|activities/i, 'SC-18 must clarify Ubuntu GNOME default');
    assert.match(`${sc19.loKeys} ${sc19.examTip}`, /log\s*out|power\s*off/i, 'SC-19 must clarify Ctrl+Alt+Del opens Log Out/Power Off on Ubuntu GNOME');
    assert.match(`${sc45.loKeys} ${sc45.examTip}`, /track\s*changes/i, 'SC-45 must clarify LO 7.3+ Edit -> Track Changes -> Record');
    assert.match(`${sc45.loKeys} ${sc45.examTip}`, /7\.3|7\.2/i, 'SC-45 must reference LO 7.3+/<=7.2 distinction');

    const gl = await loadTsWithMocks('src/lib/bilingualGlossary.ts');
    for (const term of gl.BILINGUAL_GLOSSARY) {
      for (const field of ['term', 'acronymExpansion', 'english', 'tamil', 'tanglish', 'examTrap']) {
        if (typeof term[field] === 'string') {
          assert.ok(!term[field].includes('`'), `Literal backtick found in ${term.id}.${field}`);
        }
      }
    }

    const gsmSrc = fs.readFileSync(path.join(ROOT, 'src/components/GlobalSearchModal.tsx'), 'utf8');
    assert.ok(/replace\(\/\\s\*\\\+\\s\*\/g,\s*['"]\+['"]\)/.test(gsmSrc), 'GlobalSearchModal must normalize + spacing');
    assert.ok(gsmSrc.includes("'கணினி'"), "GlobalSearchModal chips must include 'கணினி'");
    assert.ok(!/QUICK_CHIPS[\s\S]{0,400}'தமிழ்'/.test(gsmSrc), "GlobalSearchModal QUICK_CHIPS must not contain 'தமிழ்'");

    const pdfSrc = fs.readFileSync(path.join(ROOT, 'src/components/PdfReaderTab.tsx'), 'utf8');
    assert.ok(pdfSrc.includes("from 'pdfjs-dist/legacy/build/pdf.mjs'"), 'PdfReaderTab must import pdfjs-dist/legacy/build/pdf.mjs');
    assert.ok(pdfSrc.includes('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'), 'PdfReaderTab must import legacy worker');
    assert.ok(/useEffect\(\(\)\s*=>\s*\{[\s\S]{0,600}const canvas = canvasRef\.current;/.test(pdfSrc), 'PdfReaderTab must capture canvas inside render effect setup');

    const cssSrc = fs.readFileSync(path.join(ROOT, 'src/index.css'), 'utf8');
    assert.ok(/@layer\s+utilities\s*\{[\s\S]*\.safe-pt\s*\{[\s\S]*\.safe-pb\s*\{/.test(cssSrc), 'src/index.css must wrap .safe-pt and .safe-pb inside @layer utilities');
  });

  console.log('\n=== 10. PAYMENT RECTIFIER REGRESSION TESTS (P-02..P-15) ===');

  await test('Rectifier-BuyCourseHtml', 'P-02, P-11, P-13: account switch reset, 404 clear, statusReqSeq stale guard, Buy disabled during switch, hierarchy check, #handoff= only, persistent notice', () => {
    const buyHtml = fs.readFileSync(path.join(BACKEND_DOCS_DIR, 'coa-buy-course.html'), 'utf8');
    assert.ok(buyHtml.includes('prevUid !== nextUid'), 'Must detect UID switch in onAuthStateChanged');
    assert.ok(buyHtml.includes('statusReqSeq'), 'Must guard in-flight loadStudentStatus against stale responses');
    assert.ok(buyHtml.includes('r.status === 404'), 'Must reset state on 404 in loadStudentStatus');
    assert.ok(buyHtml.includes('resetStudentState();'), 'Must reset unlocked/accessExpired cleanly');
    assert.ok((buyHtml.match(/seq !== statusReqSeq \|\| !currentUser \|\| currentUser\.uid !== reqUid/g) || []).length >= 3, 'Must check stale seq/uid after getIdToken, fetch, and json');
    assert.ok(buyHtml.includes('busyKey || handoffPromptActive'), 'Must disable Buy buttons while handoffConfirmBar is active');
    assert.ok(buyHtml.includes('if (handoffPromptActive)'), 'Must guard buyModule() while switch prompt is open');
    assert.ok(buyHtml.includes('cp < pr || cp < tq || pr < qz || tq < qz'), 'sanitizePricingSnapshot must enforce pricing hierarchy');
    assert.ok(!buyHtml.includes("urlParams.get('handoff')"), 'Must NOT accept ?handoff= query fallback');
    assert.ok(buyHtml.includes("urlParams.delete('handoff')"), 'Must still strip stray ?handoff= query param from address bar');
    assert.ok(buyHtml.includes('handoffNoticeBar') && buyHtml.includes('showHandoffNotice('), 'Must display persistent inline fallback notice on expired/invalid handoff');
  });

  await test('Rectifier-ReturnHtml', 'P-06, P-08, P-15: COA Topper branding, 15s AbortController timeout, Android-only coaprep:// button across states', () => {
    const retHtml = fs.readFileSync(path.join(BACKEND_DOCS_DIR, 'coa-payment-return.html'), 'utf8');
    assert.ok(retHtml.includes('<title>Payment Status — COA Topper | Typing Thalaiva</title>'));
    assert.ok(retHtml.includes('<h1>COA Topper</h1>'));
    assert.ok(retHtml.includes("const targetAppLabel = isTypingApp ? 'Typing Thalaiva App' : 'COA Topper';"));
    assert.ok(!retHtml.includes('COA Exam DoTE Prep'), 'No stale COA Exam DoTE Prep strings allowed in return page');
    assert.ok(retHtml.includes('new AbortController()') && retHtml.includes('15000') && retHtml.includes('signal: controller.signal'), 'Must wrap status fetch with 15s AbortController');
    assert.ok((retHtml.match(/const isAndroid = \/Android\/i\.test\(navigator\.userAgent \|\| ''\);/g) || []).length >= 4, 'Must check isAndroid across renderPaid, renderExpired, renderFailed, renderPending');
    assert.ok((retHtml.match(/\$\{isAndroid \? `<a class="btn btn-ghost" href="\$\{esc\(deepLink\)\}">Open \$\{esc\(targetAppLabel\)\}<\/a>` : ''\}/g) || []).length === 3, 'Must hide coaprep:// button on non-Android in Expired, Failed, Pending');
  });

  if (fs.existsSync(BACKEND_COA_PATH)) {
    const coaMod = require(BACKEND_COA_PATH);
    const makeTxFirestore = () => {
      const cols = new Map();
      const getCol = (name) => {
        if (!cols.has(name)) cols.set(name, new Map());
        return cols.get(name);
      };
      const makeDocRef = (name, id) => ({
        _col: name,
        _id: id,
        get: async () => {
          const data = getCol(name).get(id);
          return { exists: data !== undefined, id, data: () => (data ? structuredClone(data) : undefined) };
        },
        set: async (obj, opts) => {
          const prev = opts?.merge ? getCol(name).get(id) || {} : {};
          getCol(name).set(id, { ...prev, ...structuredClone(obj) });
        },
        delete: async () => {
          getCol(name).delete(id);
        },
      });
      return {
        _cols: cols,
        collection: (name) => ({
          doc: (id) => makeDocRef(name, id),
          get: async () => {
            const entries = [...getCol(name).entries()].map(([id, data]) => ({
              id,
              data: () => structuredClone(data),
            }));
            return { docs: entries, forEach: (cb) => entries.forEach(cb) };
          },
        }),
        runTransaction: async (fn) => {
          const tx = {
            get: async (ref) => ref.get(),
            set: (ref, obj, opts) => {
              const prev = opts?.merge ? getCol(ref._col).get(ref._id) || {} : {};
              getCol(ref._col).set(ref._id, { ...prev, ...structuredClone(obj) });
            },
            delete: (ref) => {
              getCol(ref._col).delete(ref._id);
            },
          };
          return fn(tx);
        },
      };
    };

    const makeTxHarness = (overrides = {}) => {
      const db = makeTxFirestore();
      let lastRes = { status: 0, body: null };
      const handler = coaMod.createCoaRouteHandler({
        config: {
          jwtSecret: 'TEST_RECTIFIER_SECRET',
          phonepeSaltKey: 'TEST_SALT_KEY',
          phonepeSaltIndex: '1',
          phonepeBridgeSecret: 'TEST_BRIDGE_SECRET',
          phonepeBridgeUrl: 'https://example-bridge.invalid',
          appPublicUrl: 'https://example-api.invalid',
        },
        firebaseAdmin: {
          getFirestore: () => db,
          getAuth: () => ({
            createCustomToken: async (uid) => `ct_${uid}`,
            deleteUser: async () => {},
            revokeRefreshTokens: async () => {},
          }),
        },
        verifyIncomingFirebaseToken: async (tok) => {
          if (tok === 'tok_new') return { uid: 'stu_new', email: 'new@example.com', name: 'New Student' };
          if (tok === 'tok_del') return { uid: 'stu_del', email: 'del@example.com', name: 'Deleted Student' };
          throw new Error('Invalid token');
        },
        requireAdmin: async () => ({ id: 'adm_1', email: 'adm@example.com' }),
        readJsonBody: async (req) => req._body || {},
        sendJson: (_res, code, data) => {
          lastRes = { status: code, body: data };
          return lastRes;
        },
        paginateList: (items) => ({ items, pagination: { total: items.length } }),
        initiatePaymentFn: overrides.initiatePaymentFn || (async () => ({
          configured: true,
          ok: true,
          redirectUrl: 'https://pay.invalid/checkout',
        })),
        checkOrderStatusFn: overrides.checkOrderStatusFn || (async () => ({
          configured: true,
          blocked: false,
          status: 'FAILED',
          code: 'PAYMENT_DECLINED',
        })),
        sendCoaEmailFn: async () => ({ sent: true }),
      });
      const invoke = async (method, pathname, opts = {}) => {
        try {
          await handler({ headers: opts.headers || {}, _body: opts.body || {} }, {}, pathname, method, new URLSearchParams());
          return lastRes;
        } catch (err) {
          return { status: err.statusCode || 500, body: { error: err.message, code: err.code } };
        }
      };
      return { db, invoke };
    };

    await test('Rectifier-Backend-P04', 'Firestore tx handoff stores hash in coa_web_handoffs, works without coa_students doc, single-use delete, blocks tombstoned UID', async () => {
      const h = makeTxHarness();
      // 1) New student with NO coa_students doc can create & exchange handoff
      const createRes = await h.invoke('POST', '/api/coa/auth/web-handoff', {
        headers: { authorization: 'Bearer tok_new' },
      });
      assert.equal(createRes.status, 200);
      const code = createRes.body.code;
      const codeHash = coaMod.hashHandoffCode(code);
      const col = h.db._cols.get('coa_web_handoffs');
      assert.ok(col && col.has(codeHash), 'Must store SHA-256 hash doc in coa_web_handoffs');
      assert.equal(col.has(code), false, 'Must NOT store raw code');

      const exch1 = await h.invoke('POST', '/api/coa/auth/exchange-handoff', { body: { code } });
      assert.equal(exch1.status, 200);
      assert.equal(exch1.body.customToken, 'ct_stu_new');
      assert.equal(col.has(codeHash), false, 'Must delete doc atomically in tx');

      const exch2 = await h.invoke('POST', '/api/coa/auth/exchange-handoff', { body: { code } });
      assert.equal(exch2.status, 401, 'Second exchange must fail');

      // 2) Tombstoned UID cannot exchange handoff
      const delCreate = await h.invoke('POST', '/api/coa/auth/web-handoff', {
        headers: { authorization: 'Bearer tok_del' },
      });
      assert.equal(delCreate.status, 200);
      await h.invoke('DELETE', '/api/coa/student/account', {
        headers: { authorization: 'Bearer tok_del' },
        body: { confirm: 'DELETE_MY_ACCOUNT' },
      });
      const delExch = await h.invoke('POST', '/api/coa/auth/exchange-handoff', {
        body: { code: delCreate.body.code },
      });
      assert.equal(delExch.status, 401, 'Tombstoned UID must be rejected at exchange-handoff');
    });

    await test('Rectifier-Backend-P05-P06-P07-P10', 'No orphan PENDING on throw/missing/invalid redirectUrl, COA Topper msg, repeat FAILED copy, independent integer amount validation', async () => {
      // P-06 checkout message
      let seenMsg = '';
      const hMsg = makeTxHarness({
        initiatePaymentFn: async ({ message }) => {
          seenMsg = message;
          return { configured: true, ok: true, redirectUrl: 'https://pay.invalid/ok' };
        },
      });
      const rOk = await hMsg.invoke('POST', '/api/coa/payments/initiate', {
        headers: { authorization: 'Bearer tok_new' },
        body: { moduleKey: 'quiz' },
      });
      assert.equal(rOk.status, 200);
      assert.match(seenMsg, /^COA Topper - /);

      // P-05: throw, missing redirectUrl (no httpStatus), invalid non-https redirectUrl -> all marked FAILED
      const hThrow = makeTxHarness({
        initiatePaymentFn: async () => { throw new Error('boom'); },
      });
      const rThrow = await hThrow.invoke('POST', '/api/coa/payments/initiate', {
        headers: { authorization: 'Bearer tok_new' },
        body: { moduleKey: 'quiz', forceNew: true },
      });
      assert.equal(rThrow.status, 502);
      assert.equal(hThrow.db._cols.get('coa_payments').get(rThrow.body.payment.txnId).status, 'FAILED');

      const hNull = makeTxHarness({
        initiatePaymentFn: async () => ({ configured: true, ok: false, redirectUrl: null }),
      });
      const rNull = await hNull.invoke('POST', '/api/coa/payments/initiate', {
        headers: { authorization: 'Bearer tok_new' },
        body: { moduleKey: 'quiz', forceNew: true },
      });
      assert.equal(rNull.status, 502);
      assert.equal(hNull.db._cols.get('coa_payments').get(rNull.body.payment.txnId).status, 'FAILED');

      const hBadUrl = makeTxHarness({
        initiatePaymentFn: async () => ({ configured: true, ok: true, redirectUrl: 'http://insecure.invalid/pay' }),
      });
      const rBadUrl = await hBadUrl.invoke('POST', '/api/coa/payments/initiate', {
        headers: { authorization: 'Bearer tok_new' },
        body: { moduleKey: 'quiz', forceNew: true },
      });
      assert.equal(rBadUrl.status, 502);
      assert.equal(hBadUrl.db._cols.get('coa_payments').get(rBadUrl.body.payment.txnId).status, 'FAILED');
      assert.equal(hBadUrl.db._cols.get('coa_payments').get(rBadUrl.body.payment.txnId).failureReason, 'INVALID_REDIRECT_URL');
      assert.equal('redirectUrl' in hBadUrl.db._cols.get('coa_payments').get(rBadUrl.body.payment.txnId), false);

      // P-07: repeat poll generic FAILED copy must NOT say "or was cancelled"
      const hFail = makeTxHarness({
        checkOrderStatusFn: async () => ({ configured: true, blocked: false, status: 'FAILED', code: 'BANK_ERROR' }),
      });
      const rFailInit = await hFail.invoke('POST', '/api/coa/payments/initiate', {
        headers: { authorization: 'Bearer tok_new' },
        body: { moduleKey: 'quiz', forceNew: true },
      });
      const p1 = await hFail.invoke('GET', `/api/coa/payments/status/${rFailInit.body.payment.txnId}`);
      const p2 = await hFail.invoke('GET', `/api/coa/payments/status/${rFailInit.body.payment.txnId}`);
      assert.equal(p1.body.status, 'FAILED');
      assert.equal(p2.body.status, 'FAILED');
      assert.ok(!/cancelled/i.test(p1.body.message));
      assert.ok(!/cancelled/i.test(p2.body.message), `Repeat poll mislabeled failure as cancel: ${p2.body.message}`);

      // P-10: independent validation & integer enforcement across ALL amount fields
      const rFracInr = await hMsg.invoke('POST', '/api/coa/payments/initiate', {
        headers: { authorization: 'Bearer tok_new' },
        body: { moduleKey: 'quiz', expectedAmount: 49.5, forceNew: true },
      });
      assert.equal(rFracInr.status, 400);
      assert.equal(rFracInr.body.code, 'INVALID_AMOUNT');

      const rFracPaise = await hMsg.invoke('POST', '/api/coa/payments/initiate', {
        headers: { authorization: 'Bearer tok_new' },
        body: { moduleKey: 'quiz', expectedAmountPaise: 4900.5, forceNew: true },
      });
      assert.equal(rFracPaise.status, 400);
      assert.equal(rFracPaise.body.code, 'INVALID_AMOUNT');

      const rMixedMismatch = await hMsg.invoke('POST', '/api/coa/payments/initiate', {
        headers: { authorization: 'Bearer tok_new' },
        body: { moduleKey: 'quiz', amount: 49, expectedAmountPaise: 100, forceNew: true },
      });
      assert.equal(rMixedMismatch.status, 409);
      assert.equal(rMixedMismatch.body.code, 'AMOUNT_MISMATCH');

      const rBool = await hMsg.invoke('POST', '/api/coa/payments/initiate', {
        headers: { authorization: 'Bearer tok_new' },
        body: { moduleKey: 'quiz', expectedAmount: true, forceNew: true },
      });
      assert.equal(rBool.status, 400);
      assert.equal(rBool.body.code, 'INVALID_AMOUNT');

      const rMixedBad = await hMsg.invoke('POST', '/api/coa/payments/initiate', {
        headers: { authorization: 'Bearer tok_new' },
        body: { moduleKey: 'quiz', amount: 49, expectedAmount: '49.9', forceNew: true },
      });
      assert.equal(rMixedBad.status, 400);
      assert.equal(rMixedBad.body.code, 'INVALID_AMOUNT');
    });
  }

  await test('Rectifier-Mobile-P03-P09-P12-P14', 'expectedAmount & AMOUNT_MISMATCH refresh, Reader guard + _system + 10s handoff cap, lastFailedModuleKey, getLaunchUrl cold-start & auth guard', async () => {
    const appSrc = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf8');
    assert.ok(appSrc.includes('expectedAmount,'), 'handleBuyModule must pass expectedAmount');
    assert.ok(appSrc.includes("res.code === 'AMOUNT_MISMATCH'") && appSrc.includes('fetchLiveCoaPricing(true)'), 'handleBuyModule must refresh pricing on 409 AMOUNT_MISMATCH');
    assert.ok(appSrc.includes('launchUrlCheckedRef') && appSrc.includes('CapApp.getLaunchUrl()'), 'App.tsx must call CapApp.getLaunchUrl() once on cold start');
    assert.ok(appSrc.includes('Restoring your account to unlock your course'), 'App.tsx must guard pendingPayment clearing while auth restores');

    const myCoursesSrc = fs.readFileSync(path.join(ROOT, 'src/components/MyCoursesTab.tsx'), 'utf8');
    assert.ok(myCoursesSrc.includes('lastFailedModuleKey') && myCoursesSrc.includes('openCoaWebCheckoutWithAutoLogin(lastFailedModuleKey)'), 'MyCoursesTab must pass lastFailedModuleKey to fallback checkout');
    assert.ok(!myCoursesSrc.includes("openCoaWebCheckoutWithAutoLogin('complete_pass')"), 'MyCoursesTab must not hardcode complete_pass on fallback button');

    const ppSrc = fs.readFileSync(path.join(ROOT, 'src/lib/phonepeService.ts'), 'utf8');
    assert.ok(ppSrc.includes('export const COA_HANDOFF_TIMEOUT_MS = 10_000;'));

    // Runtime check for Reader Mode guard & native '_system' target
    const prevWin = globalThis.window;
    try {
      const opened = [];
      globalThis.window = { open: (u, target) => opened.push({ u, target }) };

      const outNative = path.join(tmpDir, 'pp_native_rectifier.mjs');
      await esbuild.build({
        entryPoints: [path.join(ROOT, 'src/lib/phonepeService.ts')],
        outfile: outNative,
        bundle: true,
        platform: 'node',
        format: 'esm',
        plugins: [{
          name: 'mock-nat',
          setup(build) {
            build.onResolve({ filter: /firebaseService$/ }, (args) => ({ path: args.path, namespace: 'mn-fb' }));
            build.onLoad({ filter: /.*/, namespace: 'mn-fb' }, () => ({
              contents: `
                export const COA_API_BASE = 'https://example.invalid';
                export const getCurrentFirebaseIdToken = async () => null;
                export const fetchWithAuthRefresh = async () => { throw new Error('unused'); };
              `,
              loader: 'js',
            }));
            build.onResolve({ filter: /^@capacitor\// }, (args) => ({ path: args.path, namespace: 'mn-cap' }));
            build.onLoad({ filter: /.*/, namespace: 'mn-cap' }, () => ({
              contents: `export const Capacitor = { isNativePlatform: () => true };`,
              loader: 'js',
            }));
          },
        }],
        define: { 'import.meta.env': '{}' },
      });
      const ppNat = await import(pathToFileURL(outNative).href);
      await ppNat.openCoaWebCheckoutWithAutoLogin('practical');
      assert.equal(opened.length, 1);
      assert.equal(opened[0].target, '_system', 'Native must open web checkout via _system');

      const outReader = path.join(tmpDir, 'pp_reader_rectifier.mjs');
      await esbuild.build({
        entryPoints: [path.join(ROOT, 'src/lib/phonepeService.ts')],
        outfile: outReader,
        bundle: true,
        platform: 'node',
        format: 'esm',
        plugins: [{
          name: 'mock-rdr',
          setup(build) {
            build.onResolve({ filter: /firebaseService$/ }, (args) => ({ path: args.path, namespace: 'mr-fb' }));
            build.onLoad({ filter: /.*/, namespace: 'mr-fb' }, () => ({
              contents: `
                export const COA_API_BASE = 'https://example.invalid';
                export const getCurrentFirebaseIdToken = async () => { throw new Error('must not be called'); };
                export const fetchWithAuthRefresh = async () => { throw new Error('must not be called'); };
              `,
              loader: 'js',
            }));
            build.onResolve({ filter: /^@capacitor\// }, (args) => ({ path: args.path, namespace: 'mr-cap' }));
            build.onLoad({ filter: /.*/, namespace: 'mr-cap' }, () => ({
              contents: `export const Capacitor = { isNativePlatform: () => true };`,
              loader: 'js',
            }));
          },
        }],
        define: { 'import.meta.env': '{"VITE_PLAY_STORE_READER_MODE":"true"}' },
      });
      const ppRdr = await import(pathToFileURL(outReader).href);
      await ppRdr.openCoaWebCheckoutWithAutoLogin('practical');
      assert.equal(opened.length, 1, 'Reader Mode must short-circuit openCoaWebCheckoutWithAutoLogin');
    } finally {
      globalThis.window = prevWin;
    }
  });

  console.log('\n=== 11. WHATSAPP SCORECARD SHARE SUITE ===');

  await test('ScorecardShare', 'clean WhatsApp summary, verdict tiers, PII/price stripping, wa.me encoding & post-submit-only gating', async () => {
    const outShare = path.join(tmpDir, 'scorecardShare.mjs');
    await esbuild.build({
      entryPoints: [path.join(ROOT, 'src/lib/scorecardShare.ts')],
      outfile: outShare,
      bundle: true,
      platform: 'node',
      format: 'esm',
    });
    const sc = await import(pathToFileURL(outShare).href);

    // Verdict tiers aligned with TN DoTE 75% Distinction
    assert.equal(sc.getScorecardVerdict(38, 50).label, 'Distinction');
    assert.equal(sc.getScorecardVerdict(42, 50).label, 'Distinction');
    assert.equal(sc.getScorecardVerdict(37, 50).label, 'First Class');
    assert.equal(sc.getScorecardVerdict(30, 50).label, 'First Class');
    assert.equal(sc.getScorecardVerdict(20, 50).label, 'Pass');
    assert.equal(sc.getScorecardVerdict(19, 50).label, 'Keep Going');
    assert.equal(sc.getScorecardPercentage(Number.NaN, 0), 0);

    // Privacy & fallback handling
    assert.equal(sc.getScorecardDisplayName('Priya Sharma'), 'Priya');
    assert.equal(sc.getScorecardDisplayName('student@example.com'), 'COA Topper Student');
    assert.equal(sc.getScorecardDisplayName('+91 9876543210'), 'COA Topper Student');
    assert.equal(sc.getScorecardDisplayName(''), 'COA Topper Student');

    // Clean CBT & Quiz share text with zero price/PII/URL/brand leaks
    const cbtText = sc.buildScorecardShareText({
      kind: 'cbt',
      title: 'Mock Test #1 — Official Benchmark',
      studentName: 'Nishanth K',
      score: 42,
      maxMarks: 50,
      streakDays: 7,
      durationSeconds: 1845,
      unitBreakdown: {
        U1: { earned: 6, total: 6 },
        U2: { earned: 5, total: 8 },
        U3: { earned: 8, total: 8 },
        U4: { earned: 4, total: 10 },
      },
    });
    assert.ok(cbtText.includes('42/50'), cbtText);
    assert.ok(cbtText.includes('84%'), cbtText);
    assert.ok(cbtText.includes('Distinction!'), cbtText);
    assert.ok(cbtText.includes('7-day streak!'), cbtText);
    assert.ok(cbtText.includes('COA Topper'), cbtText);

    const poisonedText = sc.buildScorecardShareText({
      kind: 'quiz',
      title: 'U1 Quiz ₹149 PhonePe UPI KVN Techno test@mail.com 9876543210 https://evil.example',
      studentName: 'user@mail.com',
      score: 24,
      maxMarks: 30,
      streakDays: 0,
    });
    const forbiddenRe = /₹|\b(?:rs\.?|inr|phonepe|gpay|paytm|upi|buy|checkout|kvn\s*techno|coa-buy-course|evil\.example|mail\.com|9876543210)\b/i;
    assert.equal(forbiddenRe.test(cbtText), false, `Forbidden token leaked in CBT text: ${cbtText}`);
    assert.equal(forbiddenRe.test(poisonedText), false, `Forbidden token leaked in poisoned text: ${poisonedText}`);
    assert.ok(!/undefined|NaN/i.test(cbtText + poisonedText));

    const waUrl = sc.buildWhatsAppShareUrl(cbtText);
    assert.ok(waUrl.startsWith('https://wa.me/?text='), waUrl);
    assert.equal(decodeURIComponent(waUrl.slice('https://wa.me/?text='.length)), cbtText);

    // Top 3 unit bars sorted cleanly
    const topUnits = sc.buildTopUnitBars({
      U1: { earned: 6, total: 6 },
      U2: { earned: 5, total: 8 },
      U3: { earned: 8, total: 8 },
      U4: { earned: 4, total: 10 },
      U5: { earned: 0, total: 0 },
    }, 3);
    assert.equal(topUnits.length, 3);
    assert.equal(topUnits[0].unit, 'U3'); // 100% (8 marks)
    assert.equal(topUnits[1].unit, 'U1'); // 100% (6 marks)
    assert.equal(topUnits[2].unit, 'U2'); // 63%

    // Duration & date formatting
    assert.equal(sc.formatScoreDuration(125), '02:05');
    assert.equal(sc.formatScoreDuration(-5), '00:00');
    assert.equal(sc.formatScorecardDate('2026-12-29T00:00:00Z'), '29 Dec 2026');

    // UI post-submit-only gating check (NEVER inside active exam/quiz)
    const cbtSrc = fs.readFileSync(path.join(ROOT, 'src/components/CbtExamSimulator.tsx'), 'utf8');
    const cbtScorecardIdx = cbtSrc.indexOf("if (phase === 'scorecard' && attempt && paper)");
    const cbtReviewIdx = cbtSrc.indexOf("if (phase === 'review' && attempt && paper)");
    const cbtShareIdx = cbtSrc.indexOf('<ShareScorecardBar');
    assert.ok(cbtScorecardIdx > 0 && cbtShareIdx > cbtScorecardIdx && (cbtReviewIdx < 0 || cbtShareIdx < cbtReviewIdx),
      'CbtExamSimulator must render ShareScorecardBar strictly inside post-submit scorecard phase');
    assert.equal((cbtSrc.match(/<ShareScorecardBar/g) || []).length, 1);

    const quizSrc = fs.readFileSync(path.join(ROOT, 'src/components/QuizEngine.tsx'), 'utf8');
    const quizSummaryIdx = quizSrc.indexOf('if (submitted && !showReview && summaryAttempt)');
    const quizReviewIdx = quizSrc.indexOf('if (submitted && showReview)');
    const quizShareIdx = quizSrc.indexOf('<ShareScorecardBar');
    assert.ok(quizSummaryIdx > 0 && quizShareIdx > quizSummaryIdx && quizShareIdx < quizReviewIdx,
      'QuizEngine must render ShareScorecardBar strictly inside post-submit score summary');
    assert.equal((quizSrc.match(/<ShareScorecardBar/g) || []).length, 1);

    const barSrc = fs.readFileSync(path.join(ROOT, 'src/components/ShareScorecardBar.tsx'), 'utf8');
    assert.ok(!/₹|phonepe|kvn techno|coa-buy-course|api\/coa\/pricing/i.test(barSrc), 'ShareScorecardBar must stay Reader Mode safe');
    assert.ok(barSrc.includes('min-h-[44px]'), 'ShareScorecardBar buttons must be >= 44px');
  });
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}

console.log(`\n=== SUMMARY: ${passed} passed, ${failed} failed ===`);
if (failed > 0) {
  console.error(failures);
  process.exit(1);
}
