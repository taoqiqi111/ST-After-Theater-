export function extractStreamDelta(payload) {
 const c=payload?.choices?.[0]||{};
 const value=c.delta?.content??c.message?.content??c.text??payload?.output_text??'';
 return typeof value==='string'?value:Array.isArray(value)?value.map(x=>typeof x==='string'?x:typeof x?.text==='string'?x.text:'').join(''):'';
}
function streamError(code,detail=''){return Object.assign(new Error(code+(detail?' · '+detail:'')),{code});}
export async function readOpenAiStream(response,onDelta=()=>{},onStats=()=>{}){
 if(!response?.body?.getReader)throw streamError('STREAM_UNREADABLE');
 const reader=response.body.getReader(),decoder=new TextDecoder();let buffer='',full='',events=0,invalid=0,reasoning=0,finish='',doneMarker=false,refusal=false;
 function consume(raw){
  const line=raw.trim();if(!line||line.startsWith(':')||line.startsWith('event:')||line.startsWith('id:')||line.startsWith('retry:'))return;
  const data=line.startsWith('data:')?line.slice(5).trim():line;
  if(data==='[DONE]'){doneMarker=true;return;}
  let p;try{p=JSON.parse(data);}catch{invalid++;return;}events++;
  if(p?.error)throw streamError('STREAM_API_ERROR',String(p.error?.code||p.error?.type||'unknown').replace(/[^a-zA-Z0-9_-]/g,'').slice(0,48));
  const c=p?.choices?.[0];if(c?.finish_reason)finish=String(c.finish_reason).replace(/[^a-zA-Z0-9_-]/g,'').slice(0,40);
  if(c?.delta?.reasoning_content||c?.delta?.reasoning)reasoning++;if(c?.delta?.refusal||c?.message?.refusal)refusal=true;
  const delta=extractStreamDelta(p);if(delta){full+=delta;onDelta(delta,full);}
 }
 function flush(final=false){const lines=buffer.split(/\r?\n/);buffer=final?'':lines.pop()||'';for(const line of lines){consume(line);if(doneMarker)break;}}
 try{
  while(!doneMarker){let packet;try{packet=await reader.read();}catch(e){if(e?.name==='AbortError')throw e;throw streamError('STREAM_READ_FAILED',e?.name||'Error');}if(packet.done){buffer+=decoder.decode();flush(true);break;}buffer+=decoder.decode(packet.value,{stream:true});flush();if(buffer.length>2000000)throw streamError('STREAM_INVALID_FORMAT');}
  if(/^(content_filter|safety)$/i.test(finish))throw streamError('CONTENT_FILTERED');if(refusal)throw streamError('MODEL_REFUSAL');
  if(!full.trim())throw streamError(reasoning?(finish==='length'?'STREAM_REASONING_LIMIT':'STREAM_REASONING_ONLY'):invalid?'STREAM_INVALID_FORMAT':'STREAM_EMPTY');
  if(!doneMarker&&!finish)throw streamError('STREAM_INCOMPLETE');
  return full;
 }finally{onStats({events,invalid,reasoning,finish,doneMarker,chars:full.length});try{if(doneMarker)await reader.cancel();}catch{}try{reader.releaseLock();}catch{}}
}
