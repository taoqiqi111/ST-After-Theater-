import test from 'node:test';
import assert from 'node:assert/strict';
import {presetEntries,worldEntries,selectedText,readNamedPreset} from '../lib/source-prompts.js';
test('preset text only, skips markers and duplicates',()=>{const rows=presetEntries({prompts:[{name:'Style',content:'short sentences'},{marker:true,content:'marker'},{name:'duplicate',content:'short sentences'}],temperature:0.7});assert.deepEqual(rows,[{name:'Style',text:'short sentences'}]);});
test('world entry extraction and explicit selection',()=>{const rows=worldEntries({entries:{1:{comment:'Style',content:'plain prose'},2:{comment:'Notes',content:'notes',disable:true}}});assert.equal(rows.length,2);assert.equal(selectedText(rows,new Set([0])),'plain prose');assert.throws(()=>selectedText(rows,new Set()));assert.throws(()=>selectedText(rows,new Set([0]),2));});

test('named lookup reads complete preset rather than API settings',async()=>{const wanted={prompts:[{name:'Style',content:'Concise prose'}]};const manager={getCompletionPresetByName:n=>n==='Chosen'?wanted:undefined,getPresetSettings:()=>({temperature:0.7})};assert.deepEqual(presetEntries(await readNamedPreset(manager,'Chosen')),[{name:'Style',text:'Concise prose'}]);});
test('named lookup falls back to indexed list and old API',async()=>{assert.deepEqual(await readNamedPreset({getPresetList:()=>({preset_names:{A:0},presets:[{content:'A'}]})},'A'),{content:'A'});assert.deepEqual(await readNamedPreset({getPresetSettings:()=>({content:'old'})},'B'),{content:'old'});});
