const $=s=>document.querySelector(s),$$=s=>document.querySelectorAll(s);
const mod=(a)=>((a%97)+97)%97;
const CHARS=['',..."ABCDEFGHIJKLMNOPQRSTUVWXYZ .,;:!?'\"-()0123456789ÉÈÊËÀÂÇÙÛÎÏÔŒ@/+=*%&_\n"];
const name=c=>c===' '?'espace':c==='\n'?'ligne':c;
const M={A:'.-',B:'-...',C:'-.-.',D:'-..',E:'.',F:'..-.',G:'--.',H:'....',I:'..',J:'.---',K:'-.-',L:'.-..',M:'--',N:'-.',O:'---',P:'.--.',Q:'--.-',R:'.-.',S:'...',T:'-',U:'..-',V:'...-',W:'.--',X:'-..-',Y:'-.--',Z:'--..',0:'-----',1:'.----',2:'..---',3:'...--',4:'....-',5:'.....',6:'-....',7:'--...',8:'---..',9:'----.','.':'.-.-.-',',':'--..--','?':'..--..',"'":'.----.','!':'-.-.--','/':'-..-.','(':'-.--.',')':'-.--.-',':':'---...',';':'-.-.-.','=':'-...-','+':'.-.-.','-':'-....-','"':'.-..-.','@':'.--.-.'};
const R=Object.fromEntries(Object.entries(M).map(([a,b])=>[b,a]));
const store={get(k){try{return localStorage.getItem('icode_'+k)}catch(e){return null}},set(k,v){try{v===null?localStorage.removeItem('icode_'+k):localStorage.setItem('icode_'+k,v)}catch(e){}}};
let tab='code',dec=false;
const clean=t=>t.normalize('NFC').toUpperCase().replace(/’/g,"'").replace(/[«»“”]/g,'"').replace(/[\u00a0\u202f]/g,' ');
function crypt(t,k){const out=[],steps=[],bad=[];for(const c of clean(t)){const n=CHARS.indexOf(c);if(n<1){bad.push(c);continue}const x=String(mod(22*n+k)).padStart(2,'0');out.push(x);steps.push([c,x])}return{text:out.join(''),steps,warn:bad.length?'Caractères ignorés : '+[...new Set(bad)].join(' '):''}}
function decrypt(t,k){if(/[^\d\s]/.test(t))return{text:'',steps:[],warn:'Le code ne doit contenir que des chiffres et des espaces.'};const d=t.replace(/\s/g,'');let text='',err=d.length%2?'Il manque un chiffre : les codes vont par 2.':'';const steps=[];for(let j=0;j+1<d.length;j+=2){const x=d.slice(j,j+2),c=CHARS[mod(22*(k-+x))]||'�';if(c==='�')err='Code invalide ou mauvaise variable k.';text+=c;steps.push([x,c])}return{text,steps,warn:err}}
function morse(t,d){const bad=[];let text;if(d){text=t.trim().replace(/[·•]/g,'.').replace(/[−–—_]/g,'-').split(/\s*\/\s*|\n/).map(w=>w.split(/\s+/).filter(Boolean).map(s=>R[s]||(bad.push(s),'�')).join('')).join(' ')}else{text=t.toUpperCase().replace(/’/g,"'").normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().split(/\s+/).map(w=>[...w].map(c=>M[c]||(bad.push(c),'')).filter(Boolean).join(' ')).filter(Boolean).join(' / ')}return{text,steps:[],warn:bad.length?'Non reconnu : '+bad.join(' '):''}}
function run(){const t=$('#in').value,k=Number($('#key').value);let r;
 if(tab==='morse')r=morse(t,dec);else if($('#key').value===''||!Number.isInteger(k)||k<0||k>96)r={text:'',steps:[],warn:'Choisissez un k entier entre 0 et 96 dans Paramètres.'};else r=(dec?decrypt:crypt)(t,k);
 $('#out').value=r.text;$('#warn').textContent=r.warn;}
function ui(){const m=tab==='morse';document.body.classList.toggle('morse',m&&!document.body.classList.contains('covered'));
 $$('nav button').forEach(b=>b.classList.toggle('on',b.dataset.tab===tab));
 $('#tool').hidden=tab==='set';$('#set').hidden=tab!=='set';
 $('#enc').textContent=m?'Texte → Morse':'Crypter';$('#dec').textContent=m?'Morse → Texte':'Décrypter';
 $('#enc').className=dec?'':'on pick';$('#dec').className=dec?'on pick':'';
 const code=m?'Morse':'Code';$('#inLab').textContent=dec?code+' à traduire':'Votre message';$('#outLab').textContent=dec?'Message':code;
 $('#sound').hidden=!m;$('#exp').hidden=!m;$('#player').hidden=true;$('#voice').textContent='';window.stopAll?.();const g=new Date().getHours();$('#hello').textContent=(g<5||g>=18?'Bonsoir':'Bonjour')+' ! '+(tab==='morse'?'Quel message morse voulez-vous transcrire aujourd’hui ?':'Que voulez-vous transcrire aujourd’hui ?');
 if(tab!=='set')run();lockUi()}
function toast(t){$('#toast').textContent=t;clearTimeout(toast.h);toast.h=setTimeout(()=>$('#toast').textContent='',2200)}
async function copy(t){if(!t)return toast('Rien à copier');try{await navigator.clipboard.writeText(t)}catch(e){const a=document.createElement('textarea');a.value=t;document.body.append(a);a.select();const ok=document.execCommand('copy');a.remove();if(!ok)return toast('Copie impossible : sélectionnez le texte')}toast('Copié')}
function share(t){if(!t)return toast('Rien à envoyer');$('#share')?.remove();const d=document.createElement('div');d.id='share';const u=encodeURIComponent(t);
 d.innerHTML='<div class="row"></div>';const add=(label,fn)=>{const b=document.createElement('button');b.textContent=label;b.onclick=()=>{d.remove();fn()};d.firstChild.append(b)};
 const open=url=>{const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener';a.click()};
 add('WhatsApp',()=>open('https://wa.me/?text='+u));add('SMS',()=>open('sms:?body='+u));
 add('Autre appli',async()=>{try{await navigator.share({text:t})}catch(e){if(e.name!=='AbortError'){await copy(t);toast('Copié : collez-le dans l’appli voulue')}}});add('Fermer',()=>{});document.body.append(d)}
let typed='';
function lock(){typed='';$('#dots').textContent='';$('#lockMsg').textContent='Entrez votre code PIN';$('#lock').hidden=false;$('#app').inert=true}
function lockUi(){const on=!!store.get('pin');$('#lockState').textContent=on?'Verrouillage activé. Saisissez le code actuel pour le désactiver.':'Verrouillage désactivé. Choisissez un code pour l’activer.';$('#pinBtn').textContent=on?'Désactiver':'Activer';$('#lockNow').hidden=!on}
[1,2,3,4,5,6,7,8,9,'',0,'⌫'].forEach(v=>{const b=document.createElement('button');b.textContent=v;if(v==='')b.style.visibility='hidden';b.onclick=()=>{typed=v==='⌫'?typed.slice(0,-1):(typed+v).slice(0,4);$('#dots').textContent='●'.repeat(typed.length);if(typed.length===4){if(typed===store.get('pin')){$('#lock').hidden=true;$('#app').inert=false}else{$('#lockMsg').textContent='Code incorrect, réessayez';typed='';$('#dots').textContent=''}}};$('#pad').append(b)});
$('#pinBtn').onclick=()=>{const p=$('#pin').value,cur=store.get('pin');if(!/^\d{4}$/.test(p))return toast('Il faut exactement 4 chiffres');if(cur&&p!==cur)return toast('Code actuel incorrect');store.set('pin',cur?null:p);$('#pin').value='';lockUi();toast(cur?'Verrouillage désactivé':store.get('pin')?'Verrouillage activé':'Stockage indisponible')};
$('#lockNow').onclick=lock;
$$('nav button').forEach(b=>b.onclick=()=>{if((b.dataset.tab==='morse')!==(tab==='morse')&&b.dataset.tab!=='set'){$('#in').value=''}tab=b.dataset.tab;ui()});
$('#enc').onclick=()=>{dec=false;ui()};$('#dec').onclick=()=>{dec=true;ui()};
$('#swap').onclick=()=>{$('#in').value=$('#out').value;dec=!dec;ui()};
$('#clear').onclick=()=>{$('#in').value='';run()};
$('#in').oninput=run;$('#key').oninput=()=>{store.set('k',$('#key').value);run()};
$$('[data-copy]').forEach(b=>b.onclick=()=>copy($('#'+b.dataset.copy).value));
$$('[data-share]').forEach(b=>b.onclick=()=>share($('#'+b.dataset.share).value));
CHARS.forEach((c,n)=>{if(n){const s=document.createElement('span');s.textContent=name(c)+' = '+n;$('#table').append(s)}});
$('#key').value=store.get('k')??7;ui();if(store.get('pin'))lock();
let prompter;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompter=e});
addEventListener('appinstalled',()=>$('#installMsg').textContent='I-code est installée.');
$('#install').onclick=async()=>{if(prompter){prompter.prompt();await prompter.userChoice;prompter=null;return}
 $('#installMsg').textContent=window.claude?'L’installation n’est pas possible dans cet aperçu : hébergez le contenu du zip en HTTPS.':/iphone|ipad/i.test(navigator.userAgent)?'Dans Safari : bouton Partager, puis « Sur l’écran d’accueil ».':'Dans Chrome : menu à trois points, puis « Installer l’application » ou « Ajouter à l’écran d’accueil ».'};
if('serviceWorker'in navigator&&!window.claude)navigator.serviceWorker.register('sw.js').catch(()=>{});
