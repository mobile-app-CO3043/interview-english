const { test } = require('node:test');
const assert = require('node:assert/strict');
const { AssessmentController } = require('../dist/assessment.controller');

test('assesses the submitted audio with Gemini and rejects ungradable responses', async t => {
  const previousKey = process.env.GEMINI_API_KEY;
  const previousModel = process.env.GEMINI_MODEL;
  t.after(() => {
    if (previousKey === undefined) delete process.env.GEMINI_API_KEY; else process.env.GEMINI_API_KEY = previousKey;
    if (previousModel === undefined) delete process.env.GEMINI_MODEL; else process.env.GEMINI_MODEL = previousModel;
  });
  const controller = new AssessmentController();
  const audio = { buffer: Buffer.from('fixture'), mimetype: 'audio/mp4' };
  const question = 'Tell me about yourself.';
  delete process.env.GEMINI_API_KEY;
  await assert.rejects(controller.assess(audio, question), { status: 503 });
  process.env.GEMINI_API_KEY = 'test-only';
  const transcript = 'I built an app.';
  let silence = true;
  let invalidGrade = false;
  const fetch = t.mock.method(global, 'fetch', async (url, options) => {
    assert.ok(url.startsWith('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent'));
    assert.equal(options.headers['x-goog-api-key'], 'test-only');
    const payload = JSON.parse(options.body);
    const parts = payload.contents[0].parts;
    assert.equal(parts[0].inlineData.mimeType, 'audio/mp4');
    assert.equal(Buffer.from(parts[0].inlineData.data, 'base64').toString(), 'fixture');
    assert.deepEqual(JSON.parse(parts[1].text), { question });
    return Response.json({
      candidates: [{
        content: {
          parts: [{
            text: JSON.stringify({
              hasSpeech: !silence,
              transcript: silence ? '' : transcript,
              relevance: invalidGrade ? 5 : 3,
              detail: 1,
              clarity: 2,
              reason: 'Lý do',
              suggestion: 'Gợi ý',
            }),
          }],
        },
      }],
    });
  });
  await assert.rejects(controller.assess(audio, question), { status: 422 });
  assert.equal(fetch.mock.callCount(), 1);
  silence = false;
  assert.deepEqual(await controller.assess(audio, question), { score: 6, transcript, reason: 'Lý do', suggestion: 'Gợi ý' });
  invalidGrade = true;
  await assert.rejects(controller.assess(audio, question), { status: 502 });
});

test('falls back to a lighter Gemini model when the primary model returns 503', async t => {
  const previousKey = process.env.GEMINI_API_KEY;
  t.after(() => { if (previousKey === undefined) delete process.env.GEMINI_API_KEY; else process.env.GEMINI_API_KEY = previousKey; });
  process.env.GEMINI_API_KEY = 'test-only';
  const controller = new AssessmentController();
  const audio = { buffer: Buffer.from('fixture'), mimetype: 'audio/mp4' };
  const calledModels = [];
  t.mock.method(global, 'fetch', async url => {
    const match = url.match(/models\/([^:]+):generateContent/);
    calledModels.push(match[1]);
    if (calledModels.length === 1) {
      return new Response(JSON.stringify({ error: { code: 503, status: 'UNAVAILABLE' } }), { status: 503 });
    }
    return Response.json({
      candidates: [{
        content: {
          parts: [{
            text: JSON.stringify({
              hasSpeech: true,
              transcript: 'I work on mobile apps.',
              relevance: 3,
              detail: 2,
              clarity: 2,
              reason: 'Lý do',
              suggestion: 'Gợi ý',
            }),
          }],
        },
      }],
    });
  });
  const result = await controller.assess(audio, 'What do you do?');
  assert.deepEqual(calledModels, ['gemini-3.5-flash-lite', 'gemini-3.8-flash']);
  assert.deepEqual(result, {
    score: 7,
    transcript: 'I work on mobile apps.',
    reason: 'Lý do',
    suggestion: 'Gợi ý',
  });
});
