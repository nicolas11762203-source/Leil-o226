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
  const end=new Date(el.dataset.closeAt).getTime();
  if(!Number.isFinite(end)){el.textContent="Horário de encerramento inválido";return}
  const remaining=end-now;
  if(remaining<=0){el.textContent="Prazo encerrado";const card=el.closest(".lot");if(card){card.querySelector(".lot-status").textContent="Leilão encerrado";const btn=card.querySelector(".lot-bid");btn.textContent="Encerrado";btn.disabled=true}return}
  const total=Math.floor(remaining/1000),days=Math.floor(total/86400),hours=Math.floor(total%86400/3600),minutes=Math.floor(total%3600/60),seconds=total%60;
  el.textContent="Encerra em: "+(days?days+"d ":"")+String(hours).padStart(2,"0")+":"+String(minutes).padStart(2,"0")+":"+String(seconds).padStart(2,"0");
 });
}
function filteredLots(){
 const q=document.querySelector("#search").value.trim().toLowerCase();
 const status=document.querySelector("#status").value;
 return lots.filter(l=>(String(l.title)+" "+String(l.description)).toLowerCase().includes(q)&&(status==="all"||l.status===status));
}
function render(){
 const data=filteredLots();root.replaceChildren();empty.hidden=data.length>0;
 data.forEach(l=>{
  const card=document.createElement("article");card.className="lot";
  card.innerHTML='<div class="lot-top" aria-hidden="true"></div><div class="lot-body"><h3></h3><p></p><div class="lot-meta"><small>Lance atual</small><div class="price"></div><small class="lot-status"></small><small class="lot-deadline"></small><button class="btn lot-bid"></button></div></div>';
  const top=card.querySelector(".lot-top");if(l.image_url){const image=document.createElement("img");image.src=l.image_url;image.alt=l.title;image.loading="lazy";top.appendChild(image)}else top.textContent=l.icon||"✦";
  card.querySelector("h3").textContent=l.title;
  card.querySelector(".lot-body>p").textContent=l.description||"";
  card.querySelector(".price").textContent=money(l.current_price);
  const isOpen=l.status==="open"&&(!l.close_at||new Date(l.close_at)>new Date());
  card.querySelector(".lot-status").textContent=isOpen?"Lote em andamento":"Leilão encerrado";
  const deadline=card.querySelector(".lot-deadline");if(l.close_at){deadline.dataset.closeAt=l.close_at;deadline.textContent="Encerramento: "+new Date(l.close_at).toLocaleString("pt-BR")}else deadline.textContent="Sem horário de encerramento definido";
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
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeBid()});

async function loadLots(){
 const {data,error}=await supabaseClient.from("lots").select("id,title,description,starting_price,current_price,min_increment,status,close_at,icon,image_url").order("created_at",{ascending:false});
 if(error)throw error;lots=data||[];render();
}
document.querySelector("#bid-form").addEventListener("submit",async e=>{
 e.preventDefault();if(!selected||!connected)return;
 const name=document.querySelector("#bid-name").value.trim();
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
