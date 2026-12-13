const $=id=>document.getElementById(id);
const KEY_EMP='dsp_mc_v4_employees',KEY_LOG='dsp_mc_v4_logs',KEY_OP='dsp_mc_v4_operator';
let employees=[],logs=[],stream=null,detector=null,scanning=false,pending=null,holdTimer=null,audio=null,mealTab='PAGI',lastToken='',lastAt=0;
const today=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const stamp=()=>new Date().toISOString(),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const read=k=>{try{return JSON.parse(localStorage.getItem(k)||'[]')}catch{return []}};
function beep(kind='ok'){try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;audio=audio||new C();audio.resume();const notes=kind==='ok'?[880,1175]:kind==='dup'?[330,220]:[440,330,220],t=audio.currentTime;notes.forEach((f,i)=>{const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=f;g.gain.setValueAtTime(.13,t+i*.15);g.gain.exponentialRampToValueAtTime(.001,t+i*.15+.12);o.connect(g);g.connect(audio.destination);o.start(t+i*.15);o.stop(t+i*.15+.13)})}catch{}}
function setResult(s,k='neutral'){$('result').className='scan-result '+k;$('result').innerHTML=`<span class="result-dot"></span><span>${esc(s).replace(/\n/g,'<br>')}</span>`}
function toast(s){$('toast').textContent=s;setTimeout(()=>$('toast').textContent='',3500)}
function dup(nik,slot){return logs.find(x=>x.NIK===nik&&x.WorkDate===today()&&x.MealSlot===slot&&x.Decision==='DIIZINKAN')}
function render(){
 const day=logs.filter(x=>x.WorkDate===today()),ok=day.filter(x=>x.Decision==='DIIZINKAN'),bad=day.filter(x=>x.Decision!=='DIIZINKAN');
 $('empCount').textContent=employees.filter(x=>(x.Status||'AKTIF').toUpperCase()==='AKTIF').length;
 $('todayCount').textContent=day.length;$('validCount').textContent=ok.length;$('deniedCount').textContent=bad.length;
 $('historyCount').textContent=day.length;$('historySuccess').textContent=ok.length;
 ['PAGI','SIANG','MALAM'].forEach(m=>{$('count'+m).textContent=ok.filter(x=>x.MealSlot===m).length});
 $('portionSummary').textContent=['PAGI','SIANG','MALAM'].map(m=>ok.filter(x=>x.MealSlot===m).length).join(' / ');
 $('masterInfo').textContent=employees.length?`${employees.length} data karyawan tersimpan di HP ini.`:'Master belum dimuat.';
 $('todayLabel').textContent=new Date().toLocaleDateString('id-ID',{weekday:'short',day:'numeric',month:'short'}).toUpperCase();
 $('homeRecent').innerHTML=ok.slice(-4).reverse().map(personRow).join('')||'<p class="empty">Belum ada aktivitas scan berhasil.</p>';
 renderHistory();
}
function personRow(x){const initials=(x.Nama||'QR').split(/\s+/).slice(0,2).map(y=>y[0]||'').join('').toUpperCase();return `<div class="recent-item"><div class="person-avatar">${esc(initials)}</div><div class="person-info"><b>${esc(x.Nama||'Tidak dikenal')}</b><small>${esc(x.MealSlot)} • NIK ${esc(x.NIK||'-')}</small></div><div class="time-info">${new Date(x.Timestamp).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'})}</div></div>`}
function renderHistory(){
 const type=$('historyType').value,dateMode=$('historyDate').value,q=$('historySearch').value.trim().toLowerCase();
 let rows=logs.filter(x=>type==='success'?x.Decision==='DIIZINKAN':x.Decision!=='DIIZINKAN');
 if(type==='success')rows=rows.filter(x=>x.MealSlot===mealTab);
 if(dateMode==='today')rows=rows.filter(x=>x.WorkDate===today());
 if(q)rows=rows.filter(x=>(x.Nama||'').toLowerCase().includes(q)||String(x.NIK||'').toLowerCase().includes(q));
 rows.sort((a,b)=>new Date(b.Timestamp)-new Date(a.Timestamp));
 $('historyMealLabel').textContent=type==='success'?'SESI '+mealTab:'TRANSAKSI DITOLAK';
 $('historyMealTitle').textContent=type==='success'?'Karyawan mengambil makan '+mealTab.toLowerCase():'Daftar scan yang ditolak';
 $('historyMealCount').textContent=rows.length+' DATA';
 $('historyRows').innerHTML=rows.map(x=>`<div class="history-item"><div class="person-avatar">${esc((x.Nama||'QR').split(/\s+/).slice(0,2).map(y=>y[0]||'').join('').toUpperCase())}</div><div class="person-info"><b>${esc(x.Nama||'QR tidak dikenal')}</b><small>NIK ${esc(x.NIK||'-')} • ${esc(x.Kategori||'-')} • ${esc(x.Alasan||'')}</small></div><div class="time-info">${new Date(x.Timestamp).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'})}<br>${x.Decision==='DIIZINKAN'?'BERHASIL':'DITOLAK'}</div></div>`).join('')||'<p class="empty">Tidak ada data yang cocok.</p>';
}
function showPage(p){document.querySelectorAll('.page').forEach(x=>x.classList.toggle('active',x.id==='page-'+p));document.querySelectorAll('.nav-item').forEach(x=>x.classList.toggle('active',x.dataset.page===p&&x.dataset.focus!=='scan'));if(p==='history')renderHistory();window.scrollTo({top:0,behavior:'smooth'})}
document.querySelectorAll('.nav-item').forEach(n=>n.addEventListener('click',()=>{showPage(n.dataset.page);if(n.dataset.focus==='scan')$('startScan').scrollIntoView({behavior:'smooth',block:'center'})}));
document.querySelectorAll('[data-go]').forEach(n=>n.addEventListener('click',()=>showPage(n.dataset.go)));
document.querySelectorAll('.tab').forEach(n=>n.addEventListener('click',()=>{document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('active',t===n));mealTab=n.dataset.meal;renderHistory()}));
$('historySearch').addEventListener('input',renderHistory);$('historyType').addEventListener('change',renderHistory);$('historyDate').addEventListener('change',renderHistory);
function showModal(e,token,allowed,msg,reason,already=false){
 pending={e,token,meal:$('meal').value,allowed};
 $('modalName').textContent=e?.Nama||'QR tidak dikenal';$('modalNik').textContent='NIK: '+(e?.NIK||'-');$('modalDepartment').textContent=e?.Departemen||'-';$('modalCategory').textContent=e?.Kategori||'-';$('modalMeal').textContent=$('meal').value;$('modalEntitlement').textContent=reason;
 $('avatarInitial').textContent=(e?.Nama||'QR').split(/\s+/).slice(0,2).map(x=>x[0]||'').join('').toUpperCase();
 $('modalStatus').textContent=already?'SUDAH TERCATAT':allowed?'BELUM MENGAMBIL':'TIDAK DAPAT DIKONFIRMASI';$('modalStatus').className='pill '+(allowed?'success':'neutral');
 $('modalMessage').textContent=msg;$('modalMessage').className='message'+(allowed?'':' error');
 $('confirmHold').disabled=!allowed;$('confirmHold').querySelector('.holdLabel').textContent=allowed?'TEKAN & TAHAN 1 DETIK UNTUK KONFIRMASI':'KONFIRMASI TIDAK TERSEDIA';$('confirmModal').classList.remove('hidden');
}
function addRejected(e,token,reason){const row={LogID:crypto.randomUUID?crypto.randomUUID():'L'+Date.now()+Math.random(),Timestamp:stamp(),WorkDate:today(),MealSlot:$('meal').value,QRToken:token,NIK:e?.NIK||'',Nama:e?.Nama||'',Kategori:e?.Kategori||'',Decision:'DITOLAK',Alasan:reason,Petugas:$('operator').value.trim(),SyncStatus:'LOKAL'};logs.push(row);localStorage.setItem(KEY_LOG,JSON.stringify(logs));render()}
function processToken(raw){
 const token=String(raw||'').trim();if(!token)return;const now=Date.now();if(token===lastToken&&now-lastAt<1800)return;lastToken=token;lastAt=now;
 const e=employees.find(x=>String(x.QRToken||'').trim()===token||String(x.NIK||'').trim()===token);
 if(!e){addRejected(null,token,'QR tidak terdaftar pada master perangkat.');setResult('QR TIDAK TERDAFTAR • Hubungi GA.','no');beep('err');showModal(null,token,false,'QR tidak ditemukan di master karyawan lokal.','TIDAK TERDAFTAR');return}
 const meal=$('meal').value,cat=String(e.Kategori||'').toUpperCase();let allowed=true,msg='Identitas valid. Periksa data, lalu konfirmasi sebelum makanan diserahkan.',reason='BELUM MENGAMBIL';
 if(!e.NIK){allowed=false;msg='NIK belum diisi di master.'}else if(String(e.Status||'AKTIF').toUpperCase()!=='AKTIF'){allowed=false;msg='Karyawan tidak aktif.'}else if(!['LOKAL','NONLOKAL'].includes(cat)){allowed=false;msg='Kategori tidak valid.'}else if(cat==='LOKAL'&&meal!=='SIANG'){allowed=false;msg='Karyawan LOKAL hanya berhak makan SIANG.'}
 const previous=dup(String(e.NIK),meal);if(previous){setResult(`SUDAH TERCATAT • ${e.Nama} sudah mengambil sesi ${meal}.`,'no');beep('dup');showModal(e,token,false,`Sudah dikonfirmasi pada ${new Date(previous.Timestamp).toLocaleTimeString('id-ID')}.`,'SUDAH MENGAMBIL',true);return}
 if(!allowed){addRejected(e,token,msg);setResult(`DITOLAK • ${e.Nama} • ${msg}`,'no');beep('err')}else setResult(`IDENTITAS VALID • ${e.Nama} • Menunggu konfirmasi vendor.`,'ok');
 showModal(e,token,allowed,msg,reason);
}
function closeModal(){clearTimeout(holdTimer);holdTimer=null;$('confirmHold').classList.remove('holding');$('confirmHold').querySelector('.progress').style.width='0';pending=null;$('confirmModal').classList.add('hidden')}
function commit(){if(!pending?.allowed)return;const p=pending;if(dup(String(p.e.NIK),p.meal)){closeModal();setResult('Transaksi sudah tercatat sebelumnya.','no');beep('dup');return}
 const row={LogID:crypto.randomUUID?crypto.randomUUID():'L'+Date.now()+Math.random(),Timestamp:stamp(),WorkDate:today(),MealSlot:p.meal,QRToken:p.token,NIK:String(p.e.NIK),Nama:p.e.Nama,Kategori:p.e.Kategori,Decision:'DIIZINKAN',Alasan:'Dikonfirmasi vendor sebelum makanan diserahkan.',Petugas:$('operator').value.trim(),SyncStatus:'LOKAL'};
 logs.push(row);localStorage.setItem(KEY_LOG,JSON.stringify(logs));closeModal();render();setResult(`BERHASIL • ${row.Nama} • NIK ${row.NIK} • ${row.MealSlot}`,'ok');beep('ok');navigator.vibrate?.([90,50,90]);
}
function stopHold() {clearTimeout(holdTimer);holdTimer=null;$('confirmHold').classList.remove('holding');$('confirmHold').querySelector('.progress').style.width='0'}
$('confirmHold').addEventListener('pointerdown',e=>{if(!pending?.allowed)return;e.preventDefault();stopHold();$('confirmHold').classList.add('holding');holdTimer=setTimeout(commit,1000)});
['pointerup','pointerleave','pointercancel'].forEach(ev=>$('confirmHold').addEventListener(ev,stopHold));
$('closeModal').onclick=closeModal;$('cancelPending').onclick=closeModal;
function parseCSV(text){const rows=[];let row=[],field='',quoted=false;for(let i=0;i<text.length;i++){const c=text[i],n=text[i+1];if(quoted){if(c==='"'&&n==='"'){field+='"';i++}else if(c==='"')quoted=false;else field+=c}else if(c==='"')quoted=true;else if(c===','){row.push(field);field=''}else if(c==='\n'){row.push(field);rows.push(row);row=[];field=''}else if(c!=='\r')field+=c}if(field.length||row.length){row.push(field);rows.push(row)}const headers=(rows.shift()||[]).map(x=>x.trim().replace(/^\uFEFF/,''));return rows.filter(r=>r.some(v=>v.trim())).map(r=>Object.fromEntries(headers.map((h,i)=>[h,(r[i]||'').trim()])))}
$('importMaster').onclick=async()=>{const f=$('masterFile').files[0];if(!f){toast('Pilih file master CSV dari GA.');return}try{const rows=parseCSV(await f.text()),required=['NIK','Nama','Kategori','QRToken'];if(!rows.length||!required.every(k=>k in rows[0]))throw Error('Header CSV tidak sesuai.');const n=new Set(),t=new Set();for(const r of rows){if(!r.NIK||!r.QRToken||n.has(r.NIK)||t.has(r.QRToken))throw Error('NIK/token kosong atau duplikat.');n.add(r.NIK);t.add(r.QRToken)}if(!confirm(`Impor ${rows.length} data karyawan ke HP ini? Master lama akan diganti.`))return;employees=rows.map(r=>({NIK:r.NIK,Nama:r.Nama,Jabatan:r.Jabatan||'',Departemen:r.Departemen||'',Kategori:(r.Kategori||'').toUpperCase(),Status:(r.Status||'AKTIF').toUpperCase(),QRToken:r.QRToken}));localStorage.setItem(KEY_EMP,JSON.stringify(employees));render();toast(`Berhasil memuat ${employees.length} data karyawan.`)}catch(e){toast('Gagal impor: '+e.message)}};
function download(name,rows,headers){const q=v=>{const s=String(v??'');return /[",\r\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};const csv=[headers.join(','),...rows.map(r=>headers.map(h=>q(r[h])).join(','))].join('\r\n');const url=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1200)}
$('exportLogs').onclick=()=>download('DSP_MealLog_'+today()+'.csv',logs,['LogID','Timestamp','WorkDate','MealSlot','QRToken','NIK','Nama','Kategori','Decision','Alasan','Petugas','SyncStatus']);
$('exportMaster').onclick=()=>download('DSP_Master_Export.csv',employees,['NIK','Nama','Jabatan','Departemen','Kategori','Status','QRToken']);
$('clearLogs').onclick=()=>{if(confirm('Hapus semua transaksi lokal? Ekspor CSV dahulu untuk arsip.')){logs=[];localStorage.setItem(KEY_LOG,'[]');render();toast('Riwayat lokal dihapus.')}};
$('operator').value=localStorage.getItem(KEY_OP)||'';$('operator').addEventListener('change',()=>localStorage.setItem(KEY_OP,$('operator').value.trim()));
async function startScan(){if(!employees.length){toast('Impor master CSV terlebih dahulu.');showPage('data');return}if(!('BarcodeDetector'in window)){toast('Browser belum mendukung scan QR. Gunakan Chrome Android terbaru atau input manual.');return}try{detector=new BarcodeDetector({formats:['qr_code']});stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'},audio:false});$('video').srcObject=stream;await $('video').play();$('cameraArea').classList.add('active');$('startScan').disabled=true;$('stopScan').disabled=false;$('scanState').textContent='KAMERA AKTIF';scanning=true;scanLoop()}catch{toast('Kamera gagal dibuka. Izinkan kamera dan gunakan HTTPS.')}}
async function scanLoop(){if(!scanning)return;if($('confirmModal').classList.contains('hidden'))try{const codes=await detector.detect($('video'));if(codes.length)processToken(codes[0].rawValue)}catch{}requestAnimationFrame(scanLoop)}
function stopScan(){scanning=false;if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;$('video').srcObject=null;$('cameraArea').classList.remove('active');$('startScan').disabled=false;$('stopScan').disabled=true;$('scanState').textContent='SIAP SCAN'}
$('startScan').onclick=startScan;$('stopScan').onclick=stopScan;
$('checkToken').onclick=()=>{processToken($('tokenInput').value);$('tokenInput').value=''};$('tokenInput').addEventListener('keydown',e=>{if(e.key==='Enter')$('checkToken').click()});
function connection(){const on=navigator.onLine;$('connectionBadge').innerHTML=`<i></i> ${on?'ONLINE':'OFFLINE'}`}
addEventListener('online',connection);addEventListener('offline',connection);
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js').catch(()=>{});
employees=read(KEY_EMP);logs=read(KEY_LOG);render();connection();if(!employees.length)setResult('Master belum dimuat. Buka menu Data dan impor CSV dari GA.','neutral');
