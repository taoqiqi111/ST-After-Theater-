export const TASKS={
 theater:{group:'小剧场',label:'自定义演绎',prompt:'根据故事材料创作独立小剧场，不改变正史。'},
 continue:{group:'小剧场',label:'续写分支',prompt:'根据补充材料中的上一次小剧场与故事背景续写独立分支。'},
 component:{group:'外置组件',label:'自定义组件',prompt:'按照用户补充的组件要求输出指定格式。'},
 rewrite:{group:'文本管理',label:'文本改写草稿',prompt:'按照补充要求改写目标正文，保留事实和人物设定，只输出草稿，不自动修改聊天。'}
};
const KEY='stAfterTheater.workspace.v3';
export function snapshotHistory(chat,i){return chat.slice(0,i+1).map(m=>[m.send_date||'',m.swipe_id??0,!!m.is_user,!!m.is_system,String(m.mes||'')].reduce((h,v)=>{for(const ch of String(v)+'\u0000')h=Math.imul(h^ch.charCodeAt(0),16777619);return h;},2166136261)>>>0);}
export function sameHistory(chat,snap){if(chat.length<snap.length)return false;return snapshotHistory(chat,snap.length-1).every((v,i)=>v===snap[i]);}
export function createWorkspace(d){
 let dialog=null,selected=null;
 function read(){try{return JSON.parse(localStorage.getItem(KEY)||'{}')||{};}catch{return {};}}
 function write(data){localStorage.setItem(KEY,JSON.stringify(data));}
 function add(chat,record){const data=read();const bucket=data[chat]||{items:[]};bucket.items.unshift(record);if(bucket.items.length>100){const remove=bucket.items.findLastIndex(x=>!x.favorite);if(remove>=0)bucket.items.splice(remove,1);}data[chat]=bucket;write(data);}
 function close(){dialog?.close();dialog?.remove();dialog=null;}
 function exportText(text,name){const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 function open(i){
  if(dialog)return;
  const c=d.ctx(),chat=d.chatKey(c);if(!chat||i==null||i<0){d.say('warning','请先选择有效 AI 楼层');return;}
  const session=d.getSession(),dlg=d.el('dialog','at-workspace');dialog=dlg;selected=null;d.theme?.(dlg);
  const head=d.el('header','at-ws-head');head.append(d.el('strong','','余韵 · 综合工作台'),d.button('主题',()=>d.cycleTheme?.()),d.button('关闭',close));
  const info=d.el('small','','目标：第 '+(i+1)+' 楼 · 仅手动生成，不自动修改正文');
  const status=d.el('div','at-ws-status','就绪'), groups=d.el('div','at-ws-groups'), extra=d.el('textarea','text_pole');extra.placeholder='临时指令 / 组件格式 / 续写要求';extra.rows=3;
  const checks=new Map();for(const [key,spec] of Object.entries(TASKS)){let section=groups.querySelector('[data-group="'+spec.group+'"]');if(!section){section=d.el('details','at-ws-group');section.dataset.group=spec.group;section.append(d.el('summary','',spec.group));groups.append(section);}const label=d.el('label','at-ws-task');const box=d.el('input');box.type='checkbox';checks.set(key,box);label.append(box,d.el('span','',spec.label));section.append(label);}
  const history=d.el('select','text_pole'), result=d.el('pre','at-ws-result'), actions=d.el('div','at-ws-actions');let running=false;
  function refresh(){const b=read()[chat]||{items:[]};const items=b.items.filter(x=>Object.hasOwn(TASKS,x.task));history.replaceChildren(...items.map(x=>{const option=d.el('option','',(x.favorite?'★ ':'')+(TASKS[x.task]?.label||x.task)+' · 第'+(x.floor+1)+'楼'+(sameHistory(d.ctx().chat,x.history)?'':' · 已失效'));option.value=x.id;return option;}));selected=items.find(x=>x.id===selected?.id)||items[0]||null;history.value=selected?.id||'';result.textContent=selected?.text||'暂无结果';}
  history.onchange=()=>{selected=read()[chat]?.items.find(x=>x.id===history.value)||null;refresh();};
  async function run(batch){if(running||d.getBusy()||(d.conf().provider==='host'&&d.isGenerating()))return;running=true;status.textContent='生成中…';try{const rows=await d.run(i,null,'',batch);selected=rows.at(-1);status.textContent='完成 '+rows.length+' 项';}catch(e){status.textContent=String(e.message||e);}finally{running=false;if(dialog===dlg&&d.getSession()===session)refresh();}}
  actions.append(d.button('运行选中任务',()=>{const batch=[...checks].filter(([,v])=>v.checked).map(([task])=>({task,extra:extra.value}));if(!batch.length){status.textContent='请选择任务';return;}run(batch);}),d.button('停止任务',()=>{if(running)d.stop();}),d.button('续写此结果',()=>{if(selected)run([{task:'continue',extra:selected.text+'\n'+extra.value}]);}),d.button('收藏 / 取消',()=>{if(!selected)return;const data=read(),item=data[chat].items.find(x=>x.id===selected.id);item.favorite=!item.favorite;write(data);refresh();}),d.button('导出结果 TXT',()=>{if(selected)exportText(selected.text,'余韵-'+selected.task+'.txt');}),d.button('写入输入框',()=>{if(!selected)return;const input=document.querySelector('#send_textarea');if(input&&confirm('将结果写入输入框（不发送）？')){input.value=selected.text;input.dispatchEvent(new Event('input',{bubbles:true}));close();}}),d.button('删除结果',()=>{if(!selected||!confirm('删除此工作台结果？'))return;const data=read(),b=data[chat];b.items=b.items.filter(x=>x.id!==selected.id);write(data);selected=null;refresh();}));
  const shell=d.el('div','at-ws-shell'),body=d.el('div','at-ws-body'),footer=d.el('footer','at-ws-footer'),section=d.el('section','at-ws-output');section.append(d.el('strong','','生成记录'),history,result);body.append(info,groups,extra,section);footer.append(status,actions);shell.append(head,body,footer);dlg.append(shell);document.body.append(dlg);const vv=window.visualViewport;const fit=()=>{const v=window.visualViewport;for(const [k,value] of Object.entries({x:v?.offsetLeft||0,y:v?.offsetTop||0,w:v?.width||innerWidth,h:v?.height||innerHeight}))dlg.style.setProperty('--at-dialog-'+k,Math.max(k==='w'||k==='h'?1:0,value)+'px');};fit();window.addEventListener('resize',fit);vv?.addEventListener('resize',fit);vv?.addEventListener('scroll',fit);dlg.addEventListener('close',()=>{window.removeEventListener('resize',fit);vv?.removeEventListener('resize',fit);vv?.removeEventListener('scroll',fit);if(dialog===dlg)dialog=null;dlg.remove();},{once:true});refresh();dlg.showModal();
 }
 return {open,close,add};
}
