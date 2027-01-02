/* Estudo ENAMED: dados e contas. Telas em telas.js e questao.js, eventos em app.js.
   Dados (db), tudo só do dono. O número do tópico é o mesmo do Estudei (ex.: obstetricia-1.5).
   questoes/<topico>   {itens:{<id>:{enunciado,alts[],gabarito,porque[],comentario,conceito,card:{f,v},fontes[{nome,url}],origem,verificado,nivel,desatualizada?,
                        tipo?:'fixacao' (sem tipo = ENAMED), uso?:'prova'|'pratica' (fixação), aula?:<id de aulas>, grupo?:'mesmo conceito', tags?:[]}}}
   aulas/<id>          {titulo,topicos[],data,material?}            grupo de questões de fixação
   materiais/<id>      {nome,arquivo:<id do asset>,tam,tipo:'anotacoes'|'questoes',topicos[],obs,em,status:'enviado'|'analise'|'pronto',aula?,nq?,retorno?}
   mentoria/<id>       {tipo:'semana'|'mes'|'retomada'|'simulado',data,em,titulo,texto,simulado?:<id de simulados ou sessoes>,foco?[{topico|disc|nome,motivo,n?}],
                        metas?[{per:'semana'|'mes',k:'questoes'|'horas'|'dias'|'revisoes'|'topicos'|'flash'|'erros'|'simulados'|'livre',alvo,de,ate,txt?,disc?,aula?,topico?,topicos?[]}],marcas?:{<i>:true} (meta livre feita),
                        naoAtrasar?[{topico,motivo}],remarcado?[{topico|nome,de,para,motivo?}],esperar?[],fortes?[{nome,dado,texto}],melhorar?[{nome,dado,texto}]}      telas em mentoria.js
   sessoes/<id>        {tipo:'revisao'|'treino'|'simulado'|'erros'|'fixacao',titulo,itens[],respostas:{<q>:{e,c,conf,ms,em,dia,t,tp}},inicio,fim,dia,correcao,revisao?,oculto?,tempo?,grifos:{<q>:[{a,b,k,p}]},erroDe:{<item>:<erro>}}
   revisoes/<id>       {topico,data,n,status:'pendente'|'feita'|'ignorada'|'excluida',origem,acertos,total,min,feitaEm,noEstudei,curta?,era?,dif?:'dificil'|'medio'|'bom',
                        passos?:{cards|lemb|q|corr|ler:{f,ms,pulou?,n?,ok?}}, naEst?, ignEst?}   etapas da revisão guiada (revisoes.js)
   notas/<topico>      {txt,links?:[{n:nome,u:https}],em}  texto colado e links; os PDFs ficam em materiais.                                     anotações dele por tópico
   erros/<id>          {topico,q,enunciado,conceito,motivo,origem,de:'revisao'|'treino'|'simulado'|'externo'|'fixacao',status:'aberto'|'dominado',criado,fsrs:{s,d,ult,vence,n}}
   externas/<id>       {topico,total,acertos,dia,origem,obs?}
   pesos/<topico> {imp}   marcas/<questao> {fav,nota,imgs:[{id,leg}]}   sinalizacoes/<questao> {motivo,em,resolvido}
   estudos/<id>        {dia,disc,aula?,topicos[],tipo:'teoria'|'questoes'|'revisao'|'flash'|'simulado'|'outro',min,obs?,plano?:<bloco>,em}      sessão de estudo registrada
   feitos/<topico>     {em:dia}                                     tópico concluído
   plano/<id>          {dia,disc,aula?,topico?,titulo?,min,ord,fixo?,feito?,obs?,origem:'eu'|'claude'|'estudei',em}    bloco do planejamento; min já feito = soma de estudos.plano
   flash/<id>          {t:topico,f,v,origem:'claude'|'eu',criado,material?,sus?,ini?:1º dia,fsrs?}     card do Claude só entra na fila depois que o tópico está em feitos
   flashdia/<dia>      {d:{<disc>:{n,ok,ms}}}                        respostas de flashcards por dia
   simulados/<id>      {nome,dia,min,obs,d:{<disc>|geral:{n,c}},err?:{<k>:{q:nº,t:tópico,txt,mot,erro?:<id em erros>}},em,noEstudei}     prova feita fora do site (erros ligados: erros.sim)
   provas/<id>         {nome,n,alts,modo:'site'|'papel',seg:min por questão,arquivo:<asset>,tam,pg:{<nº>:página},em,ms,resp:{<nº>:{a:letra,d:dúvida}},fim:<dia>,gab?:{<nº>:letra(s)|'X' anulada|''},gabArq?,gabOf?:gabarito oficial guardado, usado sozinho ao terminar,obs?:aviso curto na lista,gabLer?:true = Claude lê o gabarito,
                        leitura:''|'pendente'|'pronta',q?:{<nº>:{t:tópico,p?:página,velha?:o que mudou,hoje?:conduta atual,conceito?,perg?}},mot?:{<nº>},cad?:{<nº>:<id em erros>}}   corrigida, vira simulados/<mesmo id> {prova:<id>}; d e err são recalculados por sincP
   Registro em dobro: noEstudei em estudos, externas, simulados, revisoes, sessoes{<dia+disc>}, flashdia.d.<disc>; plano.estu = como o bloco está no Estudei (fora:true = apagado aqui); revisoes.naEst = data que está lá
   config/plano        {ritmos:[{de,min:[dom..sáb],anki}],dias:{<dia>:min},reserva,minTopico,minCurta,novosDia,ordem?:['disc|aula']}   dias = exceção de um dia só
   config/geral {metaSemanal,estudeiLidoEm,limiteErros,verTags,prova} */
const $=(s,r=document)=>r.querySelector(s), app=$('#app');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* comentário rico: "## título", "- item", "| a | b |" (1ª linha = cabeçalho), **negrito**. Sempre escapado antes. */
const neg=t=>esc(t).replace(/\*\*(.+?)\*\*/g,'<b class="forte">$1</b>').replace(/\*([^*\s][^*]*)\*/g,'<i>$1</i>');
const rico=t=>{let h='',li=[],tb=[];const cel=l=>l.trim().slice(1,-1).split('|').map(c=>neg(c.trim())),sai=()=>{if(li.length)h+=`<ul class="rl">${li.map(x=>`<li>${neg(x)}</li>`).join('')}</ul>`;if(tb.length){const[c,...r]=tb.map(cel);h+=`<div class="rtb"><table><thead><tr>${c.map(x=>`<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${r.map(l=>`<tr>${l.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`}li=[];tb=[]};
  for(const l of String(t??'').split(/\n+/)){if(/^- /.test(l)){if(tb.length)sai();li.push(l.slice(2))}else if(/^\|.*\|\s*$/.test(l)){if(li.length)sai();tb.push(l)}else{sai();if(/^## /.test(l))h+=`<h3>${esc(l.slice(3))}</h3>`;else if(l.trim())h+=`<p>${neg(l)}</p>`}}sai();return h};
const par=t=>String(t??'').split(/\n+/).map(p=>`<p>${esc(p)}</p>`).join('');
const NOMES=['questoes','aulas','materiais','mentoria','sessoes','revisoes','erros','externas','pesos','marcas','sinalizacoes','config','estudos','feitos','plano','flash','flashdia','simulados','notas','provas'];
const S=Object.fromEntries(NOMES.map(n=>[n,{}]));
const IMP={3:'Alta',2:'Média',1:'Baixa'}, LET='ABCDE', DIA=864e5;
const MOT=['Não sabia o conceito','Sabia, mas confundi','Li o enunciado com pressa','Meu material estava desatualizado','Chutei'];
const CONF={3:'Tenho certeza',2:'Fiquei em dúvida',1:'Chutei'};
const DE={revisao:'Revisão programada',treino:'Treino livre',simulado:'Mini simulado',externo:'Simulado de fora',fixacao:'Fixação'};
/* endereço de um arquivo: no Claude é direto; na versão com Supabase, um link assinado (nuvem.js) */
const urlArq=id=>window.NUVEM?NUVEM.url_arq(id):'/_blob/'+id;
let db=null, assets=null, pronto=false, falha='', painel='';

/* tópicos */
const T={}, DISC=window.DISCIPLINAS;
// cores do Estudei dele: ponto e fundo, claro e escuro
const CORES={"obstetricia": ["#8c3b8f", "#d08ad4", "#f0d9f1", "#491a4b"], "ginecologia": ["#b03468", "#ee86ad", "#fbd5e3", "#5b0b2e"], "pediatria": ["#8a7000", "#e6c94a", "#fbf0b8", "#4d4000"], "medicina-preventiva": ["#2f7a45", "#7fcb93", "#d5efdb", "#1d4a2a"], "cirurgia": ["#0d7566", "#62c9b8", "#cdeee7", "#235b52"], "ortopedia": ["#7d6740", "#d2ba8c", "#efe5d2", "#4a3f2a"], "cardiologia": ["#b52a2a", "#f07c7c", "#fbd6d6", "#650b0b"], "hematologia": ["#8f2f45", "#dd8297", "#f3d3da", "#672231"], "pneumologia": ["#1f7199", "#74c3e6", "#d2ebf7", "#12435a"], "endocrinologia": ["#4d6478", "#a5b9ca", "#dde5ec", "#333739"], "gastroenterologia": ["#a85400", "#f0a052", "#fde0c2", "#703800"], "hepatologia": ["#7d5030", "#cf9f7b", "#eddccf", "#654327"], "nefrologia": ["#996100", "#efb54a", "#fce6b8", "#5e3f00"], "infectologia": ["#5f7008", "#bfd255", "#e8f0bd", "#475211"], "neurologia": ["#64409f", "#b59aea", "#e5dbf7", "#3a2563"], "psiquiatria": ["#4554a0", "#9dabee", "#dce0f8", "#2a3363"], "reumatologia": ["#b04630", "#f3937e", "#fcdad2", "#6a2517"], "dermatologia": ["#a5542c", "#ecab88", "#fae0d2", "#4a2610"], "oftalmologia": ["#19707a", "#6cc4cd", "#d0ecef", "#123f47"], "emergencias-e-geriatria": ["#5a6165", "#b3babd", "#e4e7e8", "#323638"]};
for(const d of DISC){const c=CORES[d.id]||['#495867','#8fa3b8','#e4e7e8','#323638'];d.st=`--dl:${c[0]};--de:${c[1]};--fl:${c[2]};--fd:${c[3]}`;d.ids=[];
  for(const a of d.aulas)for(const[n,nome,base,c,tam]of a.t){const id=d.id+'-'+n;T[id]={id,n,nome,base,c:c||0,tam:tam||1,d,a};d.ids.push(id)}}
const TODOS=Object.keys(T);
/* relevância = quantas questões do tema se espera numa prova de 100. 70% vem da contagem nas provas de 2020 a 2026 (T.c, aula.c) e 30% da
   estimativa antiga (fatia da disciplina repartida por 3, 2, 1), para um tema que não caiu por acaso não virar zero. Na aula, 80% e 20%. */
const LIDAS=1350, nivel=(q,a,m)=>q>=a?3:q>=m?2:1, QN={3:.45,2:.25,1:.1};
{const P=DISC.reduce((s,d)=>s+d.peso,0);for(const d of DISC){const s=d.ids.reduce((x,t)=>x+T[t].base,0);
  for(const t of d.ids){const e=100*d.peso/P*T[t].base/s;T[t].ant=e;T[t].q=.7*100*T[t].c/LIDAS+.3*e;T[t].imp=nivel(T[t].q,1/3,1/6)}
  for(const a of d.aulas){a.q=.8*100*(a.c||0)/LIDAS+.2*a.t.reduce((x,t)=>x+T[d.id+'-'+t[0]].ant,0);a.imp=nivel(a.q,1.5,.8)}}
 for(const d of DISC)d.peso=d.ids.reduce((x,t)=>x+T[t].q,0)}
const PESO=DISC.reduce((s,d)=>s+d.peso,0);
const imp=t=>S.pesos[t]?.imp||T[t].imp;
/* posição do subtópico entre os da mesma aula, empates dividem a posição */
const posT=t=>{const v=T[t].a.t.map(x=>W[T[t].d.id+'-'+x[0]]);return v.length<2?null:[1+v.filter(x=>x>W[t]+1e-9).length,v.length,(r=>r>=1.25?3:r>=.7?2:1)(W[t]*v.length/(v.reduce((a,b)=>a+b,0)||1))]};
const rot=t=>T[t]?`${T[t].d.nome} ${T[t].n}`:t, nomeT=t=>T[t]?.nome||t;
let W={},corte=0;
function pesos(){ // peso de cada tópico na prova inteira; se ele mudou a relevância na mão, vale o valor típico daquele nível
  W={};let s=0;for(const t of TODOS){const m=S.pesos[t]?.imp;s+=W[t]=m&&m!==T[t].imp?QN[m]:T[t].q}for(const t of TODOS)W[t]/=s;
  corte=Object.values(W).sort((a,b)=>b-a)[Math.floor(TODOS.length/4)]} // quarto de temas que mais pesa

/* datas locais */
const iso=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const dt=s=>{const[a,m,d]=s.split('-').map(Number);return new Date(a,m-1,d)};
const mais=(s,n)=>{const d=dt(s);d.setDate(d.getDate()+n);return iso(d)};
const dif=(a,b)=>Math.round((dt(b)-dt(a))/DIA);
const util=s=>{const w=dt(s).getDay();return w===6?mais(s,2):w===0?mais(s,1):s}; // ele estuda de segunda a sexta
const br=s=>s?s.slice(8,10)+'/'+s.slice(5,7):'', brA=s=>s?br(s)+'/'+s.slice(0,4):'';
const SEM=['dom','seg','ter','qua','qui','sex','sáb'], sem=s=>SEM[dt(s).getDay()];
const segunda=s=>mais(s,-((dt(s).getDay()+6)%7));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const mil=n=>Number(n).toLocaleString('pt-BR');
const pct=(a,b)=>b?Math.round(100*a/b)+'%':'–';
const mmss=ms=>{const s=Math.max(0,Math.round(ms/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const pl=(n,a,b)=>mil(n)+' '+(n===1?a:b);
const minq=(n,fix)=>Math.max(1,Math.round(n*(fix?.5:3))); // referência: 3 min por questão, 30 s na fixação

/* questões e respostas */
let Q={},R=[],ULT={};
const ehFix=q=>q?.tipo==='fixacao';
function etiquetas(q){const o=q.origem||'Inédita',r=[];
  if(ehFix(q))r.push('Fixação',q.uso==='pratica'?'Prática médica':'Base para a prova');
  else{const m=o.match(/^(ENAMED|Revalida)\s+(\d{4}(?:\/\d)?)/);r.push(m?m[1]+' '+m[2]:'Estilo ENAMED')}
  return[...new Set([...r,...(q.tags||[])])]}
function calc(){pesos();sincP();Q={};
  for(const[t,x]of Object.entries(S.questoes))if(T[t])for(const[id,q]of Object.entries(x.itens||{}))if(Array.isArray(q.alts)&&!q.desatualizada){Q[id]={...q,id,t};Q[id].tg=etiquetas(q)}
  R=[];for(const s of Object.values(S.sessoes)){if(s.correcao==='final'&&!s.fim)continue;
    for(const[q,x]of Object.entries(s.respostas||{})){const t=x.t||Q[q]?.t;if(T[t]&&!x.card)R.push({...x,q,t,dia:x.dia||s.dia,tp:x.tp||(ehFix(Q[q])?'f':'e'),st:s.tipo})}}
  R.sort((a,b)=>a.em-b.em);ULT={};for(const r of R)ULT[r.q]=r}
const doT=(t,fix)=>Object.values(Q).filter(q=>q.t===t&&(fix==null||ehFix(q)===fix));

/* linhas de estatística: respostas daqui mais o que foi registrado de fora */
function linhas({de='',ate='',d='',a='',t='',tipo='e'}={}){
  const ok=x=>(!de||x.dia>=de)&&(!ate||x.dia<=ate)&&(!d||(x.t?T[x.t].d.id:x.sd)===d)&&(x.t||!a&&!t)&&(!x.t||(!a||T[x.t].d.id+'|'+T[x.t].a.n===a)&&(!t||x.t===t));
  const l=R.filter(r=>(tipo==='tudo'||r.tp===tipo)).map(r=>({t:r.t,dia:r.dia,n:1,c:r.c?1:0,ms:r.ms||0,nm:r.ms?1:0,conf:r.conf,cat:r.tp==='f'?'fixacao':r.st==='simulado'?'simulado':r.st==='erros'||r.st==='revisao'?'revisao':'questoes'}));
  if(tipo!=='f')for(const e of Object.values(S.externas))if(T[e.topico])l.push({t:e.topico,dia:e.dia,n:e.total,c:e.acertos,ms:0,nm:0,cat:S.estudos[e.estudo]?.tipo==='revisao'?'revisao':'questoes'});
  if(tipo!=='f')for(const s of Object.values(S.simulados))if(S.provas[s.prova]?.gab)for(const x of linhasP(S.provas[s.prova]))l.push({...x,dia:s.dia,ms:0,nm:0,cat:'simulado'});else for(const[i,x]of Object.entries(s.d||{}))if(x.n)l.push({t:'',sd:i,dia:s.dia,n:x.n,c:x.c,ms:0,nm:0,cat:'simulado'}); // sem tópico: contam na disciplina e no total
  return l.filter(ok)}
const soma=l=>l.reduce((s,x)=>({n:s.n+x.n,c:s.c+x.c,ms:s.ms+x.ms,nm:s.nm+x.nm}),{n:0,c:0,ms:0,nm:0});
function porTopico(l,ref=iso()){ // p: acerto recente, cada resposta perde metade do peso em 45 dias
  const m={};for(const r of l){if(!r.t)continue;const x=m[r.t]??={n:0,c:0,wn:0,wc:0},w=.5**(Math.max(0,dif(r.dia,ref))/45);x.n+=r.n;x.c+=r.c;x.wn+=w*r.n;x.wc+=w*r.c}
  for(const x of Object.values(m))x.p=x.wc/x.wn;return m}
function ponderada(m,f=()=>true){let a=0,b=0;for(const t in m)if(f(t)){a+=W[t]*m[t].p;b+=W[t]}return b?a/b:null}
const ganho=(m,t)=>W[t]*(1-(m[t].wc+1.8)/(m[t].wn+3)); // peso na prova vezes o que falta acertar
function feitasSemana(){const i=segunda(iso());return soma(linhas({de:i,tipo:'tudo'})).n}
function sequencia(){const s=new Set([...R.map(r=>r.dia),...Object.values(S.externas).map(e=>e.dia)]);let d=iso(),n=0;if(!s.has(d))d=mais(d,-1);
  for(let i=0;i<999;i++){if(s.has(d))n++;else if(dt(d).getDay()%6)break;d=mais(d,-1)}return n} // fim de semana não quebra

/* fixação: volta até acertar com certeza (errou, volta amanhã; acertou sem certeza, em 3 dias) */
function estFix(q){const u=ULT[q.id];if(!u)return{s:'nova',vence:iso()};if(u.c&&u.conf===3)return{s:'ok'};return{s:'volta',vence:util(mais(u.dia,u.c?3:1))}}
const fixPend=()=>Object.values(Q).filter(ehFix).filter(q=>{const e=estFix(q);return e.vence&&e.vence<=iso()});

/* caderno de erros: revisão espaçada (FSRS) */
const vence=e=>e.fsrs?.vence||util(mais(iso(new Date(e.criado)),1));
const aberto=e=>(e.status||'aberto')==='aberto'&&!!T[e.topico];
function agenda(est,hoje,nota){const n=FSRS.passo(est?.s?est:null,est?.ult?Math.max(0,dif(est.ult,hoje)):0,nota);
  return{s:+n.s.toFixed(4),d:+n.d.toFixed(4),ult:hoje,vence:util(mais(hoje,FSRS.intervalo(n.s))),n:(est?.n||0)+1}}
const notaDe=r=>!r.c||r.conf===1?1:r.conf===2?2:3; // chute certo conta como não sabia
const limErros=()=>S.config.geral?.limiteErros??15;
function minErro(){const r=R.filter(x=>x.st==='erros'&&x.ms).slice(-30);return r.length>4?Math.min(4,Math.max(.7,r.reduce((a,x)=>a+x.ms,0)/r.length/6e4)):2}
function errosHoje(){ // vencidos, os que mais pesam primeiro, dentro do limite do dia
  const hj=iso(),v=Object.entries(S.erros).filter(([,e])=>aberto(e)&&vence(e)<=hj);
  const chance=e=>e.fsrs?.s?FSRS.lembra(Math.max(0,dif(e.fsrs.ult,hj)),e.fsrs.s):.5;
  v.sort((a,b)=>W[b[1].topico]*(1.2-chance(b[1]))-W[a[1].topico]*(1.2-chance(a[1])));
  let ms=0;for(const s of Object.values(S.sessoes))if(s.tipo==='erros')for(const r of Object.values(s.respostas||{}))if(r.dia===hj)ms+=r.ms||0;
  const lim=limErros(),cabem=lim?Math.max(0,Math.round((lim-ms/6e4)/minErro())):v.length;
  return{todos:v,lista:v.slice(0,cabem)}}
function itemDoErro([id,e]){ // outra questão do mesmo conceito, se houver; senão a original; senão cartão
  const q=Q[e.q];if(!q)return'cartao_'+id;
  const ir=q.grupo?Object.values(Q).filter(x=>x.grupo===q.grupo&&!ehFix(x)):[q];
  return ir.sort((a,b)=>(ULT[a.id]?.em||0)-(ULT[b.id]?.em||0))[0].id}
function salvaErro(q,conceito,motivo,s,r){
  const est=agenda(null,iso(),r?notaDe(r)===1?1:2:1);
  return grava('erros/'+uid(),{topico:q.t,q:q.id,conceito,motivo,origem:s.titulo||'',de:s.tipo==='erros'?'treino':s.tipo||'treino',status:'aberto',criado:Date.now(),fsrs:est})}

/* gravação: uma por vez em cada documento */
const fila={},indo={}; // indo: gravações locais ainda não confirmadas
const junta=(a,b)=>{const o={...a};for(const k in b)o[k]=b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])?junta(o[k]||{},b[k]):b[k];return o};
function grava(path,data,op='set'){
  const[c,id]=path.split('/');
  if(op==='delete')delete S[c][id];else S[c][id]=op==='set'?data:junta(S[c][id]||{},data);
  indo[path]=(indo[path]||0)+1;
  const go=()=>{const r=db.doc(path);return op==='delete'?r.delete():r[op](data)};
  return fila[path]=(fila[path]||Promise.resolve()).then(()=>go().catch(e=>e.code==='unavailable'?new Promise(k=>setTimeout(k,900+Math.random()*600)).then(go):Promise.reject(e))).catch(e=>{avisa('Não consegui salvar. Confira a internet e tente de novo.');console.error(path,e)}).finally(()=>{indo[path]--})}
const ajusta=x=>grava('config/geral',S.config.geral?x:{metaSemanal:60,...x},S.config.geral?'update':'set');
let at;function avisa(t){$('#aviso').textContent=t;clearTimeout(at);at=setTimeout(()=>$('#aviso').textContent='',4600)}
async function copia(t,ok){try{await navigator.clipboard.writeText(t);avisa(ok)}catch{avisa('O navegador não deixou copiar.')}}
const emb=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function escolhe(qs,n){ // erradas primeiro, depois inéditas, depois as mais antigas
  const g=q=>!ULT[q.id]?1:ULT[q.id].c?2:0;
  return emb(qs).sort((a,b)=>g(a)-g(b)||(ULT[a.id]?.em||0)-(ULT[b.id]?.em||0)).slice(0,n).map(q=>q.id)}
function sorteiaPeso(l,n){const c={};for(const q of l)c[q.t]=(c[q.t]||0)+1;return l.map(q=>[q.id,Math.random()**(1/(W[q.t]/c[q.t]))]).sort((a,b)=>b[1]-a[1]).slice(0,n).map(x=>x[0])}
