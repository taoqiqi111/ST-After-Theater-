// Parse an embedded character-book as a read-only reference archive.
export function readCardArchive(raw,filename){
 if(!/\.json$/i.test(filename))return null;
 const obj=JSON.parse(String(raw).replace(/^\uFEFF/,''));
 const book=obj?.data?.character_book??obj?.character_book;
 if(!book||!book.entries||typeof book.entries!=='object')return null;
 const entries=Object.values(book.entries).filter(x=>x&&typeof x.content==='string'&&x.content.trim()).map((x,i)=>({
  name:String(x.comment||x.name||x.title||'条目 '+(i+1)),
  text:x.content,
  enabled:x.enabled!==false&&x.disable!==true,
 }));
 if(!entries.length)throw Error('角色卡内嵌世界书没有文本条目');
 return {name:String(book.name||obj?.data?.name||obj?.name||filename),filename,entries};
}

export function selectArchiveEntries(books,selected){
 let offset=0;
 return books.map(book=>({...book,entries:book.entries.filter(()=>selected.has(offset++))})).filter(book=>book.entries.length);
}
