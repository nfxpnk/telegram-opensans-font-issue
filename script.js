'use strict';
const $ = s => document.querySelector(s);
const originalText = 'Съешь ещё этих мягких французских булок, да выпей чаю. Свежая выпечка наполняет уютную комнату лёгким ароматом, а тёплый чай приятно согревает в прохладный день. За широким окном неспешно проплывают облака, шелестят деревья и слышатся тихие звуки оживлённой улицы. Всё вокруг располагает к спокойному отдыху, приятной беседе и размышлениям о простых вещах. Пусть каждый новый день приносит немного тепла, свежих впечатлений и маленьких радостей.';
const baseline = () => ({size:13,scale:100,spacing:0,line:0,weight:400,kern:'normal',family:'original'});
const states=[baseline(),baseline()];
const fields=[['size','Size (px)',10,30,1],['scale','Interface scale (%)',100,200,5],['spacing','Letter spacing (px)',-2,4,0.1],['line','Line height (0 = normal)',0,60,1]];
let fontStatus=['Loading','Loading'];
for(let i=0;i<2;i++){
 const panel=document.createElement('article');panel.className='panel';panel.dataset.panel=i;
 panel.innerHTML=`<div class="panel-head"><div><div class="version">${i?'NEW RELEASE':'OLD RELEASE'}</div><h2>Telegram ${i?'7.4.7':'7.3.5'}</h2></div><button data-reset="${i}">Reset original settings</button></div><div class="controls">${fields.map(([key,label,min,max,step])=>`<label>${label}<input data-key="${key}" type="number" min="${min}" max="${max}" step="${step}"></label>`).join('')}<label>Weight<select data-key="weight"><option value="400">400 · Regular</option><option value="600">600 · Semibold</option></select></label><label>Kerning<select data-key="kern"><option value="normal">Enabled</option><option value="none">Disabled</option></select></label><label>Font family<select data-key="family">${['original','Segoe UI','Arial','Tahoma','Verdana'].map(f=>`<option value="${f}">${f==='original'?'Open Sans (bundled)':f}</option>`).join('')}</select></label></div><div class="stage"><div class="message" contenteditable="plaintext-only" spellcheck="false" role="textbox" aria-label="Editable Russian text ${i+1}"></div></div><pre class="params"></pre>`;
 $('#panels').append(panel);panel.querySelector('.message').textContent=originalText;
 panel.querySelectorAll('[data-key]').forEach(input=>input.addEventListener('input',()=>{
  const key=input.dataset.key;let value=input.type==='number'?Number(input.value):input.value;
  if(input.type==='number'&&(!Number.isFinite(value)||!input.checkValidity()))return;
  if(key==='weight')value=Number(value);states[i][key]=value;
  if($('#sync').checked)states[1-i][key]=value;
  render();
 }));
 panel.querySelector('[data-reset]').onclick=()=>{states[i]=baseline();if($('#sync').checked)states[1-i]=baseline();render();};
 panel.querySelector('.message').addEventListener('input',e=>{panels()[1-i].querySelector('.message').textContent=e.target.textContent;});

}
function panels(){return [...document.querySelectorAll('.panel')];}
function render(){
 const same=$('#same').value;
 document.body.classList.toggle('dark',$('#theme').value==='dark');
 $('#mode-note').textContent='Original font files, identical Chrome pipeline. Editable text; Qt/GDI rendering is not simulated. Independent controls create a custom experiment.';
 panels().forEach((p,i)=>{
  const s=states[i],factor=s.scale/100;
  p.querySelectorAll('[data-key]').forEach(el=>el.value=s[el.dataset.key]);
  const font=s.family==='original'?(same==='old'?'TelegramOld':same==='new'?'TelegramNew':i?'TelegramNew':'TelegramOld'):s.family;
  const message=p.querySelector('.message');
  Object.assign(message.style,{fontFamily:`"${font}", sans-serif`,fontSize:`${s.size*factor}px`,fontWeight:s.weight,lineHeight:s.line?`${s.line*factor}px`:'normal',letterSpacing:`${s.spacing*factor}px`,fontKerning:s.kern});
  const css=getComputedStyle(message);
  p.querySelector('.params').textContent=`Source font: ${font} / ${s.weight}\nFont load: ${s.family==='original'?fontStatus[font==='TelegramOld'?0:1]:'system font; availability depends on Windows'}\nSize: ${s.size} × ${factor} = ${s.size*factor} CSS px\nLine height: ${css.lineHeight} (browser metrics, not Qt verified)\nSpacing: ${s.spacing*factor}px · Kerning: ${s.kern}\nText area: ${Math.round(message.getBoundingClientRect().width)} CSS px incl. padding\nPipeline: Chrome · DPR: ${devicePixelRatio}\nQt baseline: ${i?'6.12.0 / DirectWrite natural':'6.11.2 / forced GDI'}\nHinting / AA / subpixel placement: browser controlled`;
 });
 $('#environment').textContent=`Baseline: Windows 100% display · Telegram 100% interface · Chrome 100% zoom. Observed browser DPR: ${devicePixelRatio}; visual viewport scale: ${window.visualViewport?.scale??1}. Chrome cannot independently determine OS scaling versus browser zoom. Interface scale changes font metrics, not a CSS transform.`;
}
['theme','same'].forEach(id=>$(`#${id}`).addEventListener('change',render));
$('#sync').onchange=()=>{if($('#sync').checked)states[1]={...states[0]};render();};
window.addEventListener('resize',render);
render();
Promise.all(['TelegramOld','TelegramNew'].map(async(f,i)=>{try{const loaded=await document.fonts.load(`400 13px ${f}`,originalText);await document.fonts.load(`600 13px ${f}`,originalText);fontStatus[i]=loaded.length?'loaded locally':'FAILED';}catch{fontStatus[i]='FAILED';}})).then(render);
