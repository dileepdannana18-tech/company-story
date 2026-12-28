const scales = new Map([['rupees',1],['lakhs',100000],['crores',10000000]])
export function date(s){
  if(typeof s!=='string') return null
  const iso=s.replace(/^(\d\d)\/(\d\d)\/(\d{4})$/,'$3-$2-$1')
  if(!/^\d{4}-\d\d-\d\d$/.test(iso)||isNaN(Date.parse(iso))) return null
  return new Date(iso).toISOString().startsWith(iso)?iso:null
}
export const fy=y=>y+'-'+String((y+1)%100).padStart(2,'0')
const amount=n=>Number.isFinite(n)&&Number.isSafeInteger(Math.round(n))
function valid(r){
  switch(r.form){
    case 'Accounts':return scales.has(r.unit)&&[r.revenue,r.profit].every(n=>amount(n)&&amount(n*scales.get(r.unit)))
    case 'Annual return':return Number.isInteger(r.shareholders)&&r.shareholders>=0
    case 'Incorporation':return amount(r.capital_inr)&&Array.isArray(r.directors)&&r.directors.every(x=>typeof x==='string')
    case 'Share allotment':return amount(r.raised_inr)&&Number.isInteger(r.shares)
    case 'Director left':case 'Director joined':return typeof r.name==='string'
    case 'Loan registered':case 'Loan repaid':return typeof r.lender==='string'&&amount(r.amount_inr)
    default:return false
  }
}
export function analyse(data){
  if(!Array.isArray(data?.filings)||!data.filings.length) throw Error('No filings available. Check the data file.')
  const rows=[],issues=[],seen=new Map(),accounts=new Map(),directors=new Set()
  const flag=(title,detail,...refs)=>issues.push({title,detail,refs})
  let mixed=false,unsorted=false
  data.filings.forEach((r,i)=>{
    const iso=date(r?.filed),y=Number(String(r?.financial_year).slice(0,4))
    if(!iso||typeof r.id!=='string'||!r.id.trim()||!valid(r)||
      (['Accounts','Annual return'].includes(r.form)&&(!Number.isInteger(y)||fy(y)!==r.financial_year))||
      (r.financial_year!=null&&fy(y)!==r.financial_year)){
      flag('Invalid record','Excluded row '+(i+1)+' from the story. Check its fields and date.',i);return
    }
    mixed ||= iso!==r.filed
    const key=JSON.stringify({...r,filed:iso},Object.keys(r).sort())
    if(seen.has(r.id)){
      const old=seen.get(r.id)
      flag(old.key===key?'Duplicate filing':'Conflicting ID',r.id+' appears twice. Only the first entry counts.',old.i,i);return
    }
    seen.set(r.id,{key,i})
    unsorted ||= iso<rows.at(-1)?.iso
    const year=r.financial_year?y:+iso.slice(0,4)-(+iso.slice(5,7)<4?1:0)
    rows.push({...r,iso,year,i})
  })
  if(!rows.length) throw Error('No valid filings. Check dates, form names, amounts and units.')
  rows.sort((a,b)=>a.iso.localeCompare(b.iso))
  if(mixed||unsorted) flag('Dates and order','Read slash dates as day/month/year. Sorted by filing date within each financial year.')
  const loans=new Map(),units=new Set()
  let first=Infinity,last=-Infinity
  for(const r of rows){
    first=Math.min(first,r.year);last=Math.max(last,r.year)
    if(r.form==='Incorporation')r.directors.forEach(n=>directors.add(n))
    if(r.form==='Director left')directors.delete(r.name)
    if(r.form==='Director joined')directors.add(r.name)
    const loan=JSON.stringify([r.lender,r.amount_inr])
    if(r.form==='Loan repaid')loans.set(loan,r)
    if(r.form==='Loan registered'&&loans.get(loan)?.iso<r.iso)
      flag('Loan dates conflict','Repayment predates registration for the same lender and amount. Both dates retained. No outstanding balance inferred.',loans.get(loan).i,r.i)
    if(r.form!=='Accounts')continue
    units.add(r.unit)
    const old=accounts.get(r.year)
    if(old&&old.note==='Revised'&&r.note!=='Revised'){
      flag('Additional accounts','Kept the explicit revision for FY '+fy(r.year),old.i,r.i);continue
    }
    if(old)flag(r.note==='Revised'?'Revised accounts':'Multiple accounts','FY '+fy(r.year)+' uses '+r.id+' instead of '+old.id+'. Both are available below.',old.i,r.i)
    accounts.set(r.year,{...r,rev:Math.round(r.revenue*scales.get(r.unit)),net:Math.round(r.profit*scales.get(r.unit))})
  }
  if(units.size>1)flag('Mixed units','Converted rupees, lakhs and crores to whole rupees before calculations. Source values remain unchanged.')
  if(last-first>150)throw Error('Dates span more than 150 years. Check the source years.')
  const years=Array.from({length:last-first+1},(_,j)=>{
    const y=first+j,a=accounts.get(y),prev=accounts.get(y-1)
    if(!a)flag('Missing accounts','FY '+fy(y)+' has no accounts. Left a gap and skipped annual comparisons.')
    if(a&&prev?.rev>0&&a.rev<prev.rev*.1){
      a.suspect=true
      flag('Revenue needs verification','FY '+fy(y)+' revenue fell by over 90%. Kept the filed unit ('+a.unit+'). Growth comparisons involving this year are withheld.',prev.i,a.i)
    }
    if(a){
      a.margin=a.rev>0?a.net/a.rev:null
      a.growth=prev?.rev>0&&!a.suspect&&!prev.suspect?a.rev/prev.rev-1:null
    }
    return {y,a,events:[]}
  })
  for(const r of rows)years[r.year-first].events.push(r)
  return {years,issues,rows,directors:[...directors]}
}
