const assert = require('node:assert/strict');
global.window = global;
require('./lessons.js');
const previous = lessons.slice();
require('./exercises.js');

assert.equal(lessons.length,30);
assert.equal(new Set(lessons.map(l=>l.title)).size,30);
const keys = new Set();
const prompts = new Set();
for (const [id,lesson] of lessons.entries()) {
  assert.equal(lesson.id,id);
  assert.ok(lesson.rule && lesson.formula && lesson.example);
  assert.equal(lesson.questions.length,20);
  for (const kind of ['order','audio','rewrite','gap','error']) {
    const group=lesson.questions.filter(q=>q.k===kind);
    assert.equal(group.length,4);
    if (id<12) {
      assert.equal(group[0].key,id+'-'+kind);
      const old=previous[id][kind==='order'?'example':kind];
      assert.ok(old.includes(group[0].answers[0]));
    }
  }
  for (const {key,k,question,answers} of lesson.questions) {
    assert.ok(answers.length && answers.every(a=>a.trim()),key);
    const prompt=question||answers[0];
    assert.ok(!prompts.has(prompt),prompt);
    assert.ok(!keys.has(key),key);
    prompts.add(prompt);
    keys.add(key);
    if(k==='gap') assert.equal(question.split('____').length,2);
    if(k==='error') assert.ok(question && !answers.includes(question));
    if(k==='rewrite') assert.ok(question.includes('→'));
  }
}
assert.equal(keys.size,600);
console.log('30 topics, 600 distinct prompts, 60 original progress keys OK');

global.VB={};
require('./translation.js');
const translations=VB.translationItems(lessons);
assert.equal(translations.length,120);
assert.equal(new Set(translations.map(q=>q.question)).size,120);
assert.equal(new Set(translations.map(q=>q.key)).size,120);
for(const q of translations){
  assert.ok(q.question?.trim()&&!keys.has(q.key),q.key);
  assert.ok(q.answers.every(a=>a.trim()&&!a.includes('undefined')),q.key);
}
console.log('120 Vietnamese prompts with independent progress keys OK');
