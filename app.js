const farms = [
  ["PEDRO DELLA FLORA GR 02 PE", -26.683390, -53.590500],
  ["PEDRO DELLA FLORA GR 03 PS", -26.688090, -53.589750],
  ["PEDRO DELLA FLORA GR 01 PD", -26.686500, -53.591940],
  ["VANDERLEI LUIS ODY GR 01 VO", -26.684020, -53.583800],
  ["VANDERLEI LUIS ODY GR 02 VV", -26.680060, -53.582920],
  ["VANDERLEI LUIS ODY GR 03 VL", -26.679310, -53.584210],
  ["GABRIELA BOACALON SIMON (GS)", -26.718920, -53.434856],
  ["TISANIA CASAGRANDA BERNARDI", -26.659970, -53.529050],
  ["LAUREDIR LUIZ BRUSTOLIN - LL", -26.532760, -53.572410],
  ["LAUREDIR LUIZ BRUSTOLIN - LB", -26.648950, -53.587660],
  ["NEOCIR KLEIN", -26.612564, -53.537758],
  ["VIVIANE THAIS VACCARI B SIMON", -26.747120, -53.459310],
  ["MARCOS LUIS ODY", -26.586740, -53.583970],
].map(([name, lat, lng], id) => ({ id, name, lat, lng }));

const $ = (s) => document.querySelector(s);
const FIXED_BASE = {
  name: "Base Itapiranga",
  address: "ITG-070, km 2,5, Itapiranga - SC, 89896-000",
  lat: -27.1613861053172,
  lng: -53.71986940333343,
};
const state = { base: FIXED_BASE, route: [], markers: [], line: null, savedRoutes: [] };
let map;

function initMap() {
  if (!window.L) { $("#map").innerHTML = '<div style="padding:40px">Mapa indisponível sem conexão.</div>'; return; }
  map = L.map("map", { zoomControl: false }).setView([-26.65, -53.54], 11);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "© OpenStreetMap contributors",
  }).addTo(map);
  L.control.zoom({ position: "topright" }).addTo(map);
  farms.forEach(farm => {
    const marker = L.marker([farm.lat, farm.lng], { icon: markerIcon("", false), opacity: .62 }).addTo(map);
    marker.bindTooltip(farm.name, { direction: "top" });
    marker.on("click", () => addFarm(farm.id));
    state.markers.push(marker);
  });
}

function markerIcon(label, base) {
  return L.divIcon({ className: base ? "base-marker" : "farm-marker", html: `<div class="marker-pin"><span>${label || "•"}</span></div>`, iconSize: [34, 34], iconAnchor: [16, 30] });
}

function parseCoord(value) { return Number(String(value).trim().replace(",", ".")); }
function coordsText(item) { return `${item.lat.toFixed(6).replace(".", ",")} · ${item.lng.toFixed(6).replace(".", ",")}`; }
function toast(message) { const el=$("#toast"); el.textContent=message; el.classList.add("show"); clearTimeout(toast.timer); toast.timer=setTimeout(()=>el.classList.remove("show"),2600); }

function renderSearch(query="") {
  const normalized=query.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  const available=farms.filter(f=>!state.route.some(r=>r.id===f.id) && f.name.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().includes(normalized));
  $("#farmCount").textContent=available.length;
  $("#searchResults").innerHTML=available.length ? available.map(f=>`<button class="result" data-id="${f.id}"><div><strong>${f.name}</strong><small>${coordsText(f)}</small></div><b>＋</b></button>`).join("") : '<div style="padding:14px;font-size:11px;color:#738078">Nenhuma granja encontrada.</div>';
  $("#searchResults").classList.toggle("open", document.activeElement === $("#farmSearch"));
}

function addFarm(id) { const farm=farms.find(f=>f.id===Number(id)); if (!farm || state.route.some(f=>f.id===farm.id)) return; state.route.push(farm); resetSummary(); renderRoute(); updateMap(); $("#farmSearch").value=""; $("#farmSearch").blur(); renderSearch(); $("#searchResults").classList.remove("open"); }
function moveFarm(index, delta) { const target=index+delta; if(target<0||target>=state.route.length)return; [state.route[index],state.route[target]]=[state.route[target],state.route[index]];resetSummary();renderRoute();updateMap(); }
function removeFarm(index) { state.route.splice(index,1);resetSummary();renderRoute();updateMap();renderSearch(); }

function resetSummary() {
  $("#totalKm").innerHTML="— <small>km</small>";
  $("#totalTime").textContent="—";
  $("#summaryCard").classList.remove("is-calculated");
  $("#summaryCard").classList.toggle("is-empty",!state.route.length);
  $("#summaryCard").classList.toggle("is-pending",!!state.route.length);
  $("#summaryTitle").textContent=state.route.length?"Pronto para calcular":"Aguardando roteiro";
  $("#summaryStatusIcon").textContent=state.route.length?"↻":"i";
  $("#summaryNote").textContent=state.route.length
    ? "Roteiro alterado. Calcule novamente para atualizar o resumo."
    : "Adicione as granjas e calcule sua rota.";
  $("#legsList").innerHTML="";
}

function renderRoute() {
  const list=$("#routeList");
  list.innerHTML=state.route.length ? state.route.map((f,i)=>`<div class="route-item"><span class="route-num">${i+1}</span><div class="route-name"><strong>${f.name}</strong><span>${coordsText(f)}</span></div><div class="route-controls"><button data-action="up" data-index="${i}" title="Subir">↑</button><button data-action="down" data-index="${i}" title="Descer">↓</button><button class="remove" data-action="remove" data-index="${i}" title="Remover">×</button></div></div>`).join("") : `<div class="empty-route"><div class="empty-route-icon"><svg viewBox="0 0 24 24"><path d="M6 19c-2 0-3-1.3-3-3s1-3 3-3h12c2 0 3-1.3 3-3s-1-3-3-3H8"/><circle cx="6" cy="19" r="2"/><circle cx="8" cy="7" r="2"/></svg></div><strong>Nenhuma parada adicionada</strong><span>Busque uma granja acima para começar.</span></div>`;
  $("#totalStops").textContent=state.route.length; updateButton();
}

function updateButton() { const disabled=!(state.base && state.route.length); $("#calculateButton").disabled=disabled; $("#openSaveRoute").disabled=disabled; }
function updateMap(routeCoords=null) {
  if(!map)return;
  if(state.base){ if(state.baseMarker)state.baseMarker.remove(); state.baseMarker=L.marker([state.base.lat,state.base.lng],{icon:markerIcon("⌂",true)}).addTo(map).bindTooltip(state.base.name); }
  state.markers.forEach((m,i)=>{const pos=state.route.findIndex(r=>r.id===i);m.setIcon(markerIcon(pos>=0?pos+1:"",false));m.setOpacity(pos>=0?1:.55)});
  if(state.line)state.line.remove();
  const coords=routeCoords || (state.base ? [[state.base.lat,state.base.lng],...state.route.map(f=>[f.lat,f.lng]),...(state.route.length?[[state.base.lat,state.base.lng]]:[])] : state.route.map(f=>[f.lat,f.lng]));
  if(coords.length>1) state.line=L.polyline(coords,{color:"#d92d2f",weight:4,opacity:.85,dashArray:routeCoords?null:"8 7"}).addTo(map);
  fitMap();
}
function fitMap(){if(!map)return;const pts=[...farms.map(f=>[f.lat,f.lng]),...(state.base?[[state.base.lat,state.base.lng]]:[])];if(pts.length)map.fitBounds(pts,{padding:[45,45]});}

async function calculateRoute(){
  const button=$("#calculateButton"), points=[state.base,...state.route,state.base]; button.disabled=true;button.querySelector("span").textContent="CALCULANDO...";$("#mapTruck").classList.add("active");
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),20000);
  try{
    const res=await fetch("/api/route",{
      method:"POST",
      headers:{"Content-Type":"application/json","Accept":"application/json"},
      body:JSON.stringify({points:points.map(({lat,lng})=>({lat,lng}))}),
      signal:controller.signal,
    });
    if(!res.ok){
      let detail="";
      try{detail=(await res.json()).error||""}catch{}
      if(res.status===404)throw new Error("A função de cálculo não foi publicada no servidor.");
      throw new Error(detail||`Serviço de rotas indisponível (${res.status}).`);
    }
    const contentType=res.headers.get("content-type")||"";
    if(!contentType.toLowerCase().includes("application/json"))throw new Error("A rede bloqueou ou redirecionou o serviço de rotas. Tente outra conexão.");
    let data;
    try{data=await res.json()}catch{throw new Error("O serviço de rotas retornou uma resposta inválida. Tente novamente.")}
    if(data.code!=="Ok"||!Array.isArray(data.routes)||!data.routes.length)throw new Error("Não foi encontrada uma rota rodoviária válida.");
    const route=data.routes[0];
    if(!Array.isArray(route.legs)||route.legs.length!==points.length-1)throw new Error("O serviço não confirmou todos os trechos do roteiro.");
    if(!Array.isArray(data.waypoints)||data.waypoints.length!==points.length)throw new Error("O serviço não confirmou todos os pontos do roteiro.");
    const invalidWaypoint=data.waypoints.findIndex(w=>!Number.isFinite(w.distance)||w.distance>1000);
    if(invalidWaypoint>=0){
      const offset=data.waypoints[invalidWaypoint].distance;
      throw new Error(`${points[invalidWaypoint].name}: coordenada a ${Number.isFinite(offset)?Math.round(offset)+" m":"distância desconhecida"} da via. Informe o acesso correto.`);
    }
    const distance=route.legs.reduce((sum,leg)=>{
      if(!Number.isFinite(leg.distance)||!Number.isFinite(leg.duration)||leg.distance<0||leg.duration<0)throw new Error("Um trecho retornou dados inválidos.");
      return sum+leg.distance;
    },0);
    const duration=route.legs.reduce((sum,leg)=>sum+leg.duration,0);
    if(!Number.isFinite(route.distance)||Math.abs(distance-route.distance)>Math.max(10,route.distance*.001))throw new Error("A conferência do total da rota não fechou.");
    if(!route.geometry||!Array.isArray(route.geometry.coordinates)||route.geometry.coordinates.length<2)throw new Error("O desenho da rota não foi confirmado.");
    const line=route.geometry.coordinates.map(([lng,lat])=>[lat,lng]);
    const maxAccessOffset=Math.max(...data.waypoints.map(w=>w.distance));
    showResult(distance/1000,duration,maxAccessOffset,route.legs,points);updateMap(line);
  }catch(e){
    resetSummary();
    $("#summaryNote").textContent="Não foi possível confirmar a quilometragem. Tente novamente.";
    toast(e.name==="AbortError"?"O cálculo demorou demais. Nenhum KM foi exibido.":e.message);
    updateMap();
  }
  finally{clearTimeout(timeout);button.disabled=false;button.querySelector("span").textContent="RECALCULAR ROTA";$("#mapTruck").classList.remove("active");}
}
function showResult(km,seconds,maxAccessOffset,legs,points){const mins=Math.round(seconds/60),time=mins>=60?`${Math.floor(mins/60)}h ${mins%60}min`:`${mins} min`;$("#totalKm").innerHTML=`${km.toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1})} <small>km</small>`;$("#totalTime").textContent=time;$("#summaryCard").classList.remove("is-empty","is-pending");$("#summaryCard").classList.add("is-calculated");$("#summaryTitle").textContent="Rota calculada";$("#summaryStatusIcon").textContent="✓";$("#summaryNote").textContent=maxAccessOffset>300?`Trajeto confirmado. Um dos acessos internos possui aproximadamente ${Math.round(maxAccessOffset)} m fora da via mapeada.`:"Trajeto rodoviário confirmado, incluindo a saída e o retorno à Base Itapiranga.";renderLegs(legs,points);$("#summaryCard").scrollIntoView({behavior:"smooth",block:"nearest"});}

function googleMapsUrl(origin,destination){const params=new URLSearchParams({api:"1",origin:`${origin.lat},${origin.lng}`,destination:`${destination.lat},${destination.lng}`,travelmode:"driving"});return `https://www.google.com/maps/dir/?${params}`;}
function renderLegs(legs,points){
  $("#legsList").innerHTML=`<details><summary><span>Ver quilometragem por trecho</span><b>${legs.length} trechos</b></summary><div class="legs-content">`+legs.map((leg,index)=>`<div class="leg-row"><span class="leg-index">${index+1}</span><div><strong>${points[index].name} <i>→</i> ${points[index+1].name}</strong><small>${(leg.distance/1000).toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1})} km</small></div><a href="${googleMapsUrl(points[index],points[index+1])}" target="_blank" rel="noopener" title="Abrir trecho no Google Maps" aria-label="Abrir ${points[index].name} até ${points[index+1].name} no Google Maps"><svg viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-9 9"/><path d="M18 13v6H5V6h6"/></svg><span>Maps</span></a></div>`).join("")+`</div></details>`;
}

function loadSavedRoutes(){try{state.savedRoutes=JSON.parse(localStorage.getItem("rotaGranjaSaved")||"[]")}catch{state.savedRoutes=[]}renderSavedRoutes();}
function renderSavedRoutes(){
  const el=$("#savedRoutes");
  if(!state.savedRoutes.length){el.innerHTML="";return;}
  el.innerHTML=`<div class="saved-title">ROTEIROS SALVOS</div>`+state.savedRoutes.map(item=>`<div class="saved-item"><button class="saved-load" data-load="${item.id}"><strong>${item.title}</strong><span>${new Date(item.date+"T12:00:00").toLocaleDateString("pt-BR")} · ${item.driver} · ${item.vehicle}</span><small>${item.farmIds.length} paradas</small></button><button class="saved-delete" data-delete="${item.id}" title="Excluir roteiro">×</button></div>`).join("");
}
function openSaveDialog(){const dialog=$("#saveDialog");$("#routeDate").value=new Date().toISOString().slice(0,10);dialog.showModal();setTimeout(()=>$("#routeTitle").focus(),50);}
function saveFrequentRoute(event){event.preventDefault();const item={id:Date.now(),title:$("#routeTitle").value.trim(),date:$("#routeDate").value,driver:$("#routeDriver").value.trim(),vehicle:$("#routeVehicle").value.trim(),farmIds:state.route.map(f=>f.id)};state.savedRoutes.unshift(item);localStorage.setItem("rotaGranjaSaved",JSON.stringify(state.savedRoutes));renderSavedRoutes();$("#saveDialog").close();event.target.reset();toast("Roteiro frequente salvo neste dispositivo.");}
function loadFrequentRoute(id){const item=state.savedRoutes.find(r=>r.id===Number(id));if(!item)return;state.route=item.farmIds.map(id=>farms.find(f=>f.id===id)).filter(Boolean);resetSummary();renderRoute();renderSearch();updateMap();toast(`Roteiro “${item.title}” carregado.`);}
function deleteFrequentRoute(id){state.savedRoutes=state.savedRoutes.filter(r=>r.id!==Number(id));localStorage.setItem("rotaGranjaSaved",JSON.stringify(state.savedRoutes));renderSavedRoutes();toast("Roteiro salvo excluído.");}

$("#farmSearch").addEventListener("input",e=>renderSearch(e.target.value)); $("#farmSearch").addEventListener("focus",e=>renderSearch(e.target.value)); document.addEventListener("click",e=>{if(!e.target.closest(".search-wrap"))$("#searchResults").classList.remove("open")});
$("#searchResults").addEventListener("click",e=>{const b=e.target.closest("[data-id]");if(b)addFarm(b.dataset.id)}); $("#routeList").addEventListener("click",e=>{const b=e.target.closest("[data-action]");if(!b)return;const i=Number(b.dataset.index);if(b.dataset.action==="remove")removeFarm(i);else moveFarm(i,b.dataset.action==="up"?-1:1)});
$("#calculateButton").addEventListener("click",calculateRoute); $("#fitButton").addEventListener("click",fitMap); $("#resetButton").addEventListener("click",()=>{state.route=[];resetSummary();renderRoute();updateMap();renderSearch();toast("Roteiro limpo.")});
$("#openSaveRoute").addEventListener("click",openSaveDialog);$("#closeSaveDialog").addEventListener("click",()=>$("#saveDialog").close());$("#cancelSaveRoute").addEventListener("click",()=>$("#saveDialog").close());$("#saveRouteForm").addEventListener("submit",saveFrequentRoute);
$("#savedRoutes").addEventListener("click",event=>{const load=event.target.closest("[data-load]"),del=event.target.closest("[data-delete]");if(load)loadFrequentRoute(load.dataset.load);if(del)deleteFrequentRoute(del.dataset.delete)});
$("#saveDialog").addEventListener("click",event=>{if(event.target===$("#saveDialog"))$("#saveDialog").close()});

let installPrompt=null;
window.addEventListener("beforeinstallprompt",event=>{event.preventDefault();installPrompt=event;$("#installButton").hidden=false});
$("#installButton").addEventListener("click",async()=>{if(!installPrompt)return;installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;$("#installButton").hidden=true});
window.addEventListener("appinstalled",()=>toast("Rota Granja instalado com sucesso."));
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));

initMap();renderRoute();renderSearch();updateMap();loadSavedRoutes();
