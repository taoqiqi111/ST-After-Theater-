import test from 'node:test';
import assert from 'node:assert/strict';
import {presetEntries,worldEntries,selectedText} from '../lib/source-prompts.js';
test('preset text only, skips markers and duplicates',()=>{const rows=presetEntries({prompts:[{name:'Style',content:'short sentences'},{marker:true,content:'marker'},{name:'duplicate',content:'short sentences'}],temperature:0.7});assert.deepEqual(rows,[{name:'Style',text:'short sentences'}]);});
test('world entry extraction and explicit selection',()=>{const rows=worldEntries({entries:{1:{comment:'Style',content:'plain prose'},2:{comment:'Notes',content:'notes',disable:true}}});assert.equal(rows.length,2);assert.equal(selectedText(rows,new Set([0])),'plain prose');assert.throws(()=>selectedText(rows,new Set()));assert.throws(()=>selectedText(rows,new Set([0]),2));});
