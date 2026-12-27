(() => {
  // Refuse oversized periods explicitly rather than silently discarding older records.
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

  function parse(message, now = new Date()) {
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
  const prettyDate = t => new Date(t).toLocaleDateString('ru-RU');
  const periodLabel = p => p.start === null ? 'Всё время' :
    prettyDate(p.start) + ' — ' + prettyDate(p.end-1);
  const counts = (notes, periods) => periods.map((p,i) =>
    notes.filter(e => indexOfPeriod(e.t,periods) === i).length);
  const sourceName = source => source==='chat'?'Собеседник':'Дневник';
  const sourceCounts = notes => ({
    diary:notes.filter(n=>n.source!=='chat').length,
    chat:notes.filter(n=>n.source==='chat').length
  });
  const summary = (notes, periods) => periods.map((p,i)=>{
    const c=sourceCounts(notes.filter(e=>indexOfPeriod(e.t,periods)===i));
    return (periods.length===2?(i?'Предыдущий: ':'Текущий: '):'')+
      periodLabel(p)+' · дневник: '+c.diary+' · сообщения: '+c.chat;
  }).join('\n');
  const undatedNote = n => n>0?
    '\nСтарые сообщения без дат сохранены, но не участвуют в анализе по времени.':'';
  const consentText = notes => {
    const c=sourceCounts(notes);
    return 'Передать выбранные данные в OpenAI для анализа?\nДневник: '+c.diary+'; твои сообщения из Собеседника: '+c.chat+'.\nИсходные записи не изменятся. Запрос использует платный API.';
  };

  function issue(notes, periods) {
    if (notes.length > MAX_ENTRIES || notes.reduce((n,e)=>n+e.text.length,0)>MAX_TEXT)
      return 'Слишком много данных для одного анализа (максимум 500 записей и сообщений, 120 000 символов). Выбери меньший период. История сохранена без сокращения.';
    const n = counts(notes,periods);
    if (periods.length === 2 && n.some(x=>x<2))
      return 'Для сравнения нужно хотя бы два источника (записи или сообщения) в каждом периоде.\n' + summary(notes,periods);
    if (notes.length < 3)
      return 'Пока мало данных: '+notes.length+' записей и сообщений. Нужно хотя бы три.\n'+summary(notes,periods);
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
      timeZone:Intl.DateTimeFormat().resolvedOptions().timeZone
    });
    const send = code => {
      if (!canSend()) throw new Error('Доступ к дневнику отключён.');
      return fetch('/api/chat/patterns',{
        method:'POST',credentials:'same-origin',cache:'no-store',
        headers:{'Content-Type':'application/json',...(code?{'X-Zerkalo-Access-Code':code}:{})},body
      });
    };
    let response = await send('');
    if (response.status === 401) {
      const code = (prompt('Введи код доступа ЗЕРКАЛА') || '').trim();
      if (!code) return null;
      response = await send(code);
    }
    const data = await response.json().catch(()=>({}));
    if (!response.ok) throw new Error(data.error || 'Сервер не ответил');
    if (!Array.isArray(data.patterns)) throw new Error('Некорректный ответ сервера');
    if (!canSend()) throw new Error('Доступ к дневнику отключён.');
    return data;
  }

  async function analyseChat(message, entries, periods) {
    if (!allowed()) return 'Для анализа дневника в разговоре включи «Доступ ИИ к дневнику и медиа» в настройках. Можно также запустить анализ отдельно во вкладке «Закономерности».';
    const {notes,undated} = await snapshot(entries,periods,true,allowed);
    const problem = issue(notes,periods);
    if (problem) return problem+undatedNote(undated);
    if(sourceCounts(notes).chat>0&&!confirm(consentText(notes)))return 'Анализ отменён.';
    const data = await request(notes,periods,message,allowed);
    if (!data) return 'Анализ отменён.';
    if (!data.patterns.length)
      return summary(notes,periods) + undatedNote(undated) + '\n\nПо этим записям и сообщениям надёжных ' +
        (periods.length === 2 ? 'различий между периодами' : 'закономерностей') + ' пока не найдено.';
    const evidenceDates = evidence => {
      const dates = list => [...new Set(list.map(e=>sourceName(e.source)+' '+prettyDate(e.date)))].slice(0,4).join(', ');
      if (periods.length === 1) return dates(evidence);
      return periods.map((_,i)=>
        (i===0?'текущий':'предыдущий')+' — '+dates(evidence.filter(e=>indexOfPeriod(Date.parse(e.date),periods)===i))
      ).join('; ');
    };
    const amounts = counts(notes,periods);
    const caution = periods.length === 2 && Math.max(...amounts) > 2*Math.min(...amounts)
      ? '\nЗаписей в периодах разное количество, поэтому сравнение предварительное.' : '';
    return summary(notes,periods) + undatedNote(undated) + caution + '\n\n' + data.patterns.slice(0,3).map(p =>
      p.observation + '\n' +
      'Основания: ' + evidenceDates(p.evidence) +
      (p.uncertainty?'\nЧто пока неясно: '+p.uncertainty:'')
    ).join('\n\n');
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
  function refresh(){
    if(period.value==='all') compare.checked=false;
    compare.disabled=period.value==='all';
    rangeInfo.textContent=selectedPeriods().map((p,i)=>
      (compare.checked?(i?'Предыдущий: ':'Текущий: '):'')+periodLabel(p)).join('\n');
    button.textContent=compare.checked?'Сравнить периоды':'Найти закономерности';
    result.replaceChildren();
  }
  period.addEventListener('change',refresh);
  compare.addEventListener('change',refresh);
  refresh();

  async function analyse(){
    let entries;
    try{
      entries=JSON.parse(localStorage.getItem('zerkalo1_entries')||'[]');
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
      const resultSummary=summary(notes,periods)+undatedNote(undated);
      const info=el('div',resultSummary,'small');
      info.style.whiteSpace='pre-line';
      result.replaceChildren(info);
      const copyResult=text=>{
        if(window.ZerkaloCopyButton)result.append(window.ZerkaloCopyButton(text,'Скопировать анализ','zk-analysis-copy'));
      };
      if(!data.patterns.length){
        const message='По выбранным записям и сообщениям надёжных '+(compare.checked?'различий между периодами':'закономерностей')+' пока не найдено.';
        result.append(el('div',message,'pattern'));
        copyResult(resultSummary+'\n\n'+message);
        return;
      }
      for(const pattern of data.patterns){
        const card=el('div','','pattern');
        card.append(el('b',pattern.observation));
        const details=el('details');
        details.style.marginTop='10px';
        details.append(el('summary','Исходные записи и сообщения'));
        for(const entry of pattern.evidence){
          const source=el('div','','card');
          const group=periods.length===2?(indexOfPeriod(Date.parse(entry.date),periods)===1?'Предыдущий · ':'Текущий · '):'';
          source.append(el('div',group+sourceName(entry.source)+' · '+new Date(entry.date).toLocaleString('ru-RU'),'date'));
          const quote=el('div',entry.text);
          quote.style.whiteSpace='pre-wrap';
          source.append(quote);
          details.append(source);
        }
        card.append(details);
        if(pattern.uncertainty) card.append(el('p',pattern.uncertainty,'small'));
        result.append(card);
      }
      // Copy conclusions and source dates, not full private diary excerpts.
      copyResult(resultSummary+'\n\n'+data.patterns.map(pattern=>
        pattern.observation+'\nОснования: '+pattern.evidence.map(entry=>
          sourceName(entry.source)+' '+prettyDate(entry.date)).join('; ')+
        (pattern.uncertainty?'\nОграничение: '+pattern.uncertainty:'')
      ).join('\n\n'));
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
