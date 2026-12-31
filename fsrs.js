/* FSRS-6, versão enxuta: decide quando cada erro volta. Parâmetros padrão da biblioteca aberta (open-spaced-repetition/ts-fsrs).
   nota: 1 não sabia, 2 com esforço, 3 lembrei, 4 fácil. est = {s: estabilidade em dias, d: dificuldade 1 a 10} */
const FSRS=(()=>{
  const w=[.212,1.2931,2.3065,8.2956,6.4133,.8334,3.0194,.001,1.8722,.1666,.796,1.4835,.0614,.2629,1.6483,.6014,1.8729,.5425,.0912,.0658,.1542];
  const {exp,pow,min,max,round}=Math, F=pow(.9,-1/w[20])-1, lim=(x,a,b)=>min(b,max(a,x));
  const d0=g=>w[4]-exp(w[5]*(g-1))+1;
  const lembra=(dias,s)=>pow(1+F*dias/s,-w[20]);           // chance de lembrar hoje
  function passo(est,dias,g){
    if(!est)return{s:max(w[g-1],.001),d:lim(d0(g),1,10)};
    const{s,d}=est,r=lembra(dias,s);let n;
    if(dias<1){const k=exp(w[17]*(g-3+w[18]))*pow(s,-w[19]);n=s*(g>=2?max(k,1):k)}
    else if(g===1)n=min(w[11]*pow(d,-w[12])*(pow(s+1,w[13])-1)*exp(w[14]*(1-r)),s/exp(w[17]*w[18]));
    else n=s*(1+exp(w[8])*(11-d)*pow(s,-w[9])*(exp(w[10]*(1-r))-1)*(g===2?w[15]:1)*(g===4?w[16]:1));
    const d1=d-w[6]*(g-3)*(10-d)/9;
    return{s:lim(n,.001,36500),d:lim(w[7]*d0(4)+(1-w[7])*d1,1,10)}}
  const intervalo=(s,meta=.9)=>lim(round(s/F*(pow(meta,-1/w[20])-1)),1,120);
  return{passo,lembra,intervalo}})();
