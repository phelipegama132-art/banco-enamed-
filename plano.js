/* Planejamento: contas e tela. Nada é adivinhado em segredo: ordem do cronograma, minutos por tópico e ritmo semanal ficam em config/plano. */
const DD=Object.fromEntries(DISC.map(d=>[d.id,d]));
const AULA={};for(const d of DISC)for(const a of d.aulas)AULA[d.id+'|'+a.n]={d,a,k:d.id+'|'+a.n,ts:a.t.map(t=>d.id+'-'+t[0])};
const INFO=Object.fromEntries((window.ORDEM||[]).map(o=>[o[0],{sem:o[1],foco:o[2],nq:o[3],curta:o[4]}]));
const PD={ritmos:[{de:'2026-12-28',min:[0,240,240,240,240,240,0],anki:20}],dias:{},reserva:.2,minTopico:45,minCurta:18,novosDia:15};
const cfg=()=>({...PD,...S.config.plano});
const ajustaP=x=>grava('config/plano',S.config.plano?x:{...PD,...x},S.config.plano?'update':'set');
const hm=m=>{m=Math.round(m);const h=Math.floor(m/60),r=m%60;return h?h+'h'+(r?String(r).padStart(2,'0'):''):r+' min'};
const ordem=()=>{const o=(cfg().ordem||(window.ORDEM||[]).map(x=>x[0])).filter(k=>AULA[k]);return[...o,...Object.keys(AULA).filter(k=>!o.includes(k))]};
// tam = tamanho do tópico: quem juntou dois assuntos conta mais, e o tempo total da aula não muda
const minT=t=>T[t].tam*(INFO[T[t].d.id+'|'+T[t].a.n]?.curta?cfg().minCurta:cfg().minTopico);
const feito=t=>!!S.feitos[t];
const ritmo=d=>[...cfg().ritmos].sort((a,b)=>a.de<b.de?-1:1).filter(r=>r.de<=d).at(-1)||cfg().ritmos[0];
const capDia=d=>cfg().dias?.[d]??ritmo(d).min[dt(d).getDay()]??0;
const ankiDia=d=>d>=iso()&&capDia(d)>0&&dt(d).getDay()%6?ritmo(d).anki||0:0;
const feitoB=id=>Object.values(S.estudos).reduce((s,e)=>e.plano===id?s+e.min:s,0);
const okB=(id,b)=>b.feito||feitoB(id)>=b.min;
const faltaB=(id,b)=>okB(id,b)?0:b.min-feitoB(id);
/* quanto falta de uma aula: tópicos não concluídos, descontando o que já foi estudado neles */
function resta(k){const a=AULA[k],p={};for(const e of Object.values(S.estudos))if(e.disc===a.d.id&&e.tipo==='teoria')for(const t of e.topicos||[])p[t]=(p[t]||0)+e.min/e.topicos.length;
  return a.ts.filter(t=>!feito(t)).reduce((s,t)=>s+Math.max(10,minT(t)-(p[t]||0)),0)}
/* o que a revisão pede em cada dia */
function devido(d){const h=iso();if(d<h)return{rev:[],er:0,fl:0,fx:0,min:0};
  const rev=Object.entries(S.revisoes).filter(([,r])=>pendR(r)&&T[r.topico]&&(r.data===d||d===h&&r.data<h));
  const er=d===h?errosHoje().lista.length:Object.values(S.erros).filter(e=>aberto(e)&&vence(e)===d).length;
  const fl=d===h?flashHoje().todos.length:Object.values(S.flash).filter(c=>vivo(c)&&c.fsrs?.vence===d).length;
  const fx=Object.values(Q).filter(q=>{if(!ehFix(q))return 0;const e=estFix(q);return e.s==='volta'?d===h?e.vence<=h:e.vence===d:e.s==='nova'&&d===h}).length;
  return{rev,er,fl,fx,min:rev.reduce((s,[i])=>s+tempoRev(i),0)+er*minErro()+fl*.3+fx*.5}}
const blocos=d=>PL().filter(([,b])=>b.dia===d).sort((a,b)=>(a[1].ord||0)-(b[1].ord||0)||a[1].em-b[1].em);
/* nos próximos 7 dias desconta só o que já se sabe que vence; depois, a reserva */
const livre=(d,semB)=>Math.max(0,Math.min(capDia(d)*(d<=mais(iso(),7)?1:1-cfg().reserva),capDia(d)-devido(d).min)-(d===iso()?HI.filter(x=>x.dia===d).reduce((s,x)=>s+x.min,0):0)-(semB?0:blocos(d).reduce((s,[i,b])=>s+faltaB(i,b),0)));
const PL=()=>Object.entries(S.plano).filter(([,b])=>!b.fora);
const nomeB=b=>b.titulo||(b.topico&&T[b.topico]?T[b.topico].n+' '+nomeT(b.topico):AULA[b.disc+'|'+b.aula]?b.aula+'. '+AULA[b.disc+'|'+b.aula].a.nome:'Tema livre');
const novoOrd=d=>Math.max(0,...blocos(d).map(x=>x[1].ord||0))+1;

/* desfazer a última reorganização */
let volta=null;
function lote(f){const antes=[];const g=(p,d,op)=>{const[c,i]=p.split('/');antes.push([p,S[c][i]?structuredClone(S[c][i]):null]);grava(p,d,op)};const n=f(g);volta=antes.length?{antes,dia:iso()}:null;return n}
function desfaz(){for(const[p,v]of[...volta.antes].reverse())v?grava(p,v):grava(p,null,'delete');volta=null;avisa('Desfeito.')}
/* preenche dias livres com as próximas aulas da ordem */
function monta(de,ate){return lote(g=>{let n=0;const h=iso(),pl={};for(const[i,b]of PL())if(b.aula&&b.dia>=h)pl[b.disc+'|'+b.aula]=(pl[b.disc+'|'+b.aula]||0)+faltaB(i,b);
  const fila=ordem().map(k=>[k,resta(k)-(pl[k]||0)]).filter(x=>x[1]>=15);
  for(let d=de<h?h:de;d<=ate&&fila.length;d=mais(d,1)){let l=livre(d),o=novoOrd(d);while(l>=25&&fila.length){const f=fila[0];let m=Math.min(l,f[1]);if(f[1]-m<15)m=Math.min(f[1],l+15);m=Math.max(15,Math.round(m/5)*5);
    const a=AULA[f[0]];g('plano/'+uid(),{dia:d,disc:a.d.id,aula:a.a.n,min:m,ord:o++,origem:'eu',em:Date.now()});n++;l-=m;f[1]-=m;if(f[1]<15)fila.shift()}}
  return n})}
/* revisões atrasadas, as mais relevantes antes, no máximo duas por dia */
function espalha(g){
  const h=iso(),lim=mais(h,400);let n=0;const q={};for(const[,r]of Object.entries(S.revisoes))if(pendR(r)&&r.data>=h&&cfg().dias?.[r.data]!==0)q[r.data]=(q[r.data]||0)+1;
  for(const[id,r]of Object.entries(S.revisoes).filter(([,r])=>pendR(r)&&(r.data<h||cfg().dias?.[r.data]===0)&&T[r.topico]).sort((a,b)=>W[b[1].topico]-W[a[1].topico])){let x=h;while(!(capDia(x)>0&&(q[x]||0)<2)&&x<lim)x=mais(x,1);q[x]=(q[x]||0)+1;g('revisoes/'+id,{data:x,era:r.era||r.data},'update');n++}
  return n}
/* redistribui o que ficou para trás e o que vem, na mesma ordem, dentro do tempo de cada dia. Bloco fixo não sai do lugar. */
function reorganiza(){return lote(g=>{const h=iso(),l=PL().filter(([i,b])=>!okB(i,b)&&(b.dia<h||!b.fixo)).sort((a,b)=>a[1].dia<b[1].dia?-1:a[1].dia>b[1].dia?1:(a[1].ord||0)-(b[1].ord||0));
  const L={},cap=d=>L[d]??=Math.max(0,livre(d,1)-blocos(d).reduce((s,[i,b])=>s+(b.fixo&&d>=h?faltaB(i,b):0),0)),lim=mais(h,400);let d=h,o=1,n=0;
  // junta os pedaços da mesma aula, reparte pelos dias e reaproveita os blocos que já existem
  const G=new Map();for(const[id,b]of l){const r=faltaB(id,b),f=feitoB(id),k=b.aula?[b.disc,b.aula,b.topico||'',b.obs||''].join('|'):id;if(!G.has(k))G.set(k,{r:0,b,ids:[]});const x=G.get(k);x.r+=r;if(f>0)g('plano/'+id,{min:f,feito:true},'update');else x.ids.push(id)}
  for(const{r:tot,b,ids}of G.values()){let r=tot;const P=[];while(r>0&&d<lim){const c=cap(d);if(c<Math.min(25,r)){d=mais(d,1);continue}const m=r-c<=15?r:Math.floor(c/5)*5;P.push({dia:d,min:m,ord:o++});L[d]-=m;r-=m}
    for(const x of P){const k=ids.findIndex(i=>S.plano[i].dia===x.dia);x.id=k<0?'':ids.splice(k,1)[0]}
    for(const x of P){const id=x.id||ids.shift(),{id:_,...y}=x;if(id){const v=S.plano[id];if(v.dia!==y.dia||v.min!==y.min)n++;g('plano/'+id,y,'update')}else{const{feito:_1,estu:_2,...z}=b;g('plano/'+uid(),{...z,...y,em:Date.now()});n++}}
    for(const id of ids){n++;S.plano[id].estu?g('plano/'+id,{fora:true},'update'):g('plano/'+id,null,'delete')}}
  return n+espalha(g)})}
/* revisões depois de concluir: alta 7, 30 e 60 dias; média 7 e 30; baixa 28. No máximo duas por dia. */
function programa(t,dia){if(Object.values(S.revisoes).some(r=>r.topico===t&&pendR(r)))return 0;const n={};for(const r of Object.values(S.revisoes))if(pendR(r))n[r.data]=(n[r.data]||0)+1;let k=0;
  for(const x of{3:[7,30,60],2:[7,30],1:[28]}[imp(t)]){let d=util(mais(dia,x)),i=0;while((n[d]||0)>=2&&i++<8)d=util(mais(d,1));if(d<iso())continue;n[d]=(n[d]||0)+1;grava('revisoes/'+uid(),{topico:t,data:d,n:10,status:'pendente',origem:'site',noEstudei:false});k++}return k}

/* data de término: percorre a ordem gastando o tempo de cada dia, menos a reserva para revisões e os blocos sem aula (simulados, semanas de revisão).
   data e tot valem para as aulas previstas até a prova; as de semana 0 ficam para depois. */
function estima(hs){const h=iso(),f=ordem().map(k=>[k,resta(k)]).filter(x=>x[1]>0),fim={},C=cfg(),R0=[...C.ritmos].sort((a,b)=>a.de<b.de?-1:1),dep=f.filter(x=>INFO[x[0]]?.sem===0).length,pr=dep<f.length?f.filter(x=>INFO[x[0]]?.sem!==0):f,ks=pr.map(x=>x[0]),tot=pr.reduce((s,x)=>s+x[1],0),sx={};for(const[i,b]of PL())if(!b.aula&&b.dia>h)sx[b.dia]=(sx[b.dia]||0)+faltaB(i,b);let d=mais(h,1),i=0,l=0,hoje=livre(h,1);l=hs==null?hoje:0;
  const dia=x=>{if(hs!=null)return dt(x).getDay()%6?hs*60/5:0;const r=C.dias?.[x];if(r!=null)return r;let y=R0[0];for(const z of R0)if(z.de<=x)y=z;return y.min[dt(x).getDay()]||0};let u=h;
  for(let n=0;i<f.length&&n<2200;n++){while(i<f.length&&l>=f[i][1]){l-=f[i][1];fim[f[i][0]]=u;i++}if(i>=f.length)break;f[i][1]-=l;u=d;l=Math.max(0,dia(d)*(1-C.reserva)-(sx[d]||0));d=mais(d,1)}
  const ok=ks.every(k=>fim[k]);return{fim,tot,dep:dep<f.length?dep:0,na:ks.length,ok,data:ok?ks.map(k=>fim[k]).sort().at(-1)||h:null}}
function ritmoReal(){const h=iso(),e=HI.map(x=>x.dia).sort()[0];if(!e||dif(e,h)<14)return null;const n=Math.min(28,dif(e,h)+1);return HI.filter(x=>x.dia>mais(h,-n)).reduce((s,x)=>s+x.min,0)/60/n*7}

/* tela */
let semP=null,hsim=null,mostraP={feito:1,rev:1};
const chip=(b,c)=>`style="${b?.st||''}" class="bl dc ${c||''}"`;
function diaCol(d){const h=iso(),D=devido(d),bl=blocos(d),hi=HI.filter(x=>x.dia===d),done=hi.reduce((s,x)=>s+x.min,0),rf=Object.entries(S.revisoes).filter(([,r])=>r.status==='feita'&&r.feitaEm===d&&T[r.topico]),so=hi.filter(x=>x.k==='estudos'&&!S.plano[S.estudos[x.id]?.plano]);
  const plan=bl.reduce((s,[,b])=>s+b.min,0)+D.min+ankiDia(d)+rf.reduce((s,[,r])=>s+(r.min||0),0),c=capDia(d),pas=d<h;
  const L=[];
  if(mostraP.rev){for(const[id,r]of D.rev)L.push(`<div ${chip(T[r.topico].d,'rv')} draggable="true" data-rv="${esc(id)}"><button class="cor" data-a="modrev" data-id="${esc(id)}"><span class="peq forte">Revisão${r.data<d?`, era ${br(r.data)}`:''}</span><b>${esc(nomeT(r.topico))}</b><span class="peq">${hm(tempoRev(id))}</span>${relT(r.topico,1)}</button></div>`);
    const fila=[[D.er,'erro','erros','do caderno','reverros',D.er*minErro()],[D.fl,'flashcard','flashcards','','flcomeca',D.fl*.3],[D.fx,'questão','questões','de fixação','fixhoje',D.fx*.5]].filter(x=>x[0]);
    for(const[n,a,b,x,ac,m]of fila)L.push(`<div class="bl fila"><b>${pl(n,a,b)} ${x}</b><span class="peq">${hm(Math.max(1,m))}</span>${d===h?`<button data-a="${ac}">Fazer</button>`:''}</div>`);
    if(ankiDia(d)&&!pas)L.push(`<div class="bl fila anki"><b><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.6 2.9 6.1 6.7.9-4.9 4.6 1.2 6.6-5.9-3.2-5.9 3.2 1.2-6.6L2.4 9.6l6.7-.9z"/></svg>Anki</b><span class="peq">${ankiDia(d)} min</span></div>`)}
  for(const[id,b]of bl){const ok=okB(id,b),f=feitoB(id);if(ok&&!mostraP.feito)continue;L.push(`<div ${chip(DD[b.disc],ok?'ok':pas?'atr':'')} ${ok?'':'draggable="true"'} data-bl="${esc(id)}" ${ok?'':`tabindex="-1"`}><button class="cor" data-a="modbloco" data-id="${esc(id)}"><span class="peq forte">${ok?'✓ ':''}${esc(DD[b.disc]?.nome||'Outro')}${b.fixo?', fixo':''}</span><b>${esc(nomeB(b))}</b><span class="peq">${ok?hm(f||b.min):(f?hm(f)+' de ':'')+hm(b.min)}${pas&&!ok?', ficou para trás':''}</span></button></div>`)}
  if(mostraP.feito){for(const x of so)L.push(`<div ${chip(DD[x.disc],'ok')}><button class="cor" data-a="edest" data-id="${esc(x.id)}"><span class="peq forte">✓ ${esc(DD[x.disc]?.nome)}</span><b>${esc(x.nome)}</b><span class="peq">${hm(x.min)}</span></button></div>`);for(const[,r]of rf)L.push(`<div ${chip(T[r.topico].d,'ok')}><span class="peq forte">✓ Revisão</span><b>${esc(nomeT(r.topico))}</b><span class="peq">${r.min||0} min, ${r.acertos} de ${r.total}</span></div>`)}
  return `<section class="diac ${d===h?'hj':''} ${pas?'pas':''}" data-dia="${d}"><button class="cabd" data-a="moddia" data-dia="${d}" title="Mudar o tempo deste dia"><b>${sem(d)} ${br(d)}</b><span class="peq num ${plan>c+ankiDia(d)+20&&!pas?'desce':''}">${pas?hm(Math.max(done,bl.reduce((s,[i])=>s+feitoB(i),0))):(done?hm(done)+' de ':'')+hm(plan)}</span><span class="peq mut">${pas?'':c?`${hm(c)} livres`:'sem estudo'}</span></button>${L.join('')}<button class="maisb" data-a="novobloco" data-dia="${d}" aria-label="Adicionar bloco em ${br(d)}">+</button></section>`}
function planejamento(){const h=iso();/* no fim de semana sem nada pendente, abre a semana que vem */if(!semP){const f=mais(segunda(h),6);semP=segunda(dt(h).getDay()%6===0&&!PL().some(([i,b])=>b.dia>=h&&b.dia<=f&&!okB(i,b))?mais(f,1):h)}const ds=Array.from({length:7},(_,i)=>mais(semP,i)),fim=ds[6],E=estima(),bl=ds.flatMap(blocos),doneS=HI.filter(x=>x.dia>=semP&&x.dia<=fim).reduce((s,x)=>s+x.min,0),capS=ds.reduce((s,d)=>s+capDia(d),0),anS=ds.reduce((s,d)=>s+ankiDia(d),0);
  const atr=PL().filter(([i,b])=>b.dia<h&&!okB(i,b)),rat=Object.values(S.revisoes).filter(r=>pendR(r)&&T[r.topico]&&r.data<h).length,dist={};for(const[,b]of bl)dist[b.disc]=(dist[b.disc]||0)+b.min;
  const vz=ds.some(d=>d>=h&&livre(d)>=40),real=ritmoReal(),pv=S.config.geral?.prova||'2027-09-12',sim=hsim==null?null:estima(hsim),hAt=capS/60;
  const fD={};for(const k in E.fim){const i=k.split('|')[0];if(!fD[i]||fD[i]<E.fim[k])fD[i]=E.fim[k]}
  const fr=x=>x.ok?brA(x.data):'mais de 6 anos';
  return cab('Planejamento','Toque em um bloco para mudar o dia, ou arraste. As revisões entram sozinhas na data certa.','<button class="pri" data-a="modest">Adicionar estudo</button><button data-a="reorg">Reorganizar</button>')+
  (volta?`<div class="cx lin entre ac"><span>Planejamento alterado. ${E.ok?`Nova previsão de término: <b class="forte">${brA(E.data)}</b>.`:''}</span><div class="lin"><button data-a="desfaz">Desfazer</button><button class="txb" data-a="fechavolta">Está bom assim</button></div></div>`:atr.length||rat?`<div class="cx lin entre al"><span class="cresce">${[atr.length?`${pl(atr.length,'bloco ficou','blocos ficaram')} para trás (${hm(atr.reduce((s,[i,b])=>s+faltaB(i,b),0))})`:'',rat?pl(rat,'revisão atrasada','revisões atrasadas'):''].filter(Boolean).join(' e ')}. Posso encaixar tudo nos próximos dias, sem passar do seu tempo.</span><button class="pri" data-a="reorg">Reorganizar agora</button></div>`:'')+
  `<section class="cx"><div class="lin entre" style="margin-bottom:14px"><div class="lin"><button data-a="semp" data-n="-7" aria-label="Semana anterior">‹</button><h2>${br(semP)} a ${br(fim)}</h2><button data-a="semp" data-n="7" aria-label="Próxima semana">›</button>${semP===segunda(h)?'':'<button class="txb" data-a="semp" data-n="0">Esta semana</button>'}</div><div class="lin cresce" style="justify-content:flex-end"><span class="num">${hm(doneS)} de ${hm(capS+anS)}</span><div style="flex:0 1 140px;display:flex">${barra(100*doneS/(capS+anS||1))}</div></div></div>
   <div class="semana" style="--cols:${ds.map(d=>capDia(d)||blocos(d).length||devido(d).min?'minmax(0,1fr)':'minmax(0,.55fr)').join(' ')}">${ds.map(diaCol).join('')}</div>
   <div class="lin entre" style="margin-top:14px"><div class="lin"><label class="chk peq"><input type="checkbox" id="mp-feito" ${mostraP.feito?'checked':''}>Já estudado</label><label class="chk peq"><input type="checkbox" id="mp-rev" ${mostraP.rev?'checked':''}>Revisões</label></div>${vz?`<button data-a="montar">Preencher os dias livres com as próximas aulas</button>`:''}</div></section>
  <section class="cx vivo"><h2>Quando você termina</h2><div class="g2" style="margin:12px 0 0"><div><p class="tx2" style="margin:0">${E.dep?`As ${E.na} aulas previstas até a prova`:`Todos os ${TODOS.length} tópicos`}, no ritmo planejado</p><p class="num" style="font-size:44px;line-height:1.15;margin:0;color:var(--pri-t)">${E.tot?fr(E):'Tudo concluído'}</p><p class="peq tx2" style="margin:6px 0 0">Faltam ${TODOS.filter(t=>!feito(t)&&!(E.dep&&INFO[T[t].d.id+'|'+T[t].a.n]?.sem===0)).length} tópicos, cerca de ${hm(Math.round(E.tot/60)*60)} de aula e questões.${E.ok?E.data<=pv?` Termina ${pl(dif(E.data,pv),'dia','dias')} antes da prova de ${brA(pv)}.`:` Passa ${pl(dif(pv,E.data),'dia','dias')} da prova de ${brA(pv)}. Os temas que mais caem vêm primeiro na ordem.`:''}${E.dep?` As outras ${E.dep} aulas, de menor peso, ficam para depois dela.`:''}</p>${real?`<p class="peq" style="margin:8px 0 0">No ritmo real das últimas semanas (${real.toFixed(1).replace('.',',')} h): <b class="forte">${fr(estima(real))}</b></p>`:''}<button data-a="modritmo" style="margin-top:12px">Ajustar meu ritmo</button></div>
   <div class="fundo2"><label for="hsim">E se eu estudar <b class="num" id="hsim-v">${(hsim??Math.round(hAt)).toString()}</b> h por semana daqui em diante?</label><input type="range" id="hsim" min="4" max="40" step="1" value="${hsim??Math.round(hAt)}"><p style="margin:8px 0 0">Término em <b class="num" id="hsim-d" style="font-size:20px">${fr(sim||estima(Math.round(hAt)))}</b></p><p class="mut peq" style="margin:4px 0 0">É só uma simulação, não muda seu plano.</p></div></div>
   <details class="q"><summary>Término por disciplina</summary><div class="g2" style="margin:8px 0 0;gap:4px 24px">${DISC.filter(d=>d.ids.some(t=>!feito(t))).sort((a,b)=>(fD[a.id]||'9')<(fD[b.id]||'9')?-1:1).map(d=>`<div class="lin entre" style="padding:6px 0;border-bottom:1px solid var(--lin)"><span class="lin"><i class="pt dc" style="${d.st}"></i>${esc(d.nome)}</span><span class="num">${fD[d.id]?brA(fD[d.id]):'–'}</span></div>`).join('')}</div></details>
   <p class="mut peq" style="margin:12px 0 0">Conta: cerca de ${cfg().minTopico} min por tópico (${cfg().minCurta} na revisão curta de pediatria), um pouco mais nos que juntam dois ou três assuntos, com ${Math.round(100*cfg().reserva)}% do tempo reservado para revisões, erros e cards. Tudo ajustável em “Ajustar meu ritmo”.</p></section>
  ${Object.keys(dist).length?`<section class="cx"><h2>Distribuição da semana</h2><div style="margin-top:12px">${Object.entries(dist).sort((a,b)=>b[1]-a[1]).map(([i,m])=>`<div class="linb"><span class="lin"><i class="pt dc" style="${DD[i]?.st||''}"></i>${esc(DD[i]?.nome||'Outro')}</span><span class="num">${hm(m)}</span></div>`).join('')}</div></section>`:''}`}
