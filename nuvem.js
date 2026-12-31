/* Liga o site ao Supabase com a mesma interface que ele já usa: db (doc, collection), assets e downloads.
   Entrada só com a conta do dono. Gravações sem internet ficam guardadas no aparelho e sobem depois. */
(()=>{
const{url,chave}=window.CONFIG_NUVEM,$i=x=>document.getElementById(x);
const sb=supabase.createClient(url,chave,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
const BALDE='arquivos',DIA=864e5,links={},vistos={},ouve={},FILA='fila-gravacoes';
let uid='',ultimo='',abriu,recupera=false;
const erro=(e,c)=>Object.assign(Error(e?.message||String(e)),{code:c||e?.code||'erro'});
const semRede=e=>!navigator.onLine||e?.name==='AuthRetryableFetchError'||/fetch|network|load failed|timeout/i.test(e?.message||'')||[0,502,503,504].includes(e?.status);

/* entrada */
const caixa=h=>{document.body.classList.add('entrar');$i('app').innerHTML=`<section class="cx cardx" style="max-width:420px;margin-top:8vh">${h}</section>`};
const msg=t=>{const e=$i('ent-m');if(e)e.textContent=t};
function telaEntrar(){caixa(`<h1 style="margin-bottom:6px">Entrar</h1><p class="tx2">Só a sua conta abre este site.</p><form id="ent"><label>E-mail<input id="ent-e" type="email" autocomplete="username" required></label><label style="margin-top:12px">Senha<input id="ent-s" type="password" autocomplete="current-password" required></label><p id="ent-m" class="peq" role="alert" style="min-height:22px;margin:10px 0 4px"></p><button class="pri" style="width:100%">Entrar</button></form><button class="txb" id="ent-r" style="margin-top:8px">Esqueci a senha</button>`);
  $i('ent').onsubmit=async e=>{e.preventDefault();e.stopPropagation();msg('Entrando…');const{error}=await sb.auth.signInWithPassword({email:$i('ent-e').value.trim(),password:$i('ent-s').value});if(error)msg(semRede(error)?'Sem internet. Tente de novo.':/invalid/i.test(error.message)?'E-mail ou senha não conferem.':'Não consegui entrar. Tente de novo em um minuto.')};
  $i('ent-r').onclick=async()=>{const m=$i('ent-e').value.trim();if(!m)return msg('Escreva seu e-mail acima primeiro.');const{error}=await sb.auth.resetPasswordForEmail(m,{redirectTo:location.origin+location.pathname});msg(error?'Não consegui enviar. Tente de novo mais tarde.':'Se o e-mail estiver certo, chega um link para criar outra senha.')}}
function telaSenha(){caixa(`<h1 style="margin-bottom:12px">Nova senha</h1><form id="ent"><label>Senha nova, com 10 caracteres ou mais<input id="ent-s" type="password" autocomplete="new-password" minlength="10" required></label><p id="ent-m" class="peq" role="alert" style="min-height:22px;margin:10px 0 4px"></p><button class="pri" style="width:100%">Salvar</button></form>`);
  $i('ent').onsubmit=async e=>{e.preventDefault();e.stopPropagation();const{error}=await sb.auth.updateUser({password:$i('ent-s').value});if(error)return msg('Não consegui salvar. Use uma senha mais longa.');recupera=false;location.replace(location.pathname)}}
const entrou=new Promise(ok=>abriu=ok);
sb.auth.onAuthStateChange((ev,s)=>setTimeout(()=>{
  if(ev==='PASSWORD_RECOVERY'){recupera=true;return telaSenha()}
  if(recupera)return;
  if(s&&!uid){uid=s.user.id;if(document.body.classList.contains('entrar')){document.body.classList.remove('entrar');$i('app').innerHTML='<p class="mut">Carregando suas questões e revisões…</p>'}abriu();carrega()}
  else if(!s&&ev==='INITIAL_SESSION')telaEntrar();
  else if(ev==='SIGNED_OUT')location.replace(location.pathname)},0));

/* as telas vêm da hospedagem, que é pública; a lista de disciplinas e a ordem das aulas vêm do banco, depois do login */
async function carrega(){let b;for(;;){const{data,error}=await sb.from('docs').select('id,data').eq('col','base').eq('apagado',false);if(!error){b=Object.fromEntries(data.map(r=>[r.id,r.data.lista]));break}$i('app').innerHTML=`<p class="mut">${semRede(error)?'Sem conexão. Continuo tentando…':'Não consegui ler seus dados. Continuo tentando…'}</p>`;console.warn('base',error.message);await new Promise(k=>setTimeout(k,4000))}
  if(!b.disciplinas)return telaPrimeira();window.DISCIPLINAS=b.disciplinas;window.ORDEM=b.ordem||[];
  for(const u of window.TELAS_JS){const s=document.createElement('script');s.src=u;s.async=false;s.onerror=()=>{$i('app').innerHTML='<div class="vazio"><h2>A página não carregou inteira</h2><p>Confira a internet e recarregue.</p></div>'};document.body.append(s)}}
function telaPrimeira(){let x=null;caixa(`<h1 style="margin-bottom:6px">Primeiro acesso</h1><p class="tx2">Ainda não há dados nesta conta. Escolha o arquivo com os dados do site antigo. Faça isto no computador.</p><label>Arquivo<input type="file" id="pr-a" accept="application/json,.json"></label><p id="ent-m" class="peq" role="status" style="min-height:22px;margin:10px 0 4px"></p><button class="pri" id="pr-b" style="width:100%" disabled>Trazer meus dados</button><button class="txb" id="pr-s" style="margin-top:8px">Sair</button>`);
  $i('pr-s').onclick=()=>sb.auth.signOut({scope:'local'});$i('pr-a').onchange=async e=>{x=null;$i('pr-b').disabled=true;const f=e.target.files[0];if(!f)return;msg('Lendo o arquivo…');try{x=confere(JSON.parse(await f.text()));msg(`${Object.keys(x.docs).length} registros e ${x.arquivos.length} arquivos.`);$i('pr-b').disabled=false}catch{msg('Este arquivo não é uma cópia deste site.')}};
  $i('pr-b').onclick=async()=>{$i('pr-b').disabled=$i('pr-a').disabled=true;try{const r=await restaura(x,msg);msg(`Pronto: ${r.docs} registros conferidos e ${r.arquivos} arquivos enviados. Abrindo…`);setTimeout(()=>location.replace(location.pathname),1800)}catch(e){console.error(e);msg('Não terminou: '+e.message+' Tente de novo.');$i('pr-b').disabled=$i('pr-a').disabled=false}}}

/* leitura: tudo na abertura, depois só o que mudou */
async function puxa(desde){const l=[];for(let i=0;;i+=500){let q=sb.from('docs').select('col,id,data,apagado,em').neq('col','textos');if(desde)q=q.gte('em',desde);else q=q.eq('apagado',false);
  const{data,error}=await q.order('em').order('col').order('id').range(i,i+499);if(error)throw erro(error);l.push(...data);if(data.length<500)return l}}
const foto=r=>({id:r.id,exists:!r.apagado,data:()=>r.data,metadata:{fromCache:false}});
const idsDe=r=>r.apagado?[]:[r.data.arquivo,r.data.gabArq,...(r.col==='marcas'?(r.data.imgs||[]).map(x=>x.id):[])].filter(x=>/^[\w-]+$/.test(x||''));
async function assina(ids){ids=[...new Set(ids)].filter(i=>!(links[i]?.ate>Date.now()+DIA));for(let i=0;i<ids.length;i+=100){const p=ids.slice(i,i+100),{data,error}=await sb.storage.from(BALDE).createSignedUrls(p.map(x=>uid+'/'+x),7*86400);if(error){console.warn('links',error);return}data.forEach((d,k)=>{if(d.signedUrl)links[p[k]]={u:d.signedUrl,ate:Date.now()+7*DIA}})}}
let indo=null;
async function busca(ini){const l=await puxa(ini?'':ultimo&&new Date(new Date(ultimo)-15e3).toISOString());await assina(l.flatMap(idsDe));const por={};
  for(const r of l){const k=r.col+'/'+r.id;if(r.em>ultimo)ultimo=r.em;if(!ini&&vistos[k]===r.em)continue;vistos[k]=r.em;(por[r.col]??=[]).push(r)}
  for(const c in ouve){const m=(por[c]||[]).filter(r=>!fila.some(f=>f.c===c&&f.i===r.id));if(!m.length&&!ini)continue;ouve[c].f({docs:m.map(foto),docChanges:()=>m.map(r=>({type:r.apagado?'removed':'added',doc:foto(r)})),metadata:{fromCache:false}})}}
const atualiza=()=>indo??=busca().catch(e=>console.warn('atualizar',e.message)).finally(()=>indo=null);
let marcado=0;
function inicia(){if(marcado)return;marcado=1;setTimeout(async()=>{for(let n=0;;n++)try{await sobe();await busca(1);break}catch(e){console.warn('abrir',e.message);if(!semRede(e)&&n>2)return Object.values(ouve).forEach(o=>o.er(e));await new Promise(k=>setTimeout(k,Math.min(15e3,1500*(n+1))))}
  const ve=async volta=>{if(document.hidden||await versao(volta))return;atualiza();assina(Object.keys(links))};setInterval(ve,45e3);document.addEventListener('visibilitychange',()=>ve(true));addEventListener('hashchange',()=>troca(true));addEventListener('online',()=>{sobe();atualiza()})},0)}

/* aba aberta há muito tempo: se o site mudou, os dados novos podem não combinar com as telas antigas. Confere a versão antes de buscar dados.
   Recarrega sozinho só ao voltar para a aba ou trocar de tela, e nunca no meio de questão, prova, cartão ou texto digitado; nesses casos mostra o aviso */
const VER=t=>[...new Set(t.match(/[\w/-]+\.(?:js|css)\?v=[0-9a-f]{8}/g)||[])].sort().join(),minha=VER(document.documentElement.innerHTML);let nova='';
const livre=()=>!fila.length&&/^(|hoje|planejamento|disciplinas.*|disciplina-.*|historico|estatisticas|revisoes|treino|fixacao|mentoria|erros)$/.test(location.hash.slice(1))&&!document.querySelector('.veu,dialog[open]')&&![...document.querySelectorAll('#app textarea,#app input:not([type=checkbox]):not([type=radio])')].some(e=>e.value!==e.defaultValue);
function troca(pode){if(!nova)return false;let ja=nova;try{ja=sessionStorage.getItem('trocou')||''}catch{}
  if(pode===true&&ja!==nova&&livre()){sessionStorage.setItem('trocou',nova);location.reload();return true}
  if(!$i('novav')){const e=document.createElement('div');e.id='novav';e.setAttribute('role','status');e.innerHTML='<span>O site foi atualizado.</span> <button>Atualizar agora</button>';e.lastChild.onclick=()=>location.reload();document.body.prepend(e)}return false}
async function versao(pode){try{const x=await fetch(location.pathname,{cache:'no-store'}),t=x.ok?VER(await x.text()):'';if(t.includes('nuvem.js'))nova=t===minha?'':t;if(!nova)$i('novav')?.remove()}catch{}return troca(pode)}

/* gravação em fila única, na ordem em que foi feita */
let fila=[];try{fila=JSON.parse(localStorage.getItem(FILA)||'[]')}catch{}
const guarda=()=>{try{fila.length?localStorage.setItem(FILA,JSON.stringify(fila.map(({c,i,o,d})=>({c,i,o,d})))):localStorage.removeItem(FILA)}catch{}};
const faixa=()=>{let e=$i('semrede');const n=fila.length;if(!n||!avisoRede){e?.remove();return}if(!e){e=document.createElement('div');e.id='semrede';e.setAttribute('role','status');document.body.append(e)}e.textContent=`${navigator.onLine?'Sem conexão com o banco':'Sem internet'}. ${n===1?'1 alteração guardada':n+' alterações guardadas'} neste aparelho, ${n===1?'sobe':'sobem'} quando voltar.`};
let subindo=null,avisoRede=false;
function sobe(){return subindo??=(async()=>{while(fila.length){const f=fila[0];const{data,error,status}=await sb.rpc('grava',{p_col:f.c,p_id:f.i,p_op:f.o,p_data:f.d??null});
    /* sem rede, servidor fora ou entrada vencida: a gravação fica na fila, nunca é descartada */
    if(error&&(semRede(error)||[0,401,403,408,429].includes(status)||status>=500)){if(status===401)await sb.auth.refreshSession().catch(()=>{});avisoRede=true;faixa();await new Promise(k=>setTimeout(k,4000));continue}
    fila.shift();guarda();avisoRede=false;faixa();if(error){console.error('gravar',f.c+'/'+f.i,error);f.no?.(erro(error,'recusado'))}else{vistos[f.c+'/'+f.i]=data;f.ok?.()}}})().finally(()=>subindo=null)}
const poe=(p,o,d)=>new Promise((ok,no)=>{const[c,...r]=p.split('/');fila.push({c,i:r.join('/'),o,d:d===undefined?undefined:JSON.parse(JSON.stringify(d)),ok,no});guarda();sobe()});
addEventListener('beforeunload',e=>{if(fila.length&&avisoRede){try{localStorage.getItem(FILA)||e.preventDefault()}catch{e.preventDefault()}}});
const db={doc:p=>({set:d=>poe(p,'set',d),update:d=>poe(p,'update',d),delete:()=>poe(p,'delete')}),collection:c=>({onSnapshot:(f,er)=>{ouve[c]={f,er:er||(()=>{})};inicia()}})};

/* arquivos. De todo PDF enviado fica também o texto, para o Claude ler pelo banco */
async function textoDe(b,id){try{if(b.type!=='application/pdf'||typeof abrePdf!=='function')return;const d=await abrePdf(await b.arrayBuffer()),P=[];for(let i=1;i<=d.numPages;i++){const c=await(await d.getPage(i)).getTextContent();P.push(c.items.map(t=>t.str+(t.hasEOL?'\n':'')).join(''))}await poe('textos/'+id,'set',{paginas:P,em:Date.now()})}catch(e){console.warn('texto do PDF',e)}}
async function envia(b,tipo,id){const{error}=await sb.storage.from(BALDE).upload(uid+'/'+id,b,{contentType:tipo,upsert:true,cacheControl:'604800'});if(error)throw erro(error);await assina([id])}
const assets={upload:async(b,o)=>{const id=crypto.randomUUID();await envia(b,o?.type||b.type,id);textoDe(b,id);return{id,url:links[id]?.u||'',sizeBytes:b.size,contentType:o?.type||b.type}},
  delete:async id=>{const{error}=await sb.storage.from(BALDE).remove([uid+'/'+id]);if(error)throw erro(error);delete links[id]}};
async function baixa(nome,dado,tipo='text/plain;charset=utf-8'){const f=new File([dado],nome,{type:tipo}),toque=matchMedia('(pointer:coarse)').matches;
  if(toque&&navigator.canShare?.({files:[f]}))try{return await navigator.share({files:[f]})}catch(e){if(e.name==='AbortError')throw e}
  const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=nome;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)}
const downloads={save:x=>baixa(x.filename,x.data)};

/* cópia de segurança: um arquivo só, com os dados, os PDFs e as imagens */
const b64=b=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result.slice(r.result.indexOf(',')+1));r.onerror=()=>no(r.error);r.readAsDataURL(b)});
async function copia(diz){await sobe();diz('Lendo os dados…');const l=await puxa(''),docs={},arquivos=[],ids=[...new Set(l.flatMap(idsDe))];for(const r of l)docs[r.col+'/'+r.id]=r.data;let k=0;
  for(const id of ids){diz(`Baixando os arquivos, ${++k} de ${ids.length}…`);const{data,error}=await sb.storage.from(BALDE).download(uid+'/'+id);if(error)throw erro('arquivo '+id+': '+error.message);arquivos.push({id,tipo:data.type,b64:await b64(data)})}
  diz('Montando o arquivo…');return{versao:1,feita:new Date().toISOString(),docs,arquivos}}
function confere(x){if(x?.versao!==1||!x.docs||typeof x.docs!=='object'||!Array.isArray(x.arquivos)||!Object.keys(x.docs).every(k=>/^[a-z]+\/.+/.test(k)))throw erro('Este arquivo não é uma cópia deste site.');return x}
async function restaura(x,diz){confere(x);let k=0;for(const a of x.arquivos){diz(`Enviando os arquivos, ${++k} de ${x.arquivos.length}…`);if(!/^[\w-]+$/.test(a.id))continue;const b=Uint8Array.from(atob(a.b64),c=>c.charCodeAt(0));await envia(new Blob([b],{type:a.tipo}),a.tipo,a.id)}
  const l=Object.entries(x.docs).map(([p,data])=>{const i=p.indexOf('/');return{col:p.slice(0,i),id:p.slice(i+1),data}});for(let i=0;i<l.length;i+=25){diz(`Gravando os dados, ${Math.min(i+25,l.length)} de ${l.length}…`);const{error}=await sb.rpc('grava_lote',{p_docs:l.slice(i,i+25)});if(error)throw erro(error)}
  diz('Conferindo…');const t=await puxa(''),tem=new Map(t.map(r=>[r.col+'/'+r.id,r.data])),ig=(a,b)=>JSON.stringify(ord(a))===JSON.stringify(ord(b)),falta=Object.keys(x.docs).filter(p=>!ig(tem.get(p),x.docs[p]));if(falta.length)throw erro(falta.length+' registros não conferem: '+falta.slice(0,3).join(', '));return{docs:l.length,arquivos:x.arquivos.length}}
const ord=v=>Array.isArray(v)?v.map(ord):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,ord(v[k])])):v;

/* instalar como aplicativo: o Chrome avisa quando dá, e o botão aparece na tela Conta */
let convite=null;const noApp=()=>matchMedia('(display-mode:standalone)').matches||navigator.standalone===true;
const avisaApp=()=>dispatchEvent(new Event('app-mudou'));
addEventListener('beforeinstallprompt',e=>{e.preventDefault();convite=e;avisaApp()});addEventListener('appinstalled',()=>{convite=null;avisaApp()});
const app={dentro:noApp,pode:()=>!!convite,instala:async()=>{const c=convite;if(!c)return'';convite=null;await c.prompt();const r=(await c.userChoice).outcome;avisaApp();return r}};

window.NUVEM={app,url_arq:id=>links[id]?.u||'',copia,confere,restaura,baixa,sair:()=>sb.auth.signOut({scope:'local'}),pendentes:()=>fila.length,email:async()=>(await sb.auth.getSession()).data.session?.user.email||''};
window.claude={use:async n=>{await entrou;return{db,assets,downloads}[n]||null}};
})();
