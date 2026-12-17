import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalise, proseText, readingMinutes, archiveFilter } from '../src/lib/editorial.ts';

test('archive intersects search terms with exact section, tag and publication year', () => {
  const record = {
    text: normalise('Café en el taller'), section: 'workshop', year: '2025', tags: ['café & tea'],
  };
  const filter = archiveFilter(new URLSearchParams('q=TALLER+cafe&section=workshop&year=2025&tag=caf%C3%A9%20%26%20tea'));
  assert.ok(filter(record));
  for (const other of [{text:'cafe'}, {year:'2026'}, {section:'writing'}, {tags:['café']}])
    assert.equal(filter({...record, ...other}), false);
  assert.ok(archiveFilter(new URLSearchParams())(record));
});

test('reading estimates count visible words, ignoring markup, comments and link URLs', () => {
  const text = proseText('<p>First <!-- omitted --> <a href="/page/">word</a></p>');
  assert.equal(text, 'First word');
  assert.equal(readingMinutes('word '.repeat(200), 'en'), 1);
  assert.equal(readingMinutes('palabra '.repeat(201), 'es'), 2);
});

import { relations } from '../src/lib/relations.ts';

test('relations reject missing, draft and self references and deduplicate reciprocal links', () => {
  const a = {id:'writing/a',path:'writing/a',data:{title:'A',related:['workshop/b','workshop/b']}};
  const b = {id:'workshop/b',path:'workshop/b',data:{title:'B',related:['writing/a']}};
  assert.deepEqual(relations([a,b],[]).links(a.id),[{title:'B',href:'/entry/workshop/b/'}]);
  for (const ref of [a.id,'writing/unpublished','book:unknown','https://invalid.example'])
    assert.throws(()=>relations([{...a,data:{title:'A',related:[ref]}}],[]),/Invalid public reference/);
});
