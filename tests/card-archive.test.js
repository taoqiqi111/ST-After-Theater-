import test from 'node:test';
import assert from 'node:assert/strict';
import {readCardArchive} from '../lib/card-archive.js';
test('reads nested character book, including disabled entries',()=>{
 const raw=JSON.stringify({spec:'chara_card_v3',data:{name:'Example',character_book:{entries:[{comment:'Setting',content:'A city'},{comment:'Weather',content:'Rain',enabled:false}]}}});
 assert.deepEqual(readCardArchive(raw,'example.json'),{name:'Example',filename:'example.json',entries:[{name:'Setting',text:'A city',enabled:true},{name:'Weather',text:'Rain',enabled:false}]});
});
test('supports top level map and ignores ordinary component files',()=>{
 assert.equal(readCardArchive(JSON.stringify({character_book:{entries:{one:{name:'Note',content:'Hello',disable:true}}}}),'card.json').entries[0].enabled,false);
 assert.equal(readCardArchive('{"components":[]}','ordinary.json'),null);
 assert.equal(readCardArchive('plain','ordinary.txt'),null);
});
