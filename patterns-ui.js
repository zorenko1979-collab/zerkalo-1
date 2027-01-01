(() => {
  // Refuse oversized periods explicitly rather than silently discarding older records.
  const tr=window.ZerkaloI18n.t;
  const MAX_ENTRIES = 500;
  const MAX_TEXT = 120000;
  const validTime = t => t !== null && t !== undefined && t !== '' &&
    Number.isFinite(Number(t)) && Number(t)>0 &&
    Math.abs(Number(t)) <= 8640000000000000;

  function shift(date, unit, count) {
    const d = new Date(date);
    if (unit === 'month') {
      const day = d.getDate();
      d.setDate(1);
      d.setMonth(d.getMonth() + count);
      const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
      d.setDate(Math.min(day, last));
    } else {
      d.setDate(d.getDate() + count);
    }
    return d;
  }

  function range(unit, count, compare = false, now = new Date()) {
    const end = new Date(now);
    end.setHours(0,0,0,0);
    end.setDate(end.getDate()+1);
    if (unit === 'all') return [{start:null,end:+end}];
    const start = shift(end, unit, -count);
    const periods = [{start:+start,end:+end}];
    if (compare) periods.push({start:+shift(start, unit, -count),end:+start});
    return periods;
  }

  function parseOtherLanguages(message,now){
    const q=message.toLowerCase();
    const en=/\b(compare|comparison|patterns?|analyse|analyze|changes?|recurr|trend)\b/.test(q);
    const uk=/закономірност|порівн|зістав|проаналіз|аналіз|повторю|змін(и|илось|илися)/.test(q);
    if(!en&&!uk)return null;
    const temporal=en?/\b(previous|earlier|prior|before|past|changes?|versus)\b/.test(q):/попередн|раніш|минул|змін|проти/.test(q);
    const compareVerb=en?/\b(compare|comparison|changes?|versus)\b/.test(q):/порівн|зістав|змін/.test(q);
    const source=en?/\b(journal|diary|conversation|messages?)\b/.test(q):/щоденник|розмов|спілкуван|повідомлен/.test(q);
    const compare=compareVerb&&(!source||temporal);
    if(en?/\b(all time|entire (history|period)|all (my )?(entries|records))\b/.test(q):/за\s+весь\s+час|за\s+весь\s+період|усі\s+записи|всі\s+записи|всю\s+історію/.test(q)){
      return compare&&temporal?null:range('all',1,false,now);
    }
    const m=en?q.match(/\b(?:last|past|previous|over the last)\s+(?:(\d{1,3}|one|two|three|four|five|six|seven|eight|nine|ten|twelve)\s+)?(days?|weeks?|months?)\b/):q.match(/(?:останн[а-яіїєґ]*|минул[а-яіїєґ]*|за)\s+(?:(\d{1,3}|один|одну|два|дві|три|чотири|п'ять|шість|сім|вісім|дев'ять|десять|дванадцять)\s+)?(день|дні|днів|тиж[а-яіїєґ]*|місяц[а-яіїєґ]*)/);
    if(!m)return null;
    if((en?/\b(?:with|and|versus|to)\s+(?:(?:the|last|previous)\s+)*\d+\s+(days?|weeks?|months?)\b/:/(?:з|і|та|проти)\s+(?:останн[а-яіїєґ]*|попередн[а-яіїєґ]*)?\s*\d+\s+(?:дн[а-яіїєґ]*|тиж[а-яіїєґ]*|місяц[а-яіїєґ]*)/).test(q.slice(m.index+m[0].length)))return null;
    const words={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,twelve:12,один:1,одну:1,два:2,дві:2,три:3,чотири:4,"п'ять":5,шість:6,сім:7,вісім:8,"дев'ять":9,десять:10,дванадцять:12};
    let n=m[1]?(words[m[1]]||Number(m[1])):1;
    const unit=/^(month|місяц)/.test(m[2])?'month':'day';
    if(/^(week|тиж)/.test(m[2]))n*=7;
    return Number.isInteger(n)&&n>=1&&n<=(unit==='month'?12:366)?range(unit,n,compare,now):null;
  }
  function parse(message, now = new Date()) {
    const localized = parseOtherLanguages(message,now);
    if(localized)return localized;
    const q = message.toLowerCase().replace(/ё/g,'е');
    const comparisonVerb = /сравн|сопостав|(?:что|как) (?:изменил|поменял)|разниц/.test(q);
    const analysisIntent = /закономерност|анализ|повторя|динамик/.test(q);
    const sourceComparison = /дневник|сообщени|общени|разговор/.test(q);
    const temporalComparison = /предыдущ|предшеств|прошл|раньше|прежде|изменил|поменял|разниц|против/.test(q);
    // Comparing diary and conversation is not the same as comparing calendar periods.
    const compare = comparisonVerb && (!sourceComparison || temporalComparison);
    if (!comparisonVerb && !analysisIntent) return null;
    if (/за\s+(?:все\s+время|весь\s+период)|все\s+записи|всю\s+историю|всем\s+периоде/.test(q)) {
      return temporalComparison && comparisonVerb ? null : range('all',1,false,now);
    }
    const m = q.match(/(?:последн[а-я]*|прошедш[а-я]*|за)\s+(?:(\d{1,3}|один|одну|два|две|три|четыре|пять|шесть|семь|восемь|девять|десять|двенадцать)\s+)?(день|дня|дней|недел[а-я]*|месяц[а-я]*)/);
    if (!m) return null;
    // If the request names multiple explicit ranges, do not silently choose one.
    if (/(?:с|и|против)\s+(?:последн[а-я]*|предыдущ[а-я]*|прошл[а-я]*)?\s*\d+\s+(?:дн[а-я]*|недел[а-я]*|месяц[а-я]*)/.test(q.slice(m.index+m[0].length))) return null;
    const words = {один:1,одну:1,два:2,две:2,три:3,четыре:4,пять:5,шесть:6,семь:7,восемь:8,девять:9,десять:10,двенадцать:12};
    let count = m[1] ? (words[m[1]] || Number(m[1])) : 1;
    const unit = m[2].startsWith('месяц') ? 'month' : 'day';
    if (m[2].startsWith('недел')) count *= 7;
    if (!Number.isInteger(count) || count < 1 || count > (unit === 'month' ? 12 : 366)) return null;
    return range(unit,count,compare,now);
  }

  const indexOfPeriod = (t, periods) => periods.findIndex(p =>
    (p.start === null || Number(t) >= p.start) && Number(t) < p.end);
  const prettyDate = t => new Date(Number(t)).toLocaleDateString(window.ZerkaloI18n.locale(),{day:'2-digit',month:'2-digit',year:'numeric'});
  const completedLabel = t => tr('Анализ выполнен:')+' '+new Date(t).toLocaleString(window.ZerkaloI18n.locale(),{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  const periodLabel = p => p.start === null ? tr('Всё время') :
    prettyDate(p.start) + ' — ' + prettyDate(p.end-1);
  function analysedPeriodLabel(p,notes){
    if(p.start!==null)return periodLabel(p);
    const dates=notes.filter(n=>validTime(n.t)).map(n=>Number(n.t));
    if(!dates.length)return periodLabel(p);
    const first=prettyDate(Math.min(...dates)),last=prettyDate(Math.max(...dates));
    return periodLabel(p)+' · '+(first===last?first:first+' — '+last);
  }
  function analysisMeta(t,notes,periods){
    return completedLabel(t)+'\n'+tr('Период анализа')+': '+periods.map((p,i)=>
      (periods.length===2?(i?tr('Предыдущий: '):tr('Текущий: ')):'')+analysedPeriodLabel(p,notes)).join(' · ');
  }
  const counts = (notes, periods) => periods.map((p,i) =>
    notes.filter(e => indexOfPeriod(e.t,periods) === i).length);
  const sourceName = source => source==='chat'?tr('Собеседник'):tr('Дневник');
  const sourceCounts = notes => ({
    diary:notes.filter(n=>n.source!=='chat').length,
    chat:notes.filter(n=>n.source==='chat').length
  });
  const summary = (notes, periods) => periods.map((p,i)=>{
    const c=sourceCounts(notes.filter(e=>indexOfPeriod(e.t,periods)===i));
    return (periods.length===2?(i?tr('Предыдущий: '):tr('Текущий: ')):'')+
      periodLabel(p)+' · '+tr('дневник: ')+c.diary+' · '+tr('сообщения: ')+c.chat;
  }).join('\n');
  const undatedNote = n => n>0?
    '\n'+tr('Старые сообщения без дат сохранены, но не участвуют в анализе по времени.'):'';
  const consentText = notes => {
    const c=sourceCounts(notes);
    return tr('Передать выбранные данные в OpenAI для анализа?')+'\n'+tr('Дневник: ')+c.diary+'; '+tr('твои сообщения из Собеседника: ')+c.chat+'.\n'+tr('Исходные записи не изменятся. Запрос использует платный API.');
  };

  function issue(notes, periods) {
    if (notes.length > MAX_ENTRIES || notes.reduce((n,e)=>n+e.text.length,0)>MAX_TEXT)
      return tr('Слишком много данных для одного анализа (максимум 500 записей и сообщений, 120 000 символов). Выбери меньший период. История сохранена без сокращения.');
    const n = counts(notes,periods);
    if (periods.length === 2 && n.some(x=>x<2) && n[0]<3)
      return tr('Пока мало записей для сравнения. Выбери более длинный период, чтобы я мог заметить изменения.')+'\n'+summary(notes,periods);
    if (notes.length < 3)
      return tr('Пока мало данных: '+notes.length+' записей и сообщений. Нужно хотя бы три.')+'\n'+summary(notes,periods);
    return '';
  }

  async function snapshot(entries, periods, includeDescriptions, canRead) {
    const selected = entries.filter(e => e && validTime(e.t) &&
      Number(e.t) <= Date.now() &&
      indexOfPeriod(e.t,periods) >= 0 &&
      ((typeof e.text === 'string' && e.text.trim()) || (includeDescriptions && e.photoId)));
    if (selected.length > MAX_ENTRIES)
      throw new Error('В выбранных периодах слишком много записей для одного анализа. Выбери меньший период.');
    const notes = [];
    for (const e of selected) {
      if (!canRead()) throw new Error('Доступ к дневнику отключён.');
      let text = typeof e.text === 'string' ? e.text.trim() : '';
      if (includeDescriptions && e.photoId) {
        const description = await window.ZerkaloPhotoAnalysis?.getDescription(e.photoId);
        if (typeof description === 'string' && description.trim()) {
          text += (text ? '\n' : '') + '[Сохранённое описание фото от ИИ, может ошибаться]: ' + description.trim();
        }
      }
      if (text) notes.push({t:Number(e.t),text,source:'diary'});
    }
    if (!canRead()) throw new Error('Доступ к дневнику отключён.');
    const archive=await window.ZerkaloConversationArchive.read();
    if (!canRead()) throw new Error('Доступ к дневнику отключён.');
    for(const turn of archive.turns){
      if(turn.analysis||!validTime(turn.t)||turn.t>Date.now()||
        indexOfPeriod(turn.t,periods)<0||typeof turn.user!=='string'||!turn.user.trim())continue;
      // Only the person's words are evidence. AI replies are stored locally, not sent for analysis.
      notes.push({t:turn.t,text:turn.user.trim(),source:'chat'});
    }
    return {notes:notes.sort((a,b)=>a.t-b.t),undated:archive.undated};
  }

  const allowed = () => document.getElementById('diaryAccess')?.checked === true;

  async function request(notes, periods, question = '', canSend = () => true) {
    const body = JSON.stringify({
      entries:notes, consent:true, periods, question:question.slice(0,1500),
      interfaceLanguage:window.ZerkaloI18n.lang(),
      timeZone:Intl.DateTimeFormat().resolvedOptions().timeZone
    });
    const send = () => {
      if (!canSend()) throw new Error('Доступ к дневнику отключён.');
      return window.ZerkaloAccount.request('/api/chat/patterns',{
        method:'POST',credentials:'same-origin',cache:'no-store',
        headers:{'Content-Type':'application/json'},body
      });
    };
    const response = await send();
    const data = await response.json().catch(()=>({}));
    if (!response.ok) throw new Error(data.error || 'Сервер не ответил');
    if (!Array.isArray(data.patterns)) throw new Error('Некорректный ответ сервера');
    if (!canSend()) throw new Error('Доступ к дневнику отключён.');
    return data;
  }

  function unpack(data,notes,periods){
    const comparison=periods.length===2;
    const countsByPeriod=counts(notes,periods);
    const insights=data.patterns.slice(0,3);
    const fresh=comparison&&!insights.length&&Array.isArray(data.currentPatterns)?data.currentPatterns.slice(0,2):[];
    let intro='';
    if(comparison&&!insights.length){
      intro=countsByPeriod[1]<3||countsByPeriod[0]>2*countsByPeriod[1]
        ? 'За текущий период у меня '+countsByPeriod[0]+' записей и сообщений, а за предыдущий — '+countsByPeriod[1]+'. По ним пока нельзя уверенно сказать, что изменилось.'
        : 'Я пока не вижу изменения между этими периодами, которое мог бы подтвердить твоими записями.';
      intro=tr(intro); if(!fresh.length)intro+=' '+tr('Попробуй взять более длинный период.');
    }else if(!insights.length){
      intro=periods[0].start===null
        ? 'Пока не вижу достаточно обоснованных связей. Продолжай записывать наблюдения — со временем могут появиться новые связи.'
        : 'Пока не вижу достаточно обоснованных связей. Попробуй выбрать более длинный период или вернуться к анализу позже.';
    }else if(comparison&&Math.max(...countsByPeriod)>2*Math.min(...countsByPeriod)){
      intro='В этих периодах очень разное количество записей, поэтому сравнение пока предварительное.';
    }
    return {insights:insights.length?insights:fresh,fresh:fresh.length>0,intro:tr(intro)};
  }
  const findingKind = p => ({recurring:'Повторяющееся наблюдение',connection:'Возможная связь',comparison:'Сопоставление периодов'})[p.kind]||'';
  function formatFinding(p){
    const evidence=[...new Set(p.evidence.map(e=>sourceName(e.source)+' '+new Date(e.date).toLocaleString(window.ZerkaloI18n.locale())))].join('; ');
    return (findingKind(p)?tr(findingKind(p))+'\n':'')+(p.title?p.title+'\n':'')+p.observation+
      (p.uncertainty?'\n'+tr('Что пока неясно: ')+p.uncertainty:'')+
      (p.reflection?'\n'+p.reflection:'')+
      '\n'+tr('Основания: ')+evidence;
  }
  function analysisText(data,notes,periods,undated,analysedAt=Date.now()){
    const view=unpack(data,notes,periods);
    return [analysisMeta(analysedAt,notes,periods),summary(notes,periods)+undatedNote(undated),
      tr(view.intro),view.fresh?tr('Что я замечаю сейчас (не сравнение с прошлым)'):'',
      ...view.insights.map(formatFinding)].filter(Boolean).join('\n\n');
  }
  async function analyseChat(message, entries, periods) {
    if (!allowed()) return tr('Для анализа дневника в разговоре включи «Доступ ИИ к дневнику и медиа» в настройках. Можно также запустить анализ отдельно во вкладке «Закономерности».');
    const {notes,undated} = await snapshot(entries,periods,true,allowed);
    const problem = issue(notes,periods);
    if (problem) return problem+undatedNote(undated);
    if(sourceCounts(notes).chat>0&&!confirm(consentText(notes)))return tr('Анализ отменён.');
    const data = await request(notes,periods,message,allowed);
    if (!data) return tr('Анализ отменён.');
    return analysisText(data,notes,periods,undated);
  }

  window.ZerkaloDiaryAnalysis = Object.freeze({parse,range,summary,issue,indexOfPeriod,analyseChat});

  const button = document.getElementById('patterns');
  const result = document.getElementById('result');
  if (!button || !result || document.getElementById('pattern-period')) return;
  const el = (tag,value,cls) => {
    const node=document.createElement(tag);
    if(value) node.textContent=value;
    if(cls) node.className=cls;
    return node;
  };

  const label=el('label','Период анализа');
  label.htmlFor='pattern-period';
  label.style.display='block';
  const period=el('select');
  period.id='pattern-period';
  period.style.cssText='display:block;width:100%;margin:8px 0 12px;padding:12px;border:1px solid #59635d;border-radius:14px;background:#1a1c1f;color:#fff;font:inherit;';
  for(const [value,title] of [['7','Последние 7 дней'],['30','Последние 30 дней'],['90','Последние 3 месяца'],['all','Всё время']]){
    const option=el('option',title);
    option.value=value;
    period.append(option);
  }
  period.value='30';
  const compare=el('input');
  compare.type='checkbox';
  compare.id='pattern-compare';
  const compareLabel=el('label');
  compareLabel.htmlFor=compare.id;
  compareLabel.style.cssText='display:flex;align-items:center;gap:8px;margin:0 0 12px;min-height:36px;cursor:pointer';
  compareLabel.append(compare,el('span','Сравнить с предыдущим периодом'));
  const rangeInfo=el('div','','small');
  rangeInfo.style.cssText='white-space:pre-line;margin:0 0 10px';
  const selectedPeriods=()=>period.value==='all'?range('all',1):
    period.value==='90'?range('month',3,compare.checked):range('day',Number(period.value),compare.checked);
  const sourceInfo=el('div','Дневник и твои сообщения из Собеседника','small');
  sourceInfo.style.cssText='margin:0 0 12px';
  button.before(label,period,compareLabel,rangeInfo,sourceInfo);
  button.onclick=null;
  result.setAttribute('aria-live','polite');
  result.replaceChildren();

  function show(message){
    const card=el('div',message,'pattern');
    card.style.whiteSpace='pre-line';
    result.replaceChildren(card);
  }
  function refresh(reset=true){
    if(period.value==='all') compare.checked=false;
    compare.disabled=period.value==='all';
    rangeInfo.textContent=selectedPeriods().map((p,i)=>
      (compare.checked?(i?tr('Предыдущий: '):tr('Текущий: ')):'')+periodLabel(p)).join('\n');
    button.textContent=compare.checked?'Сравнить периоды':'Найти закономерности';
    if(reset)result.replaceChildren();
  }
  let lastAnalysisMeta=null;
  document.addEventListener('zerkalo:language',()=>{
    refresh(false);
    if(lastAnalysisMeta?.node.isConnected){
      const {node,analysedAt,notes,periods}=lastAnalysisMeta;
      node.textContent=analysisMeta(analysedAt,notes,periods);
    }
  });
  period.addEventListener('change',refresh);
  compare.addEventListener('change',refresh);
  refresh();

  async function analyse(){
    let entries;
    try{
      entries=JSON.parse(window.ZerkaloStorage.getItem('zerkalo1_entries')||'[]');
      if(!Array.isArray(entries)) throw new Error();
    }catch(_){
      show('Не удалось прочитать дневник. Записи не изменены.');
      return;
    }
    const periods=selectedPeriods();
    const accepted=allowed();
    const canSend=()=>!accepted||allowed();
    button.disabled=true;
    period.disabled=true;
    compare.disabled=true;
    try{
      show('ЗЕРКАЛО подготавливает записи…');
      const {notes,undated}=await snapshot(entries,periods,accepted,canSend);
      const problem=issue(notes,periods);
      if(problem){show(problem+undatedNote(undated));return;}
      if((!accepted||sourceCounts(notes).chat>0)&&!confirm(consentText(notes))){
        show('Анализ отменён.');return;
      }
      show(compare.checked?'ЗЕРКАЛО сравнивает периоды…':'ЗЕРКАЛО ищет связи между записями…');
      const data=await request(notes,periods,'',canSend);
      if(!data){show('Анализ отменён.');return;}
      const analysedAt=Date.now();
      const view=unpack(data,notes,periods);
      const numbers=counts(notes,periods);
      const sourceDetails=el('details','','zk-analysis-sources');
      sourceDetails.append(el('summary',periods.length===2
        ? 'Источники: '+numbers[0]+' сейчас · '+numbers[1]+' раньше'
        : 'Источники: '+notes.length+' · дневник и общение'));
      const info=el('div',summary(notes,periods),'small');
      info.style.whiteSpace='pre-line';
      sourceDetails.append(info);
      const meta=el('div',analysisMeta(analysedAt,notes,periods),'zk-analysis-meta');
      meta.dataset.zkRaw='';
      // The displayed period stays tied to the completed request, not the selector.
      lastAnalysisMeta={node:meta,analysedAt,notes:notes.map(n=>({t:n.t})),periods};
      result.replaceChildren(meta,sourceDetails);
      if(undated>0)result.append(el('p','Старые сообщения без дат сохранены, но не вошли в анализ.','zk-analysis-note'));
      if(view.intro)result.append(el('p',view.intro,'zk-analysis-lead'));
      if(view.fresh)result.append(el('h3','Что я замечаю сейчас','zk-analysis-section-title'));
      for(const pattern of view.insights){
        const card=el('article','','pattern zk-insight');
        if(findingKind(pattern))card.append(el('p',tr(findingKind(pattern)),'small'));
        if(pattern.title)card.append(el('h3',pattern.title,'zk-insight-title'));
        card.append(el('p',pattern.observation,'zk-insight-text'));
        if(pattern.uncertainty)card.append(el('p',tr('Что пока неясно: ')+pattern.uncertainty,'zk-insight-uncertainty'));
        if(pattern.reflection)card.append(el('p',pattern.reflection,'zk-insight-reflection'));
        const details=el('details');
        details.append(el('summary','На чём основано'));
        for(const entry of pattern.evidence){
          const source=el('div','','card');
          const group=periods.length===2&&!view.fresh?(indexOfPeriod(Date.parse(entry.date),periods)===1?tr('Предыдущий · '):tr('Текущий · ')):'';
          source.append(el('div',group+sourceName(entry.source)+' · '+new Date(entry.date).toLocaleString(window.ZerkaloI18n.locale()),'date'));
          const quote=el('div',entry.text);
          quote.style.whiteSpace='pre-wrap'; quote.dataset.zkRaw='';
          source.append(quote);
          details.append(source);
        }
        card.append(details);
        result.append(card);
      }
      if(window.ZerkaloCopyButton)result.append(window.ZerkaloCopyButton(analysisText(data,notes,periods,undated,analysedAt),'Скопировать анализ','zk-analysis-copy'));
    }catch(error){
      show('Не удалось выполнить анализ: '+error.message);
    }finally{
      button.disabled=false;
      period.disabled=false;
      compare.disabled=period.value==='all';
    }
  }
  button.addEventListener('click',event=>{
    event.preventDefault();
    event.stopImmediatePropagation();
    if(event.isTrusted&&!button.disabled) analyse();
  },true);
})();

