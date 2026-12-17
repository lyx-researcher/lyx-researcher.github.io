"use strict";
// Each box is normalized to the source diagram. Keep proportions identical at all sizes.
const steps = $$(".scenes article"), rail = $$(".rail button");
const stage = $(".stage"), diagram = $(".stage img");
const boxes = steps.map(s => s.dataset.box.split(",").map(Number));
let current = -1, planned = -1, idleTimer;
const pct = n => n * 100 + "%";

function positionDiagram() {
  if (current < 0 || !diagram.naturalWidth) return;
  const [left,top,right,bottom] = boxes[current];
  const w=stage.clientWidth, h=stage.clientHeight;
  const aspect=diagram.naturalWidth/diagram.naturalHeight;
  const width=.94*Math.min(w/(right-left), h*aspect/(bottom-top));
  const height=width/aspect;
  const x=w/2 - (left+right)*width/2, y=h/2 - (top+bottom)*height/2;
  diagram.style.transform = `translate(${x}px,${y}px) scale(${width/w})`;
  Object.assign($(".shade").style, {
    width:(right-left)*width+"px",height:(bottom-top)*height+"px"
  });
  Object.assign($(".locator i").style,{
    left:pct(left), top:pct(top),width:pct(right-left),height:pct(bottom-top)
  });
}
function activate(i) {
  if (current===i) return;
  current=i;
  steps.forEach((node,j) => {
    node.classList.toggle("active",j===i);
    rail[j].setAttribute("aria-pressed", j===i);
  });
  $("#part").textContent=steps[i].querySelector(".kicker span").textContent;
  $("#prev").disabled=i===0;
  $("#next").disabled=i===steps.length-1;
  positionDiagram();
}
function focusLine() {
  if (matchMedia("(max-width: 800px)").matches) {
    const panelBottom = 64+$(".frame").offsetHeight;
    return panelBottom + Math.max(55, (innerHeight-panelBottom)*.43);
  }
  return innerHeight*.52+25;
}
function followScroll() {
  if (planned >= 0) return;
  const focus=focusLine();
  let closest=Infinity, at=0;
  steps.forEach((s,i)=>{
    const box=s.getBoundingClientRect();
    const distance=Math.abs((box.top+box.bottom)/2-focus);
    if (distance<closest) {closest=distance;at=i}
  });
  activate(at);
}
function jumpTo(i) {
  if (i<0 || i>=steps.length) return;
  planned=i;
  activate(i);
  const box=steps[i].getBoundingClientRect();
  window.scrollBy({top:(box.top+box.bottom)/2-focusLine(),behavior:motion()?"smooth":"auto"});
  clearTimeout(idleTimer);
  idleTimer=setTimeout(()=>{planned=-1; followScroll()},motion()?850:70);
}
rail.forEach((button,i) => button.onclick=()=>jumpTo(i));
steps.forEach((s,i) => s.onclick=()=>{if (!getSelection().toString()) jumpTo(i)});
$("#prev").onclick=()=>jumpTo(current-1);
$("#next").onclick=()=>jumpTo(current+1);
document.addEventListener("keydown", e=>{
  if (e.altKey || e.shiftKey || e.ctrlKey || e.metaKey || $("dialog[open]") || e.target.closest("input,select,textarea")) return;
  const {top,bottom}=$("#method").getBoundingClientRect();
  if (top>innerHeight*.44 || bottom<innerHeight*.45) return;
  if (["ArrowLeft","ArrowRight"].includes(e.key)) {
    e.preventDefault();
    jumpTo(current+(e.key==="ArrowRight"?1:-1));
  }
});
for (const event of ["wheel","touchstart"]) addEventListener(event,()=>{planned=-1},{passive:true});
let scheduled=false;
addEventListener("scroll",()=>{
  if (!scheduled) {
    scheduled=true;
    requestAnimationFrame(()=>{scheduled=false; followScroll()});
  }
},{passive:true});
diagram.addEventListener("load",positionDiagram);
addEventListener("resize",()=>{positionDiagram();followScroll()});
new ResizeObserver(positionDiagram).observe(stage);
followScroll();

// Experiments are embedded for offline use. Chart, table and CSV use the same numeric rows.
const experiments=JSON.parse($("#dataset").textContent);
const problems=$$("#experiment button");
const arrow={down:" ↓",up:" ↑",neutral:""};
let group=0, view=0, showTable=false, csvUrl;
const safe = value => {
  const span=document.createElement("span");
  span.textContent=value;
  return span.innerHTML;
};
function selectButtons(buttons,index,choose) {
  const set = i => {
    buttons.forEach((b,j)=>b.setAttribute("aria-pressed", j===i));
    choose(i);
  };
  buttons.forEach((b,j)=>b.onclick=()=>set(j));
  set(index);
}
function exportData(exp,v) {
  const rows=[[ "研究问题","条件","指标","系列","数值","单位","来源" ],
    ...v.rows.map(([name,y])=>[exp.heading,v.name,v.metric,name,y.toFixed(v.decimals),v.unit.trim(),exp.source])];
  const csv=rows.map(r=>r.map(x=>'"'+x.replaceAll('"','""')+'"').join(",")).join("\r\n");
  if (csvUrl) URL.revokeObjectURL(csvUrl);
  csvUrl=URL.createObjectURL(new Blob(["\uFEFF",csv],{type:"text/csv;charset=utf-8"}));
  $("#download").href=csvUrl;
  $("#download").download=`${location.pathname.split("/").pop().split(".")[0]}-${group+1}-${view+1}.csv`;
}
function draw() {
  const exp=experiments[group], v=exp.views[view];
  const numbers=v.rows.map(r=>r[1]);
  const max=Math.max(...numbers);
  const best=v.direction==="neutral" ? null : v.direction==="down" ? Math.min(...numbers) : max;
  const format=y=>y.toFixed(v.decimals)+v.unit;
  $("#metric").textContent=v.metric+arrow[v.direction];
  $("#read").textContent=v.read;
  $("#how").textContent=({up:"数值越高越好",down:"数值越低越好",neutral:"按原文口径统计"})[v.direction];
  $("#bars").setAttribute("aria-pressed",!showTable);
  $("#table").setAttribute("aria-pressed",showTable);
  const chart=$("#chart");
  if (showTable) {
    chart.innerHTML=`<table><thead><tr><th scope="col">${safe(v.name)}</th><th scope="col">${safe(v.metric)}</th></tr></thead>
      <tbody>${v.rows.map(([label,value])=>`<tr class="${value===best?"best":""}"><th scope="row">${safe(label)}</th><td>${safe(format(value))}</td></tr>`).join("")}</tbody></table>`;
  } else {
    chart.innerHTML=v.rows.map(([name,n])=>`<div class="data-row ${n===best?"best":""}">
      <span>${safe(name)}</span><div class="meter"><i style="width:${pct(n/(max||1))}"></i></div><b>${safe(format(n))}</b></div>`).join("");
  }
  exportData(exp,v);
}
function switchGroup(i) {
  group=i;
  const exp=experiments[i];
  problems.forEach((button,j)=>button.setAttribute("aria-pressed",j===i));
  $("#back").disabled=i===0;$("#forward").disabled=i===experiments.length-1;
  $("#count").textContent=`${i+1} / ${experiments.length}`;
  $("#number").textContent=`0${i+1}`;
  $("#source").textContent=exp.source;
  $("#finding").textContent=exp.heading;
  $("#condition").textContent=exp.intro;
  $("#views").innerHTML=exp.views.map(v=>`<button>${safe(v.name)}</button>`).join("");
  selectButtons($$("#views button"),exp.initial || 0,j=>{view=j; draw()});
}
problems.forEach((b,i)=>b.onclick=()=>switchGroup(i));
$("#bars").onclick=()=>{showTable=false;draw()};
$("#table").onclick=()=>{showTable=true;draw()};
$("#back").onclick=()=>switchGroup(group-1);
$("#forward").onclick=()=>switchGroup(group+1);
switchGroup(0);

// Individual case studies reuse cropped panels from the corresponding paper.
const images=$("[data-images]");
if (images) {
  const sources=images.dataset.images.split(",");
  const buttons=$$("[data-images] button");
  const img=$("#mapimage")||$(".wipe img:nth-child(2)");
  selectButtons(buttons,Math.max(0,buttons.findIndex(b=>b.getAttribute("aria-pressed")==="true")),i=>{
    img.src=`../assets/images/${sources[i]}.png`;
    img.alt=buttons[i].textContent;
    if ($(".comparison")) $(".comparison b").textContent=img.alt;
  });
}
if ($(".wipe")) {
  const slider=$(".wipe input");
  slider.oninput=()=>$(".wipe").style.setProperty("--cut",slider.value+"%");
}
if ($("#events")) {
  const trace=[
    ["周五晚 · 两轮","写入雅思练习的时间和轮数。"],
    ["周四早 · 四轮","两项信息都被修订，旧安排不再有效。"],
    ["周四早 · 四轮","四次对旁人说话都不改变练习安排。"],
    ["摘要覆盖 5 / 8 项事实","ACT-Mem 保留了更正信息，但仍有事实遗漏。这是一次会话的结果。"]
  ];
  selectButtons($$("#events button"),0,i=>{
    $(".memory b").textContent=trace[i][0];
    $(".memory p").textContent=trace[i][1];
  });
}
