/* Resolver, corrigir, grifar, anexar imagens e resultado. cur = lista aberta nesta aba. */
let cur=null;
const card0=k=>k.startsWith('cartao_')?k.slice(7):null;
const vista=(s,x)=>!!x&&(s.correcao==='imediata'||!!s.fim);
const enviaImg=()=>!!assets;

/* listas */
function comeca(o){if(!o.itens.length)return avisa('Ainda não há questões para esse filtro.');
  const id=uid(),ts=new Set(o.itens.map(k=>Q[k]?.t));
  grava('sessoes/'+id,{respostas:{},inicio:Date.now(),fim:null,dia:iso(),correcao:'imediata',oculto:ts.size>1,...o});abre(id)}
function abre(id){const s=S.sessoes[id];let i=s.itens.findIndex(q=>!s.respostas?.[q]);cur={id};painel='';poe(i<0?0:i);vai('resolver')}
function poe(i){const s=S.sessoes[cur.id];Object.assign(cur,{i,sel:s.correcao==='final'?s.respostas?.[s.itens[i]]?.e??null:null,risc:{},t0:Date.now(),form:0,gr:0,rev:0,antigos:0,acaba:0})}
function passa(i){poe(i);painel='';render();scrollTo(0,0)}
function comecaErros(l,titulo){const erroDe={};for(const x of l){const k=itemDoErro(x);if(!erroDe[k])erroDe[k]=x[0]}
  comeca({tipo:'erros',titulo,itens:Object.keys(erroDe),erroDe,oculto:true})}
function reprograma(s,k,x){ // a resposta decide quando o erro volta
  let id=s.erroDe?.[k];const hj=iso();
  if(!id)id=Object.keys(S.erros).find(e=>{const y=S.erros[e];return y.q===k&&aberto(y)&&y.fsrs?.ult!==hj&&(vence(y)<=hj||!x.c)});
  const e=S.erros[id];if(!e||!aberto(e))return;
  grava('erros/'+id,{fsrs:agenda(e.fsrs,hj,notaDe(x))},'update')}
function guarda(k,x){const s=S.sessoes[cur.id];grava('sessoes/'+cur.id,{respostas:{[k]:x}},'update');if(s.correcao!=='final')reprograma(s,k,x)}
function responde(conf){const s=S.sessoes[cur.id],k=s.itens[cur.i],ant=s.respostas?.[k];if(vista(s,ant))return;
  const base={ms:Math.min(Date.now()-cur.t0,9e5)+(ant?.ms||0),em:Date.now(),dia:iso(),conf};
  if(card0(k)){const e=S.erros[card0(k)];if(!cur.rev||!e)return;guarda(k,{e:0,c:conf>1,...base,t:e.topico,tp:'e',card:true});return render()}
  const q=Q[k];if(cur.sel==null||!q)return;
  guarda(k,{e:cur.sel,c:cur.sel===q.gabarito,...base,t:q.t,tp:ehFix(q)?'f':'e'});
  if(s.correcao==='final'&&cur.i<s.itens.length-1)passa(cur.i+1);else{cur.gr=0;render()}}
function termina(){const s=S.sessoes[cur.id],guia=s.revisao&&S.revisoes[s.revisao]&&pendR(S.revisoes[s.revisao])?s.revisao:0,rs=Object.values(s.respostas||{}),bra=s.itens.length-rs.length;
  if(!rs.length){grava('sessoes/'+cur.id,null,'delete');cur=null;return guia?irRev(guia):vai('hoje')}
  if(bra&&!cur.acaba){cur.acaba=1;return render()}
  if(s.correcao==='final')for(const k of s.itens)if(s.respostas[k])reprograma(s,k,s.respostas[k]);
  grava('sessoes/'+cur.id,{fim:Date.now()},'update');
  if(guia){passo(guia,'q',{f:1});cur=null;return irRev(guia)}
  cur.fim=1;render();scrollTo(0,0)}

/* grifos: posições no texto original, por parte (e = enunciado, 0 a 4 = alternativa) */
const grifosDe=(s,k)=>s.grifos?.[k]||[];
const antigos=k=>Object.entries(S.sessoes).filter(([id,s])=>id!==cur.id&&s.grifos?.[k]?.length).sort((a,b)=>b[1].inicio-a[1].inicio)[0]?.[1].grifos[k];
function pinta(txt,p,base,gs){let o='',i=0;const l=gs.map((g,n)=>({...g,n})).filter(g=>g.p===p).map(g=>({...g,a:Math.max(0,g.a-base),b:Math.min(txt.length,g.b-base)})).filter(g=>g.b>g.a).sort((x,y)=>x.a-y.a);
  for(const g of l){if(g.a<i)continue;o+=esc(txt.slice(i,g.a))+`<mark class="c${g.k}" data-n="${g.n}">${esc(txt.slice(g.a,g.b))}</mark>`;i=g.b}
  return o+esc(txt.slice(i))}
const parG=(txt,gs)=>[...String(txt??'').matchAll(/[^\n]+/g)].map(m=>`<p data-gp="e" data-o="${m.index}">${pinta(m[0],'e',m.index,gs)}</p>`).join('');
let trecho=null;
function leSelecao(){const s=getSelection();if(!s.rangeCount||s.isCollapsed)return null;const r=s.getRangeAt(0),g=document.createRange(),l=[];
  for(const el of document.querySelectorAll('#app [data-gp]')){if(!r.intersectsNode(el))continue;const t=el.textContent;let a=0,b=t.length;
    if(el.contains(r.startContainer)){g.selectNodeContents(el);g.setEnd(r.startContainer,r.startOffset);a=g.toString().length}
    if(el.contains(r.endContainer)){g.selectNodeContents(el);g.setEnd(r.endContainer,r.endOffset);b=g.toString().length}
    while(a<b&&/\s/.test(t[a]))a++;while(b>a&&/\s/.test(t[b-1]))b--;
    if(b>a)l.push({p:el.dataset.gp,a:a+ +el.dataset.o,b:b+ +el.dataset.o})}
  return l.length?l:null}
const salvaGrifos=(k,l)=>grava('sessoes/'+cur.id,{grifos:{[k]:l}},'update');
function grifa(){const l=trecho||leSelecao();trecho=null;$('.pgrifo')?.remove();if(!l||!cur?.gr)return;const k=S.sessoes[cur.id].itens[cur.i];let gs=grifosDe(S.sessoes[cur.id],k).map(g=>({...g}));
  for(const n of l){gs=gs.flatMap(g=>g.p!==n.p||g.b<=n.a||g.a>=n.b?[g]:[{...g,b:n.a},{...g,a:n.b}].filter(x=>x.b>x.a));gs.push({...n,k:cur.gr})}
  getSelection().removeAllRanges();salvaGrifos(k,gs);render()}
/* mouse grifa ao soltar; dedo e caneta seguem com as alças do Android e confirmam no botão */
let ponta='touch',tGr=0;document.addEventListener('pointerdown',e=>{ponta=e.pointerType},true);
document.addEventListener('pointerup',e=>{if(cur?.gr&&e.pointerType==='mouse'&&tela()==='resolver')setTimeout(()=>{if(leSelecao())grifa()},0)});
document.addEventListener('selectionchange',()=>{if(ponta==='mouse')return;const l=cur?.gr&&tela()==='resolver'&&leSelecao();clearTimeout(tGr);
  if(!l){if($('.pgrifo'))tGr=setTimeout(()=>{trecho=null;$('.pgrifo')?.remove()},700);return}trecho=l;
  if(!$('.pgrifo'))document.body.insertAdjacentHTML('beforeend','<button class="pgrifo pri" data-g="grifa">Grifar o trecho selecionado</button>')});

/* imagens da pessoa em cada questão */
const srcImg=i=>/^[\w-]+$/.test(i.id||'')?urlArq(i.id):'';
function fotos(k,ed){const l=(S.marcas[k]?.imgs||[]).filter(srcImg);if(!l.length)return'';
  return `<div class="fotos">${l.map(i=>`<div><button type="button" class="ver" data-a="zoom" data-id="${i.id}"><img src="${srcImg(i)}" alt="${esc(i.leg||'Imagem anexada')}" loading="lazy"></button>${ed?`<input data-leg="${i.id}" data-q="${esc(k)}" value="${esc(i.leg)}" placeholder="Legenda" aria-label="Legenda da imagem"><button type="button" class="txb peq" data-a="tiraimg" data-id="${i.id}" data-q="${esc(k)}">${painel==='im'+i.id?'Apagar mesmo?':'Apagar'}</button>`:i.leg?`<p class="peq tx2" style="margin:4px 0 0">${esc(i.leg)}</p>`:''}</div>`).join('')}</div>`}
async function reduz(f){const b=await createImageBitmap(f),e=Math.min(1,1600/Math.max(b.width,b.height));if(e===1&&f.size<6e5)return f;
  const c=document.createElement('canvas');c.width=Math.round(b.width*e);c.height=Math.round(b.height*e);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(b,0,0,c.width,c.height);
  return new Promise((ok,no)=>c.toBlob(r=>r?ok(r):no(Error('imagem')),'image/jpeg',.86))}
async function anexa(k,fs){if(!assets)return avisa('Anexar imagem não está disponível nesta janela.');
  for(const f of fs){if(!/^image\/(png|jpeg|webp|gif)$/.test(f.type)){avisa('Use uma imagem PNG, JPG ou WebP.');continue}
    avisa('Enviando imagem…');try{const b=await reduz(f),r=await assets.upload(b,{type:b.type});
      await grava('marcas/'+k,{...S.marcas[k],imgs:[...(S.marcas[k]?.imgs||[]),{id:r.id,leg:''}]});avisa('Imagem anexada. Ela volta quando você revisar esta questão.')}catch(e){console.error(e);avisa('Não consegui enviar a imagem. Tente de novo.')}}
  guardaNota();if(tela()==='resolver')render()}
let nt,notaP=null;
function guardaNota(){clearTimeout(nt);if(!notaP)return;const[k,v]=notaP;notaP=null;grava('marcas/'+k,{...S.marcas[k],nota:v})}

/* tela */
function resolver(){
  const s=cur&&S.sessoes[cur.id];if(!s)return '<div class="vazio"><h2>Nenhuma lista aberta agora</h2><a class="bt pri" href="#hoje">Ir para Hoje</a></div>';
  if(s.fim&&cur.fim)return resultado(s);
  const k=s.itens[cur.i],n=s.itens.length,rs=s.respostas||{},feitas=Object.keys(rs).length,x=rs[k],corr=vista(s,x),ult=cur.i===n-1,falta=n-feitas;
  const barra=`<div class="barq"><a class="bt txb" href="${saida(s)}" title="Fica salva para continuar depois">Sair</a><b class="cresce" style="flex-basis:120px">${esc(tituloS(s))}</b><span class="num">${cur.i+1} de ${n}</span><div class="trilho" role="progressbar" aria-valuenow="${feitas}" aria-valuemax="${n}" aria-label="Respondidas"><i style="width:${100*feitas/n}%"></i></div><span id="relogio" class="num mut"></span><button data-a="fim">${s.fim?'Voltar ao resultado':cur.acaba&&falta?`Terminar com ${falta} em branco?`:'Terminar'}</button></div>`;
  const nav=`<div class="lin entre" style="margin-top:20px"><button data-a="ir" data-i="${cur.i-1}" ${cur.i?'':'disabled'}>Anterior</button>${ult?`<button class="${corr||!falta?'pri':''}" data-a="fim">${s.fim?'Voltar ao resultado':'Ver resultado'}</button>`:`<button class="${corr?'pri':''}" data-a="ir" data-i="${cur.i+1}">${x||corr?'Próxima':'Pular'}</button>`}</div>`;
  const mapa=`<aside class="cx"><h2>Questões</h2><p class="mut peq">${feitas} de ${n} respondidas</p><div class="mapa">${s.itens.map((q,i)=>{const r=rs[q],v=vista(s,r);return `<button class="${i===cur.i?'a ':''}${v?r.c?'ok':'no':r?'r':''}" data-a="ir" data-i="${i}" aria-label="Questão ${i+1}${v?r.c?', certa':', errada':r?', respondida':''}">${i+1}<span aria-hidden="true">${v?r.c?'✓':'✗':r?'•':''}</span></button>`}).join('')}</div></aside>`;
  const corpo=card0(k)?cartaoTela(k,s,x):!Q[k]?'<section class="cx"><p>Esta questão foi retirada do banco.</p>':questao(k,s,x,corr);
  return barra+`<div class="duasq"><div>${corpo}${nav}</section></div>${mapa}</div>`}
function temaDe(t,s,k,corr){if(ocultoS(s)&&!corr&&!cur.mostra?.[k])return'<button class="txb peq" data-a="tema">Ver tema</button>';
  return `${tagD(t)}<b class="forte">${esc(nomeT(t))}</b>${relT(t)}`}
function questao(k,s,x,corr){
  const q=Q[k],aberto1=corr||cur.mostra?.[k]||!ocultoS(s),vt=S.config.geral?.verTags!==false,gs=cur.antigos&&corr?antigos(k)||[]:grifosDe(s,k),tg=aberto1?q.tg:q.tg.filter(t=>!(q.tags||[]).includes(t)),e=Object.values(S.erros).find(z=>z.q===k&&aberto(z))||S.erros[s.erroDe?.[k]],div=corr||cur.gr;
  const st=corr&&ehFix(q)?(z=>z.s==='ok'?'<span class="tag ok">firme</span>':z.vence?`<span class="tag al">volta em ${br(z.vence)}</span>`:'')(estFix(q)):corr&&e&&aberto(e)?`<span class="tag al">volta em ${br(vence(e))}</span>`:'';
  return `<section class="cx ${cur.gr?'grifando':''}"><div class="lin">${temaDe(q.t,s,k,corr)}</div><div class="lin" style="margin-top:8px">${vt?tg.map(t=>`<span class="tag ${/^Fix/.test(t)?'f':/^(ENAMED|Revalida|Estilo)/.test(t)?'e':t==='Prática médica'?'inf':''}">${esc(t)}</span>`).join(''):''}<button class="txb peq" data-a="vertags">${vt?'Ocultar etiquetas':'Mostrar etiquetas'}</button></div>
  <div class="lin" style="margin-top:8px">${cur.gr?`<div class="abas" style="margin:0"><button data-a="gr" data-k="1" aria-pressed="${cur.gr===1}"><i class="pt" style="background:var(--g1)"></i>Amarelo</button><button data-a="gr" data-k="2" aria-pressed="${cur.gr===2}"><i class="pt" style="background:var(--g2)"></i>Azul</button><button data-a="gr" data-k="0">Pronto</button></div>${gs.length?'<button class="txb" data-a="limpagr">Limpar grifos</button>':''}<span class="peq mut">Selecione o trecho. Toque em um grifo para tirar.</span>`:`<button data-a="gr" data-k="1">Grifar</button>`}${corr&&antigos(k)?`<button class="txb" data-a="antigos">${cur.antigos?'Voltar aos grifos de agora':'Mostrar meus grifos anteriores'}</button>`:''}</div>
  <div class="enun">${parG(q.enunciado,gs)}</div>
  <div role="group" aria-label="Alternativas">${q.alts.map((a,i)=>{const c=corr?i===q.gabarito?'certa':i===x.e?'errada':'':cur.sel===i?'sel2':'',t=`<b>${corr&&i===q.gabarito?'✓':corr&&i===x.e?'✗':LET[i]}</b><span data-gp="${i}" data-o="0">${pinta(a,String(i),0,gs)}</span>`;
   return `<div class="alt ${c} ${cur.risc[i]?'riscada':''}"><div class="cima">${div?`<div class="op">${t}</div>`:`<button class="op" data-a="op" data-i="${i}" aria-pressed="${cur.sel===i}">${t}</button>`}${corr?'':`<button class="risc" data-a="risc" data-i="${i}" aria-label="Riscar alternativa ${LET[i]}" title="Riscar">✗</button>`}</div>${corr&&q.porque?.[i]?`<p class="com"><b class="forte">${LET[i]}.</b> ${esc(q.porque[i])}</p>`:''}</div>`}).join('')}</div>
  ${corr?corrigida(k,q,s,x,st):`<div class="certeza">${[1,2,3].map(c=>`<button data-a="resp" data-c="${c}" class="${c===3?'pri':''}" ${cur.sel==null?'disabled':''}>${CONF[c]}</button>`).join('')}</div><p class="mut peq" style="margin:8px 0 0">Escolha a alternativa e responda dizendo quanto tinha certeza.${x?` Já respondida com ${LET[x.e]}; responder de novo troca.`:''}</p>`}`}
function corrigida(k,q,s,x,st){const mk=S.marcas[k]||{},of=/^(ENAMED|Revalida)/.test(q.origem||'');
  return `<div class="lin" role="status" style="margin:18px 0"><span class="tag ${x.c?'ok':'no'}" style="font-size:16px;padding:8px 14px">${x.c?'✓ Você acertou':`✗ Você marcou ${LET[x.e]}, a certa é ${LET[q.gabarito]}`}</span><span class="peq mut">${CONF[x.conf]||''}, ${mmss(x.ms)}</span>${st}</div>
  <h2>Comentário</h2><div style="margin-top:8px;max-width:75ch">${par(q.comentario)}</div><div class="conc"><h3>Conceito-chave</h3><p>${esc(q.conceito)}</p></div>${cadernoBox(k,q,x)}
  <div class="fundo2" style="margin-top:18px" id="meus"><h2>Minhas anotações</h2><label style="margin-top:8px"><span class="sr">Minha anotação</span><textarea id="nota" data-nota="${esc(k)}" placeholder="Escreva o que ajuda você a lembrar. Salva sozinha.">${esc(notaP?.[0]===k?notaP[1]:mk.nota)}</textarea></label>${fotos(k,true)}
  ${enviaImg()?`<div class="solta" data-solta="img" style="margin-top:12px"><label class="bt" style="color:var(--tx)">Anexar imagem ou print<input type="file" id="img-arq" class="sr" accept="image/png,image/jpeg,image/webp" multiple></label><p class="peq" style="margin:8px 0 0">Ou cole com Ctrl+V. A imagem aparece de novo quando você revisar.</p></div>`:''}</div>
  <div class="lin" style="margin-top:14px"><button data-a="fav" data-id="${esc(k)}" aria-pressed="${!!mk.fav}">${mk.fav?'★ Favorita':'☆ Favoritar'}</button><button class="txb" data-a="sinaliza">${S.sinalizacoes[k]&&!S.sinalizacoes[k].resolvido?'Enviada para verificação':'Achei um erro nesta questão'}</button></div>
  ${painel==='sinal'?'<form id="fsinal" style="margin-top:12px"><label>O que parece errado?<textarea id="sinal-t" required></textarea></label><button style="margin-top:8px">Guardar para o Claude verificar</button></form>':''}
  <div class="fonte"><p>${esc(of?'Questão oficial do INEP: '+q.origem+'. Comentário escrito pelo Claude.':!q.origem||q.origem==='Inédita'?(ehFix(q)?'Questão de fixação, escrita pelo Claude.':'Questão inédita, escrita pelo Claude no estilo do INEP.'):q.origem)} Verificada em ${esc(q.verificado?.split('-').reverse().join('/'))}.</p><p style="margin:0">Fontes: ${(q.fontes||[]).map(f=>/^https:\/\//.test(f.url||'')?`<a href="${esc(f.url)}">${esc(f.nome)}</a>`:esc(f.nome)).join('; ')||'–'}</p></div>`}
function cadernoBox(k,q,x){
  if(Object.values(S.erros).some(e=>e.q===k)||S.sessoes[cur.id].erroDe?.[k])return '<p class="peq"><span class="tag ok">No caderno de erros</span></p>';
  if((x.c||ehFix(q))&&!cur.form)return `<button data-a="form">${ehFix(q)?'Levar para o caderno':'Salvar no caderno de erros'}</button>`;
  return `<form id="fcad" class="fundo2 campos"><h2 class="tudo">Salvar no caderno de erros</h2><label class="tudo">O que preciso saber para não errar de novo<textarea id="cad-c" required>${esc(q.conceito)}</textarea></label>${sel('cad-m','Por que errei',MOT.map((m,i)=>`<option ${x.conf===1&&i===4||x.c&&i===1?'selected':''}>${m}</option>`).join(''))}<button class="pri">Salvar no caderno</button></form>`}
function cartaoTela(k,s,x){const e=S.erros[card0(k)];if(!e)return'<section class="cx"><p>Este erro saiu do caderno.</p>';const v=cur.rev||x;
  return `<section class="cx"><div class="lin">${temaDe(e.topico,s,k,v||!e.enunciado)}<span class="tag">Anotado de ${esc(e.origem||'simulado')}</span></div><div class="enun">${par(e.enunciado||'Qual é o conceito-chave que você anotou sobre este tema?')}</div>${v?`<div class="conc"><h3>Conceito-chave</h3><p>${esc(e.conceito)}</p></div>${x?`<p><span class="tag ${x.c?'ok':'no'}">${['','Não lembrou','Lembrou com esforço','Lembrou bem'][x.conf]}</span> ${aberto(e)?`<span class="tag al">volta em ${br(vence(e))}</span>`:''}</p>`:`<div class="certeza">${[[1,'Não lembrei'],[2,'Com esforço'],[3,'Lembrei bem']].map(([c,n])=>`<button data-a="resp" data-c="${c}" class="${c===3?'pri':''}">${n}</button>`).join('')}</div>`}`:'<p class="tx2">Tente responder de cabeça antes de ver.</p><button class="pri" data-a="mostrac">Mostrar o conceito</button>'}`}

function resultado(s){
  const rs=s.itens.map((k,i)=>({k,i,r:s.respostas[k]})),f=rs.filter(x=>x.r),c=f.filter(x=>x.r.c).length,p=f.length?c/f.length:0,er=f.filter(x=>!x.r.c),t=f.reduce((a,x)=>a+x.r.ms,0),rv=null,fx=s.tipo==='fixacao',et=s.tipo==='erros';
  const conselho=rv?(p>=.8?'Mantenha as próximas datas como estão.':p>=.6?'Mantenha as datas e refaça as erradas em 7 dias.':'Releia o resumo do tema e faça uma revisão extra em 7 dias.'):fx?'As que você errou ou acertou sem certeza voltam sozinhas.':et?'As próximas datas já foram recalculadas.':'';
  const novos=er.filter(x=>Q[x.k]&&!ehFix(Q[x.k])&&!Object.values(S.erros).some(e=>e.q===x.k)),refaz=er.filter(x=>Q[x.k]),dv=f.filter(x=>x.r.c&&x.r.conf<3).length;
  const g={};for(const{r}of f){const y=g[r.t]??={n:0,c:0};y.n++;y.c+=r.c?1:0}const gs=Object.entries(g).sort((a,b)=>a[1].c/a[1].n-b[1].c/b[1].n);
  return `<section class="cx vivo"><p class="tx2">${esc(s.titulo)}</p><div class="lin" style="align-items:baseline;gap:16px"><span class="grande">${pct(c,f.length)}</span><h1>${c} de ${f.length} ${f.length===1?'certa':'certas'}</h1></div><p style="margin-top:10px">${mmss(t/f.length)} por questão em média${fx||et?'':', e a prova dá cerca de 3 min'}.${dv?` ${pl(dv,'acerto','acertos')} sem certeza.`:''}${s.itens.length>f.length?` ${pl(s.itens.length-f.length,'ficou','ficaram')} em branco.`:''}</p>${conselho?`<p class="forte">${conselho}</p>`:''}<div class="lin" style="margin-top:14px">
   ${rv&&p<.8&&!cur.extra?`<button class="pri" data-a="extra" data-t="${rv.topico}">Marcar revisão extra para ${br(util(mais(iso(),7)))}</button>`:''}${novos.length?`<button class="${rv&&p<.8&&!cur.extra?'':'pri'}" data-a="salvaerros">Salvar ${pl(novos.length,'erro','erros')} no caderno</button>`:''}${refaz.length?'<button data-a="refaz">Refazer as erradas</button>':''}<a class="bt" href="${saida(s)}">${s.revisao?'Voltar à revisão':'Voltar para Hoje'}</a></div></section>
  ${gs.length>1?`<section class="cx"><h2>Por tema</h2><p class="sub">Do mais fraco para o mais forte nesta lista.</p>${gs.map(([t,y])=>`<div class="linb"><span>${esc(nomeT(t))} <span class="mut peq">${esc(T[t]?.d.nome)}</span></span><span class="num">${y.c} de ${y.n}</span>${barra(100*y.c/y.n)}</div>`).join('')}</section>`:''}
  <section class="cx"><h2>Questão por questão</h2><ul class="lista">${rs.map(({k,i,r})=>`<li><span class="tag ${r?r.c?'ok':'no':''}">${r?r.c?'✓ certa':'✗ errada':'em branco'}</span><div class="cresce">${esc((Q[k]?.enunciado||S.erros[card0(k)]?.conceito||'Questão retirada').slice(0,130))}…<br><span class="mut peq">${esc(nomeT(r?.t||Q[k]?.t)||'')}</span></div>${r?`<button class="txb" data-a="rever" data-i="${i}">Ver comentário</button>`:''}</li>`).join('')}</ul></section>`}
