function picker(el,labels,init,fn){
 el.innerHTML=labels.map(t=>'<button>'+t+'</button>').join('');
 const activate=i=>{Array.from(el.children).forEach((b,j)=>b.setAttribute('aria-pressed',j===i));fn(i)};
 Array.from(el.children).forEach((b,i)=>b.onclick=()=>activate(i));activate(init)
}
function compare(a,b,names,scale,precision,unit=''){
 return '<div class="reading">'+[a,b].map((x,i)=>'<div class="bar"><span>'+names[i]+'</span><i style="width:'+x/scale*100+'%"></i><b>'+x.toFixed(precision)+unit+'</b></div>').join('')+'</div>'
}
$('#adoption').innerHTML=compare(.067394,.057584,['一律采纳','先审查再采纳'],.075,6);
picker($('#budgets'),['最多 1 次','最多 2 次','最多 3 次'],2,i=>{
 $('#loss').innerHTML='<b>平均任务损失 ↓</b>'+compare([.064576,.061124,.058810][i],[.063977,.060431,.057584][i],['监督策略','PPO 策略'],.071,6)+'<b>平均获取成本 ↓</b>'+compare([.012064,.024094,.036247][i],[.033877,.067507,.101332][i],['监督策略','PPO 策略'],.11,6);
});

function revealDestination() {
  const target = document.getElementById(location.hash.slice(1));
  if (target && target.matches("details")) {
    target.open = true;
    requestAnimationFrame(() => target.scrollIntoView({block:"start"}));
  }
}
for (const row of $$("details")) {
  row.addEventListener("toggle", () => {
    if (!row.open) return;
    for (const other of $$("details[open]")) if (other !== row) other.open=false;
    const rect=row.getBoundingClientRect();
    if (rect.top < 64 || rect.bottom > innerHeight-10) {
      row.scrollIntoView({block:"start",behavior:motion()?"smooth":"auto"});
    }
  });
}
addEventListener("hashchange",revealDestination);
revealDestination();
