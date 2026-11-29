const { test } = require('node:test');
const assert = require('node:assert/strict');
const { AssessmentController } = require('../dist/assessment.controller');

test('transcribes the submitted audio, scores its content and rejects ungradable responses', async t => {
  const previous = process.env.OPENAI_API_KEY;
  t.after(() => { if (previous === undefined) delete process.env.OPENAI_API_KEY; else process.env.OPENAI_API_KEY = previous; });
  const controller = new AssessmentController();
  const audio = { buffer: Buffer.from('fixture'), mimetype: 'audio/mp4' };
  const question = 'Tell me about yourself.';
  delete process.env.OPENAI_API_KEY;
  await assert.rejects(controller.assess(audio, question), { status: 503 });
  process.env.OPENAI_API_KEY = 'test-only';
  const transcript = 'I built an app.';
  let silence = true;
  let invalidGrade = false;
  const fetch = t.mock.method(global, 'fetch', async (url, options) => {
    if (url.endsWith('/audio/transcriptions')) {
      assert.equal(await options.body.get('file').text(), 'fixture');
      return Response.json({ text: transcript, segments: [{ no_speech_prob: silence ? 1 : 0 }] });
    }
    const prompt = JSON.parse(options.body).messages[1].content;
    assert.deepEqual(JSON.parse(prompt), { question, transcript });
    return Response.json({ choices: [{ message: { content: JSON.stringify({
      relevance: invalidGrade ? 5 : 3, detail: 1, clarity: 2, reason: 'Lý do', suggestion: 'Gợi ý',
    }) } }] });
  });
  await assert.rejects(controller.assess(audio, question), { status: 422 });
  assert.equal(fetch.mock.callCount(), 1);
  silence = false;
  assert.deepEqual(await controller.assess(audio, question), { score: 6, transcript, reason: 'Lý do', suggestion: 'Gợi ý' });
  invalidGrade = true;
  await assert.rejects(controller.assess(audio, question), { status: 502 });
});
