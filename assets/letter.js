
(()=>{
const cue=document.querySelector('#cue'), controls=document.querySelector('#controls'), note=document.querySelector('#letterStatus');
let weather='',story='',rec=null;
function button(label,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;controls.append(b)}
function stage(prompt){if(rec){rec.abort();rec=null}note.textContent='';controls.replaceChildren();cue.textContent=prompt;cue.focus()}
function start(){weather='';story='';document.getElementById('clearLetter').hidden=false;window.speechSynthesis?.cancel();stage('如果用天氣形容今天，你會選哪一種？');for(const w of ['晴天','陰天','雨天'])button(w,()=>{weather=w;entry(false)})}
function entry(last){
stage(last?'收播前，你想送一句什麼話給今天的自己？':({晴天:'晴天頻道接通了。今天哪個瞬間，讓你想按下重播？',陰天:'收到，今晚是陰天頻道。今天哪個瞬間讓你想把音量轉小一點？',雨天:'這裡收得到你的雨聲。今天有什麼事，你想找個地方放一放？'})[weather]);
const input=document.createElement('textarea');input.maxLength=300;input.rows=2;input.placeholder=last?'例如：今天先到這裡，晚安。':'例如：交出報告的那一刻，終於鬆了一口氣。';input.setAttribute('aria-label',cue.textContent);controls.append(input);input.focus();
const R=window.SpeechRecognition||window.webkitSpeechRecognition;
if(R)button('用說的',()=>{if(rec)return;const r=new R();rec=r;r.lang='zh-TW';r.onresult=e=>{input.value=e.results[0][0].transcript;note.textContent='可以修改文字，再繼續。'};r.onerror=()=>{if(rec===r)note.textContent='收音中斷，可以直接打字。'};r.onend=()=>{if(rec===r)rec=null};try{r.start();note.textContent='正在收音…'}catch{rec=null;note.textContent='無法開啟麥克風，可以打字。'}});
function next(t){if(last)finish(t);else{story=t;entry(true)}}
button(last?'完成我的廣播':'下一步',()=>{if(input.value.trim())next(input.value.trim());else{note.textContent='可以寫一句話，或按跳過。';input.focus()}});button('跳過',()=>next(''))}
function finish(end){const script='這裡是 FM 08.20，HIKUN 月球電台。今晚，地球傳來了'+weather+'的訊號。'+(story?'聽眾寫道：「'+story+'」':'今晚的聽眾想靜靜聽一會兒。')+'\n'+(end?'今天的收播詞是：「'+end+'」':'願你今晚好好休息。')+'我是 HIKUN，我們下次空中見。';stage(script);if(window.speechSynthesis && window.SpeechSynthesisUtterance){button('播放我的廣播',()=>{window.hikunRead(script)});button('停止播放',()=>window.hikunStop())}button('再寫一封',start)}
const initial=cue.textContent;
document.getElementById('clearLetter').onclick=()=>{
  weather='';story='';window.hikunStop?.();stage(initial);document.getElementById('clearLetter').hidden=true;button('選今天的天氣',start);note.textContent='已清除這次的廣播內容。';controls.firstElementChild.focus();
};
button('選今天的天氣',start)
})();
