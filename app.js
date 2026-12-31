/* Rotas, cliques, formulários e dados ao vivo. */
const TELAS={hoje,treino,fixacao,erros,estatisticas,mentoria,materiais,resolver,planejamento,disciplinas,historico,flashcards,simulados,estudei,revisoes,revisao,prova}, ANTIGAS={banco:'treino',desempenho:'estatisticas'};
const tela=()=>{const h=location.hash.slice(1),x=h.startsWith('disciplina-')?'disciplinas':h.startsWith('revisao-')?'revisao':h.startsWith('prova-')?'prova':ANTIGAS[h]||h;return TELAS[x]?x:'hoje'};
function vai(h){if(tela()===h)render();else location.hash=h;scrollTo(0,0)}
function render(){
  const t=tela();if(!pronto){menu(t);if(falha)app.innerHTML=`<div class="vazio"><h2>Não consegui abrir seus dados</h2><p style="margin:0">${falha}</p></div>`;return}
  calc();historia();menu({revisao:'revisoes',prova:'simulados'}[t]||t);const s=cur&&S.sessoes[cur.id];$('#casca').classList.toggle('foco',t==='resolver'&&!!s&&!(s.fim&&cur.fim)||t==='flashcards'&&!!fl||t==='prova'&&!!pv.run);$('#casca').classList.toggle('larga',t==='prova'&&!!pv.run);
  const f=document.activeElement,id=app.contains(f)?f.id:'';if(t!=='estatisticas')G=null;
  app.innerHTML=TELAS[t]()+janela();if(t==='prova'){poePdf();relP();$('#casca').classList.toggle('foco',!!pv.run);$('#casca').classList.toggle('larga',!!pv.run)}document.querySelectorAll('[data-meio]').forEach(x=>x.indeterminate=true);if(id)document.getElementById(id)?.focus({preventScroll:true});
  $('.pgrifo')?.remove();relogio();ro.disconnect();if(dica)dica.hidden=true;if(G){document.querySelectorAll('svg.graf[id]').forEach(g=>ro.observe(g));graf()}}
function relogio(){const e=$('#relogio'),s=cur&&S.sessoes[cur.id];if(!e||!s)return;if(s.fim)return e.textContent='';
  const x=s.respostas?.[s.itens[cur.i]];if(vista(s,x))return e.textContent=mmss(x.ms);
  if(s.correcao==='final'){const g=Object.values(s.respostas||{}).reduce((a,r)=>a+r.ms,0)+Date.now()-cur.t0,l=s.tempo===undefined?3:+s.tempo;if(!l)return e.textContent=mmss(g);const r=s.itens.length*l*6e4-g;e.textContent=r>0?`restam ${mmss(r)}`:`tempo esgotado há ${mmss(-r)}`}
  else e.textContent=mmss(Date.now()-cur.t0)}
setInterval(relogio,1000);
addEventListener('hashchange',()=>{if(!(simErro&&tela()==='erros'))painel='',simErro=null;mod=null;fl&&tela()!=='flashcards'&&(fl=null);guardaNota();guardaNt();$('#mais').hidden=true;if(cur&&tela()==='resolver')cur.t0=Date.now();render();scrollTo(0,0)});

document.addEventListener('click',e=>{document.querySelectorAll('details.menu[open]').forEach(d=>{if(e.target.isConnected&&!d.contains(e.target))d.open=false});const b=e.target.closest('[data-g]')?.dataset.g;if(b!=='mais')$('#mais').hidden=true;
  if(b==='mais')$('#mais').hidden=!$('#mais').hidden;
  if(b==='tema'){const r=document.documentElement,n=getComputedStyle(r).colorScheme==='dark'||getComputedStyle(r).colorScheme==='light dark'&&matchMedia('(prefers-color-scheme:dark)').matches?'light':'dark';r.dataset.tema=n;try{localStorage.setItem('tema',n)}catch{}}
  if(b==='fechazoom'||e.target.id==='zoom')$('#zoom').close();if(b==='grifa')grifa()});

const PEDIDO=Object.fromEntries(FALAS);
const guardaFt=()=>{try{localStorage.setItem('filtro',JSON.stringify(ft))}catch{}};
app.addEventListener('click',e=>{
 const mk=e.target.closest('mark');if(mk&&cur?.gr&&getSelection().isCollapsed){const k=S.sessoes[cur.id].itens[cur.i];salvaGrifos(k,grifosDe(S.sessoes[cur.id],k).filter((_,n)=>n!==+mk.dataset.n));return render()}
 const b=e.target.closest('[data-a]');if(!b||b.disabled)return;const{a,id,i,v}=b.dataset,s=cur&&S.sessoes[cur.id];
 if(ACP[a])return ACP[a](b);
 const f={
  modest:()=>abreMod(novoEstudo({disc:b.dataset.disc||'obstetricia',aula:b.dataset.aula||''})),
  edest:()=>{const x=S.estudos[id],e=Object.values(S.externas).find(y=>y.estudo===id);abreMod({j:'estudo',id,...x,tops:x.topicos||[],nq:e?.total||'',nc:e?.acertos??''})},
  modbloco:()=>{const x=S.plano[id];abreMod({j:'bloco',id,...x})},novobloco:()=>abreMod({j:'bloco',id:'',disc:'obstetricia',aula:'',dia:b.dataset.dia,min:60}),
  planeja:()=>{const[d,n]=v.split('|');abreMod({j:'bloco',id:'',disc:d,aula:n,dia:util(iso()),min:Math.max(15,Math.min(240,Math.round(resta(v)/5)*5))})},
  modrev:()=>abreMod({j:'rev',id}),moddia:()=>abreMod({j:'dia',dia:b.dataset.dia}),modritmo:()=>{const c=cfg();abreMod({j:'ritmo',r:structuredClone(c.ritmos),mt:c.minTopico,mc:c.minCurta,rs:Math.round(100*c.reserva)})},
  modfecha:fechaMod,modfora:()=>{if(e.target===b)fechaMod()},modapaga:apagaMod,
  modmove:()=>{const d=b.dataset.dia;if(mod.j==='rev')grava('revisoes/'+mod.id,{data:d,era:S.revisoes[mod.id].era||S.revisoes[mod.id].data},'update');else grava('plano/'+mod.id,{dia:d,ord:novoOrd(d)},'update');avisa('Movido para '+sem(d)+' '+br(d)+'.');fechaMod()},
  modreg:()=>{const x=S.plano[mod.id];abreMod(novoEstudo({disc:x.disc,aula:x.aula||'',tops:x.topico?[x.topico]:[],min:faltaB(mod.id,x),dia:x.dia<iso()?x.dia:iso(),plano:mod.id,tipo:x.aula?'teoria':'outro',obs:x.titulo||''}))},
  modok:()=>{const x=S.plano[mod.id];grava('estudos/'+uid(),{dia:x.dia<iso()?x.dia:iso(),disc:x.disc,aula:x.aula||'',topicos:x.topico?[x.topico]:[],tipo:x.aula?'teoria':'outro',min:faltaB(mod.id,x),obs:x.titulo||'',plano:mod.id,em:Date.now(),noEstudei:false});grava('plano/'+mod.id,{feito:true},'update');avisa('Feito. Marque os tópicos concluídos em Disciplinas.');fechaMod()},
  modsim:()=>abreMod(novoSim(id)),moderr:()=>{simA=id;abreMod(novoErr(id))},errt:()=>{leMod();mod.t=id;render();$('#m-txt')?.focus()},erred:()=>{mod=novoErr(mod.id,id);render()},errtira:()=>{const x=structuredClone(S.simulados[mod.id]);delete x.err[id];grava('simulados/'+mod.id,x);if(mod.k===id)mod=novoErr(mod.id);else leMod();render()},simab:()=>{simA=simA===id?'':id;render()},simerro:()=>{simErro=id;painel='erro';location.hash='erros'},
  lancei:()=>{const x=pendEst().find(y=>y.p===id&&JSON.stringify(y.u||'')===v);x&&confirma(x);render()},lanceitudo:()=>{if(painel!=='lt'+v){painel='lt'+v;return render()}painel='';for(const x of pendEst().filter(y=>y.g===v))confirma(x);render()},copiae:()=>copia(textoE(pendEst()),'Lista copiada. Cole na conversa com o Claude.'),
  revfora:()=>{const k=id||mod.id,r=S.revisoes[k];abreMod(novoEstudo({disc:T[r.topico].d.id,aula:T[r.topico].a.n,tops:[r.topico],tipo:'revisao',min:20,rev:k,conc:false,prog:false}))},
  folga:()=>{ajustaP({dias:{...cfg().dias,[mod.dia]:0}});mod=null;calc();reorganiza();avisa('Dia livre. Encaixei os blocos nos próximos dias.');render()},
  diapadrao:()=>{const d={...cfg().dias};delete d[mod.dia];grava('config/plano',{...cfg(),dias:d});fechaMod()},
  ritira:()=>{leRitmo();mod.r.splice(i,1);render()},rimais:()=>{leRitmo();const u=mod.r.at(-1);mod.r.push({de:mais(u.de>iso()?u.de:iso(),30),min:[...u.min],anki:u.anki});render()},
  reorg:()=>{const n=reorganiza();if(!n)volta=null;avisa(n?'Plano reorganizado.':'Nada para mudar, está tudo em dia.');render()},desfaz:()=>{desfaz();render()},fechavolta:()=>{volta=null;render()},
  montar:()=>{const n=monta(semP,mais(semP,6));avisa(n?pl(n,'bloco criado','blocos criados')+'.':'Não há tempo livre nesta semana.');render()},semp:()=>{const n=+b.dataset.n;semP=n?mais(semP,n):segunda(iso());render()},
  abaula:()=>{abA[v]=!abA[v];render()},flaula:()=>{ffl={d:v.split('|')[0],a:v,b:''};vai('flashcards')},treinad:()=>comeca({tipo:'treino',titulo:'Treino de '+DD[id].nome,itens:escolhe(Object.values(Q).filter(q=>!ehFix(q)&&T[q.t].d.id===id),10)}),
  histd:()=>{fh={...fh,p:'tudo',d:id}},maish:()=>{maxH+=60;render()},apext:()=>{if(painel!=='ax'+id){painel='ax'+id;return render()}painel='';grava('externas/'+id,null,'delete');render()},
  versess:()=>{if(S.sessoes[id].fim){cur={id};poe(0);cur.fim=1;vai('resolver')}else abre(id)},
  abarv:()=>{rv.aba=v;painel='';render()},novarev:()=>abreMod({j:'nrev',disc:'obstetricia',aula:'',t:'',dia:util(mais(iso(),1))}),
  rvignora:()=>{grava('revisoes/'+id,{status:'ignorada'},'update');mod=null;avisa('Revisão ignorada. Ela fica na aba Ignoradas.');render()},
  rvativa:()=>{const r=S.revisoes[id];grava('revisoes/'+id,{status:'pendente',data:r.data<iso()?util(iso()):r.data,era:r.era||r.data},'update');avisa('Revisão reativada.');render()},
  rvexclui:()=>{if(painel!=='rx'+id){painel='rx'+id;return render()}painel='';const r=S.revisoes[id];r.naEst||r.origem==='estudei'?grava('revisoes/'+id,{status:'excluida'},'update'):grava('revisoes/'+id,null,'delete');avisa('Revisão excluída.');render()},
  rvrel:()=>abreMod({j:'rel',id}),rvrel2:()=>{grava('pesos/'+S.revisoes[mod.id].topico,{imp:+v});avisa('Relevância atualizada.');fechaMod()},
  reorgrev:()=>{lote(g=>espalha(g));avisa('Revisões atrasadas espalhadas nos próximos dias.');render()},
  rvcurta:()=>{grava('revisoes/'+rg.id,{curta:!!v},'update');render()},rvcards:()=>{const c=etapas(rg.id).find(x=>x.k==='cards'),k=rg.id,ja=S.revisoes[k].passos?.cards?.n?c.ids.filter(z=>S.flash[z].fsrs?.ult!==iso()):c.ids;if(!ja.length){passo(k,'cards',{f:1});return render()}flComeca(ja);fl.rev=k;render()},
  rvq:()=>iniciaQ(rg.id),rvpula:()=>{passo(rg.id,v,{f:1,pulou:true});rg.et='';render()},rvvolta:()=>{passo(rg.id,v,{f:0,pulou:false});rg.et='';render()},
  rvfeito:()=>{const x=etapas(rg.id).find(z=>z.k===v);passo(rg.id,v,{f:1,ms:Math.round(Math.min(Date.now()-rg.t0,Math.max(10,x.min*3)*6e4)),...(v==='lemb'?{txt:$('#rv-lemb').value}:{})});rg.et='';render()},
  rvver:()=>{const z=sesRev(rg.id),n=z[1].itens.indexOf(id);cur={id:z[0]};poe(n);vai('resolver')},
  rverros:()=>{const z=sesRev(rg.id);for(const k of novosErros(z)){const r=z[1].respostas[k];salvaErro(Q[k],Q[k].conceito,r.conf===1?MOT[4]:MOT[0],z[1],r)}avisa('Erros salvos no caderno.');render()},
  rvnota:()=>{rg.min=$('#rv-min').value;rg.nota=v;rg.pr='';render()},rvprox:()=>{rg.min=$('#rv-min').value;rg.pr=v;render()},rvconclui:()=>concluiRev(rg.id,v),
  ntab:()=>{guardaNt();abNt=v;painel='';render()},ntl:()=>poeLink(id),ntlt:()=>tiraLink(id,i),modnotas:()=>abreMod({j:'notas',id}),
  rvmat:()=>{mod=null;guardaNt();mt={...mt,tops:[id],d:[T[id].d.id]};vai('materiais')},
  flcomeca:()=>flComeca(flashHoje().todos),flvira:()=>{fl.vira=1;render()},flnota:()=>flNota(+b.dataset.c),flsai:()=>{const k=fl.rev;fl=null;k?irRev(k):render()},flab:()=>{ffl.a=ffl.a===v?'':v;render()},
  fltreina:()=>flComeca(emb(Object.keys(S.flash).filter(k=>{const c=S.flash[k];return vivo(c)&&T[c.t].d.id+'|'+T[c.t].a.n===v}))),flpausa:()=>{grava('flash/'+id,{sus:!S.flash[id].sus},'update');render()},
  modcard:()=>abreMod(novoCard(id,b.dataset.aula)),flanki:()=>baixaCards(Object.values(S.flash).filter(c=>T[c.t]).map(c=>[c.f,c.v]),'flashcards-anki.txt'),
  revisar:()=>{mod=null;irRev(id)},abre:()=>abre(id),
  descarta:()=>{const x=S.sessoes[id];if(Object.keys(x.respostas||{}).length)grava('sessoes/'+id,{fim:Date.now()},'update');else grava('sessoes/'+id,null,'delete');if(cur?.id===id)cur=null;render()},

  treinar:()=>comeca({tipo:doT(id,false).length?'treino':'fixacao',titulo:`Treino de ${nomeT(id)}`,itens:escolhe(doT(id,false).length?doT(id,false):doT(id),+b.dataset.n||10)}),
  limpaft:()=>{ft={...FT0};guardaFt();render()},
  reverros:()=>{const h=errosHoje();comecaErros(h.lista.length?h.lista:h.todos.slice(0,8),'Revisão do caderno de erros')},
  fixhoje:()=>comeca({tipo:'fixacao',titulo:'Fixação de hoje',itens:emb(fixPend()).slice(0,30).map(q=>q.id)}),
  fixaula:()=>{const l=Object.values(Q).filter(q=>ehFix(q)&&(q.aula||'t:'+q.t)===id),p=l.filter(q=>{const z=estFix(q);return z.vence&&z.vence<=iso()});if(!l.length)return avisa('As questões deste material ainda não chegaram.');comeca({tipo:'fixacao',titulo:'Fixação: '+(S.aulas[id]?.titulo||nomeT(l[0].t)),itens:emb(p.length?p:l).map(q=>q.id),oculto:false})},
  fuso:()=>{ff.uso=v;render()},aba:()=>{abaE=v;painel='';render()},
  per:()=>{const h=iso();fs.p=v;fs.ate=h;fs.de=v==='tudo'?fs.de:mais(h,1-v);render()},modfiltro:abreFiltro,
  fper:()=>{leMod();leCats();const h=iso();mod.ate=h;mod.de=mais(h,1-b.dataset.n);render()},limpafs:()=>{Object.assign(fs,{p:'30',de:mais(iso(),-29),ate:iso(),d:'',a:'',cats:[],min:'',max:''});fechaMod()},
  tirafs:()=>{if(v==='d'){fs.d='';fs.a=''}else if(v==='a')fs.a='';else if(v==='f')fs.min=fs.max='';else fs.cats=fs.cats.filter(c=>'c:'+c!==v);render()},avn:()=>{avI+=+b.dataset.n;render()},avfecha:()=>{avX=v;render()},
  ord:()=>{ord=ord.c===v?{c:v,s:-ord.s}:{c:v,s:v==='nome'?1:-1};render()},abred:()=>{abre2[v]=!abre2[v];render()},
  pede:()=>copia(PEDIDO[v],'Frase copiada.'),
  op:()=>{cur.sel=+i;cur.risc[i]=false;render();$(`.op[data-i="${i}"]`)?.focus({preventScroll:true})},
  risc:()=>{cur.risc[i]=!cur.risc[i];if(cur.risc[i]&&cur.sel===+i)cur.sel=null;render()},
  resp:()=>responde(+b.dataset.c),ir:()=>{guardaNota();passa(+i)},
  fim:()=>{guardaNota();if(s.fim){cur.fim=1;render();scrollTo(0,0)}else termina()},
  tema:()=>{(cur.mostra??={})[s.itens[cur.i]]=1;render()},vertags:()=>{ajusta({verTags:S.config.geral?.verTags===false});render()},
  gr:()=>{cur.gr=+b.dataset.k;cur.antigos=0;render()},limpagr:()=>{salvaGrifos(s.itens[cur.i],[]);render()},antigos:()=>{cur.antigos=!cur.antigos;render()},
  mostrac:()=>{cur.rev=1;render()},form:()=>{cur.form=1;render();$('#cad-c').focus()},
  zoom:()=>{const m=$('#zoom img');m.src=urlArq(id);m.alt=b.firstElementChild?.alt||'';$('#zoom').showModal()},
  tiraimg:()=>{const k=b.dataset.q;if(painel!=='im'+id){painel='im'+id;return render()}painel='';grava('marcas/'+k,{...S.marcas[k],imgs:S.marcas[k].imgs.filter(x=>x.id!==id)}).then(()=>assets?.delete(id)).catch(console.error);render()},
  fav:()=>{grava('marcas/'+id,{...S.marcas[id],fav:!S.marcas[id]?.fav});render()},
  sinaliza:()=>{painel=painel==='sinal'?'':'sinal';render();$('#sinal-t')?.focus()},
  rever:()=>{cur.fim=0;passa(+i)},
  salvaerros:()=>{for(const k of s.itens){const r=s.respostas[k];if(r&&!r.c&&Q[k]&&!ehFix(Q[k])&&!Object.values(S.erros).some(x=>x.q===k))salvaErro(Q[k],Q[k].conceito,r.conf===1?MOT[4]:MOT[0],s,r)}avisa('Erros salvos no caderno.');render()},
  refaz:()=>comeca({tipo:s.tipo==='fixacao'?'fixacao':'treino',titulo:'Refazer as erradas',itens:s.itens.filter(k=>Q[k]&&s.respostas[k]&&!s.respostas[k].c)}),
  refazcad:()=>comecaErros(emb(listaErros().filter(([,x])=>Q[x.q])).slice(0,30),'Refazer o caderno de erros'),
  novoerro:()=>{simErro=null;painel=painel==='erro'?'':'erro';render();$('#er-d')?.focus()},fecha:()=>{painel='';render()},
  domina:()=>{const x=S.erros[id],vol=x.status==='dominado';grava('erros/'+id,vol?{status:'aberto',fsrs:{...x.fsrs,vence:util(iso())}}:{status:'dominado'},'update');render()},
  edita:()=>{painel='ed'+id;render();$('#ed-c').focus()},
  apaga:()=>{if(painel==='ap'+id){painel='';grava('erros/'+id,null,'delete')}else painel='ap'+id;render()},
  anki:()=>{const[x,y]=cartao(S.erros[id]);copia(`${x}\n\n${y}`,'Card copiado: a primeira linha é a frente.')},ankitudo:baixaAnki,
  mtmais:()=>{mt.tops.push('');mt.d.push(mt.d.at(-1));render()},mttira:()=>{mt.tops.splice(i,1);mt.d.splice(i,1);render()},
  mtach:()=>{let n=mt.tops.indexOf('');if(n<0)n=mt.tops.length-1;mt.tops[n]=id;mt.d[n]=T[id].d.id;mt.busca='';render()},
  mtapaga:()=>{if(painel!=='mt'+id){painel='mt'+id;return render()}painel='';const q=S.materiais[id].arquivo;grava('materiais/'+id,null,'delete').then(()=>q&&assets?.delete(q)).catch(console.error);render()}}[a];f&&f()});
const baixaAnki=()=>baixaCards(listaErros().map(([,e])=>cartao(e)),'caderno-de-erros-anki.txt');
async function baixaCards(l,nome){const c=v=>'"'+v.replace(/"/g,'""').replace(/\n/g,'<br>')+'"',tx='#separator:semicolon\n#html:true\n'+l.map(e=>e.map(x=>c(esc(x))).join(';')).join('\n');
  const d=await window.claude?.use('downloads');if(!d)return copia(tx,'Baixar não está disponível aqui. Copiei os cards.');
  try{await d.save({filename:nome,data:tx});avisa('No Anki, use Arquivo, Importar.')}catch{avisa('O arquivo não foi baixado.')}}

app.addEventListener('submit',async e=>{e.preventDefault();const v=x=>$('#'+x).value.trim(),f=e.target,s=cur&&S.sessoes[cur.id];
 if(f.id==='fmod')return salvaMod();
 if(f.id==='fmeta'){ajusta({metaSemanal:+v('meta')});avisa('Meta atualizada.');render()}
 if(f.id==='fext'){const n=+v('ext-n'),c=+v('ext-c');if(c>n)return avisa('Os acertos não podem passar do total.');grava('externas/'+uid(),{topico:v('ext-t'),total:n,acertos:c,dia:v('ext-dia')||iso(),origem:v('ext-o')||'manual'});avisa('Registrado.');f.reset();render()}
 if(f.id==='ftreino'){const l=filtra(),n=Math.min(100,Math.max(1,+ft.n||10)),d=DISC.find(x=>x.id===ft.d);
  comeca({tipo:ft.tipo==='f'?'fixacao':'treino',titulo:(ft.tipo==='f'?'Fixação':'Treino')+(ft.t?' de '+nomeT(ft.t):d?' de '+d.nome:' geral'),correcao:ft.c,...(ft.c==='final'?{tempo:3}:{}),itens:escolhe(l,n)})}
 if(f.id==='fsim'){const l=Object.values(Q).filter(q=>!ehFix(q)&&(!ms.d||T[q.t].d.id===ms.d)&&!ms.fora.includes(q.t)),n=Math.min(100,Math.max(1,+ms.n||15)),d=DISC.find(x=>x.id===ms.d);
  comeca({tipo:'simulado',titulo:'Mini simulado'+(d?' de '+d.nome:''),correcao:'final',tempo:+ms.tempo||0,oculto:ms.oc,itens:emb(sorteiaPeso(l,n))})}
 if(f.id==='fcad'){const k=s.itens[cur.i];salvaErro(Q[k],v('cad-c'),v('cad-m'),s,s.respostas[k]);avisa('Salvo no caderno de erros.');render()}
 if(f.id==='fsinal'){grava('sinalizacoes/'+s.itens[cur.i],{motivo:v('sinal-t'),em:Date.now(),resolvido:false});painel='';avisa('Guardado. Avise o Claude para verificar.');render()}
 if(f.id==='ferro'){grava('erros/'+uid(),{topico:v('er-t'),q:null,enunciado:v('er-e'),conceito:v('er-c'),motivo:v('er-m'),origem:v('er-o'),de:'externo',...(S.simulados[simErro]?{sim:simErro}:{}),status:'aberto',criado:Date.now(),fsrs:agenda(null,iso(),1)});painel='';avisa('Salvo no caderno de erros.');render()}
 if(f.className==='fed'){grava('erros/'+f.dataset.id,{conceito:v('ed-c')},'update');painel='';render()}
 if(f.id==='fmat')enviaMat()});
async function enviaMat(){const a=mt.arq,t=[...new Set(mt.tops.filter(Boolean))];if(!a||!t.length||enviando||!assets)return;enviando=true;render();
  try{const r=await assets.upload(a,{type:a.type});await grava('materiais/'+uid(),{nome:a.name,arquivo:r.id,tam:a.size,tipo:mt.tipo,topicos:t,obs:mt.obs.trim(),em:Date.now(),status:'enviado'});
    mt={tipo:mt.tipo,tops:[''],d:[mt.d[0]],arq:null,busca:'',obs:''};avisa('Material enviado. Avise o Claude na conversa para criar as questões agora.')}
  catch(e){console.error(e);avisa('Não consegui enviar o arquivo. Tente de novo ou mande na conversa.')}enviando=false;if(tela()==='materiais')render()}
function pegaMat(f){if(!f)return;if(!/^(application\/pdf|image\/(png|jpeg|webp))$/.test(f.type))return avisa('Use PDF ou imagem.');if(f.size>30*1048576)return avisa('O arquivo passa de 30 MB. Divida em partes.');mt.arq=f;render()}

app.addEventListener('change',e=>{const x=e.target,id=x.id,v=x.type==='checkbox'?x.checked:x.value;
 if(mod?.j==='sim'&&id==='m-dia'){leSim();return render()}
 if('mr'in x.dataset){leMod();if(mod.j==='filtro')leCats();mod.tops=[];mod.topico='';if(x.dataset.m==='disc')mod.aula='';if(mod.j==='card'||mod.j==='nrev')mod.t=AULA[mod.disc+'|'+mod.aula]?.ts[0]||'';return render()}
 if(x.dataset.feito){const t=x.dataset.feito;grava('feitos/'+t,v?{em:iso()}:null,v?'set':'delete');render()}
 if(x.dataset.feitoa){for(const t of AULA[x.dataset.feitoa].ts)if(v!==feito(t))grava('feitos/'+t,v?{em:iso()}:null,v?'set':'delete');render()}
 if(id==='mp-feito'||id==='mp-rev'){mostraP[id.slice(3)]=v;render()}if(id==='hsim'){hsim=+v}if(id==='novosdia'){ajustaP({novosDia:+v});render()}
 if(/^fh-/.test(id)){const k=id.slice(3);if((k==='de'||k==='ate')&&v&&v<'2020')return;fh[k]=v;if(k==='p'&&v==='livre'&&!fh.de){fh.de=mais(iso(),-6);fh.ate=iso()}maxH=60;render()}if(id==='ffl-d'){ffl.d=v;render()}
 if(x.dataset.par)$('#'+x.dataset.par).innerHTML=opT(v);
 if(x.dataset.imp){grava('pesos/'+x.dataset.imp,{imp:+v});avisa('Relevância atualizada.');render()}
 if(/^ft-/.test(id)&&id!=='ft-n'){ft[id.slice(3)]=v;if(id==='ft-d')ft.t='';guardaFt();render()}
 if(x.dataset.mm){grava('mentoria/'+x.dataset.mm,{marcas:{[x.dataset.i]:v}},'update');render()}
 if(id==='rv-d'||id==='rv-i'){rv[id.slice(3)]=v;render()}
 if(id==='ms-d'){ms.d=v;ms.fora=[];render()}if(id==='ms-tempo')ms.tempo=v;if(id==='ms-oc')ms.oc=v;
 if(x.dataset.mst){ms.fora=ms.fora.filter(t=>t!==x.dataset.mst);if(!v)ms.fora.push(x.dataset.mst);render()}
 if(id==='ff-d'){ff.d=v;render()}if(/^fe-/.test(id)){fe[id.slice(3)]=v;render()}if(id==='limite'){ajusta({limiteErros:+v});render()}
 if(id==='pv-arq')return pegaPr(x.files[0]);if(id==='gb-arq')return pegaGb(x.files[0]);if(x.name==='pv-modo'){leMod();mod.modo=v;return render()}if(x.dataset.pmot){grava('provas/'+pv.id,{mot:{[x.dataset.pmot]:v}},'update')}
 if(id==='mt-arq')pegaMat(x.files[0]);if(x.name==='mt-tipo'){mt.tipo=v}
 if(x.dataset.mtd){mt.d[x.dataset.mtd]=v;mt.tops[x.dataset.mtd]='';render()}if(x.dataset.mtt){mt.tops[x.dataset.mtt]=v;render()}
 if(id==='img-arq')anexa(S.sessoes[cur.id].itens[cur.i],[...x.files]);
 if(x.dataset.leg){const k=x.dataset.q;grava('marcas/'+k,{...S.marcas[k],imgs:S.marcas[k].imgs.map(m=>m.id===x.dataset.leg?{...m,leg:v}:m)})}});
app.addEventListener('input',e=>{const x=e.target;
 if(x.dataset.sn||x.dataset.sc){leSim();$('#simtot').textContent=totSim()}
 if(x.dataset.nt){notaTp=[x.dataset.nt,x.value];clearTimeout(ntt);ntt=setTimeout(guardaNt,700)}
 if(id_gb(x))return;
 if(mod?.j==='err'&&x.id==='m-txt'){mod.txt=x.value;if(!mod.t)$('#err-sug').innerHTML=sugT()}
 if(x.id==='hsim'){$('#hsim-v').textContent=x.value;const z=estima(+x.value);$('#hsim-d').textContent=z.ok?brA(z.data):'mais de 6 anos'}
 if(x.id==='buscad'){buscaD=x.value;$('#listad').innerHTML=listaD()}if(x.id==='ffl-b'){ffl.b=x.value;$('#listaf').innerHTML=listaF()}
 if(x.id==='busca'){busca=x.value;$('#arvore').innerHTML=arvore()}
 if(x.id==='ft-n'){ft.n=x.value;guardaFt();const n=Math.min(filtra().length,+ft.n||10,100);$('#ftreino .pri').textContent=`Começar (${pl(n,'questão','questões')})`}
 if(x.id==='ms-n'){ms.n=x.value;const c=msTem(),d=Object.keys(c).filter(t=>!ms.fora.includes(t)).reduce((a,t)=>a+c[t],0);$('#fsim .bac').textContent=`Gerar mini simulado (${Math.min(d,+ms.n||15,100)})`}
 if(x.id==='mt-obs')mt.obs=x.value;if(x.id==='mt-busca'){mt.busca=x.value;const b=x.value.trim().toLowerCase();$('#mt-ach').innerHTML=achados(b.length>1?TODOS.filter(t=>(nomeT(t)+' '+T[t].a.nome+' '+T[t].d.nome).toLowerCase().includes(b)).slice(0,6):[])}
 if(x.dataset.nota){notaP=[x.dataset.nota,x.value];clearTimeout(nt);nt=setTimeout(guardaNota,700)}});
app.addEventListener('toggle',e=>{const d=e.target;if(d.dataset?.d&&!busca&&!!abertas[d.dataset.d]!==d.open){abertas[d.dataset.d]=d.open;if(d.open&&!d.querySelector('.aula')){const t=document.createElement('div');t.innerHTML=arvore();d.append(...[...t.querySelector(`[data-d="${d.dataset.d}"]`).children].slice(1))}}},true);

/* arrastar e colar arquivos */
const alvo=e=>e.target.closest?.('.solta');
for(const t of['dragover','dragleave','drop'])document.addEventListener(t,e=>{const z=alvo(e);if(e.dataTransfer?.types?.includes('Files'))e.preventDefault();if(!z)return;z.classList.toggle('em',t==='dragover');
  if(t==='drop'){const l=[...e.dataTransfer.files];if(z.id==='solta')pegaMat(l[0]);else anexa(S.sessoes[cur.id].itens[cur.i],l)}});
document.addEventListener('paste',e=>{const l=[...e.clipboardData?.files||[]];if(!l.length)return;const s=cur&&S.sessoes[cur.id];
  if(tela()==='materiais'){e.preventDefault();pegaMat(l[0])}else if(tela()==='resolver'&&$('#nota')){e.preventDefault();anexa(s.itens[cur.i],l)}});

/* arrastar blocos e revisões entre os dias */
let arr=null;
document.addEventListener('dragstart',e=>{const b=e.target.closest?.('[data-bl],[data-rv]');if(!b)return;arr=b.dataset.bl?['plano',b.dataset.bl]:['revisoes',b.dataset.rv];e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain','')});
document.addEventListener('dragover',e=>{const d=arr&&e.target.closest?.('.diac');document.querySelectorAll('.diac.em').forEach(x=>x!==d&&x.classList.remove('em'));if(d){e.preventDefault();d.classList.add('em')}});
document.addEventListener('dragend',()=>{arr=null;document.querySelectorAll('.diac.em').forEach(x=>x.classList.remove('em'))});
document.addEventListener('drop',e=>{const c=arr&&e.target.closest?.('.diac');if(!c)return;e.preventDefault();const[t,id]=arr,d=c.dataset.dia;arr=null;
  if(t==='plano'){if(S.plano[id].dia!==d)grava('plano/'+id,{dia:d,ord:novoOrd(d)},'update')}else{if(d<iso())return avisa('Escolha hoje ou um dia à frente.'),render();if(S.revisoes[id].data!==d)grava('revisoes/'+id,{data:d,era:S.revisoes[id].era||S.revisoes[id].data},'update')}render()});
addEventListener('keydown',e=>{if(e.key==='Escape'&&mod)return fechaMod();if(mod||!fl||tela()!=='flashcards'||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;if(!fl.vira&&(e.key===' '||e.key==='Enter')){e.preventDefault();fl.vira=1;render()}else if(fl.vira&&/^[1-4]$/.test(e.key))flNota(+e.key)});
addEventListener('keydown',e=>{if(tela()!=='resolver'||!cur||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.ctrlKey||e.metaKey||e.altKey||$('#zoom').open)return;const s=S.sessoes[cur.id];if(!s||cur.fim)return;
 const k=s.itens[cur.i],tr=vista(s,s.respostas?.[k]),n=LET.indexOf(e.key.toUpperCase());
 if(!tr&&e.key.length===1&&n>=0&&n<(Q[k]?.alts.length||0)){cur.sel=n;render()}else if(!tr&&/^[123]$/.test(e.key))responde(+e.key);
 else if(e.key==='ArrowRight'&&cur.i<s.itens.length-1){guardaNota();passa(cur.i+1)}else if(e.key==='ArrowLeft'&&cur.i){guardaNota();passa(cur.i-1)}});

/* dados ao vivo: quem está digitando ou resolvendo não é interrompido */
const id_gb=x=>{if(x.id==='gb-tx'){const g=leTexto(x.value,S.provas[pv.id].n);if(Object.keys(g).length){pv.gb=g;pv.gbm='';for(const e of document.querySelectorAll('[data-gb]'))e.value=g[e.dataset.gb]||'';msgGb()}return 1}if(x.dataset.gb){const v=x.value.toUpperCase().replace(/[^A-EX]/g,'');x.value=v;pv.gb[x.dataset.gb]=v.includes('X')?'X':v;msgGb();if(v)$('#gb-'+(+x.dataset.gb+1))?.select();return 1}};
let tick=0;
const ocupado=()=>tela()==='resolver'||tela()==='prova'&&(pv.run||pv.gb||pv.ver)||mod||fl||arr||painel||enviando||tela()==='materiais'&&(mt.arq||mt.tops[0])||/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName||'')||[...document.querySelectorAll('#fext input')].some(i=>i.value);
function liga(){const falta=new Set(NOMES);const lento=setTimeout(()=>{if(!pronto){falha='A conexão está demorando. Continuo tentando; confira a internet.';render()}},10000);
 for(const n of NOMES)db.collection(n).onSnapshot(sn=>{
   for(const c of sn.docChanges()){if(c.type==='removed'){if(!indo[n+'/'+c.doc.id])delete S[n][c.doc.id]}else if(!indo[n+'/'+c.doc.id])S[n][c.doc.id]=structuredClone(c.doc.data())}
   if(!sn.metadata.fromCache)falta.delete(n);
   if(!falta.size&&!pronto){pronto=true;falha='';clearTimeout(lento);if(cur&&!S.sessoes[cur.id])cur=null;render()}
   else if(pronto&&!ocupado()){clearTimeout(tick);tick=setTimeout(()=>{if(!ocupado())render()},150)}
 },er=>{falha='O acesso aos dados foi interrompido. Recarregue a página para tentar de novo.';if(!pronto)render();else avisa(falha)})}
async function inicia(d){if(d?.cur)cur=d.cur;
 window.claude?.hot?.snapshot?.(()=>({cur}));
 db=await window.claude?.use?.('db');
 if(!db){falha='Abra esta página pelo claude.ai, com a sua conta conectada. As questões e respostas ficam guardadas lá.';return render()}
 try{assets=await window.claude.use('assets')}catch{assets=null}
 liga()}
window.claude?.hot?.ready?window.claude.hot.ready(inicia):inicia(window.claude?.hot?.data??{});
