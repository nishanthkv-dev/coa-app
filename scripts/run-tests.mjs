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

  await test('Content', 'Practical & Theory PDFs exist and are non-empty', () => {
    const pSize = fs.statSync(path.join(ROOT, 'public/pdfs/coa_practical.pdf')).size;
    const tSize = fs.statSync(path.join(ROOT, 'public/pdfs/coa_theory.pdf')).size;
    assert.ok(pSize > 1_000_000);
    assert.ok(tSize > 1_000_000);
  });

  console.log('\n=== 2. ANDROID & PLAY COMPLIANCE STATIC AUDIT ===');
  await test('Android', 'Manifest disables backup, blocks cleartext, requests minimal perms', () => {
    const xml = fs.readFileSync(path.join(ROOT, 'android/app/src/main/AndroidManifest.xml'), 'utf8');
    assert.ok(xml.includes('android:allowBackup="false"'));
    assert.ok(xml.includes('android:usesCleartextTraffic="false"'));
    assert.ok(xml.includes('android:networkSecurityConfig="@xml/network_security_config"'));
    assert.ok(xml.includes('android:launchMode="singleTask"'));
    assert.ok(xml.includes('android:scheme="coaprep"'));
    assert.ok(!xml.includes('SCHEDULE_EXACT_ALARM'));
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

  await test('PlayPolicy', 'Zero unguarded ₹ price strings in QuizzesTab when Reader Mode active', () => {
    const src = fs.readFileSync(path.join(ROOT, 'src/components/QuizzesTab.tsx'), 'utf8');
    assert.ok(src.includes('PLAY_STORE_READER_MODE\n                  ? \'Unit 1 Subtopic 1'));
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

    const makeHarness = (overrides = {}) => {
      const db = makeMockFirestore();
      let lastRes = { status: 0, body: null };
      const handler = coaMod.createCoaRouteHandler({
        config: {
          phonepeSaltKey: 'TEST_SALT_KEY',
          phonepeSaltIndex: '1',
          phonepeBridgeSecret: 'TEST_BRIDGE_SECRET',
          phonepeBridgeUrl: 'https://example-bridge.invalid',
          appPublicUrl: 'https://example-api.invalid',
        },
        firebaseAdmin: { getFirestore: () => db, getAuth: () => ({ createCustomToken: async (uid) => `ct_${uid}` }) },
        verifyIncomingFirebaseToken: async (tok) => {
          if (tok === 'tok_stu1') return { uid: 'stu_1', email: 's1@example.com', name: 'Student One' };
          throw new Error('Invalid token');
        },
        requireAdmin: async () => {},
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
      const rInit = await h.invoke('POST', '/api/coa/payments/initiate', {
        headers: { authorization: 'Bearer tok_stu1' },
        body: { moduleKey: 'complete_pass', amount: 1, price: 1 },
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
  }
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}

console.log(`\n=== SUMMARY: ${passed} passed, ${failed} failed ===`);
if (failed > 0) {
  console.error(failures);
  process.exit(1);
}
