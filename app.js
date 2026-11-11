const $ = id => document.getElementById(id);
const DB_EMP='dsp_mc_employees_v1', DB_LOG='dsp_mc_logs_v1';
let employees=[], logs=[], stream=null, detector=null, scanning=false, lastScan='', lastScanAt=0;

function readStore(){
 try{employees=JSON.parse(localStorage.getItem(DB_EMP)||'[]')}catch{employees=[]}
 try{logs=JSON.parse(localStorage.getItem(DB_LOG)||'[]')}catch{logs=[]}
}
function saveEmp(){localStorage.setItem(DB_EMP,JSON.stringify(employees));render()}
function saveLogs(){localStorage.setItem(DB_LOG,JSON.stringify(logs));render()}
function today(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
function stamp(){return new Date().toISOString()}
function localStamp(iso){return new Date(iso).toLocaleString('id-ID',{hour12:false})}
function toast(s){$('toast').innerHTML=`<div class="status warn">${esc(s)}</div>`;setTimeout(()=>{$('toast').innerHTML=''},3500)}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function render(){
 $('empCount').textContent=employees.filter(e=>String(e.Status||'AKTIF').toUpperCase()==='AKTIF').length;
 const t=logs.filter(x=>x.WorkDate===today());
 $('todayCount').textContent=t.length;
 $('validCount').textContent=t.filter(x=>x.Decision==='DIIZINKAN').length;
 $('deniedCount').textContent=t.filter(x=>x.Decision!=='DIIZINKAN').length;
 $('recentRows').innerHTML=logs.slice(-12).reverse().map(x=>`<tr><td>${esc(localStamp(x.Timestamp))}</td><td>${esc(x.NIK)}</td><td>${esc(x.MealSlot)}</td><td>${esc(x.Decision)}</td></tr>`).join('')||'<tr><td colspan="4">Belum ada transaksi.</td></tr>';
}
function setResult(text,kind=''){ $('result').className='status '+kind; $('result').textContent=text; }
function processToken(raw){
 const token=String(raw||'').trim();
 if(!token){setResult('Token QR kosong.','no');return}
 const e=employees.find(x=>String(x.QRToken||'').trim()===token);
 const meal=$('meal').value, date=today(), timestamp=stamp();
 let decision='DITOLAK', reason='', nik='', name='', category='';
 if(!e){reason='QR tidak terdaftar pada master perangkat.'}
 else{
   nik=String(e.NIK||'').trim();name=String(e.Nama||'').trim();category=String(e.Kategori||'').trim().toUpperCase();
   const status=String(e.Status||'AKTIF').trim().toUpperCase();
   if(!nik){reason='NIK belum diisi di master.'}
   else if(status!=='AKTIF'){reason='Status karyawan tidak aktif.'}
   else if(!['LOKAL','NONLOKAL'].includes(category)){reason='Kategori harus LOKAL atau NONLOKAL.'}
   else if(category==='LOKAL' && meal!=='SIANG'){reason='Karyawan LOKAL hanya berhak makan SIANG.'}
   else if(logs.some(x=>x.NIK===nik&&x.WorkDate===date&&x.MealSlot===meal&&x.Decision==='DIIZINKAN')){reason='Sudah tercatat menerima makan pada sesi ini hari ini.'}
   else {decision='DIIZINKAN';reason='Hak makan sesuai aturan.'}
 }
 const log={LogID:crypto.randomUUID?crypto.randomUUID():('L'+Date.now()+Math.random().toString(16).slice(2)),Timestamp:timestamp,WorkDate:date,MealSlot:meal,QRToken:token,NIK:nik,Nama:name,Kategori:category,Decision:decision,Alasan:reason,Petugas:$('operator').value.trim(),SyncStatus:'LOKAL'};
 logs.push(log);saveLogs();
 setResult(`${decision}\n${name?name+' • ':''}${nik?('NIK '+nik+' • '):''}${category?category+' • ':''}${reason}`,decision==='DIIZINKAN'?'ok':'no');
 $('tokenInput').value='';
 if(navigator.vibrate) navigator.vibrate(decision==='DIIZINKAN'?[100]:[250,100,250]);
}
function parseCSV(text){
 const rows=[];let row=[],field='',quoted=false;
 for(let i=0;i<text.length;i++){const c=text[i],n=text[i+1];
  if(quoted){if(c==='"'&&n==='"'){field+='"';i++}else if(c==='"'){quoted=false}else field+=c}
  else if(c==='"')quoted=true;
  else if(c===','){row.push(field);field=''}
  else if(c==='\n'){row.push(field);rows.push(row);row=[];field=''}
  else if(c!=='\r')field+=c;
 }
 if(field.length||row.length){row.push(field);rows.push(row)}
 if(!rows.length)return [];
 const headers=rows.shift().map(h=>h.trim().replace(/^\uFEFF/,''));
 return rows.filter(r=>r.some(v=>v.trim()!=='')).map(r=>Object.fromEntries(headers.map((h,i)=>[h,(r[i]||'').trim()])));
}
function csvEscape(v){const s=String(v??'');return /[",\r\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s}
function downloadCSV(filename, rows, headers){
 const data=[headers.join(','),...rows.map(r=>headers.map(h=>csvEscape(r[h])).join(','))].join('\r\n');
 const blob=new Blob(['\ufeff'+data],{type:'text/csv;charset=utf-8;'});
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
}
$('checkToken').addEventListener('click',()=>processToken($('tokenInput').value));
$('tokenInput').addEventListener('keydown',e=>{if(e.key==='Enter')processToken(e.target.value)});
$('importMaster').addEventListener('click',async()=>{
 const f=$('masterFile').files[0];if(!f){toast('Pilih file CSV master terlebih dahulu.');return}
 try{
  const rows=parseCSV(await f.text());
  const required=['NIK','Nama','Kategori','QRToken'];
  if(!rows.length||!required.every(k=>Object.keys(rows[0]).includes(k))){toast('Header CSV harus mencakup NIK,Nama,Kategori,QRToken.');return}
  const seen=new Set(),tokens=new Set();
  for(const r of rows){if(!r.NIK||!r.QRToken||seen.has(r.NIK)||tokens.has(r.QRToken)){toast('Gagal: NIK/token kosong atau duplikat.');return}seen.add(r.NIK);tokens.add(r.QRToken)}
  if(!confirm(`Impor ${rows.length} karyawan dan mengganti master lokal di HP ini?`))return;
  employees=rows.map(r=>({NIK:r.NIK,Nama:r.Nama||'',Departemen:r.Departemen||'',Kategori:(r.Kategori||'').toUpperCase(),Status:(r.Status||'AKTIF').toUpperCase(),QRToken:r.QRToken}));
  saveEmp();toast(`Master berhasil dimuat: ${employees.length} karyawan.`);
 }catch(e){toast('File tidak bisa dibaca. Pastikan format CSV benar.')}
});
$('exportLogs').addEventListener('click',()=>{
 const headers=['LogID','Timestamp','WorkDate','MealSlot','QRToken','NIK','Nama','Kategori','Decision','Alasan','Petugas','SyncStatus'];
 downloadCSV('DSP_MealLog_'+today()+'.csv',logs,headers);
});
$('exportMaster').addEventListener('click',()=>{
 const headers=['NIK','Nama','Departemen','Kategori','Status','QRToken'];
 downloadCSV('DSP_Master_Export.csv',employees,headers);
});
$('clearLogs').addEventListener('click',()=>{
 if(!confirm('Hapus seluruh transaksi yang tersimpan di HP ini? Pastikan sudah ekspor dan salin file ke GA.'))return;
 logs=[];saveLogs();toast('Transaksi lokal dihapus.');
});
async function startScan(){
 if(!('BarcodeDetector' in window)){toast('Pemindai kamera QR belum didukung browser ini. Gunakan input token manual atau coba Chrome Android terbaru.');return}
 try{
  detector=new BarcodeDetector({formats:['qr_code']});
  stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
  $('video').srcObject=stream;await $('video').play();$('cameraArea').classList.remove('hidden');scanning=true;
  $('startScan').disabled=true;$('stopScan').disabled=false;scanLoop();
 }catch(e){toast('Kamera tidak dapat dibuka. Izinkan akses kamera dan gunakan halaman HTTPS.')}
}
async function scanLoop(){
 if(!scanning)return;
 try{
  const codes=await detector.detect($('video'));
  if(codes.length){const value=codes[0].rawValue;const now=Date.now();if(value!==lastScan||now-lastScanAt>2200){lastScan=value;lastScanAt=now;processToken(value)}}
 }catch(e){}
 requestAnimationFrame(scanLoop);
}
function stopScan(){
 scanning=false;if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}
 $('video').srcObject=null;$('cameraArea').classList.add('hidden');$('startScan').disabled=false;$('stopScan').disabled=true;
}
$('startScan').addEventListener('click',startScan);$('stopScan').addEventListener('click',stopScan);
if('serviceWorker' in navigator && location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js').catch(()=>{});
readStore();render();
if(!employees.length)setResult('Master belum dimuat. GA harus impor master CSV sebelum scan.','warn');
