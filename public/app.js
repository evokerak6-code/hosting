const $ = (id) => document.getElementById(id);
let servers = [];
let selected = null;

function notice(message, error=false) {
  $("notice").textContent = message;
  $("notice").className = "notice" + (error ? " error" : "");
}
async function api(url, options={}) {
  const response = await fetch(url, { ...options, headers: { "Content-Type":"application/json", ...(options.headers||{}) } });
  const data = await response.json().catch(()=>({}));
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
  return data;
}
function stateClass(status) {
  if (status === "running") return "running";
  if (status === "offline") return "offline";
  return "";
}
function renderServers() {
  $("total").textContent = servers.length;
  $("server-list").innerHTML = "";
  if (!servers.length) {
    $("server-list").innerHTML = '<div class="empty">No servers were returned for this Pterodactyl account.</div>';
    return;
  }
  servers.forEach(server => {
    const card = document.createElement("article");
    card.className = "server-card";
    const top = document.createElement("div"); top.className="server-top";
    const name = document.createElement("div"); name.className="server-name"; name.textContent=server.name;
    const status = document.createElement("span"); status.className="status "+stateClass(server.status);
    status.textContent=server.status || "Unknown";
    top.append(name,status);
    const desc=document.createElement("p"); desc.className="server-desc"; desc.textContent=server.description || "Minecraft game server";
    const meta=document.createElement("div"); meta.className="server-meta";
    const id=document.createElement("span"); id.textContent="ID: "+server.identifier;
    const ram=document.createElement("span"); ram.textContent="RAM limit: "+(server.limits?.memory ?? "—")+" MB";
    meta.append(id,ram); card.append(top,desc,meta);
    card.addEventListener("click",()=>openServer(server));
    $("server-list").append(card);
  });
}
async function loadServers() {
  $("connection").textContent="Checking";
  $("connection-note").textContent="Contacting Pterodactyl";
  $("refresh").disabled=true;
  try {
    servers=await api("/api/servers");
    $("connection").textContent="Connected";
    $("connection-note").textContent="Pterodactyl API reachable";
    renderServers(); notice("Server list updated.");
  } catch(e) {
    $("connection").textContent="Not connected";
    $("connection-note").textContent="Check backend configuration";
    $("total").textContent="—";
    $("server-list").innerHTML='<div class="empty">Could not load servers. '+escapeHtml(e.message)+'</div>';
    notice(e.message,true);
  } finally { $("refresh").disabled=false; }
}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
async function openServer(server) {
  selected=server;
  $("dialog-name").textContent=server.name;
  $("dialog-id").textContent=server.identifier;
  $("cpu").textContent="Loading…"; $("memory").textContent="Loading…"; $("disk").textContent="Loading…"; $("state").textContent=server.status || "Unknown";
  $("server-dialog").showModal();
  try {
    const r=await api(`/api/servers/${encodeURIComponent(server.identifier)}/resources`);
    $("cpu").textContent=(r.resources?.cpu_absolute ?? 0)+"%";
    $("memory").textContent=formatBytes(r.resources?.memory_bytes ?? 0);
    $("disk").textContent=formatBytes(r.resources?.disk_bytes ?? 0);
    $("state").textContent=r.current_state || "Unknown";
  } catch(e) {
    $("cpu").textContent="—"; $("memory").textContent="—"; $("disk").textContent="—";
    notice(e.message,true);
  }
}
function formatBytes(n){return n>=1073741824?(n/1073741824).toFixed(2)+" GB":(n/1048576).toFixed(0)+" MB";}
$("refresh").addEventListener("click",loadServers);
$("close-dialog").addEventListener("click",()=>$("server-dialog").close());
document.querySelectorAll("[data-power]").forEach(btn=>btn.addEventListener("click",async()=>{
  if(!selected)return;
  const signal=btn.dataset.power;
  if(signal==="stop" && !confirm("Stop this server?"))return;
  document.querySelectorAll("[data-power]").forEach(b=>b.disabled=true);
  try {
    await api(`/api/servers/${encodeURIComponent(selected.identifier)}/power`,{method:"POST",body:JSON.stringify({signal})});
    notice(`Sent ${signal} command to ${selected.name}.`);
    $("state").textContent="Command sent";
    setTimeout(loadServers,2500);
  } catch(e){notice(e.message,true);}
  finally{document.querySelectorAll("[data-power]").forEach(b=>b.disabled=false);}
}));
document.querySelectorAll(".nav").forEach(btn=>btn.addEventListener("click",()=>{
  document.querySelectorAll(".nav").forEach(b=>b.classList.toggle("active",b===btn));
  const account=btn.dataset.view==="account";
  $("servers-view").classList.toggle("hidden",account);
  $("account-view").classList.toggle("hidden",!account);
  $("page-title").textContent=account?"Account":"My Servers";
}));
loadServers();