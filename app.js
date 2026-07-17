const $=id=>document.getElementById(id);
const ids=["seed","risk","position","leverage","entry","stop","fee"];
ids.forEach(id=>{$(id).addEventListener("input",calc);$(id).addEventListener("change",calc)});
const rrs=[1.5,2,3];

function num(id){return Number($(id).value)}
function f(v,d=2){if(!Number.isFinite(v))return"-";return new Intl.NumberFormat("ko-KR",{maximumFractionDigits:d}).format(v)}
function ff(v,d=2){if(!Number.isFinite(v))return"-";return new Intl.NumberFormat("ko-KR",{minimumFractionDigits:d,maximumFractionDigits:d}).format(v)}
function text(id,v){$(id).textContent=v}

function calc(){
  document.querySelectorAll(".box").forEach(x=>x.classList.remove("invalid"));
  const seed=num("seed"),riskPct=num("risk"),lev=num("leverage"),entry=num("entry"),stop=num("stop"),feePct=num("fee");
  const short=$("position").value==="short", fee=feePct/100;
  $("posIcon").textContent=short?"↓":"↑";
  $("posIcon").className=short?"red":"green";

  let ok=[seed,riskPct,lev,entry,stop].every(x=>x>0)&&feePct>=0&&entry!==stop;
  if((short&&stop<=entry)||(!short&&stop>=entry))ok=false;
  if(!ok){
    ["riskAmount","diff","qty","margin","stopFees","defaultTp"].forEach(x=>text(x,"-"));
    $("rrGrid").innerHTML="";
    $("sum1").innerHTML="<li>포지션 방향과 입력값을 확인하세요.</li>";$("sum2").innerHTML="";
    return;
  }

  const riskAmount=seed*riskPct/100;
  const diff=Math.abs(stop-entry);
  // 손절 가격손실 + 진입수수료 + 손절청산수수료가 허용손실과 같아지도록 수량 산출
  const lossPerUnit=diff+fee*(entry+stop);
  const qty=riskAmount/lossPerUnit;
  const notional=qty*entry;
  const entryFee=notional*fee;
  const stopExitFee=qty*stop*fee;
  const stopFees=entryFee+stopExitFee;
  const margin=notional/lev+entryFee;

  text("riskAmount",ff(riskAmount));text("diff",f(diff,0));text("qty",ff(qty,4));
  text("margin",ff(margin));text("stopFees",ff(stopFees));

  function targetPrice(rr){
    const targetNet=riskAmount*rr;
    if(short){
      return (entry*(1-fee)-targetNet/qty)/(1+fee);
    }
    return (targetNet/qty+entry*(1+fee))/(1-fee);
  }

  const grid=$("rrGrid");grid.innerHTML="";
  rrs.forEach(rr=>{
    const tp=targetPrice(rr);
    const exitFee=qty*tp*fee;
    const totalFees=entryFee+exitFee;
    const gross=qty*Math.abs(tp-entry);
    const net=gross-totalFees;
    const rate=net/seed*100;
    const card=document.createElement("article");
    card.className="rr"+(rr===1.5?" default":"");
    card.innerHTML=`<div class="rr-title">손익비 1:${rr}${rr===1.5?'<span class="badge">기본</span>':''}</div>
      <p>익절가</p><strong>${f(tp,0)}</strong>
      <p>총 수수료</p><strong>${ff(totalFees)}</strong><span class="unit">USDT</span>
      <p>수수료 차감 순수익</p><strong>${ff(net)}</strong><span class="unit">USDT</span>
      <p>시드 대비 수익률</p><strong class="rate">${ff(rate)}%</strong>`;
    grid.appendChild(card);
  });

  const tp15=targetPrice(1.5),exitFee15=qty*tp15*fee,totalFee15=entryFee+exitFee15,net15=riskAmount*1.5;
  text("defaultTp",f(tp15,0));
  $("sum1").innerHTML=`<li>현재 시드: ${ff(seed,2)} USDT</li><li>포지션: ${short?"숏":"롱"}</li><li>진입수량: ${ff(qty,4)}</li><li>진입가: ${f(entry,0)} USDT</li><li>손절가: ${f(stop,0)} USDT</li>`;
  $("sum2").innerHTML=`<li>손실률: ${f(riskPct,2)}%</li><li>지정가 수수료: ${f(feePct,4)}%</li><li>허용 총손실: ${ff(riskAmount)} USDT</li><li>필요 증거금: ${ff(margin)} USDT</li><li>1:1.5 익절가: ${f(tp15,0)} USDT</li><li>1:1.5 순수익: ${ff(net15)} USDT</li>`;
}
calc();
