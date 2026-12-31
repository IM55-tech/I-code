(()=>{const a=$('#music');let songs=[],queue=[],cur=null,view='Chansons',group=null,mode=0,taps=0,last=0,url,db,ctx,nodes,preset='Normal';
const json=(k,d)=>{try{return JSON.parse(store.get(k))||d}catch(e){return d}};let lists=json('cats',[]),gains=json('eq',[0,0,0,0,0]),bass=0,rev=0;
const el=(t,x,c,f)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;if(c)e.className=c;if(f)e.onclick=f;return e};
const fmt=s=>isFinite(s)?Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0'):'0:00';
const inL=s=>s.lists||(s.cat?[s.cat]:[]);
const tx=(m,f)=>new Promise((ok,no)=>{if(!db)return ok();const t=db.transaction('s',m),r=f(t.objectStore('s'));t.oncomplete=()=>ok(r.result);t.onerror=t.onabort=()=>no(t.error)});
const save=s=>tx('readwrite',o=>o.put(s)).catch(()=>toast('Mémoire pleine : morceau non conservé'));
async function tags(f){const o={};try{const head=new Uint8Array(await f.slice(0,10).arrayBuffer());if(String.fromCharCode(...head.slice(0,3))!=='ID3'||head[3]<3)return o;
 const safe=(b,i,s)=>s?b[i]*2097152+b[i+1]*16384+b[i+2]*128+b[i+3]:b[i]*16777216+b[i+1]*65536+b[i+2]*256+b[i+3];
 const b=new Uint8Array(await f.slice(10,10+safe(head,6,true)).arrayBuffer());
 for(let p=0;p+10<b.length;){const id=String.fromCharCode(...b.slice(p,p+4)),n=safe(b,p+4,head[3]===4);if(!n||!/^\w{4}$/.test(id))break;const d=b.slice(p+10,p+10+n);p+=10+n;
  const k={TIT2:'title',TPE1:'artist',TALB:'album'}[id];
  if(k)o[k]=new TextDecoder(['windows-1252','utf-16','utf-16be','utf-8'][d[0]]).decode(d.slice(1)).replace(/\0/g,'').trim();
  if(id==='APIC'){let i=d.indexOf(0,1);const type=String.fromCharCode(...d.slice(1,i));i+=2;if(d[0]===1||d[0]===2){while(i<d.length&&(d[i]||d[i+1]))i+=2;i+=2}else i=d.indexOf(0,i)+1;o.cover=new Blob([d.slice(i)],{type})}}}catch(e){}return o}
const arts=new Map();
function art(s){if(!s)return art({title:''});if(!arts.has(s.id||s.title)){let u;if(s.cover)u=URL.createObjectURL(s.cover);else{const n=[...s.title].reduce((x,c)=>x+c.charCodeAt(0),0)%360;u='data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"><rect width="300" height="300" fill="hsl(${n},55%,32%)"/><circle cx="150" cy="150" r="90" fill="#111"/><circle cx="150" cy="150" r="30" fill="hsl(${n},70%,60%)"/></svg>`)}arts.set(s.id||s.title,u)}return arts.get(s.id||s.title)}
const img=s=>{const i=el('img');i.src=art(s);i.alt='';return i};
function row(s,l){const d=el('div',null,'r'+(s===cur?' on':'')),t=el('button',null,'t',()=>play(s,l));t.append(el('b',s.title),el('small',s.artist));d.append(img(s),t,el('button','⋮',null,()=>menu(s)));return d}
function draw(){const tabs=['Chansons','Favoris','Playlists','Albums','Artistes'];$('#tabs').replaceChildren(...tabs.map(n=>el('button',n,n===view?'sel':'',()=>{view=n;group=null;draw()})));
 const q=$('#find').value.toLowerCase();let l=songs.filter(s=>(s.title+' '+s.artist+' '+(s.album||'')).toLowerCase().includes(q)).sort((x,y)=>x.title.localeCompare(y.title));
 const key={Playlists:inL,Albums:s=>[s.album||'Album inconnu'],Artistes:s=>[s.artist]}[view],box=$('#list');box.className='';box.replaceChildren();
 if(view==='Favoris')l=l.filter(s=>s.fav);
 if(key&&group===null){const names=[...new Set([...(view==='Playlists'?lists:[]),...l.flatMap(key)])].sort();if(view==='Albums')box.className='grid';
  if(view==='Playlists')box.append(el('button','+ Nouvelle playlist',null,()=>newList()));
  for(const n of names){const g=l.filter(s=>key(s).includes(n)),open=()=>{group=n;draw()};
   if(view==='Albums'){const b=el('button',null,null,open);b.append(img(g[0]),el('div',n),el('small',g[0].artist));box.append(b)}else box.append(el('button',n+' ('+g.length+')','t',open))}return}
 if(key){l=l.filter(s=>key(s).includes(group));box.append(el('button','‹ '+group,null,()=>{group=null;draw()}))}
 if(l.length)box.append(el('button','⇄ Tout en aléatoire',null,()=>{mode=1;play(l[Math.floor(Math.random()*l.length)],l)}),...l.map(s=>row(s,l)));else box.append(el('p','Aucun morceau ici.'))}
function info(){$('#song').textContent=$('#mt').textContent=cur?cur.title:'Aucun morceau';$('#artist').textContent=$('#ma').textContent=cur?cur.artist:'';$('#big').src=$('#mart').src=art(cur);$('#fav').classList.toggle('on',!!cur?.fav);words();
 if(cur&&'mediaSession'in navigator)navigator.mediaSession.metadata=new MediaMetadata({title:cur.title,artist:cur.artist,artwork:[{src:art(cur)}]})}
function play(s,l){if(l)queue=[...l];cur=s;URL.revokeObjectURL(url);url=URL.createObjectURL(s.file);a.src=url;ctx?.resume();a.play().catch(()=>{});info();draw()}
function step(d){if(!queue.length)queue=[...songs];if(!queue.length)return $('#songs').click();let i=queue.indexOf(cur);if(mode===1&&queue.length>1){let j;do j=Math.floor(Math.random()*queue.length);while(j===i);i=j}else i=i<0?0:(i+d+queue.length)%queue.length;play(queue[i])}
const toggle=()=>cur?(a.paused?a.play():a.pause()):step(1);
function sheet(title,...kids){$('#sheet').replaceChildren(el('button','✕ '+title,null,()=>$('#sheet').hidden=true),...kids);$('#sheet').hidden=false}
function newList(s){const i=el('input');i.placeholder='Nom de la playlist';i.maxLength=30;sheet('Nouvelle playlist',i,el('button','Créer',null,()=>{const n=i.value.trim();if(!n||lists.includes(n))return toast('Choisissez un autre nom');lists.push(n);store.set('cats',JSON.stringify(lists));if(s){s.lists=[...inL(s),n];save(s)}$('#sheet').hidden=true;draw()}))}
function addTo(s){sheet('Ajouter à une playlist',...lists.map(n=>el('button',(inL(s).includes(n)?'✓ ':'')+n,null,()=>{const l=inL(s);s.lists=l.includes(n)?l.filter(x=>x!==n):[...l,n];save(s);addTo(s);draw()})),el('button','+ Nouvelle playlist',null,()=>newList(s)))}
function menu(s){sheet(s.title,el('button',s.fav?'Retirer des favoris':'Ajouter aux favoris',null,()=>{s.fav=!s.fav;save(s);$('#sheet').hidden=true;info();draw()}),el('button','Ajouter à une playlist',null,()=>addTo(s)),el('button','Retirer du lecteur',null,()=>{songs=songs.filter(x=>x!==s);queue=queue.filter(x=>x!==s);tx('readwrite',o=>o.delete(s.id)).catch(()=>{});if(s===cur){cur=null;a.pause();a.removeAttribute('src');info()}$('#sheet').hidden=true;draw()}))}
const showQueue=()=>sheet('File d’attente',...queue.map(s=>row(s)));
function words(){const t=cur?.lyrics||'',lines=[];for(const l of t.split(/\r?\n/)){const m=l.match(/^\[(\d+):(\d+(?:\.\d+)?)\](.*)/),p=el('p',m?m[3]:l.replace(/^\[.*?\]/,''));if(m)p.dataset.t=+m[1]*60+ +m[2];if(p.textContent.trim())lines.push(p)}
 $('#words').replaceChildren(...lines,el('button',t?'Remplacer les paroles':'Importer les paroles (.lrc ou .txt)',null,()=>cur?$('#lrc').click():toast('Choisissez un morceau')))}
function graph(){if(!nodes){ctx=new (window.AudioContext||window.webkitAudioContext)();const src=ctx.createMediaElementSource(a),f=[60,230,910,3600,14000].map(x=>{const n=ctx.createBiquadFilter();n.type='peaking';n.frequency.value=x;return n}),b=ctx.createBiquadFilter(),cv=ctx.createConvolver(),wet=ctx.createGain();b.type='lowshelf';b.frequency.value=120;
 const buf=ctx.createBuffer(2,ctx.sampleRate*2,ctx.sampleRate);for(let c=0;c<2;c++){const d=buf.getChannelData(c);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3)}cv.buffer=buf;
 [src,...f,b].reduce((x,y)=>(x.connect(y),y));b.connect(ctx.destination);b.connect(cv);cv.connect(wet).connect(ctx.destination);nodes={f,b,wet}}
 ctx.resume();nodes.f.forEach((n,i)=>n.gain.value=gains[i]);nodes.b.gain.value=bass;nodes.wet.gain.value=rev/100}
function equal(){const P={Normal:[0,0,0,0,0],'Hip-Hop':[6,4,0,1,3],Rock:[5,2,-2,3,5],Pop:[-1,3,5,2,-1],Jazz:[3,2,-2,2,4],Dance:[6,1,2,4,2],Folklorique:[3,1,0,2,-1]};
 const slider=(t,min,max,v,f)=>{const l=el('label',t),i=el('input');i.type='range';i.min=min;i.max=max;i.value=v;i.oninput=()=>{f(+i.value);graph()};l.append(i);return l};
 sheet('Égaliseur',...Object.keys(P).map(n=>el('button',n,'chip'+(n===preset?' main':''),()=>{preset=n;gains=[...P[n]];store.set('eq',JSON.stringify(gains));graph();equal()})),...['60 Hz','230 Hz','910 Hz','3,6 kHz','14 kHz'].map((t,i)=>slider(t,-15,15,gains[i],v=>{gains[i]=v;preset='';store.set('eq',JSON.stringify(gains))})),slider('Boost de basses',0,15,bass,v=>bass=v),slider('Réverbe (grand hall)',0,100,rev,v=>rev=v))}
const theme=c=>{document.body.style.setProperty('--c1',c);store.set('theme',c)};
$('#thm').onclick=()=>sheet('Thèmes',...['#2b1855','#8a1246','#0b4f6c','#0f5146','#6b5b0e','#7a3410','#111111'].map(c=>{const b=el('button','', 'sw',()=>theme(c));b.style.background=c;b.setAttribute('aria-label','Thème '+c);return b}));
if(store.get('theme'))theme(store.get('theme'));
$('#add').onclick=()=>$('#songs').click();
$('#songs').onchange=async e=>{const files=[...e.target.files];e.target.value='';navigator.storage?.persist?.();for(const f of files){if(songs.some(s=>s.file.name===f.name&&s.file.size===f.size))continue;const n=f.name.replace(/\.[^.]+$/,'').replace(/_/g,' '),i=n.indexOf(' - '),t=await tags(f),s={id:Date.now()+'-'+Math.random(),file:f,fav:false,lists:[],...t,title:t.title||(i>0?n.slice(i+3):n),artist:t.artist||(i>0?n.slice(0,i):'Artiste inconnu')};songs.push(s);await save(s)}draw()};
$('#lrc').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f||!cur)return;cur.lyrics=await f.text();save(cur);words()};
$('#qs').onclick=()=>{const f=$('#find');f.hidden=!f.hidden;f.value='';draw();f.focus()};$('#find').oninput=draw;
$('#open').onclick=()=>cur?$('#full').hidden=false:$('#songs').click();$('#close').onclick=()=>$('#full').hidden=true;
const pane=w=>{$('#words').hidden=!w;$('#big').hidden=w;$('#vl').className=w?'sel':'';$('#vs').className=w?'':'sel'};$('#vl').onclick=()=>pane(true);$('#vs').onclick=()=>pane(false);
$('#pp').onclick=$('#mpp').onclick=toggle;$('#prev').onclick=()=>step(-1);$('#next').onclick=()=>step(1);
$('#mode').onclick=()=>{mode=(mode+1)%3;toast(['Lecture dans l’ordre','Lecture aléatoire','Répéter le morceau'][mode])};
$('#fav').onclick=()=>{if(cur){cur.fav=!cur.fav;save(cur);info();draw()}};$('#plus').onclick=()=>cur&&addTo(cur);$('#more').onclick=()=>cur&&menu(cur);$('#q').onclick=$('#mq').onclick=showQueue;$('#eq').onclick=equal;
a.onended=()=>mode===2?a.play():step(1);
a.onplay=a.onpause=()=>['#pp','#mpp'].forEach(i=>$(i+' path').setAttribute('d',a.paused?'M8 5v14l11-7z':'M8 5v14M16 5v14'));
a.ontimeupdate=()=>{$('#seek').value=a.currentTime/a.duration*100||0;$('#t0').textContent=fmt(a.currentTime);$('#t1').textContent=fmt(a.duration);const p=[...$$('#words p[data-t]')].filter(x=>+x.dataset.t<=a.currentTime).pop();if(p&&!p.classList.contains('cur')){$('#words .cur')?.classList.remove('cur');p.classList.add('cur');p.scrollIntoView({block:'nearest'})}};
$('#seek').oninput=e=>{if(a.duration)a.currentTime=e.target.value/100*a.duration};
if('mediaSession'in navigator)for(const [k,f] of [['play',()=>a.play()],['pause',()=>a.pause()],['previoustrack',()=>step(-1)],['nexttrack',()=>step(1)],['seekto',d=>a.currentTime=d.seekTime]])try{navigator.mediaSession.setActionHandler(k,f)}catch(e){}
['#mic','#play'].forEach(i=>$(i).addEventListener('click',()=>a.pause()));
function show(covered){window.stopAll();$('#share')?.remove();$('#sheet').hidden=$('#full').hidden=true;$('#cover').hidden=!covered;$('#app').hidden=covered;document.title=covered?'Musique':'I-code';document.body.classList.toggle('covered',covered);document.body.classList.toggle('morse',!covered&&tab==='morse');
 if(covered){$('#lock').hidden=true;$('#app').inert=false}else if(store.get('pin'))lock()}
$$('header img').forEach(i=>i.addEventListener('click',()=>{const t=Date.now();taps=t-last<600?taps+1:1;last=t;if(taps===3){taps=0;show($('#cover').hidden)}}));
$('#disc_on').checked=store.get('cover')!=='0';$('#disc_on').onchange=e=>store.set('cover',e.target.checked?'1':'0');
if($('#disc_on').checked)show(true);info();draw();
try{const r=indexedDB.open('musique',1);r.onupgradeneeded=()=>r.result.createObjectStore('s',{keyPath:'id'});r.onsuccess=async()=>{db=r.result;const old=await tx('readonly',o=>o.getAll()).catch(()=>[]);songs=[...old.map(s=>({artist:'Artiste inconnu',title:s.file.name,...s})),...songs];draw()}}catch(e){}})();
