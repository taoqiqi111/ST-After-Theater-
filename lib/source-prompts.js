// Read-only extraction of textual entries. Never apply or modify a Tavern preset.
export function presetEntries(preset){
 if(typeof preset==='string'){try{preset=JSON.parse(preset);}catch{return [];}}
 if(!preset||typeof preset!=='object')return [];
 if(!preset.prompts&&preset.data&&typeof preset.data==='object')preset={...preset,...preset.data};
 const rows=[],seen=new Set();
 const add=(name,value,disabled=false)=>{if(typeof value!=='string'||!value.trim()||seen.has(value.trim()))return;seen.add(value.trim());rows.push({name:String(name||'未命名条目'),text:value.trim(),...(disabled?{disabled:true}:{})});};
 const prompts=Array.isArray(preset.prompts)?preset.prompts:Object.values(preset.prompts||{});
 for(const p of prompts){if(!p||p.marker===true)continue;add(p.name||p.identifier,typeof p.content==='string'&&p.content.trim()?p.content:p.prompt??p.text,p.enabled===false||p.disable===true);}
 for(const [key,label] of [['content','系统提示词'],['system_prompt','系统提示词'],['systemPrompt','系统提示词'],['main_prompt','主提示词'],['post_history_instructions','历史后指令'],['wi_format','世界书格式'],['story_string','故事模板'],['system_sequence','系统序列']])add(label,preset[key]);
 return rows;
}
export function worldEntries(book){
 const rows=Object.values(book?.entries||{});
 return rows.filter(x=>typeof x?.content==='string'&&x.content.trim()).map(x=>({name:String(x.comment||x.name||(Array.isArray(x.key)?x.key.join('、'):'')||'未命名条目')+(x.disable?'（原条目关闭）':''),text:x.content.trim(),...(x.disable===true||x.enabled===false?{disabled:true}:{})}));
}
export function selectedText(rows,indices,limit=20000){
 const picked=rows.filter((_,i)=>indices.has(i));const value=picked.map(x=>x.text).join('\n\n');
 if(!value.trim())throw Error('请至少选择一个条目');
 if(value.length>limit)throw Error('选择的内容超过 '+limit+' 字符，请减少条目');
 return value;
}

export async function readNamedPreset(manager,name){
 if(!manager||!name)throw Error('预设管理器不可用');
 if(typeof manager.getCompletionPresetByName==='function'){
  const p=await manager.getCompletionPresetByName(name);
  if(p!=null)return p;
 }
 if(typeof manager.getPresetList==='function'){
  const list=await manager.getPresetList(),n=list?.preset_names,p=list?.presets;
  const i=Array.isArray(n)?n.indexOf(name):n&&Object.hasOwn(n,name)?n[name]:undefined;
  if(i!=null&&i!==-1&&p?.[i]!=null)return p[i];
 }
 if(typeof manager.getCompletionPresetByName!=='function'&&typeof manager.getPresetSettings==='function')return await manager.getPresetSettings(name);
 throw Error('未找到指定预设');
}
