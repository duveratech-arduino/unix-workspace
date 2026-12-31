// Vá file public/focus-log/index.html: thêm nút "Chèn việc gấp" vào cửa sổ nổi và vào danh sách "Chợt nhớ ra".
// Chạy từ thư mục gốc dự án:  node patch-focus.js
const fs = require('fs');
const P = 'public/focus-log/index.html';
if (!fs.existsSync(P)) { console.log('Không thấy ' + P + '. Hãy mở Terminal ở thư mục gốc dự án (unix-workspace) rồi chạy lại.'); process.exit(1); }
let s = fs.readFileSync(P, 'utf8');
if (s.includes('window.calAsk')) { console.log('File này đã được vá rồi, không cần chạy lại.'); process.exit(0); }
const E = [
 [
  "let blocks=[],day='',cur=null,first=true,curStep='',open={};",
  "let blocks=[],day='',cur=null,first=true,curStep='',open={},fromNote=null;"
 ],
 [
  "function ask(title,minutes){",
  "function ask(title,minutes){fromNote=null;"
 ],
 [
  "adj.push({at:Date.now(),minutes:m,title:t});close();redo();",
  "adj.push({at:Date.now(),minutes:m,title:t});if(fromNote){const n=notes.find(x=>x.id===fromNote);if(n&&!n.done){n.done=true;saveNotes();renderNotes()}fromNote=null}close();redo();"
 ],
 [
  "$('#calAdd').onclick=()=>ask('',45);",
  "$('#calAdd').onclick=()=>ask('',45);window.calAsk=(t,m,id)=>{ask(t,m);fromNote=id||null};"
 ],
 [
  "<small>${new Date(n.at).toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'})}</small><button class=\"x\" data-nx=",
  "<small>${new Date(n.at).toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'})}</small>${n.done?'':'<button class=\"x\" data-ns=\"'+n.id+'\" title=\"Chèn vào lịch như việc gấp\" aria-label=\"Chèn việc gấp\" style=\"font-size:16px\">⚡</button>'}<button class=\"x\" data-nx="
 ],
 [
  "$('#ntList').addEventListener('click',e=>{const b=e.target.closest('[data-nx]');if(b)delNote(b.dataset.nx)});",
  "$('#ntList').addEventListener('click',e=>{const s=e.target.closest('[data-ns]');if(s){const n=notes.find(x=>x.id===s.dataset.ns);if(n&&window.calAsk)window.calAsk(n.text,45,n.id);return}const b=e.target.closest('[data-nx]');if(b)delNote(b.dataset.nx)});"
 ],
 [
  "x.onclick=()=>delNote(n.id);",
  "x.onclick=()=>delNote(n.id);const u=d.createElement('button');u.textContent='⚡';u.title='Chèn vào lịch như việc gấp';u.onclick=()=>window.calAsk&&window.calAsk(n.text,45,n.id);"
 ],
 [
  "r.append(ok,t,x);box.append(r)});",
  "r.append(ok,t,u,x);box.append(r)});"
 ],
 [
  "+'<div id=\"bar\"></div><div id=\"sum\"></div><div id=\"td\"></div>'",
  "+'<button id=\"ug\" type=\"button\" style=\"padding:7px;border-radius:8px;border:1px solid var(--fg);background:transparent;color:var(--fg);font-weight:700;cursor:pointer\">⚡ Chèn việc gấp</button><div id=\"bar\"></div><div id=\"sum\"></div><div id=\"td\"></div>'"
 ],
 [
  "d.getElementById('b').onclick=()=>$('#go').click();",
  "d.getElementById('b').onclick=()=>$('#go').click();d.getElementById('ug').onclick=()=>window.calAsk&&window.calAsk('',45);"
 ],
 [
  "requestWindow({width:310,height:520})",
  "requestWindow({width:310,height:600})"
 ]
];
for (const [a] of E) {
  const n = s.split(a).length - 1;
  if (n !== 1) { console.log('KHÔNG VÁ ĐƯỢC. Đoạn này tìm thấy ' + n + ' chỗ (cần đúng 1):\n' + a + '\nChưa sửa gì cả. Hãy gửi dòng này cho Claude.'); process.exit(1); }
}
fs.copyFileSync(P, 'focus-log.backup.html');
for (const [a, b] of E) s = s.replace(a, () => b);
fs.writeFileSync(P, s);
console.log('Xong. Đã vá ' + E.length + ' chỗ. Bản cũ lưu ở focus-log.backup.html (xoá đi sau khi thử xong).');
