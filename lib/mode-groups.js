export function groupModes(components,builtin){
 const groups=new Map([['自带小剧场',Object.entries(builtin)]]);
 for(const x of components||[]){
  if(!x||typeof x.id!=='string'||!x.id||typeof x.prompt!=='string')continue;
  const imported=x.category==='imported'||x.id.startsWith('import-');
  const group=imported?(String(x.group||x.source||'已导入小剧场').trim()||'已导入小剧场'):'自定义组件';
  if(!groups.has(group))groups.set(group,[]);
  groups.get(group).push(['component:'+x.id,String(x.name||x.id)]);
 }
 return [...groups];
}
