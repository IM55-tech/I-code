function decodeAudio(x,sr){const n=Math.round(sr*.01),N=Math.floor(x.length/n);
 const power=(i,f)=>{const c=2*Math.cos(2*Math.PI*f/sr);let a=0,b=0;for(let j=i*n;j<(i+1)*n;j++){const s=x[j]+c*a-b;b=a;a=s}return Math.sqrt(Math.max(0,a*a+b*b-c*a*b))/n};
 let best=600,top=0;const step=Math.max(1,Math.floor(N/300));
 for(let f=300;f<=1500;f+=50){let s=0;for(let i=0;i<N;i+=step)s+=power(i,f)**2;if(s>top){top=s;best=f}}
 const e=Array.from({length:N},(_,i)=>power(i,best)),p=[...e].sort((a,b)=>a-b)[Math.floor(N*.95)]||0;
 if(p<.003)return'';
 const runs=[];for(const v of e){const on=v>p*.4,l=runs[runs.length-1];if(l&&l.on===on)l.d++;else runs.push({on,d:1})}
 const r=[];for(const u of runs){const l=r[r.length-1];if(l&&(u.d<2||l.on===u.on))l.d+=u.d;else r.push({...u})}
 while(r.length&&!r[0].on)r.shift();while(r.length&&!r[r.length-1].on)r.pop();
 const on=r.filter(u=>u.on).map(u=>u.d);if(!on.length)return'';
 const min=Math.min(...on),max=Math.max(...on),short=on.filter(d=>d<(min+max)/2);
 const gaps=r.filter(u=>!u.on).map(u=>u.d);
 const unit=max>min*2?short.reduce((a,b)=>a+b,0)/short.length:Math.min(min,...gaps);
 return r.map(u=>u.on?(u.d<2*unit?'.':'-'):u.d<2*unit?'':u.d<5*unit?' ':' / ').join('')}
function morseWav(code){const sr=16000,u=.08,x=[];const add=(n,on)=>{const len=Math.round(n*u*sr);for(let i=0;i<len;i++)x.push(on?.5*Math.min(1,i/80,(len-i)/80)*Math.sin(2*Math.PI*600*i/sr):0)};
 add(3,0);for(const s of code.replace(/\s*\/\s*/g,'/')){if(s==='.'||s==='-'){add(s==='.'?1:3,1);add(1,0)}else add(s==='/'?6:2,0)}add(3,0);
 const d=new DataView(new ArrayBuffer(44+x.length*2)),w=(o,t)=>[...t].forEach((c,i)=>d.setUint8(o+i,c.charCodeAt(0)));
 w(0,'RIFF');d.setUint32(4,36+x.length*2,true);w(8,'WAVEfmt ');d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,1,true);d.setUint32(24,sr,true);d.setUint32(28,sr*2,true);d.setUint16(32,2,true);d.setUint16(34,16,true);w(36,'data');d.setUint32(40,x.length*2,true);
 x.forEach((s,i)=>d.setInt16(44+i*2,s*32767,true));return d.buffer}
if(typeof document!=='undefined'){
let ctx,osc,rec,sr;
const say=t=>$('#voice').textContent=t;
const audio=()=>{ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();ctx.resume();return ctx};
function stopPlay(){if(osc){osc.onended=null;osc.stop();osc=null}$('#play span').textContent='Émettre le son'}
window.stopAll=()=>{stopPlay();rec?.state==='recording'&&rec.stop();sr?.stop()};
$('#play').onclick=()=>{if(osc)return stopPlay();const code=(dec?$('#in'):$('#out')).value.replace(/[·•]/g,'.').replace(/[−–—_]/g,'-');
 if(!/[.\-]/.test(code))return toast('Aucun morse à émettre');
 const c=audio(),g=c.createGain(),u=.08;let t=c.currentTime+.05;osc=c.createOscillator();osc.frequency.value=600;g.gain.setValueAtTime(0,c.currentTime);osc.connect(g).connect(c.destination);
 for(const s of code.replace(/\s*\/\s*/g,'/')){if(s==='.'||s==='-'){const d=s==='.'?u:3*u;g.gain.setTargetAtTime(.5,t,.004);g.gain.setTargetAtTime(0,t+d,.004);t+=d+u}else t+=s==='/'?6*u:2*u}
 osc.start();osc.stop(t+.1);osc.onended=()=>{osc=null;stopPlay()};$('#play span').textContent='Arrêter'};
async function transcribe(blob){try{say('Transcription…');const b=await audio().decodeAudioData(await blob.arrayBuffer());const code=decodeAudio(b.getChannelData(0),b.sampleRate);
 if(!code)return say('Aucun bip détecté. Rapprochez la source et réduisez le bruit.');$('#in').value=code;run();say('Son transcrit.')}catch(e){say('Ce fichier audio ne peut pas être lu.')}}
const morseCode=()=>(dec?$('#in'):$('#out')).value.replace(/[·•]/g,'.').replace(/[−–—_]/g,'-');
function wavFile(){const c=morseCode();if(!/[.\-]/.test(c)){toast('Aucun morse à exporter');return null}const wav=morseWav(c);
 if(!window.lamejs){say('Encodeur MP3 non chargé (connexion ?) : fichier créé en WAV.');return new File([wav],'morse-icode.wav',{type:'audio/wav'})}
 const s=new Int16Array(wav,44),enc=new lamejs.Mp3Encoder(1,16000,64),parts=[];for(let i=0;i<s.length;i+=1152)parts.push(enc.encodeBuffer(s.subarray(i,i+1152)));parts.push(enc.flush());
 return new File(parts,'morse-icode.mp3',{type:'audio/mpeg'})}
async function save(f){try{if(window.claude){const d=await window.claude.use('downloads');if(!d)return say('Export impossible dans cet aperçu. Utilisez la version du zip.');await d.save({filename:f.name,data:f})}
 else{const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;document.body.append(a);a.click();a.remove()}say('Fichier son exporté.')}catch(e){say('Export annulé ou impossible.')}}
$('#save').onclick=()=>{const f=wavFile();if(f)save(f)};
$('#send').onclick=async()=>{const f=wavFile();if(!f)return;try{if(!navigator.canShare?.({files:[f]}))throw 0;await navigator.share({files:[f]})}catch(e){if(e?.name!=='AbortError'){say('Envoi direct indisponible : exportez le son, puis joignez-le dans WhatsApp.')}}};
$('#imp').onclick=()=>$('#file').click();
const isAudio=f=>/^audio\/|ogg$/.test(f.type)||/\.(mp3|wav|aac|m4a|opus|ogg|oga|amr|flac|webm)$/i.test(f.name);
function openAudio(f){if(!dec){dec=true;ui()}$('#player').src=URL.createObjectURL(f);$('#player').hidden=false;transcribe(f)}
$('#file').onchange=e=>{const f=e.target.files[0];e.target.value='';if(!f)return;if(!isAudio(f))return say('Ce n’est pas un fichier audio.');openAudio(f)};
$('#mic').onclick=async()=>{
 if(rec?.state==='recording')return rec.stop();if(sr)return sr.stop();stopPlay();
 if(tab==='morse'&&dec){try{const s=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}}),parts=[];rec=new MediaRecorder(s);
   rec.ondataavailable=e=>parts.push(e.data);rec.onstop=()=>{s.getTracks().forEach(t=>t.stop());const b=new Blob(parts,{type:rec.type});$('#player').src=URL.createObjectURL(b);$('#player').hidden=false;if(tab==='morse'&&dec)transcribe(b)};
   rec.start();say('Enregistrement du morse… touchez le micro pour arrêter.')}catch(e){say('Micro indisponible ou refusé. Utilisez « Importer un son ».')}return}
 const S=window.SpeechRecognition||window.webkitSpeechRecognition;if(!S)return say('La dictée n’est pas disponible sur ce navigateur. Essayez Chrome.');
 sr=new S();sr.lang='fr-FR';sr.onresult=e=>{const i=$('#in');i.value=(i.value+' '+e.results[0][0].transcript).trim();run()};
 sr.onerror=()=>say('Dictée impossible : autorisez le micro et vérifiez la connexion.');sr.onend=()=>{sr=null;if($('#voice').textContent==='Parlez…')say('')};
 try{sr.start();say('Parlez…')}catch(e){sr=null;say('Dictée impossible ici.')}};
if(location.search.includes('partage'))(async()=>{history.replaceState(null,'',location.pathname);const c=await caches.open('icode-partage'),r=await c.match('audio');if(!r)return;await c.delete('audio');const b=await r.blob();tab='morse';dec=true;ui();$('#player').src=URL.createObjectURL(b);$('#player').hidden=false;transcribe(b)})();
$$('nav button').forEach(b=>b.addEventListener('click',()=>window.stopAll()));
} else module.exports={decodeAudio,morseWav};
