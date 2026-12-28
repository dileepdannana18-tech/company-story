import {analyse,fy} from './model.mjs'
const app=document.querySelector('#app')
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const fmt=n=>n.toLocaleString('en-IN',{maximumFractionDigits:3})
const cash=n=>n==null?'—':(n<0?'−':'')+'₹'+(Math.abs(n)>=1e7?fmt(Math.abs(n)/1e7)+' Cr':Math.abs(n)>=1e5?fmt(Math.abs(n)/1e5)+' L':fmt(Math.abs(n)))
const pct=n=>n==null?'—':(n*100).toFixed(1)+'%'
const when=r=>new Date(r.iso).toLocaleDateString('en-GB',{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'})
const box=`<svg viewBox="0 0 200 150" aria-hidden="true"><defs><g id="parcel" stroke="#133a3c" stroke-width="2" stroke-linejoin="round"><path fill="#9bdebd" d="M0 22 45 0 90 22 45 45Z"/><path fill="#48ae95" d="M0 22 45 45V90L0 67Z"/><path fill="#247971" d="M45 45 90 22V67L45 90Z"/><path fill="#ffeeae" d="M16 14 28 8 73 30V47L61 53V36Z"/><path stroke="#c5f5d7" d="M7 58l16 8m-16-3 10 5"/></g></defs><use href="#parcel" x="8" y="54"/><use href="#parcel" x="99" y="54"/><use href="#parcel" x="54" y="6"/></svg>`
function describe(r,a){
  switch(r.form){
    case 'Incorporation':return 'Incorporated with '+cash(r.capital_inr)+' in capital. Founding directors were '+esc(r.directors.join(' and '))+'.'
    case 'Annual return':return r.shareholders+' shareholders reported.'
    case 'Accounts':return (a.i!==r.i?'Superseded · ':r.note==='Revised'?'Revised · ':'')+fmt(r.revenue)+' '+r.unit+' revenue, '+fmt(Math.abs(r.profit))+' '+r.unit+(r.profit<0?' loss.':' profit.')+(a.suspect?' Verify unit.':'')
    case 'Share allotment':return 'Raised '+cash(r.raised_inr)+' through '+fmt(r.shares)+' shares.'
    case 'Director joined':return esc(r.name)+' joined the board.'
    case 'Director left':return esc(r.name)+' left the board.'
    default:return esc(r.form)+' · '+cash(r.amount_inr)+' · '+esc(r.lender)
  }
}
function render(data){
 const {rows,issues,years,directors}=analyse(data)
 const ref=i=>`<a class="ref" href="#r${i}">${esc(data.filings[i]?.id || ('Row '+(i+1)))} ↗</a>`
 const filed=years.filter(t=>t.a),latest=filed.at(-1),a=latest?.a,inc=rows.find(r=>r.form==='Incorporation')
 const firstGain=filed.find(t=>t.a.net>0),lastLoss=filed.filter(t=>t.a.net<0).at(-1)
 const summary=[firstGain?'First reported profit in FY '+fy(firstGain.y)+'.':'',lastLoss?'The latest reported loss was '+cash(-lastLoss.a.net)+' in FY '+fy(lastLoss.y)+'.':'',a?'By FY '+fy(latest.y)+', revenue reached '+cash(a.rev)+' with a '+pct(a.margin)+' net margin.':'No accounts available.'].join(' ')
 const stat=(label,value)=>`<div><small>${label}</small><b>${value}</b></div>`
 app.innerHTML=`<section class="hero"><div class="intro"><div><small>COMPANY STORY &nbsp; / &nbsp; ${inc?'INCORPORATED '+when(inc).toUpperCase():'FILINGS'}</small>
 <h1>${esc(typeof data.company==='string'?data.company:'Unnamed company')}</h1><p>${summary}</p></div>${box}</div>
 <div class="stats">${stat('Revenue · '+(latest?'FY '+fy(latest.y):'—'),cash(a?.rev))}${stat('Net profit',cash(a?.net))}${stat('Net margin',pct(a?.margin))}</div></section>
 <section id="performance"><div class="head"><h2>Financial performance</h2><div class="switch"><button id="rev">Revenue</button><button id="net">Net profit</button></div></div>
 <div class="plot"><div><small>₹ lakh · Financial year ending March</small><div id="bars"></div></div><aside id="detail" aria-live="polite"></aside></div>
 <div class="legend">Select a year for details &nbsp; · &nbsp; — Missing or unavailable &nbsp; · &nbsp; ⚠ Check unit &nbsp; · &nbsp; L = lakh, Cr = crore</div>
 ${filed.filter(t=>t.a.suspect).map(t=>`<a class="alert" href="#checks">⚠ &nbsp; FY ${fy(t.y)} reports ${cash(t.a.rev)} in revenue. The unit may be wrong. See data checks →</a>`).join('')}</section>
 <section id="story"><h2>Year by year</h2><p>Directors at last filing · ${esc(directors.join(', ')||'Unknown')}</p>
 ${years.map(({y,a,events})=>`<details><summary>FY ${fy(y)} <span>${a?(a.suspect?'Verify unit · ':'')+(a.net<0?'Loss ':'Profit ')+cash(Math.abs(a.net)):'Accounts unavailable'}</span></summary>
 ${events.map(r=>`<article><time>${when(r)}</time><div>${describe(r,a)}</div>${ref(r.i)}</article>`).join('')||'No events filed.'}</details>`).join('')}</section>
 <section id="checks"><h2>Data checks <em>${issues.length}</em></h2><p>${data.filings.length} source rows · ${rows.length} distinct usable filings · ${filed.length} years with accounts</p>
 <div class="grid">${issues.map(x=>`<div><strong>${x.title}</strong><p>${esc(x.detail)}</p>${x.refs.map(ref).join(' ')}</div>`).join('')}</div></section>
 <section id="sources"><h2>Original filings</h2><p>In source order, including duplicates and revisions.</p><div id="records"></div><button id="more">Show more filings</button></section>`
 let count=0
 const more=document.querySelector('#more')
 function append(){
 const batch=data.filings.slice(count,count+25)
 document.querySelector('#records').insertAdjacentHTML('beforeend',batch.map(r=>`<details id="r${count++}"><summary>${esc(r?.id??'Unknown')} · ${esc(r?.form??'Invalid')} <span>${esc(r?.filed??'—')}</span></summary><pre>${esc(JSON.stringify(r,null,2))}</pre></details>`).join(''))
 more.hidden=count>=data.filings.length
 }
 append();more.onclick=append
 function reveal(){
 const id=location.hash.slice(1)
 if(!/^r\d+$/.test(id)||Number(id.slice(1))>=data.filings.length)return
 while(count<=Number(id.slice(1)))append()
 const el=document.getElementById(id)
 if(el){el.open=true;el.scrollIntoView()}
 }
 window.onhashchange=reveal
 app.onclick=e=>{if(e.target.matches('.ref')&&e.target.hash===location.hash)reveal()}
 let metric='rev',selected=latest||years.at(-1)
 function draw(){
 for(const key of ['rev','net']){
 const btn=document.getElementById(key)
 btn.setAttribute('aria-pressed',key===metric)
 btn.onclick=()=>{metric=key;draw()}
 }
 const values=years.map(t=>(t.a?.[metric]??0)/1e5)
 const hi=Math.max(1,...values),lo=Math.min(0,...values),scale=145/(hi-lo),zero=30+hi*scale
 const bars=document.querySelector('#bars')
 bars.innerHTML=years.map((t,j)=>{
 const v=values[j],h=v?Math.max(3,Math.abs(v)*scale):0
 return `<button aria-label="FY ${fy(t.y)}, ${t.a?fmt(v)+' lakh':'unavailable'}" aria-pressed="${selected===t}"><i style="top:${zero}px"></i><b style="top:${v>=0?zero-h-22:zero+h+2}px">${t.a?fmt(v):'—'}</b><u class="${t.a?.suspect?'warn':v<0?'loss':''}" style="height:${h}px;top:${v>=0?zero-h:zero}px"></u><span>${t.a?.suspect?'⚠ ':''}’${String(t.y+1).slice(-2)}</span></button>`
 }).join('')
 Array.from(bars.children).forEach((btn,i)=>btn.onclick=()=>{selected=years[i];draw();bars.children[i].focus({preventScroll:true})})
 const {a,y}=selected
 const previous=years.find(t=>t.y===y-1)?.a
 const reason=a?.suspect||previous?.suspect?'Check the flagged revenue before comparing years.':
   !previous?'No prior-year accounts available.':'Prior revenue must be positive.'
 document.querySelector('#detail').innerHTML=`<strong>FY ${fy(y)}</strong>${a?stat('Revenue',cash(a.rev))+stat('Net profit',cash(a.net))+stat('Margin',pct(a.margin))+stat('Revenue YoY',pct(a.growth))+ref(a.i)+(a.growth==null?'<p>Growth unavailable. '+reason+'</p>':''):'<p>No accounts filed in this dataset.</p>'}`
 }
 draw();reveal()
}
fetch('./data/filings.json').then(r=>r.json()).then(render).catch(e=>{app.textContent='Unable to display the company story. '+e.message})
