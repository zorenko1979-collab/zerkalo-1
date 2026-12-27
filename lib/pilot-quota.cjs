// Pilot accounting: no personal text or images, only aggregate request counts.
// Fail closed if Redis is not configured or unavailable. Counts are not a dollar budget.
const DAY_LIMIT = 40;
const MONTH_LIMIT = 400;
async function reservePilotCall() {
  const origin = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  const unavailable = {ok:false,status:503,error:'Учёт тестового лимита временно недоступен.'};
  if (!origin || !token) return unavailable;
  const now = new Date().toISOString();
  const day = 'zerkalo:pilot:requests:day:' + now.slice(0,10);
  const month = 'zerkalo:pilot:requests:month:' + now.slice(0,7);
  try {
    const url = new URL(origin);
    if (url.protocol !== 'https:') return unavailable;
    const response = await fetch(url.toString().replace(/\/$/,'')+'/pipeline',{
      method:'POST',
      headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
      body:JSON.stringify([
        ['INCRBY',day,1],['EXPIRE',day,172800],
        ['INCRBY',month,1],['EXPIRE',month,3456000]
      ]),
      signal:AbortSignal.timeout(3000)
    });
    if (!response.ok) return unavailable;
    const results = await response.json();
    if (!Array.isArray(results) || results.length !== 4 || results.some(x=>!x || x.error)) return unavailable;
    const d=Number(results[0].result), m=Number(results[2].result);
    if (!Number.isSafeInteger(d) || d<1 || !Number.isSafeInteger(m) || m<1 ||
        Number(results[1].result)!==1 || Number(results[3].result)!==1) return unavailable;
    // Counters only increase: concurrent requests cannot pass more than either limit.
    if(m>MONTH_LIMIT) return {ok:false,status:429,error:'Месячный лимит запросов тестовой версии исчерпан.'};
    if(d>DAY_LIMIT) return {ok:false,status:429,error:'Суточный лимит запросов тестовой версии исчерпан. Попробуй завтра.'};
    return {ok:true};
  } catch (_) { return unavailable; }
}
module.exports={reservePilotCall};
