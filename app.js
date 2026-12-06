const money=n=>Number(n||0).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
const root=document.querySelector("#lots");
const empty=document.querySelector("#empty");
let lots=[];
let selected=null;
let supabaseClient=null;
let connected=false;

function showMessage(message){alert(message)}
function updateCountdowns(){
 const now=Date.now();
 document.querySelectorAll(".lot-deadline[data-close-at]").forEach(el=>{
  const closeAt=el.dataset.closeAt;const end=new Date(closeAt).getTime();
  if(!Number.isFinite(end)){el.textContent="Horário de encerramento inválido";return}
  if(el.dataset.announcedEnd!==closeAt){el.dataset.announcedEnd=closeAt;el.dataset.announcedStage="";el.dataset.closeRequested=""}
  const remaining=end-now;const card=el.closest(".lot");
  if(remaining<=0){el.textContent="Dou-lhe três! Lote encerrado.";if(card){card.querySelector(".lot-status").textContent="Leilão encerrado";const btn=card.querySelector(".lot-bid");btn.textContent="Encerrado";btn.disabled=true}
   if(el.dataset.closeRequested!==closeAt&&supabaseClient){el.dataset.closeRequested=closeAt;supabaseClient.rpc("close_expired_lot",{p_lot_id:Number(el.dataset.lotId)}).then(({error})=>{if(!error)loadLots().catch(()=>{})}).catch(()=>{})}return}
  const total=Math.floor(remaining/1000),days=Math.floor(total/86400),hours=Math.floor(total%86400/3600),minutes=Math.floor(total%3600/60),seconds=total%60;
  const clock=(days?days+"d ":"")+String(hours).padStart(2,"0")+":"+String(minutes).padStart(2,"0")+":"+String(seconds).padStart(2,"0");
  if(total<=20&&total>10){el.dataset.announcedStage="1";el.textContent="Dou-lhe uma! • "+clock}
  else if(total<=10){el.dataset.announcedStage="2";el.textContent="Dou-lhe duas! • "+clock}
  else{el.dataset.announcedStage="";el.textContent="Encerra em: "+clock}
 });
}
function filteredLots(){
 const q=document.querySelector("#search").value.trim().toLowerCase();
 const status=document.querySelector("#status").value;
 return lots.filter(l=>(String(l.title)+" "+String(l.description)).toLowerCase().includes(q)&&(status==="all"||l.status===status));
}
let photoLightbox=null;
function openPhotoLightbox(urls,startIndex,alt){if(!photoLightbox){photoLightbox=document.createElement("div");photoLightbox.className="photo-lightbox";photoLightbox.setAttribute("role","dialog");photoLightbox.setAttribute("aria-modal","true");photoLightbox.setAttribute("aria-label","Visualizar fotos ampliadas");const close=document.createElement("button");close.type="button";close.className="photo-lightbox-close";close.setAttribute("aria-label","Fechar foto");close.textContent="×";const img=document.createElement("img");img.className="photo-lightbox-image";const prev=document.createElement("button");prev.type="button";prev.className="photo-lightbox-nav prev";prev.setAttribute("aria-label","Foto anterior");prev.textContent="‹";const next=document.createElement("button");next.type="button";next.className="photo-lightbox-nav next";next.setAttribute("aria-label","Próxima foto");next.textContent="›";const count=document.createElement("span");count.className="photo-lightbox-count";const hint=document.createElement("span");hint.className="photo-lightbox-hint";hint.textContent="Use as setas para trocar • toque fora ou no × para fechar";photoLightbox.append(close,prev,img,next,count,hint);close.addEventListener("click",closePhotoLightbox);photoLightbox.addEventListener("click",e=>{if(e.target===photoLightbox)closePhotoLightbox()});prev.addEventListener("click",e=>{e.stopPropagation();showLightboxPhoto(-1)});next.addEventListener("click",e=>{e.stopPropagation();showLightboxPhoto(1)});document.body.append(photoLightbox)}photoLightbox._urls=urls;photoLightbox._index=(startIndex+urls.length)%urls.length;photoLightbox._alt=alt||"Foto ampliada do lote";showLightboxPhoto(0);photoLightbox.classList.add("open");document.body.classList.add("photo-lightbox-active")}\nfunction showLightboxPhoto(delta){if(!photoLightbox||!photoLightbox._urls||!photoLightbox._urls.length)return;const urls=photoLightbox._urls;photoLightbox._index=(photoLightbox._index+delta+urls.length)%urls.length;const img=photoLightbox.querySelector("img");img.src=urls[photoLightbox._index];img.alt=photoLightbox._alt+" — foto "+(photoLightbox._index+1);photoLightbox.querySelector(".photo-lightbox-count").textContent=(photoLightbox._index+1)+" / "+urls.length;const multi=urls.length>1;photoLightbox.querySelector(".photo-lightbox-nav.prev").hidden=!multi;photoLightbox.querySelector(".photo-lightbox-nav.next").hidden=!multi;photoLightbox.querySelector(".photo-lightbox-count").hidden=!multi}
function closePhotoLightbox(){if(photoLightbox){photoLightbox.classList.remove("open");document.body.classList.remove("photo-lightbox-active")}}
function renderLotGallery(l,top){const urls=Array.isArray(l.image_urls)&&l.image_urls.length?l.image_urls.slice(0,3):(l.image_url?[l.image_url]:[]);if(!urls.length){top.textContent=l.icon||"✦";return}top.classList.add("has-gallery");let index=0;const img=document.createElement("img");img.src=urls[0];img.alt=l.title+" — foto 1";img.loading="lazy";img.className="lot-gallery-photo";img.title="Clique para ampliar";img.addEventListener("click",()=>openPhotoLightbox(urls,index,l.title));top.append(img);if(urls.length>1){const prev=document.createElement("button");prev.type="button";prev.className="gallery-nav prev";prev.setAttribute("aria-label","Foto anterior");prev.textContent="‹";const next=document.createElement("button");next.type="button";next.className="gallery-nav next";next.setAttribute("aria-label","Próxima foto");next.textContent="›";const count=document.createElement("span");count.className="gallery-count";count.textContent="1 / "+urls.length;const show=i=>{index=(i+urls.length)%urls.length;img.src=urls[index];img.alt=l.title+" — foto "+(index+1);count.textContent=(index+1)+" / "+urls.length};prev.addEventListener("click",()=>show(index-1));next.addEventListener("click",()=>show(index+1));top.append(prev,next,count)}}
function render(){
 const data=filteredLots();root.replaceChildren();empty.hidden=data.length>0;
 data.forEach(l=>{
  const card=document.createElement("article");card.className="lot";
  card.innerHTML='<div class="lot-top" aria-hidden="true"></div><div class="lot-body"><h3></h3><p></p><div class="lot-meta"><small>Lance atual</small><div class="price"></div><small class="lot-status"></small><div class="latest-bid"></div><small class="lot-deadline"></small><button class="btn lot-bid"></button></div></div>';
  const top=card.querySelector(".lot-top");renderLotGallery(l,top);
  card.querySelector("h3").textContent=l.title;
  card.querySelector(".lot-body>p").textContent=l.description||"";
  card.querySelector(".price").textContent=money(l.current_price);
  const latest=card.querySelector(".latest-bid");
  if(l.latest_bid){latest.textContent="Último lance: "+l.latest_bid.bidder_name+" — "+money(l.latest_bid.amount);latest.hidden=false}else{latest.textContent="Ainda não há lances";latest.hidden=false}
  const isOpen=l.status==="open"&&(!l.close_at||new Date(l.close_at)>new Date());
  card.querySelector(".lot-status").textContent=isOpen?"Lote em andamento":"Leilão encerrado";
  const deadline=card.querySelector(".lot-deadline");if(l.close_at){deadline.dataset.closeAt=l.close_at;deadline.dataset.lotId=l.id;deadline.textContent="Encerramento: "+new Date(l.close_at).toLocaleString("pt-BR")}else deadline.textContent="Sem horário de encerramento definido";
  const btn=card.querySelector(".lot-bid");btn.textContent=isOpen?"Dar um lance":"Encerrado";btn.disabled=!isOpen;
  if(isOpen)btn.addEventListener("click",()=>openBid(l.id));
  root.appendChild(card);
 });
 updateCountdowns();
}
function openBid(id){
 selected=lots.find(l=>String(l.id)===String(id));if(!selected)return;
 document.querySelector("#bid-title").textContent=selected.title;
 document.querySelector("#bid-info").textContent="Lance atual: "+money(selected.current_price)+". Lance mínimo: "+money(Number(selected.current_price)+Number(selected.min_increment||5))+".";
 const val=document.querySelector("#bid-value");val.min=(Number(selected.current_price)+Number(selected.min_increment||5)).toFixed(2);val.value=val.min;
 const modal=document.querySelector("#bid-modal");modal.classList.add("open");modal.setAttribute("aria-hidden","false");
}
function closeBid(){const m=document.querySelector("#bid-modal");m.classList.remove("open");m.setAttribute("aria-hidden","true")}
function applyFilters(){render()}
document.querySelector("#search").addEventListener("input",applyFilters);
document.querySelector("#status").addEventListener("change",applyFilters);
document.querySelector("[data-close]").addEventListener("click",closeBid);
document.querySelector("#bid-modal").addEventListener("click",e=>{if(e.target.id==="bid-modal")closeBid()});
document.addEventListener("keydown",e=>{if(e.key==="Escape"){closeBid();closePhotoLightbox()}});

async function loadLots(){
 const {data,error}=await supabaseClient.from("lots").select("id,title,description,starting_price,current_price,min_increment,status,close_at,icon,image_url,image_urls").order("created_at",{ascending:false});
 if(error)throw error;
 lots=data||[];
 await Promise.all(lots.map(async lot=>{
  const result=await supabaseClient.rpc("latest_bid_public",{p_lot_id:lot.id});
  lot.latest_bid=!result.error&&Array.isArray(result.data)&&result.data.length?result.data[0]:null;
 }));
 render();
}
document.querySelector("#bid-form").addEventListener("submit",async e=>{
 e.preventDefault();if(!selected||!connected)return;
 const name=document.querySelector("#bid-name").value.trim().replace(/\s+/g," ");
 if(name.split(" ").filter(Boolean).length<2){showMessage("Digite seu nome completo, incluindo sobrenome.");document.querySelector("#bid-name").focus();return}
 const contact=document.querySelector("#bid-contact").value.trim();
 const amount=Number(document.querySelector("#bid-value").value);
 const btn=e.submitter;btn.disabled=true;btn.textContent="Enviando...";
 try{
  const {data,error}=await supabaseClient.rpc("place_bid",{p_lot_id:selected.id,p_bidder_name:name,p_bidder_contact:contact,p_amount:amount});
  if(error)throw error;
  closeBid();await loadLots();
  showMessage("Lance registrado no leilão! O valor já foi atualizado para todos.");
 }catch(err){showMessage(err.message||"Não foi possível registrar o lance. Atualize a página e tente novamente.");await loadLots().catch(()=>{})}
 finally{btn.disabled=false;btn.textContent="Enviar lance"}
});
async function init(){
 if(!window.supabase||!window.SUPABASE_URL||!window.SUPABASE_ANON_KEY||window.SUPABASE_URL.includes("COLE_A_")){
  root.innerHTML='<p class="empty">O leilão ainda está aguardando a configuração do banco de dados.</p>';empty.hidden=true;return;
 }
 supabaseClient=window.supabase.createClient(window.SUPABASE_URL,window.SUPABASE_ANON_KEY);
 try{
  await loadLots();connected=true;
  supabaseClient.channel("public-lots").on("postgres_changes",{event:"*",schema:"public",table:"lots"},()=>loadLots().catch(()=>{})).subscribe();
 }catch(err){root.innerHTML='<p class="empty">Não foi possível carregar os lotes. Verifique a configuração do banco de dados.</p>';empty.hidden=true;console.error(err)}
}
init();
setInterval(updateCountdowns,1000);
