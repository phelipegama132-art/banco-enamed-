/* Tela Conta: cópia de segurança, restauração e saída. Só existe na versão com Supabase. */
let ct={m:'',arq:null,vai:0};
const ctIos=()=>/iPhone|iPad/.test(navigator.userAgent)||(/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>1);
function appT(){if(NUVEM.app.dentro())return'';return`<section class="cx" style="margin-bottom:16px"><h2>Instalar como aplicativo</h2><p class="tx2" style="margin:6px 0 14px">Abre pelo ícone, em tela própria, sem a barra do navegador. Usa a mesma conta e os mesmos dados, e precisa de internet.</p>${NUVEM.app.pode()?'<button class="pri" data-ct="instala">Instalar aplicativo</button>':ctIos()?'<p>No Safari, toque em Compartilhar e depois em "Adicionar à Tela de Início".</p>':'<p>No Chrome, abra o menu de três pontos e toque em "Adicionar à tela inicial" ou "Instalar aplicativo". Se já instalou, abra pelo ícone "Estudos".</p>'}</section>`}
addEventListener('app-mudou',()=>{if(tela()==='conta'&&!ct.vai)render()});
function contaT(){
  return cab('Conta e cópia','Seus dados ficam no seu projeto do Supabase. Aqui você guarda uma cópia deles.')+
  appT()+`<div class="g2" style="align-items:start"><section class="cx"><h2>Cópia de segurança</h2><p class="tx2" style="margin:6px 0 14px">Um arquivo com questões, respostas, plano, revisões, PDFs e imagens.${S.config.geral?.copiaEm?` Última: ${brA(S.config.geral.copiaEm)}.`:' Nenhuma feita ainda.'}</p><button class="pri" data-ct="copia" ${ct.vai?'disabled':''}>Baixar cópia</button></section>
  <section class="cx"><h2>Restaurar</h2><p class="tx2" style="margin:6px 0 14px">Traz de volta o que está no arquivo. O que você criou depois da cópia continua no site, mas o que existe nos dois volta a ficar como no arquivo.</p><label>Arquivo da cópia<input type="file" id="ct-arq" accept="application/json,.json"></label>${ct.arq?`<p class="peq" style="margin:10px 0">Cópia de ${brA(iso(new Date(ct.arq.feita)))}, com ${pl(Object.keys(ct.arq.docs).length,'registro','registros')} e ${pl(ct.arq.arquivos.length,'arquivo','arquivos')}.</p><button class="pri" data-ct="restaura" ${ct.vai?'disabled':''}>Restaurar esta cópia</button>`:''}</section></div>
  <p id="ct-m" role="status" class="forte">${esc(ct.m)}</p><button data-ct="sair">Sair desta conta neste aparelho</button>`}
TELAS.conta=contaT;
const ctDiz=t=>{ct.m=t;const e=$('#ct-m');if(e)e.textContent=t};
document.addEventListener('click',async e=>{const b=e.target.closest('[data-ct]')?.dataset.ct;if(!b||ct.vai)return;
  if(b==='instala'){const r=await NUVEM.app.instala();return ctDiz(r==='accepted'?'Instalando. O ícone "Estudo ENAMED" aparece na tela inicial em alguns segundos.':'')}
  if(b==='sair'){if(NUVEM.pendentes())return ctDiz('Há alterações que ainda não subiram. Espere a internet voltar para sair.');return NUVEM.sair()}
  ct.vai=1;render();
  try{if(b==='copia'){const x=await NUVEM.copia(ctDiz);ct.pronta=x;await NUVEM.baixa(`copia-estudos-${iso()}.json`,JSON.stringify(x),'application/json');ajusta({copiaEm:iso()});ctDiz('Cópia feita. Guarde o arquivo fora deste aparelho.')}
    else{const r=await NUVEM.restaura(ct.arq,ctDiz);ct.arq=null;ctDiz(`Pronto: ${pl(r.docs,'registro conferido','registros conferidos')} e ${pl(r.arquivos,'arquivo enviado','arquivos enviados')}. Abrindo…`);setTimeout(()=>{location.hash='hoje';location.reload()},1800)}}
  catch(x){console.error(x);ctDiz(x.name==='AbortError'?'A cópia não foi salva.':'Não terminou: '+x.message+' Nada foi apagado. Tente de novo.')}finally{ct.vai=0;if(tela()==='conta')render()}});
document.addEventListener('change',async e=>{if(e.target.id!=='ct-arq')return;const f=e.target.files[0];ct.arq=null;if(!f)return;ctDiz('Lendo o arquivo…');try{ct.arq=NUVEM.confere(JSON.parse(await f.text()));ct.m=''}catch{ct.m='Este arquivo não é uma cópia deste site.'}document.activeElement?.blur();render()});
