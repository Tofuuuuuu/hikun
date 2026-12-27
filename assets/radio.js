(()=>{

const byId = id => document.getElementById(id);
const voiceContent = JSON.parse(byId('voice-content').textContent);
const log = byId('log'), prompt = byId('prompt'), status = byId('status');
const voice = byId('voice'), mic = byId('mic');
const stage = byId('mascot-stage');
const expressionButtons = [...document.querySelectorAll('[data-face]')];
function setExpression(expression) {
  if (stage.dataset.expression === expression) return;
  stage.dataset.expression = expression;
  expressionButtons.forEach(button => {
    const selected = button.dataset.face === expression;
    button.setAttribute('aria-pressed',String(selected));
    if (selected) byId('expression-status').textContent = 'HIKUN 現在的表情是' + button.textContent + '。';
  });
}
expressionButtons.forEach(button => button.addEventListener('click',() => setExpression(button.dataset.face)));
const { greeting, quiz } = voiceContent;

const normalize = text => text.normalize('NFKC').toLowerCase().replace(/[\p{P}\p{Z}\s]+/gu,'');
let speaking = false, recognition = null;
byId('broadcast').addEventListener('play',stopSpeech);
const customVoiceEnabled = document.documentElement.dataset.customVoice === 'enabled';
const browserVoiceEnabled = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
let activeSpeech = null;
let speechTimer;
let currentUtterance = null;
let speechRun = 0;
function stopSpeech() {
  speechRun++;
  currentUtterance = null;
  clearTimeout(speechTimer);
  if (activeSpeech) {
    const audio = activeSpeech;
    activeSpeech = null;
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    audio.remove();
  }
  if (browserVoiceEnabled) speechSynthesis.cancel();
}
function browserRead(text) {
  if (!browserVoiceEnabled) {
    status.textContent = '裝置尚未提供朗讀功能，完整文字已顯示在對話中。';
    return;
  }
  const run = speechRun;
  const parts = text.match(/[^。！？\n]+[。！？]?|[。！？]/g) || [text];
  let index = 0;
  function next() {
    if (run !== speechRun) return;
    if (index === parts.length) {currentUtterance = null; status.textContent = '完整朗讀完成。'; return;}
    currentUtterance = new SpeechSynthesisUtterance(parts[index++]);
    currentUtterance.lang = 'zh-TW';
    currentUtterance.rate = .93;
    const voices = speechSynthesis.getVoices();
    const chinese = voices.find(v => v.lang === 'zh-TW') || voices.find(v => v.lang.startsWith('zh'));
    if (chinese) currentUtterance.voice = chinese;
    currentUtterance.onend = next;
    currentUtterance.onerror = e => {
      if (run === speechRun && !['canceled','interrupted'].includes(e.error))
        status.textContent = '朗讀中斷，請再按一次朗讀。';
    };
    status.textContent = '正在朗讀，第 ' + index + '／' + parts.length + ' 段。';
    speechSynthesis.speak(currentUtterance);
  }
  next();
}
window.hikunRead = read;
window.hikunStop = stopSpeech;

function read(text) {
  stopSpeech();
  byId('broadcast').pause();
  if (!customVoiceEnabled || text.startsWith('這裡是 FM 08.20')) {browserRead(text); return;}
  const audio = new Audio();
  audio.hidden = true;
  audio.preload = 'none';
  audio.src = 'https://hikun-moon-radio.aquamacaw1024.chatgpt.site/api/speech?' + new URLSearchParams({text});
  document.body.append(audio);
  activeSpeech = audio;
  status.textContent = '正在準備 HIKUN 的朗讀…';
  const fallback = () => {
    if (activeSpeech !== audio) return;
    stopSpeech();
    status.textContent = 'HIKUN 音色暫時無法播放，已切換至瀏覽器朗讀。';
    browserRead(text);
  };
  audio.addEventListener('error',fallback,{once:true});
  audio.addEventListener('playing',() => {
    if (activeSpeech !== audio) return;
    clearTimeout(speechTimer);
    status.textContent = 'HIKUN 正在朗讀。';
  },{once:true});
  audio.addEventListener('ended',() => {
    if (activeSpeech !== audio) return;
    activeSpeech = null;
    audio.remove();
    status.textContent = '朗讀完成。';
  },{once:true});
  speechTimer = setTimeout(fallback,16000);
  audio.play().catch(fallback);
}
function add(name, content, source) {
  const entry = document.createElement('div');
  entry.className = name === '你' ? 'entry user' : 'entry';
  const who = document.createElement('p'); who.className = 'who'; who.textContent = name;
  const bubble = document.createElement('div'); bubble.className = 'bubble';
  const body = document.createElement('p'); body.textContent = content; bubble.append(body);
  if (source) {
    const link = document.createElement('a'); link.className = 'source'; link.href = source;
    link.target = '_blank'; link.rel = 'noopener'; link.textContent = 'LINE FRIENDS 角色資料（新分頁）'; bubble.append(link);
  }
  entry.append(who,bubble);
  if (name !== '你' && !voice.disabled) {
    const button = document.createElement('button'); button.className = 'speak';
    button.type = 'button'; button.textContent = '朗讀這則'; button.addEventListener('click',() => read(content)); entry.append(button);
  }
  log.append(entry); log.scrollTop = log.scrollHeight;
  if (speaking && name !== '你') read(content);
  return entry;
}
const dailyNotes = [
  ['慢慢回家','回家的路不用走很快。','抬頭看一眼，今晚的天空也是你的。'],
  ['報告交出去之後','檔案送出了，肩膀也可以放下了。','剩下的明天再想，今晚先睡。'],
  ['再坐一下','如果還捨不得結束今天，','我陪你在這裡再坐一下。'],
  ['留一盞燈','有人等車，有人剛走進家門。','不管你在哪裡，今晚這盞燈留給你。'],
  ['雨聲很輕','今天說不出口的事，先擱在窗邊。','聽雨就好，不用急著整理好心情。'],
  ['留給明天','把鬧鐘調好，也把水放在床邊。','明天醒來的你，會謝謝今晚的你。'],
  ['一件小事','今天有沒有誰讓你偷偷笑了一下？','把那個瞬間放口袋，帶去夢裡。'],
  ['月台的風','走了一整天，現在可以坐下來了。','這一站不趕車，只說聲晚安。'],
  ['給努力過的你','沒做完的那一頁，先用書籤夾好。','你今天做的那些，我有收到。'],
  ['今晚的安可','把今天最開心的三秒鐘再播一次。','這次留給你自己聽。'],
  ['訊號抵達','如果今天沒什麼特別的事，','那就記得，你有好好過完這一天。'],
  ['被窩裡見','耳機拿下來，枕頭再拍鬆一點。','今天的最後一聲晚安，給你。']
];
const special={
  '今天':null,
  '好開心':['給今天留一張票根','把今天最好笑的那句話記下來。','以後翻到這張卡，再笑一次。'],
  '有點累':['下班的月亮','你終於可以把肩膀放下來了。','這一小段時間，我幫你守著。'],
  '想被抱抱':['靠近一點','有些話明天再說也沒關係。','今天就先給你一個很長的擁抱。'],
  '生日':['生日快樂','這首晚安曲的最後一秒，留給你許願。','願你喜歡的人，剛好也在想你。'],
  '春天':['春天來信','樹梢偷偷冒出了一點綠。','你想試的那件事，也可以慢慢開始。'],
  '夏天':['夏夜','把今晚的風和蟬鳴裝進信封。','天熱的時候，記得去買喜歡的冰。'],
  '秋天':['秋天的口袋','路上撿到一片很漂亮的葉子。','下次見面，想拿給你看。'],
  '冬天':['冬夜','捧著熱飲的時候，手指慢慢暖了。','希望你也有這樣舒服的一刻。']
};
let currentCard;
let collection=[];
try {
  const saved=JSON.parse(localStorage.getItem('hikun.items')||'[]');
  if(Array.isArray(saved)) collection=saved.filter(v=>v && Object.hasOwn(special,v.kind) && Number.isInteger(v.day) && v.day>=0 && typeof v.date==='string');
} catch {}
function renderCollection(){
  byId('savedCards').replaceChildren();
  if(!collection.length)byId('savedCards').textContent='還沒有收藏。喜歡這張的話，按一下收藏吧。';
  for(const item of collection){
    const button=document.createElement('button');
    button.className='chip';button.textContent=item.date+' · '+item.kind;
    button.onclick=()=>renderCard(item);
    byId('savedCards').append(button);
  }
  byId('collect').textContent=collection.some(sameCard)?'取消收藏':'收藏';
}
function sameCard(item){return item.day===currentCard.day && item.kind===currentCard.kind;}
byId('collect').onclick=()=>{
  const next=collection.some(sameCard)?collection.filter(item=>!sameCard(item)):[currentCard,...collection];
  try{
    localStorage.setItem('hikun.items',JSON.stringify(next));
    collection=next;renderCollection();byId('cardStatus').textContent=next.some(sameCard)?'已收藏。':'已移除。';
  }catch{byId('cardStatus').textContent='目前無法保存收藏，可以選「存成圖片」。';}
};
byId('shareCard').onclick=async()=>{
  const image=byId('cardImage');
  const bytes=Uint8Array.from(atob(image.src.split(',')[1]),c=>c.charCodeAt(0));
  const file=new File([bytes],byId('saveCard').download,{type:'image/png'});
  try{
    if(navigator.canShare?.({files:[file]}))await navigator.share({files:[file]});
    else if(navigator.share)await navigator.share({text:image.alt});
    else {await navigator.clipboard.writeText(image.alt);byId('cardStatus').textContent='已複製卡片文字，貼給朋友吧。';}
  }catch(e){if(e.name!=='AbortError')byId('cardStatus').textContent='請先存成圖片，再從相簿分享。';}
};
function showCard() {
  const now = new Date();
  const day = Math.floor(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate()) / 86400000);

  const date = [now.getFullYear(), String(now.getMonth()+1).padStart(2,'0'), String(now.getDate()).padStart(2,'0')].join('.');
  const season=['冬天','春天','夏天','秋天'][Math.floor(((now.getMonth()+1)%12)/3)];
  byId('kinds').replaceChildren();
  for(const kind of ['今天',season,'生日','好開心','有點累','想被抱抱']){
    const button=document.createElement('button');
    button.className='chip';button.textContent=kind;
    button.onclick=()=>renderCard({kind,day,date});
    byId('kinds').append(button);
  }
  renderCard({day,date,kind:'今天'});
  byId('cardDialog').showModal();
}
function renderCard(item){
  currentCard=item;
  const {day,date,kind}=item;
  const note=special[kind]||dailyNotes[day%dailyNotes.length];
  byId('cardStatus').textContent='';
  byId('cardTitle').textContent=kind+'的月球明信片';
  for(const button of byId('kinds').children)button.setAttribute('aria-pressed',String(button.textContent===kind));
  const canvas = document.createElement('canvas');
  canvas.width=1000; canvas.height=710;
  const c = canvas.getContext('2d');
  c.fillStyle=['#f4e9cc','#ece6f4','#e2eeeb'][day%3]; c.fillRect(0,0,1000,710);
  c.strokeStyle='#858390'; c.lineWidth=2; c.strokeRect(24,24,952,662);
  c.fillStyle='#293452'; c.font='bold 24px monospace'; c.fillText('HIKUN RADIO   /   FM 08.20',63,91);
  c.font='22px monospace'; c.fillText(date,63,134);
  const mascot = stage.querySelector('img');
  if(mascot.complete && mascot.naturalWidth) {
    c.fillStyle='#fff9e9'; c.fillRect(798,55,138,146);
    c.drawImage(mascot,817,66,100,117);
    c.strokeStyle='#a49371'; c.setLineDash([5,5]); c.strokeRect(806,63,122,130); c.setLineDash([]);
  }
  c.fillStyle='#293452'; c.font='bold 52px sans-serif'; c.fillText(note[0],68,298,855);
  c.font='36px sans-serif';
  c.fillText(note[1],68,412,860); c.fillText(note[2],68,483,860);
  c.font='26px sans-serif'; c.fillText('從月球寄給你，HIKUN',65,625);
  const url = canvas.toDataURL('image/png');
  const thumbnail=byId('cardImage'); thumbnail.src=url; thumbnail.alt=date+'，'+note[0]+'。'+note[1]+note[2];
  const save=byId('saveCard'); save.href=url; save.download='HIKUN-'+date+'-'+kind+'.png';
  setExpression('wink'); renderCollection();
}
byId('signal').addEventListener('click',showCard);
byId('closeCard').addEventListener('click',()=>byId('cardDialog').close());

const topics = {
  mail:voiceContent.mail.map(item => item.q),
  characters:['HIKUN 是誰？','TRUZ 的故事從哪裡開始？','RURU 有什麼能力？','CHILLI 想成為怎樣的角色？','ROMY 喜歡做什麼？','其他角色'],
  radio:['我今天有點累','可以送我一張明信片嗎？','今天的月球天氣？','給我一個畫畫題目','給我一個小任務','我要聽電台音效'],
  practice:['開始 TRUZ 小測驗','怎麼用語音提問？','可以念給我聽嗎？','這個電台能做什麼？']
};
const topicButtons = [...document.querySelectorAll('[data-topic]')];
function showTopic(topic) {
  topicButtons.forEach(button => button.setAttribute('aria-pressed',String(button.dataset.topic === topic)));
  byId('question-chips').replaceChildren(...topics[topic].map(question => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'chip';
    button.textContent = question; button.disabled = typeof chatIsBusy === 'function' && chatIsBusy();
    button.addEventListener('click',() => send(question));
    return button;
  }));
}
topicButtons.forEach(button => button.addEventListener('click',() => showTopic(button.dataset.topic)));



let quizIndex = 0;
let quizAttempt = null;
function showQuizQuestion() {
  if (quizAttempt) quizAttempt.remove();
  const question = quiz[quizIndex];
  add('HIKUN','第 ' + (quizIndex + 1) + '／' + quiz.length + ' 題　' + question.prompt + ' 選項是：' + question.choices.map((choice,i) => (i+1) + '，' + choice).join('。') + '。');
  const group = document.createElement('div');
  group.className = 'quiz-options';
  group.setAttribute('role','group');
  group.setAttribute('aria-label',question.prompt);
  const feedback = document.createElement('p');
  feedback.className = 'quiz-feedback';
  feedback.setAttribute('role','status');
  const entry = log.lastElementChild;
  quizAttempt = group;
  question.choices.forEach((choice,index) => {
    const option = document.createElement('button');
    option.type = 'button';
    option.textContent = choice;
    option.addEventListener('click',() => {
      if (index !== question.answer) {
        setExpression('surprised');
        feedback.textContent = voiceContent.retry;
        if (speaking) read(feedback.textContent);
        return;
      }
      setExpression('happy');
      feedback.textContent = '答對了！' + question.feedback;
      if (speaking) read(feedback.textContent);
      const done = quizIndex === quiz.length - 1;
      const next = document.createElement('button');
      next.type = 'button';
      next.textContent = done ? '再玩一次' : '下一題';
      next.addEventListener('click',() => {
        quizIndex = done ? 0 : quizIndex + 1;
        showQuizQuestion();
        quizAttempt.querySelector('button').focus();
      });
      group.replaceChildren(next);
      next.focus();
    });
    group.append(option);
  });
  entry.append(group,feedback);
  log.scrollTop = log.scrollHeight;
}
const CHAT_ENDPOINT = 'https://hikun-radio-api.alice950812.workers.dev';
const fixedAnswers = new Map(Object.entries({"HIKUN 是誰？": "HIKUN 是個心思細膩的機器人。初次見面有點酷，混熟了就很愛做鬼臉。", "誰熟了會做鬼臉？": "HIKUN 是個心思細膩的機器人。初次見面有點酷，混熟了就很愛做鬼臉。", "TRUZ 的故事從哪裡開始？": "十位夥伴在實驗室醒來，忘了自己從哪裡來。他們發現各自有特殊能力，便一起出發尋找自己的身世。", "RURU 有什麼能力？": "RURU 是棉花糖，可以複製自己，也很會化解冷場。", "CHILLI 想成為怎樣的角色？": "CHILLI 喜歡被誇帥氣。一旦下定決心，熬夜也要把事情做完。", "ROMY 喜歡做什麼？": "ROMY 是白玫瑰。笑容和舞步是他的招牌，常把身邊的人也逗開心。", "其他角色": "官方目前介紹的十位夥伴是 HIKUN、RURU、CHILLI、ROMY、YOCHI、LAWOO、SOM、WOOPY、PODONG 和 BONBON。", "今天的月球天氣？": "今天的月球電台有一點星光和一點安靜。這是電台故事裡的虛構天氣。", "給我一個畫畫題目": "拿一個圓形當起點，畫一個戴耳機的月亮。再替它畫出正在聽的聲音。", "給我一個小任務": "月球任務：看看窗外，找一樣藍色的東西，再用三個字形容它。", "怎麼用語音提問？": "按輸入框旁的「語音」，允許麥克風後說出問題。辨識文字會先填進輸入框，確認後再按送出。也可以直接打字。", "可以念給我聽嗎？": "可以！點聊天訊息下方的「朗讀這則」，也可以用上方的「自動朗讀」聽接下來的回覆。", "這個電台能做什麼？": "你可以問 TRUZ 角色、收明信片、做小測驗，或聽電台音效。用打字、語音或快速提問都可以。", "想點歌給朋友，怎麼開口？": "先叫對方的名字，再說一個只有你們知道的小細節。例如：給總在放學後等我的你，這首歌陪你走回家。", "忘記廣播台詞怎麼辦？": "先停一拍，想起上一個關鍵字。也可以笑著說「剛剛訊號去月球繞了一圈」，再接下一句。", "雨天適合收集什麼聲音？": "試著聽窗戶、雨傘和屋簷上的雨聲。哪一個像鼓？選一個當今晚的片頭。", "今天沒大事也能投稿嗎？": "可以。從一個細節開始，比如早餐店阿姨今天記得你的點單。這就夠寫成一句來信了。", "第一次主持怎麼開場？": "用一句問候、一個地點和一個問題開場：晚安，這裡是月球。你那邊還有哪一盞燈亮著？", "如何替節目取名字？": "選一個地點，再加一種聲音。像「樓梯間的腳步」或「凌晨廚房的水聲」，一聽就有畫面。", "怎麼形容今天的開心？": "把開心說成一個動作吧。你是忍不住跳了一下，還是走回家的時候一路哼著歌？", "怎麼謝謝陪我的人？": "把「謝謝你」接上一件具體的事。像是：謝謝你在我報告忘詞時，在台下對我點了一下頭。", "適合用什麼聲音收播？": "輕敲杯子一下，等尾音散去，再說晚安。留一秒安靜，讓聽眾知道今天的節目結束了。", "聽眾來信要怎麼寫？": "試試三句話：今天發生了什麼、那時候的心情、想留給自己的一句話。首頁的地球聽眾來信會陪你寫完。", "上台前好緊張怎麼辦？": "先把第一句說給我聽就好。等開場那句變熟了，再接第二句，今天不用一口氣練完整段。", "可以給我一句收播詞嗎？": "今晚的訊號就到這裡。把今天的小事放進口袋，明天見。你也可以把最後三個字換成自己的口頭禪。", "我今天有點累": "嗯，今天辛苦了。先把肩膀放下來，喝口水。今天的事可以一件一件放下，我在這裡陪你。", "你可以安慰我嗎": "可以。先坐一下，什麼都不用急著解決。想說的話慢慢說，我在聽。今天已經很努力了。", "明天要報告，好緊張": "緊張也沒關係。先練開頭兩句，再把三個重點寫在小紙上。明天慢慢講，停一下呼吸也可以。我在月球替你加油。", "幫我寫一句晚安日文": "今日もおつかれさま。ゆっくり休んでね。意思是「今天也辛苦了，好好休息吧」。", "你好": "嗯，我是 HIKUN。今天想聊什麼？", "今天天氣如何": "你想問哪個城市的天氣？我目前沒有即時氣象資料，不能確定現在的天氣。出門前可以查看中央氣象署的即時預報。"}).map(([q,a])=>[normalize(q),a]));
function remember(question, reply) {
  historyTurns.push({role:'user',text:question},{role:'assistant',text:reply});
  historyTurns.splice(0,Math.max(0,historyTurns.length-6));
}
function fixedReply(question) {
  const q=normalize(question);
  if (/^(開始truz小測驗|考我小知識)$/.test(q)) {showQuizQuestion();return true;}
  if(q===normalize('可以送我一張明信片嗎？')) {add('HIKUN','給你一張今天的月球明信片。');showCard();return true;}
  if(q===normalize('我要聽電台音效')) {
    add('HIKUN',voiceContent.listen);
    byId('broadcast').play().catch(()=>{status.textContent='請按電台播放器的播放鍵。';});return true;
  }
  const answer=fixedAnswers.get(q);
  if(!answer)return false;
  remember(question,answer);setExpression('happy');add('HIKUN',answer);
  status.textContent='可以接著問，我在。';return true;
}

const EMOTIONS = new Set(['curious', 'happy', 'wink', 'surprised']);
const historyTurns = [];
let pending = null;
const modeText = byId('answerMode');
modeText.textContent = '直接輸入就能問，HIKUN 會接著前面的對話回答。';
function chatIsBusy() { return Boolean(pending); }

function appendSources(entry, sources) {
  const titles = [...new Set((Array.isArray(sources) ? sources : [])
    .filter(source => typeof source === 'string' && source.trim())
    .map(source => source.trim()))];
  if (!titles.length) return;
  const label = document.createElement('p');
  label.className = 'answer-source-label';
  label.textContent = '參考：' + titles.join('、');
  entry.querySelector('.bubble').append(label);
}

const failureMessages = {
  quota_unavailable: '雲端問答的 API 額度不足，請網站管理者補充額度後再試。',
  credential_unavailable: '雲端問答的金鑰目前無法使用，請網站管理者檢查設定。',
  rate_limited: '現在收到的問題有點多，稍等一下再問我。',
  busy: '上一個問題還在處理，請稍後再試。',
  timeout: '雲端在 30 秒內沒有回覆。請稍後重試，固定問答仍可使用。',
  forbidden: '雲端拒絕了連線，請管理者檢查後端存取設定。固定問答仍可使用。',
  invalid_request: '這則訊息無法送出，請縮短內容或清除對話後再試。'
};

async function converse(question, requestHistory = historyTurns.slice(-6)) {
  if (pending) return;
  const controller = new AbortController();
  pending = controller;
  setBusy(true);
  status.textContent = '收到，讓我想一下。';
  const loading = document.createElement('div');
  loading.className='request-loading';loading.setAttribute('role','status');
  const label=document.createElement('p');label.textContent='HIKUN 正在想回覆…';
  const cancel=document.createElement('button');cancel.type='button';cancel.className='chip';cancel.textContent='取消等待';
  cancel.onclick=()=>{controller.cancelled=true;controller.abort();loading.remove();pending=null;setBusy(false);status.textContent='已取消等待，可以重新提問。';};
  loading.append(label,cancel);log.append(loading);log.scrollTop=log.scrollHeight;
  const progress=setTimeout(()=>{label.textContent='雲端還在處理，你可以取消等待。';},8000);
  const timer = setTimeout(() => controller.abort(), 30000);
  try {
    const response = await fetch(CHAT_ENDPOINT, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({message: question, history: requestHistory}),
      signal: controller.signal
    });
    const data = await response.json().catch(() => ({}));
    if (pending !== controller) return;
    if (!response.ok) throw Error(response.status === 403 ? 'forbidden' : response.status === 429 ? 'rate_limited' : (typeof data.error === 'string' ? data.error : 'unavailable'));
    if (typeof data.reply !== 'string' || !data.reply.trim()) throw Error('invalid_response');
    remember(question,data.reply);
    loading.remove();
    setExpression(EMOTIONS.has(data.emotion) ? data.emotion : 'curious');
    const entry = add('HIKUN', data.reply);
    appendSources(entry, data.sources);
    log.scrollTop = log.scrollHeight;
    if (!speaking) status.textContent = '可以接著問，我在。';
  } catch (error) {
    if (pending !== controller) return;
    loading.remove();
    if(controller.cancelled){status.textContent='已取消等待，可以重新提問。';return;}
    const code = controller.signal.aborted ? 'timeout' : error.message;
    const message = failureMessages[code] || '剛剛沒接上雲端，這題還沒有回答完成。可以再試一次。';
    const entry = document.createElement('div');
    entry.className = 'request-error';
    entry.setAttribute('role', 'status');
    const text = document.createElement('p');
    text.textContent = message;
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'chip';
    retry.textContent = '重試這個問題';
    retry.onclick = () => {
      if (pending) return;
      entry.remove();
      converse(question, requestHistory);
    };
    entry.append(text, retry);
    log.append(entry);
    log.scrollTop = log.scrollHeight;
    status.textContent = message;
  } finally {
    clearTimeout(timer);clearTimeout(progress);loading.remove();
    if (pending === controller) {
      pending = null;
      setBusy(false);
    }
  }
}
function setBusy(busy) {
  byId('form').querySelector('[type="submit"]').disabled=busy;
  document.querySelectorAll('.quick-start button,#question-chips button').forEach(b=>b.disabled=busy);
}
async function send(raw) {
  const question=raw.trim();
  if (!question || pending) return;
  add('你',question);
  if(fixedReply(question))return;
  return converse(question);
}

showTopic('characters');
document.querySelectorAll('.quick-start button').forEach(b=>b.onclick=()=>send(b.textContent));
byId('form').addEventListener('submit',e => {
  e.preventDefault(); if (pending) return; if (!prompt.value.trim()) {send(''); return;}
  send(prompt.value); prompt.value = ''; prompt.focus();
});
voice.disabled = !customVoiceEnabled && !browserVoiceEnabled;
if (voice.disabled) voice.textContent = '朗讀未支援';
voice.addEventListener('click',() => {
  speaking = !speaking; voice.setAttribute('aria-pressed',String(speaking));
  if (!speaking) stopSpeech();
  status.textContent = speaking ? '已開啟自動朗讀。' : '已關閉自動朗讀。';
});
byId('reset').addEventListener('click',() => {
  if (recognition) {const active = recognition; recognition = null; active.abort(); mic.setAttribute('aria-pressed','false'); mic.textContent = '語音';}
  if(pending) {pending.abort();pending=null;}
  historyTurns.length=0;setBusy(false);
  stopSpeech();
  byId('broadcast').pause();
  log.replaceChildren(); prompt.value = ''; quizIndex = 0; quizAttempt = null;
  setExpression('curious');
  add('HIKUN',greeting); status.textContent = '已重新開啟對話。'; prompt.focus();
});
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
if (!Recognition) {mic.hidden = true; status.textContent = '此瀏覽器未支援語音輸入，你可以打字或使用快速提問。';}
mic.addEventListener('click',() => {
  if (recognition) {recognition.stop(); return;}
  const current = new Recognition();
  recognition = current; current.lang = 'zh-TW'; current.maxAlternatives = 1;
  current.onstart = () => {
    if (recognition !== current) return;
    mic.textContent = '停止'; status.textContent = '正在聆聽，請說話。';
  };
  current.onresult = event => {
    if (recognition !== current) return;
    prompt.value = event.results[0][0].transcript.slice(0,1200);
    status.textContent = '已轉成文字，可以修改後再送出。'; prompt.focus();
  };
  current.onerror = event => {
    if (recognition !== current) return;
    status.textContent = ['not-allowed','service-not-allowed'].includes(event.error)
      ? '裝置沒有開放麥克風。你可以直接打字，或用鍵盤上的聽寫。' : '沒有取得可用的語音內容，可以再試一次或直接打字。';
  };
  current.onend = () => {
    if (recognition !== current) return;
    recognition = null; mic.setAttribute('aria-pressed','false'); mic.textContent = '語音';
    if (['正在聆聽，請說話。','正在啟動麥克風…'].includes(status.textContent)) status.textContent = '語音輸入已結束，可以再試一次或直接打字。';
  };
  try {
    stopSpeech();
    current.start(); mic.setAttribute('aria-pressed','true'); status.textContent = '正在啟動麥克風…';
  } catch { recognition = null; status.textContent = '無法啟動麥克風，可以直接打字。'; }
});
add('HIKUN',greeting);

})();
