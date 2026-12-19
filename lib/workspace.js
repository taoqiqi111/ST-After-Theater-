export const TASKS={
 theater:{group:'小剧场',label:'自定义演绎',prompt:'根据故事材料创作独立小剧场，不改变正史。'},
 continue:{group:'小剧场',label:'续写分支',prompt:'根据补充材料中的上一次小剧场与故事背景续写独立分支。'},
 component:{group:'外置组件',label:'自定义组件',prompt:'按照用户补充的组件要求输出指定格式。'},
 outline:{group:'剧情管理',label:'剧情大纲',prompt:'根据已发生剧情和人物设定，提出可编辑的后续剧情大纲，区分事实与建议。',history:30},
 direction:{group:'剧情管理',label:'剧情推进',prompt:'给出三个不同的下一步剧情建议，分别深化当下、引入变数、推进转折，不代替用户发送。'},
 director:{group:'剧情管理',label:'导演与节奏',prompt:'分析叙事节奏并提出具体导演建议，不续写正文。'},
 summary:{group:'故事记忆',label:'故事摘要',prompt:'仅总结所给历史中已发生的事实，区分时间、人物、事件、未决线索与不确定信息，不虚构。',history:40},
 relations:{group:'故事记忆',label:'人物关系与演变',prompt:'整理人物关系、双方态度、已知与未知信息、动机变化，注明证据不足处。',history:40},
 timeline:{group:'故事记忆',label:'故事时间线',prompt:'按故事时间整理事件与时间依据，不明确的日期或时长标记未知。',history:40},
 rewrite:{group:'文本管理',label:'文本改写草稿',prompt:'按照补充要求改写目标正文，保留事实和人物设定，只输出草稿，不自动修改聊天。'}
};
const KEY='stAfterTheater.workspace.v3';
export function snapshotHistory(chat,i){return chat.slice(0,i+1).map(m=>[m.send_date||'',m.swipe_id??0,!!m.is_user,!!m.is_system,String(m.mes||'')].reduce((h,v)=>{for(const ch of String(v)+'\u0000')h=Math.imul(h^ch.charCodeAt(0),16777619);return h;},2166136261)>>>0);}
export function sameHistory(chat,snap){if(chat.length<snap.length)return false;return snapshotHistory(chat,snap.length-1).every((v,i)=>v===snap[i]);}
export function createWorkspace(d){
 let dialog=null,selected=null;
 function read(){try{return JSON.parse(localStorage.getItem(KEY)||'{}')||{};}catch{return {};}}
 function write(data){localStorage.setItem(KEY,JSON.stringify(data));}
 function add(chat,record){const data=read();const bucket=data[chat]||{items:[],memory:null};bucket.items.unshift(record);if(bucket.items.length>100){const remove=bucket.items.findLastIndex(x=>!x.favorite&&x.id!==bucket.memory);if(remove>=0)bucket.items.splice(remove,1);}data[chat]=bucket;write(data);}
 function getMemory(chat,history,i){const b=read()[chat];const item=b?.items?.find(x=>x.id===b.memory);return item&&item.floor<=i&&sameHistory(history,item.history)?item.text:'';}
 function close(){dialog?.close();dialog?.remove();dialog=null;}
 function exportText(text,name){const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 function open(i){
  if(dialog)return;
  const c=d.ctx(),chat=d.chatKey(c);if(!chat||i==null||i<0){d.say('warning','请先选择有效 AI 楼层');return;}
  const session=d.getSession(),dlg=d.el('dialog','at-workspace');dialog=dlg;selected=null;
  const head=d.el('header','at-ws-head');head.append(d.el('strong','','余韵 · 综合工作台'),d.button('关闭',close));
  const info=d.el('small','','目标：第 '+(i+1)+' 楼 · 仅手动生成，不自动修改正文');
  const status=d.el('div','at-ws-status','就绪'), groups=d.el('div','at-ws-groups'), extra=d.el('textarea','text_pole');extra.placeholder='临时指令 / 组件格式 / 续写要求';extra.rows=3;
  const checks=new Map();for(const [key,spec] of Object.entries(TASKS)){let section=groups.querySelector('[data-group="'+spec.group+'"]');if(!section){section=d.el('details','at-ws-group');section.dataset.group=spec.group;section.append(d.el('summary','',spec.group));groups.append(section);}const label=d.el('label','at-ws-task');const box=d.el('input');box.type='checkbox';checks.set(key,box);label.append(box,d.el('span','',spec.label));section.append(label);}
  const history=d.el('select','text_pole'), result=d.el('pre','at-ws-result'), actions=d.el('div','at-ws-actions');let running=false;
  function refresh(){const b=read()[chat]||{items:[]};const items=b.items;history.replaceChildren(...items.map(x=>{const option=d.el('option','',(x.favorite?'★ ':'')+(TASKS[x.task]?.label||x.task)+' · 第'+(x.floor+1)+'楼'+(sameHistory(d.ctx().chat,x.history)?'':' · 已失效'));option.value=x.id;return option;}));selected=items.find(x=>x.id===selected?.id)||items[0]||null;history.value=selected?.id||'';result.textContent=selected?.text||'暂无结果';}
  history.onchange=()=>{selected=read()[chat]?.items.find(x=>x.id===history.value)||null;refresh();};
  async function run(batch){if(running||d.getBusy()||d.isGenerating())return;running=true;status.textContent='生成中…';try{const rows=await d.run(i,null,'',batch);selected=rows.at(-1);status.textContent='完成 '+rows.length+' 项';}catch(e){status.textContent=String(e.message||e);}finally{running=false;if(dialog===dlg&&d.getSession()===session)refresh();}}
  actions.append(d.button('运行选中任务',()=>{const batch=[...checks].filter(([,v])=>v.checked).map(([task])=>({task,extra:extra.value}));if(!batch.length){status.textContent='请选择任务';return;}run(batch);}),d.button('停止任务',()=>{if(running)d.stop();}),d.button('续写此结果',()=>{if(selected)run([{task:'continue',extra:selected.text+'\n'+extra.value}]);}),d.button('收藏 / 取消',()=>{if(!selected)return;const data=read(),item=data[chat].items.find(x=>x.id===selected.id);item.favorite=!item.favorite;write(data);refresh();}),d.button('设为故事档案',()=>{if(!selected||!['summary','relations','timeline'].includes(selected.task)||!sameHistory(d.ctx().chat,selected.history)){status.textContent='请选择有效的记忆结果';return;}if(!confirm('将此结果作为独立生成的参考档案？仍需在设置开启档案引用。'))return;const data=read();data[chat].memory=selected.id;write(data);status.textContent='档案已确认';}),d.button('导出结果 TXT',()=>{if(selected)exportText(selected.text,'余韵-'+selected.task+'.txt');}),d.button('导出聊天 TXT',()=>{exportText(d.ctx().chat.filter(x=>!x.is_system).map(x=>(x.name||'')+'\n'+String(x.mes||'')).join('\n\n'),'余韵-聊天.txt');}),d.button('写入输入框',()=>{if(!selected)return;const input=document.querySelector('#send_textarea');if(input&&confirm('将结果写入输入框（不发送）？')){input.value=selected.text;input.dispatchEvent(new Event('input',{bubbles:true}));close();}}),d.button('删除结果',()=>{if(!selected||!confirm('删除此工作台结果？'))return;const data=read(),b=data[chat];b.items=b.items.filter(x=>x.id!==selected.id);if(b.memory===selected.id)b.memory=null;write(data);selected=null;refresh();}));
  dlg.append(head,info,groups,extra,actions,status,history,result);document.body.append(dlg);dlg.addEventListener('close',()=>{if(dialog===dlg)dialog=null;dlg.remove();},{once:true});refresh();dlg.showModal();
 }
 return {open,close,add,getMemory};
}
