// Diagnostics deliberately never store prompt payloads, response bodies, headers or stack traces.
const KEY='stAfterTheater.diagnostics.v1';
const MAX=200;
export function explainError(error){
 const e=error?.error||error;const status=Number(e?.status||e?.statusCode||e?.response?.status);const text=String(typeof e==='string'?e:e?.message||e?.code||'');
 const code=Number.isInteger(status)&&status>=400&&status<=599?status:Number(text.match(/(?:HTTP|status|code)\s*[:=]?\s*(\d{3})/i)?.[1]);
 const streamHints={CONTENT_FILTERED:'服务明确返回内容过滤标记；本次生成已停止',MODEL_REFUSAL:'模型明确返回拒绝字段；本次生成已停止',STREAM_REASONING_LIMIT:'已达到输出长度上限，全部预算用于推理，未生成正文；提高生成 Token 上限或使用非推理模型',STREAM_UNREADABLE:'响应没有可读取的数据流',STREAM_READ_FAILED:'流式连接读取中断',STREAM_API_ERROR:'HTTP 200 响应内部返回 API 错误',STREAM_REASONING_ONLY:'只收到推理内容，没有正文；检查生成 Token 上限或模型设置',STREAM_INVALID_FORMAT:'流式数据格式异常，无法解析有效正文',STREAM_EMPTY:'API 返回成功但没有正文',STREAM_INCOMPLETE:'流式连接提前结束，缺少结束标记',RESPONSE_JSON_INVALID:'响应不是有效 JSON',OUTPUT_FILTER_EMPTY:'返回内容被排除标签全部清理'};
 for(const [key,hint] of Object.entries(streamHints))if(text.includes(key))return key+' · '+hint;
 if(/^(content_filter|content_policy_violation|safety|responsibleaipolicyviolation)$/i.test(String(e?.code||'')))return 'CONTENT_FILTERED · 服务返回内容限制标记';
 const hints={400:'请求参数错误',401:'鉴权失败，请检查密钥',403:'权限不足或服务拒绝',404:'接口或模型不存在',408:'请求超时',413:'请求体过大',422:'参数校验失败',429:'限流或额度限制',500:'服务内部错误',502:'上游网关错误',503:'服务暂不可用',504:'网关超时'};
 if(hints[code])return 'HTTP '+code+' · '+hints[code];
 if(/abort|取消/i.test(text))return '请求取消';
 if(/timeout|timed out|超时/i.test(text))return '请求超时';
 if(/failed to fetch|network|econn|网络|cors/i.test(text))return '网络连接失败，检查接口地址、网络及跨域设置';
 if(/invalid.*key|unauthor|鉴权/i.test(text))return 'API 鉴权失败';
 if(/quota|balance|额度/i.test(text))return '额度或余额不足';
 if(/model.*not found|模型不存在/i.test(text))return '模型不存在';
 if(/context.length|too many tokens/i.test(text))return '上下文超出模型限制';
 if(/世界书/.test(text))return '世界书读取失败';
 if(/正文|标签/.test(text))return '正文提取或标签配置异常';
 if(/模型名称|返回有效内容|返回为空|API 地址|HTTP 接口|原生请求头|当前组件|存储空间|聊天.*变|未返回模型/.test(text))return text.slice(0,100);
 const name=String(e?.name||'Error').replace(/[^a-zA-Z0-9_]/g,'').slice(0,40);return '未分类错误 · '+name+(code?' · HTTP '+code:'')+'；请检查响应解析阶段日志';
}
export function createDiagnostics({secret,url}){
 let entries=[];try{const saved=JSON.parse(localStorage.getItem(KEY)||'[]');if(Array.isArray(saved))entries=saved.filter(x=>x&&typeof x.message==='string').slice(-MAX);}catch{}
 const listeners=new Set();let timer=null;
 function clean(value){let text=String(value??'');for(const raw of [secret?.(),url?.()])if(raw)text=text.split(String(raw)).join('[已隐藏]');return text.replace(/https?:\/\/[^\s"'<>]+/gi,'[地址已隐藏]').replace(/(?:Bearer\s+|sk-)[A-Za-z0-9_.-]+/gi,'[密钥已隐藏]').replace(/(?:api[_ -]?key|authorization|proxy_password)\s*[:=]\s*[^\s,;]+/gi,'[凭据已隐藏]').slice(0,400);}
 function persist(){timer=null;try{localStorage.setItem(KEY,JSON.stringify(entries));}catch{}}
 function notify(){for(const fn of listeners){try{fn();}catch{}}}
 return {clean,add(level,stage,message){entries.push({time:Date.now(),level,stage:clean(stage),message:clean(message)});if(entries.length>MAX)entries.splice(0,entries.length-MAX);if(timer===null)timer=setTimeout(persist,500);notify();},rows:()=>entries.slice(),clear(){entries=[];if(timer!==null)clearTimeout(timer);persist();notify();},subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn);}};
}
