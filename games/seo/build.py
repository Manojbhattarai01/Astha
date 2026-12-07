import html, json, os, re, sys
sys.path.insert(0, os.path.dirname(__file__))
from content import G

bad = 0
for g in G:
    d, t = len(g['desc']), len(g['title'])
    words = len(re.sub(r'<[^>]+>', ' ', g['about']).split())
    flag = '' if 120 <= d <= 160 and t <= 60 else '  <-- CHECK'
    if flag: bad += 1
    print(f"{g['slug']:20} title {t:3}  desc {d:3}  about {words:3} words{flag}")
print(len(G), 'games,', bad, 'to check')

data = json.dumps(G, ensure_ascii=False).replace('</', '<\\/')
page = """<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Game page text</title>
<style>
/* VOICE calm, practical copy desk. IDEA a stack of filled-in admin forms.
   PICTURE each game is one card mirroring the site's admin fields.
   COLOUR white paper, ink, one violet accent from the site. TYPE Inter. LAYOUT single column, sticky search. */
:root{color-scheme:light dark;--bg:light-dark(#f4f3fa,#121320);--card:light-dark(#fff,#1d1f33);--ink:light-dark(#1d1b2e,#ecebf7);--mute:light-dark(#6b6880,#a3a1bb);--line:light-dark(#e4e2ef,#2e3050);--acc:#7b61ff;--field:light-dark(#faf9ff,#171828)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 Inter,system-ui,sans-serif;overflow-x:clip}
header{padding:28px max(5vw,16px) 12px;max-width:820px;margin:0 auto}
h1{font-size:clamp(26px,5vw,38px);line-height:1.1;margin:0 0 6px;text-wrap:balance}
header p{margin:0;color:var(--mute)}
.bar{position:sticky;top:0;z-index:2;background:var(--bg);padding:10px max(5vw,16px);max-width:820px;margin:0 auto;display:flex;gap:8px}
.bar input{flex:1;font:inherit;font-size:16px;padding:11px 14px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--ink)}
.bar select{font:inherit;font-size:16px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--ink);padding:0 10px;max-width:46%}
main{max-width:820px;margin:0 auto;padding:6px max(5vw,16px) 60px;display:flex;flex-direction:column;gap:18px}
.card{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:18px 18px 8px;scroll-margin-top:70px}
.card h2{margin:0;font-size:22px}
.slug{color:var(--mute);font-size:13px;margin-bottom:10px}
.f{border-top:1px solid var(--line);padding:12px 0}
.fh{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:6px}
.fh b{font-size:14px}.fh small{color:var(--mute);font-weight:400}
.v{background:var(--field);border:1px solid var(--line);border-radius:10px;padding:10px 12px;white-space:pre-wrap;overflow-wrap:anywhere;font-size:15px}
.v.code{font:13px/1.5 ui-monospace,Menlo,monospace;max-height:220px;overflow:auto}
button{font:600 14px Inter,system-ui,sans-serif;min-height:40px;padding:0 16px;border-radius:10px;border:0;background:var(--acc);color:#fff;cursor:pointer;flex:none}
button.ok{background:#1f9d6b}
button:focus-visible,input:focus-visible,select:focus-visible{outline:3px solid var(--acc);outline-offset:2px}
details{margin-top:8px}summary{cursor:pointer;color:var(--acc);font-size:14px}
.prev{padding:4px 2px;font-size:15px}.prev h3{font-size:16px;margin:12px 0 4px}.prev ul{padding-left:20px;margin:4px 0}
.empty{color:var(--mute);text-align:center;padding:30px}
</style></head><body>
<header><h1>Text for every game page</h1><p>__N__ games, each with the five admin fields. Tap <b>Copy</b> and paste into the matching box on boardgamess.com.</p></header>
<div class="bar"><input id="q" type="search" placeholder="Search a game…" aria-label="Search games"><select id="jump" aria-label="Jump to game"></select></div>
<main id="list"></main>
<script>
{
const G=__DATA__;
const esc=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const F=[['cat','Category',''],['short','Short description','shown on the game card'],['title','Google title','site name is added automatically'],['desc','Google description',''],['about','About / How to play','HTML — paste as is']];
const list=document.getElementById('list'), q=document.getElementById('q'), jump=document.getElementById('jump');
jump.innerHTML='<option value="">Jump to…</option>'+G.map((g,i)=>`<option value="${i}">${esc(g.name)}</option>`).join('');
function draw(){
  const s=q.value.trim().toLowerCase();
  const rows=G.map((g,i)=>[g,i]).filter(([g])=>!s||(g.name+' '+g.slug+' '+g.cat).toLowerCase().includes(s));
  list.innerHTML=rows.length?rows.map(([g,i])=>`<article class="card" id="g${i}"><h2>${esc(g.name)}</h2><div class="slug">boardgamess.com/game/${esc(g.slug)}</div>`+
    F.map(([k,l,h])=>`<div class="f"><div class="fh"><b>${l} <small>${k==='desc'?g.desc.length+' characters':h}</small></b><button data-i="${i}" data-k="${k}">Copy</button></div><div class="v${k==='about'?' code':''}">${esc(g[k])}</div>${k==='about'?`<details><summary>Preview how it looks</summary><div class="prev">${g.about}</div></details>`:''}</div>`).join('')+'</article>').join('')
    :'<p class="empty">No game matches that search.</p>';
}
list.addEventListener('click',async e=>{
  const b=e.target.closest('button'); if(!b) return;
  const t=G[b.dataset.i][b.dataset.k];
  try{ await navigator.clipboard.writeText(t); }
  catch(_){ const a=document.createElement('textarea'); a.value=t; document.body.appendChild(a); a.select(); try{document.execCommand('copy')}catch(_){} a.remove(); }
  b.textContent='Copied ✓'; b.classList.add('ok'); setTimeout(()=>{b.textContent='Copy';b.classList.remove('ok')},1400);
});
q.addEventListener('input',draw);
jump.addEventListener('change',()=>{ if(jump.value==='') return; q.value=''; draw(); document.getElementById('g'+jump.value).scrollIntoView({behavior:'smooth'}); });
draw();
}
</script></body></html>"""
out = os.path.join(os.path.dirname(__file__), 'index.html')
open(out, 'w').write(page.replace("__DATA__", data).replace("__N__", str(len(G))))
print('wrote', out)
