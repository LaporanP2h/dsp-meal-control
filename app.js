const $=id=>document.getElementById(id);
const K={emp:'dsp3_emp',logs:'dsp3_logs',queue:'dsp3_queue',rejq:'dsp3_rejq'};
let employees=[],logs=[],queue=[],rejQueue=[],sb=null,user=null,vendorName='',pending=null,stream=null,detector=null,scanning=false,holdTimer=null,audio=null,activeMealTab='PAGI';
const today=()=>{let d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const stamp=()=>new Date().toISOString(),fmt=s=>new Date(s).toLocaleString('id-ID',{hour12:false});
const read=k=>{try{return JSON.parse(localStorage.getItem(k)||'[]')}catch{return []}},write=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function beep(t='ok'){try{let C=window.AudioContext||window.webkitAudioContext;if(!C)return;audio=audio||new C();audio.resume();let a=t==='ok'?[880,1175]:t==='dup'?[330,220]:[440,330,220],n=audio.currentTime;a.forEach((f,i)=>{let o=audio.createOscillator(),g=audio.createGain();o.frequency.value=f;g.gain.setValueAtTime(.15,n+i*.16);g.gain.exponentialRampToValueAtTime(.001,n+i*.16+.13);o.connect(g);g.connect(audio.destination);o.start(n+i*.16);o.stop(n+i*.16+.14)})}catch{}}
function result(s,k='neutral'){$('result').className='scan-result '+k;$('result').innerHTML=`<span class="result-dot"></span><span>${esc(s).replace(/\n/g,'<br>')}</span>`}
function toast(s){$('toast').textContent=s;setTimeout(()=>$('toast').textContent='',3500)}
function isDup(nik,meal,date=today()){return logs.find(x=>x.NIK===nik&&x.WorkDate===date&&x.MealSlot===meal&&x.Decision==='DIIZINKAN'&&x.StatusTransaksi!=='DIBATALKAN_GA')}
function saveAll(){write(K.emp,employees);write(K.logs,logs);write(K.queue,queue);write(K.rejq,rejQueue);render()}
function connection(){let on=navigator.onLine;$('connectionBadge').innerHTML=`<i></i> ${on?'ONLINE':'OFFLINE'}`}
function render(){
 let t=logs.filter(x=>x.WorkDate===today()),success=t.filter(x=>x.Decision==='DIIZINKAN'),reject=t.filter(x=>x.Decision!=='DIIZINKAN');
 $('empCount').textContent=employees.filter(e=>(e.Status||'AKTIF').toUpperCase()==='AKTIF').length;
 $('todayCount').textContent=t.length;$('validCount').textContent=success.length;$('deniedCount').textContent=reject.length;
 $('historyCount').textContent=t.length;$('historySuccess').textContent=success.length;
 $('countPAGI').textContent=success.filter(x=>x.MealSlot==='PAGI').length;$('countSIANG').textContent=success.filter(x=>x.MealSlot==='SIANG').length;$('countMALAM').textContent=success.filter(x=>x.MealSlot==='MALAM').length;
 $('portionSummary').textContent=`${$('countPAGI').textContent} / ${$('countSIANG').textContent} / ${$('countMALAM').textContent}`;
 $('masterInfo').textContent=`${employees.length} karyawan tersimpan di perangkat`;
 renderHistory();renderHomeRecent();
}
function renderHomeRecent(){let a=logs.filter(x=>x.Decision==='DIIZINKAN').slice(-4).reverse();$('homeRecent').innerHTML=a.map(x=>`<div class="recent-item"><div class="person-avatar">${esc((x.Nama||'DSP').split(/\s+/).slice(0,2).map(y=>y[0]||'').join('').toUpperCase())}</div><div class="person-info"><b>${esc(x.Nama)}</b><small>${esc(x.MealSlot)} • NIK ${esc(x.NIK)}</small></div><div class="time-info">${new Date(x.Timestamp).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'})}</div></div>`).join('')||'<p class="empty">Belum ada aktivitas scan berhasil.</p>'}
function renderHistory(){
 let meal=activeMealTab,type=$('historyType').value,dateMode=$('historyDate').value,q=$('historySearch').value.trim().toLowerCase();
 let rows=logs.filter(x=>type==='success'?x.Decision==='DIIZINKAN':x.Decision!=='DIIZINKAN');
 if(type==='success')rows=rows.filter(x=>x.MealSlot===meal);
 if(dateMode==='today')rows=rows.filter(x=>x.WorkDate===today());
 if(q)rows=rows.filter(x=>String(x.Nama||'').toLowerCase().includes(q)||String(x.NIK||'').toLowerCase().includes(q));
 rows.sort((a,b)=>new Date(b.Timestamp)-new Date(a.Timestamp));
 $('historyMealLabel').textContent=type==='success'?'SESI '+meal:'TRANSAKSI DITOLAK';
 $('historyMealTitle').textContent=type==='success'?'Karyawan mengambil makan '+meal.toLowerCase():'Daftar scan yang ditolak';
 $('historyMealCount').textContent=rows.length+' DATA';
 $('historyRows').innerHTML=rows.map(x=>`<div class="history-item"><div class="person-avatar">${esc((x.Nama||'QR').split(/\s+/).slice(0,2).map(y=>y[0]||'').join('').toUpperCase())}</div><div class="person-info"><b>${esc(x.Nama||'Tidak dikenal')}</b><small>NIK ${esc(x.NIK||'-')} • ${esc(x.Kategori||'-')} • ${esc(x.Alasan||'')}</small></div><div class="time-info">${new Date(x.Timestamp).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'})}<br>${x.Decision==='DIIZINKAN'?'BERHASIL':'DITOLAK'}</div></div>`).join('')||'<p class="empty">Tidak ada data yang cocok.</p>';
}
function showPage(p){document.querySelectorAll('.page').forEach(x=>x.classList.toggle('active',x.id==='page-'+p));document.querySelectorAll('.nav-item').forEach(x=>x.classList.toggle('active',x.dataset.page===p&&x.dataset.focus!=='scan'));if(p==='history')renderHistory();window.scrollTo({top:0,behavior:'smooth'})}
document.querySelectorAll('.nav-item').forEach(n=>n.addEventListener('click',()=>{showPage(n.dataset.page);if(n.dataset.focus==='scan')$('startScan').scrollIntoView({behavior:'smooth',block:'center'})}));
document.querySelectorAll('[data-go]').forEach(n=>n.addEventListener('click',()=>showPage(n.dataset.go)));
document.querySelectorAll('.tab').forEach(n=>n.addEventListener('click',()=>{document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('active',t===n));activeMealTab=n.dataset.meal;renderHistory()}));
$('historySearch').addEventListener('input',renderHistory);$('historyType').addEventListener('change',renderHistory);$('historyDate').addEventListener('change',renderHistory);

function setModal(e,token,allowed,msg,reason,duplicate=null){
 pending={e,token,meal:$('meal').value,allowed};
 $('modalName').textContent=e?.Nama||'QR tidak dikenal';$('modalNik').textContent='NIK: '+(e?.NIK||'-');
 $('modalDepartment').textContent=e?.Departemen||'-';$('modalCategory').textContent=e?.Kategori||'-';$('modalMeal').textContent=$('meal').value;$('modalEntitlement').textContent=reason;
 $('avatarInitial').textContent=(e?.Nama||'QR').split(/\s+/).slice(0,2).map(x=>x[0]||'').join('').toUpperCase();
 $('modalStatus').textContent=duplicate?'SUDAH TERCATAT':allowed?'BELUM MENGAMBIL':'TIDAK DAPAT DIKONFIRMASI';
 $('modalStatus').className='pill '+(allowed?'success':'neutral');$('modalMessage').textContent=msg;$('modalMessage').className='message'+(allowed?'':' error');
 $('confirmHold').disabled=!allowed;$('confirmHold').querySelector('.holdLabel').textContent=allowed?'TEKAN & TAHAN 1 DETIK UNTUK KONFIRMASI':'KONFIRMASI TIDAK TERSEDIA';$('confirmModal').classList.remove('hidden');
}
function logRejected(e,token,reason){
 let row={LogID:crypto.randomUUID(),Timestamp:stamp(),WorkDate:today(),MealSlot:$('meal').value,QRToken:token,NIK:e?.NIK||'',Nama:e?.Nama||'',Kategori:e?.Kategori||'',Decision:'DITOLAK',Alasan:reason,Petugas:vendorName,SyncStatus:'LOKAL',StatusTransaksi:'DITOLAK'};
 logs.push(row);rejQueue.push(row);saveAll();if(user&&navigator.onLine)syncRejections();
}
function processToken(raw){
 let token=String(raw||'').trim();if(!token)return;
 let e=employees.find(x=>String(x.QRToken||'').trim()===token||String(x.NIK||'').trim()===token);
 if(!e){logRejected(null,token,'QR tidak terdaftar pada master lokal.');result('QR TIDAK TERDAFTAR • Periksa kartu atau hubungi GA.','no');beep('err');return}
 let meal=$('meal').value,cat=String(e.Kategori||'').toUpperCase(),allowed=true,msg='Identitas valid. Periksa data karyawan, lalu konfirmasi sebelum menyerahkan makanan.',reason='BELUM MENGAMBIL';
 if(!(e.NIK||'').trim()){allowed=false;msg='NIK belum diisi pada master.'}else if(String(e.Status||'AKTIF').toUpperCase()!=='AKTIF'){allowed=false;msg='Karyawan tidak aktif.'}else if(!['LOKAL','NONLOKAL'].includes(cat)){allowed=false;msg='Kategori tidak valid.'}else if(cat==='LOKAL'&&meal!=='SIANG'){allowed=false;msg='Karyawan LOKAL hanya berhak makan SIANG.'}
 let d=isDup(String(e.NIK),meal);
 if(d){allowed=false;reason='SUDAH MENGAMBIL';msg=`Sudah dikonfirmasi ${fmt(d.Timestamp)} oleh ${d.Petugas||'petugas'}.`;result(`SUDAH TERCATAT • ${e.Nama} • ${msg}`,'no');beep('dup');setModal(e,token,false,msg,reason,d);return}
 if(!allowed){logRejected(e,token,msg);result(`DITOLAK • ${e.Nama} • ${msg}`,'no');beep('err')}else result(`IDENTITAS VALID • ${e.Nama} • Menunggu konfirmasi vendor.`,'ok');
 setModal(e,token,allowed,msg,reason);
}
function stopHold(){clearTimeout(holdTimer);holdTimer=null;$('confirmHold').classList.remove('holding');$('confirmHold').querySelector('.progress').style.width='0'}
function closeModal(){stopHold();pending=null;$('confirmModal').classList.add('hidden')}
function commitPending(){
 if(!pending?.allowed)return;let p=pending,dup=isDup(String(p.e.NIK),p.meal);if(dup){closeModal();result('Transaksi sudah tercatat sebelumnya.','no');beep('dup');return}
 let row={LogID:crypto.randomUUID(),Timestamp:stamp(),WorkDate:today(),MealSlot:p.meal,QRToken:p.token,NIK:String(p.e.NIK),Nama:p.e.Nama,Kategori:p.e.Kategori,Decision:'DIIZINKAN',Alasan:'Dikonfirmasi vendor sebelum makanan diserahkan.',Petugas:vendorName,SyncStatus:'MENUNGGU',StatusTransaksi:'BERHASIL'};
 logs.push(row);queue.push(row);saveAll();closeModal();result(`BERHASIL • ${row.Nama} • NIK ${row.NIK} • ${row.MealSlot}`,'ok');beep('ok');navigator.vibrate?.([90,50,90]);if(user&&navigator.onLine)syncQueue();
}
$('confirmHold').addEventListener('pointerdown',e=>{if(!pending?.allowed)return;e.preventDefault();stopHold();$('confirmHold').classList.add('holding');holdTimer=setTimeout(commitPending,1000)});
['pointerup','pointerleave','pointercancel'].forEach(ev=>$('confirmHold').addEventListener(ev,stopHold));
$('closeModal').onclick=closeModal;$('cancelPending').onclick=closeModal;

async function syncQueue(){
 if(!sb||!user||!navigator.onLine||!queue.length)return;
 let remain=[];
 for(const row of queue){
  const {data,error}=await sb.rpc('confirm_meal',{p_nik:row.NIK,p_meal_slot:row.MealSlot,p_work_date:row.WorkDate,p_device_log_id:row.LogID});
  if(error){remain.push(row);continue}
  if(data?.ok){let l=logs.find(x=>x.LogID===row.LogID);if(l)l.SyncStatus='TERSINKRON'}
  else if(data?.code==='DUPLICATE'){let l=logs.find(x=>x.LogID===row.LogID);if(l){l.Decision='DITOLAK';l.Alasan=data.message;l.SyncStatus='TERSINKRON';l.StatusTransaksi='DITOLAK'}}
  else remain.push(row);
 }
 queue=remain;write(K.queue,queue);write(K.logs,logs);render();
}
async function syncRejections(){
 if(!sb||!user||!navigator.onLine||!rejQueue.length)return;
 let remain=[];for(const r of rejQueue){const {error}=await sb.rpc('log_meal_rejection',{p_nik:r.NIK,p_employee_name:r.Nama,p_qr_token:r.QRToken,p_meal_slot:r.MealSlot,p_work_date:r.WorkDate,p_reason:r.Alasan,p_device_log_id:r.LogID});if(error)remain.push(r)}
 rejQueue=remain;write(K.rejq,rejQueue);
}
async function pullMaster(){
 if(!sb||!user||!navigator.onLine)return;
 const {data,error}=await sb.from('employees').select('nik,nama,departemen,kategori,status,qr_token');
 if(error)return;
 employees=data.map(x=>({NIK:x.nik,Nama:x.nama,Departemen:x.departemen||'',Kategori:x.kategori,Status:x.status,QRToken:x.qr_token}));write(K.emp,employees);render();
}
async function login(){
 $('loginError').classList.add('hidden');if(!window.supabase||!window.DSP_SUPABASE_CONFIG||DSP_SUPABASE_CONFIG.url.includes('YOUR-PROJECT')){$('loginError').textContent='Konfigurasi Supabase belum diisi pada config.js.';$('loginError').classList.remove('hidden');return}
 if(!sb)sb=window.supabase.createClient(DSP_SUPABASE_CONFIG.url,DSP_SUPABASE_CONFIG.anonKey,{auth:{persistSession:true,autoRefreshToken:true}});
 $('loginButton').disabled=true;$('loginButton').textContent='MEMERIKSA...';
 const {data,error}=await sb.auth.signInWithPassword({email:$('loginEmail').value.trim(),password:$('loginPassword').value});
 if(error){$('loginError').textContent=error.message;$('loginError').classList.remove('hidden');$('loginButton').disabled=false;$('loginButton').textContent='MASUK KE APLIKASI';return}
 await activateUser(data.user);
}
async function activateUser(u){
 user=u;const {data:profile,error}=await sb.from('vendor_profiles').select('vendor_name,active').eq('user_id',u.id).single();
 if(error||!profile?.active){await sb.auth.signOut();user=null;$('loginError').textContent='Akun belum memiliki profil vendor aktif. Hubungi GA.';$('loginError').classList.remove('hidden');$('loginButton').disabled=false;$('loginButton').textContent='MASUK KE APLIKASI';return}
 if(profile?.active){vendorName=profile.vendor_name;localStorage.setItem('dsp3_vendor_name',vendorName)}else if(!navigator.onLine){vendorName=localStorage.getItem('dsp3_vendor_name')||'Vendor Offline'}else{await sb.auth.signOut();user=null;$('loginError').textContent='Akun vendor belum aktif. Hubungi GA.';$('loginError').classList.remove('hidden');return}$('loginScreen').classList.add('hidden');if(navigator.onLine){await pullMaster();await syncQueue();await syncRejections()}render();
}
$('loginButton').onclick=login;
$('loginPassword').addEventListener('keydown',e=>{if(e.key==='Enter')login()});
$('importMaster').onclick=async()=>{
 let f=$('masterFile').files[0];if(!f){toast('Pilih file CSV master.');return}
 try{let text=await f.text(),rows=[],r=[],v='',q=false;for(let i=0;i<text.length;i++){let c=text[i],n=text[i+1];if(q){if(c==='"'&&n==='"'){v+='"';i++}else if(c==='"')q=false;else v+=c}else if(c==='"')q=true;else if(c===','){r.push(v);v=''}else if(c==='\n'){r.push(v);rows.push(r);r=[];v=''}else if(c!=='\r')v+=c}if(v||r.length){r.push(v);rows.push(r)}let h=rows.shift().map(x=>x.trim().replace(/^\uFEFF/,''));let list=rows.filter(x=>x.some(y=>y.trim())).map(x=>Object.fromEntries(h.map((k,i)=>[k,(x[i]||'').trim()])));let seen=new Set(),tokens=new Set();for(let x of list){if(!x.NIK||!x.QRToken||seen.has(x.NIK)||tokens.has(x.QRToken))throw Error('NIK/token kosong atau duplikat');seen.add(x.NIK);tokens.add(x.QRToken)}if(!confirm(`Impor ${list.length} karyawan sebagai master lokal pada perangkat ini?`))return;employees=list.map(x=>({NIK:x.NIK,Nama:x.Nama,Departemen:x.Departemen||'',Kategori:(x.Kategori||'').toUpperCase(),Status:(x.Status||'AKTIF').toUpperCase(),QRToken:x.QRToken}));write(K.emp,employees);render();toast('Master lokal berhasil diimpor. Master pusat harus dimuat GA di Supabase agar validasi online aktif.')}catch(e){toast('Gagal impor: '+e.message)}
};
function csvDownload(name,rows,heads){let q=v=>{v=String(v??'');return /[",\r\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v},s=[heads.join(','),...rows.map(x=>heads.map(h=>q(x[h])).join(','))].join('\r\n'),u=URL.createObjectURL(new Blob(['\ufeff'+s],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1200)}
$('exportLogs').onclick=()=>csvDownload('DSP_Meal_Transactions_'+today()+'.csv',logs,['LogID','Timestamp','WorkDate','MealSlot','QRToken','NIK','Nama','Kategori','Decision','Alasan','Petugas','SyncStatus']);
$('exportMaster').onclick=()=>csvDownload('DSP_Master_Export.csv',employees,['NIK','Nama','Departemen','Kategori','Status','QRToken']);
$('clearLogs').onclick=()=>{if(confirm('Hapus seluruh riwayat lokal? Ekspor CSV dahulu.')){logs=[];queue=[];rejQueue=[];saveAll()}};
async function startScan(){
 if(!('BarcodeDetector'in window)){toast('Browser belum mendukung pemindai QR. Gunakan Chrome Android terbaru atau input manual.');return}
 try{detector=new BarcodeDetector({formats:['qr_code']});stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'},audio:false});$('video').srcObject=stream;await $('video').play();$('cameraArea').classList.add('active');$('startScan').disabled=true;$('stopScan').disabled=false;$('scanState').textContent='KAMERA AKTIF';scanning=true;loop()}catch{toast('Kamera gagal dibuka. Izinkan kamera dan gunakan HTTPS.')}
}
async function loop(){if(!scanning)return;if($('confirmModal').classList.contains('hidden'))try{let c=await detector.detect($('video'));if(c.length)processToken(c[0].rawValue)}catch{}requestAnimationFrame(loop)}
function stopScan(){scanning=false;if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;$('video').srcObject=null;$('cameraArea').classList.remove('active');$('startScan').disabled=false;$('stopScan').disabled=true;$('scanState').textContent='SIAP SCAN'}
$('startScan').onclick=startScan;$('stopScan').onclick=stopScan;
window.addEventListener('online',async()=>{connection();await syncQueue();await syncRejections()});window.addEventListener('offline',connection);
async function init(){
 employees=read(K.emp);logs=read(K.logs);queue=read(K.queue);rejQueue=read(K.rejq);render();connection();
 if(window.supabase&&window.DSP_SUPABASE_CONFIG&&!DSP_SUPABASE_CONFIG.url.includes('YOUR-PROJECT')){
  sb=window.supabase.createClient(DSP_SUPABASE_CONFIG.url,DSP_SUPABASE_CONFIG.anonKey,{auth:{persistSession:true,autoRefreshToken:true}});
  const {data}=await sb.auth.getSession();if(data.session)await activateUser(data.session.user);
 }
}
init();
