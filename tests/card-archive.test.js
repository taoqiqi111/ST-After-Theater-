import test from 'node:test';
import assert from 'node:assert/strict';
import {readCardArchive,selectArchiveEntries} from '../lib/card-archive.js';
test('reads nested character book, including disabled entries',()=>{
 const raw=JSON.stringify({spec:'chara_card_v3',data:{name:'Example',character_book:{entries:[{comment:'Setting',content:'A city'},{comment:'Weather',content:'Rain',enabled:false}]}}});
 assert.deepEqual(readCardArchive(raw,'example.json'),{name:'Example',filename:'example.json',entries:[{name:'Setting',text:'A city',enabled:true},{name:'Weather',text:'Rain',enabled:false}]});
});
test('supports top level map and ignores ordinary component files',()=>{
 assert.equal(readCardArchive(JSON.stringify({character_book:{entries:{one:{name:'Note',content:'Hello',disable:true}}}}),'card.json').entries[0].enabled,false);
 assert.equal(readCardArchive('{"components":[]}','ordinary.json'),null);
 assert.equal(readCardArchive('plain','ordinary.txt'),null);
});

test('selects only checked entries across card boundaries',()=>{const books=[{"name":"日常设定","entries":[{"name":"天气","text":"晴","enabled":true},{"name":"地点","text":"公园","enabled":false}]},{"name":"旅行设定","entries":[{"name":"车站","text":"北站","enabled":true}]}];const picked=selectArchiveEntries(books,new Set([1,2]));assert.equal(picked.length,2);assert.equal(picked[0].entries[0].name,'地点');assert.equal(picked[0].entries[0].enabled,false);assert.equal(picked[1].entries[0].name,'车站');assert.equal(books[0].entries.length,2);assert.deepEqual(selectArchiveEntries(books,new Set()),[]);});
