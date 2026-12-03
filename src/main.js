import { createPreview } from "./preview.js";
import { connectNodes, parseGraph, serializeGraph } from "./graph.js";

const $ = (selector) => document.querySelector(selector);
const graphViewport = $("#graph-viewport");
const world = $("#graph-world");
const nodesHost = $("#nodes");
const wires = $("#wires");
const inspector = $("#inspector-content");
const previewHost = $("#preview");
const preview = createPreview(previewHost);
$(".preview-loading")?.remove();

let zoom = 1;
let selectedId = "color-1";
let armedSocket = null;
let nextId = 3;
let painterly = { facet: 0.72, bands: 4, variation: 0.055, seed: 7 };
let connections = [{ from: "color-1", to: "output-1" }];
let nodes = [
  { id:"color-1", type:"color", title:"Base Color", x:110, y:155, color:"#82bd72" },
  { id:"output-1", type:"output", title:"Material Output", x:490, y:155 }
];

function nodeMarkup(node) {
  if (node.type === "color") return `
    <div class="node-head"><strong>🎨 ${node.title}</strong><span class="node-kind">INPUT</span></div>
    <div class="node-body">
      <div class="socket-row"><span>Color</span><span class="socket output" data-node="${node.id}" data-socket="color" data-direction="output" title="Color output"></span></div>
      <div class="node-control"><span>Base color</span><input aria-label="Base color" type="color" value="${node.color}" data-edit="color"></div>
    </div>`;
  return `
    <div class="node-head"><strong>✨ ${node.title}</strong><span class="node-kind">OUTPUT</span></div>
    <div class="node-body"><div class="socket-row"><span class="socket input" data-node="${node.id}" data-socket="surface" data-direction="input" title="Surface input"></span><span>Surface</span></div><p style="font-size:9px;color:#9ba6b8;margin:8px 0 0">The finished material goes here.</p></div>`;
}

function render() {
  nodesHost.innerHTML = nodes.map(n => `<article class="node ${selectedId===n.id?"selected":""}" data-id="${n.id}" style="left:${n.x}px;top:${n.y}px">${nodeMarkup(n)}</article>`).join("");
  world.style.transform = `scale(${zoom})`;
  drawWires();
  renderInspector();
  nodesHost.querySelectorAll(".node").forEach(el => {
    el.addEventListener("pointerdown", e => {
      if (e.target.closest(".socket") || e.target.matches("input")) return;
      if (!e.target.closest(".node-head")) { selectedId = el.dataset.id; render(); return; }
      selectedId = el.dataset.id;
      const node = nodes.find(n=>n.id===selectedId);
      const startX=e.clientX, startY=e.clientY, originX=node.x, originY=node.y;
      el.setPointerCapture(e.pointerId);
      const move = ev => { node.x=originX+(ev.clientX-startX)/zoom; node.y=originY+(ev.clientY-startY)/zoom; el.style.left=node.x+"px";el.style.top=node.y+"px";drawWires(); };
      const up = () => { el.removeEventListener("pointermove",move);el.removeEventListener("pointerup",up);renderInspector(); };
      el.addEventListener("pointermove",move);el.addEventListener("pointerup",up);
    });
    el.addEventListener("click", e => { if(!e.target.closest(".socket")){selectedId=el.dataset.id;renderInspector();nodesHost.querySelectorAll(".node").forEach(n=>n.classList.toggle("selected",n.dataset.id===selectedId));} });
    el.querySelectorAll("[data-edit]").forEach(input=>input.addEventListener("input",()=>{const n=nodes.find(x=>x.id===el.dataset.id);n[input.dataset.edit]=input.value;applyMaterial();renderInspector();}));
  });
  nodesHost.querySelectorAll(".socket").forEach(socket=>socket.addEventListener("click",()=>connectSocket(socket)));
}

function socketPoint(nodeId, direction) {
  const node = nodes.find(n=>n.id===nodeId);
  return {x:node.x+(direction==="output"?218:0),y:node.y+74};
}
function drawWires() {
  wires.innerHTML = connections.map(c=>{
    const a=socketPoint(c.from,"output"),b=socketPoint(c.to,"input"),dx=Math.max(55,Math.abs(b.x-a.x)*.45);
    return `<path d="M ${a.x} ${a.y} C ${a.x+dx} ${a.y}, ${b.x-dx} ${b.y}, ${b.x} ${b.y}" fill="none" stroke="#9bd8bd" stroke-width="3" stroke-linecap="round"/>`;
  }).join("");
}
function connectSocket(socket) {
  const info={node:socket.dataset.node,direction:socket.dataset.direction};
  if(!armedSocket){if(info.direction!=="output")return;armedSocket=info;socket.classList.add("armed");return;}
  if(info.direction==="input" && info.node!==armedSocket.node){const result=connectNodes(nodes,connections,{...armedSocket,socket:"color"},{...info,socket:"surface"});if(result.ok)connections=result.connections;else console.info("BRUSHIT:",result.reason);}
  armedSocket=null;render();applyMaterial();
}
function applyMaterial() {
  const colorNode=nodes.find(n=>n.type==="color");
  if(colorNode)preview.setColor(colorNode.color);
  preview.setPainterly(painterly);
}
function renderInspector() {
  const n=nodes.find(x=>x.id===selectedId);
  if(!n){inspector.innerHTML='<p class="empty-state">Select a node to tweak its settings.</p>';return;}
  if(n.type==="color") {
    inspector.innerHTML=`
      <label>Base color<input type="color" value="${n.color}" id="inspect-color"></label>
      <div class="inspector-subhead">PAINTERLY FINISH</div>
      <label>Polygon shading <output id="facet-value">${Math.round(painterly.facet*100)}%</output><input id="facet-control" type="range" min="0" max="1" step="0.01" value="${painterly.facet}"></label>
      <label>Lighting bands <output id="bands-value">${painterly.bands}</output><input id="bands-control" type="range" min="2" max="8" step="1" value="${painterly.bands}"></label>
      <label>Color variation <output id="variation-value">${Math.round(painterly.variation*1000)/10}%</output><input id="variation-control" type="range" min="0" max="0.16" step="0.005" value="${painterly.variation}"></label>
      <label>Variation seed<input id="seed-control" type="number" min="0" max="9999" step="1" value="${painterly.seed}"></label>
      <p class="empty-state">The face shading and color flecks are anchored to object space, so they stay put while you orbit.</p>`;
  } else inspector.innerHTML='<p class="empty-state">The output node collects the finished surface shader.</p>';
  $("#inspect-color")?.addEventListener("input",e=>{n.color=e.target.value;const inline=nodesHost.querySelector('[data-id="'+n.id+'"] [data-edit="color"]');if(inline)inline.value=n.color;applyMaterial();});
  const bindRange=(id,key,valueId,format)=>$("#"+id)?.addEventListener("input",e=>{painterly[key]=Number(e.target.value);const out=$("#"+valueId);if(out)out.textContent=format(painterly[key]);applyMaterial();});
  bindRange("facet-control","facet","facet-value",v=>Math.round(v*100)+"%");
  bindRange("bands-control","bands","bands-value",v=>String(v));
  bindRange("variation-control","variation","variation-value",v=>Math.round(v*1000)/10+"%");
  $("#seed-control")?.addEventListener("input",e=>{painterly.seed=Math.max(0,Math.min(9999,Number(e.target.value)||0));applyMaterial();});
}
function addNode(type) {
  const id=(type==="color"?"color-":"output-")+nextId++;
  nodes.push(type==="color"?{id,type,title:"Base Color",x:180+nodes.length*24,y:260+nodes.length*22,color:"#82bd72"}:{id,type,title:"Material Output",x:500,y:280});
  selectedId=id;$("#node-menu").hidden=true;render();
}
$("#add-node").addEventListener("click",()=>{$("#node-menu").hidden=!$("#node-menu").hidden;});
$("#node-menu").innerHTML='<button data-type="color">🎨 Base Color</button><button data-type="output">✨ Material Output</button>';
$("#node-menu").addEventListener("click",e=>{const type=e.target.closest("[data-type]")?.dataset.type;if(type)addNode(type);});
$("#zoom-in").addEventListener("click",()=>{zoom=Math.min(1.6,zoom+.1);render();});
$("#zoom-out").addEventListener("click",()=>{zoom=Math.max(.55,zoom-.1);render();});
$("#zoom-reset").addEventListener("click",()=>{zoom=1;render();});
$("#reset-camera").addEventListener("click",()=>preview.reset());
$("#save-graph").addEventListener("click",()=>{
  const blob=new Blob([serializeGraph(nodes,connections,painterly)],{type:"application/json"});
  const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="my-brushit-graph.json";a.click();URL.revokeObjectURL(url);
});
$("#load-graph").addEventListener("click",()=>$("#load-file").click());
$("#load-file").addEventListener("change",async e=>{
  const file=e.target.files[0];if(!file)return;
  try{const data=parseGraph(await file.text());if(data.format!=="brushit-graph"||!Array.isArray(data.nodes)||!Array.isArray(data.connections))throw new Error("That doesn't look like a BRUSHIT graph.");nodes=data.nodes;connections=data.connections;painterly=data.painterly;selectedId=nodes[0]?.id;nextId=nodes.length+2;render();applyMaterial();}
  catch(error){alert(error.message);}e.target.value="";
});

// Pan the canvas with a two-finger gesture or a space-free drag on the empty background.
let pan=null;
graphViewport.addEventListener("pointerdown",e=>{
  if(e.target.closest(".node"))return;
  pan={x:e.clientX,y:e.clientY,left:parseFloat(world.dataset.x||"0"),top:parseFloat(world.dataset.y||"0")};
  graphViewport.setPointerCapture(e.pointerId);
});
graphViewport.addEventListener("pointermove",e=>{if(!pan)return;world.dataset.x=pan.left+e.clientX-pan.x;world.dataset.y=pan.top+e.clientY-pan.y;world.style.left=world.dataset.x+"px";world.style.top=world.dataset.y+"px";});
graphViewport.addEventListener("pointerup",()=>pan=null);
graphViewport.addEventListener("pointercancel",()=>pan=null);

render();applyMaterial();
