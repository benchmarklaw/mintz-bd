
'use client'
import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'

const CATEGORIES = [
  { id:"founder", label:"Founder / CEO", color:"#E8572A", icon:"🚀" },
  { id:"vc", label:"VC / Investor", color:"#2A7BE8", icon:"💼" },
  { id:"pe", label:"PE Fund Manager", color:"#8B2AE8", icon:"📊" },
  { id:"cfo", label:"CFO / Finance", color:"#2AB5E8", icon:"💰" },
  { id:"legal", label:"In-House Counsel", color:"#E82A72", icon:"⚖️" },
  { id:"banker", label:"Investment Banker", color:"#E8A82A", icon:"🏦" },
  { id:"cto", label:"CTO / Technical", color:"#2AE87B", icon:"💻" },
  { id:"board", label:"Board Member", color:"#7BE82A", icon:"🏛️" },
  { id:"accelerator", label:"Accelerator / Incubator", color:"#E82AB5", icon:"⚡" },
  { id:"lp", label:"LP / Family Office", color:"#A82AE8", icon:"🏠" },
  { id:"corp_dev", label:"Corp Dev / M&A", color:"#2AE8B5", icon:"🔀" },
  { id:"govt", label:"Government / Regulator", color:"#5A8A6A", icon:"🏛️" },
  { id:"academic", label:"Academic / Researcher", color:"#8A6A2A", icon:"🎓" },
  { id:"media", label:"Media / Press", color:"#6A2A8A", icon:"📰" },
  { id:"referral", label:"Referral Source", color:"#2A8A6A", icon:"🤝" },
  { id:"client", label:"Client (Active)", color:"#E83A2A", icon:"⭐" },
  { id:"prospect", label:"Prospect", color:"#E87A2A", icon:"🎯" },
  { id:"alumni", label:"Alumni Network", color:"#6A8A2A", icon:"🎓" },
  { id:"other", label:"Other", color:"#888", icon:"👤" },
]

const DEAL_STAGES = ["None","Intro Made","Meeting Scheduled","Proposal Sent","Engagement Letter","Active Matter","Closed"]
const INTERACTION_TYPES = ["LinkedIn Connect","Email","Call","Coffee/Lunch","Event","Referral","Meeting","Other"]
const BOOKMARKLET = `javascript:(function(){window.open('https://www.linkedin.com/mypreferences/d/download-my-data','_blank');alert('MintzBD Weekly Sync:\\n\\n1. Check Connections only\\n2. Click Request archive\\n3. Wait for LinkedIn email\\n4. Download ZIP and open Connections.csv\\n5. Copy all text and paste into MintzBD Import');})();`

const EMPTY = {
  name:'',title:'',company:'',email:'',phone:'',linked_in:'',location:'',
  category:'other',deal_stage:'None',revenue:'',tags:[],notes:'',
  interactions:[],priority:'medium',
  connected_date:new Date().toISOString().split('T')[0],
  last_contact:new Date().toISOString().split('T')[0],
}

const daysSince = d => d ? Math.floor((Date.now()-new Date(d))/86400000) : 999

function parseLinkedInCSV(text) {
  const lines = text.split('\n').filter(Boolean)
  if (lines.length < 2) return []
  const headers = lines[0].split(',').map(h => h.replace(/"/g,'').trim().toLowerCase())
  return lines.slice(1).map((line, i) => {
    const vals = []; let cur='', inQ=false
    for (let ch of line) {
      if (ch==='"') { inQ=!inQ }
      else if (ch===',' && !inQ) { vals.push(cur.trim()); cur='' }
      else cur += ch
    }
    vals.push(cur.trim())
    const get = k => { const idx=headers.findIndex(h=>h.includes(k)); return idx>=0?(vals[idx]||'').replace(/^"|"$/g,'').trim():'' }
    const name = (get('first')+' '+get('last')).trim()||get('name')
    const connDate = get('connected on')||get('connected')||new Date().toISOString().split('T')[0]
    return {
      id: `li_${Date.now()}_${i}`,
      name, title:get('position')||get('title'),
      company:get('company')||get('organization'),
      email:get('email'), phone:'',
      linked_in:get('url')||get('profile url')||'',
      connected_date:connDate, location:'',
      category:'other', deal_stage:'None', revenue:'',
      tags:[], priority:'medium', notes:'',
      interactions:[{date:connDate,type:'LinkedIn Connect',note:'Imported from LinkedIn'}],
      last_contact:connDate,
    }
  }).filter(c=>c.name&&c.name.trim()!==''&&c.name.trim()!==' ')
}

// ─── STYLES ───
const C = {
  gold:'#C4A97A', goldDim:'#A07848', bg:'#0A0C0F', card:'#0F1419',
  panel:'#13181F', border:'#1E2530', border2:'#252D3A', text:'#E8E4DC',
  muted:'#778', dim:'#445', green:'#2AE87B', blue:'#2A7BE8', red:'#E85040'
}
const font = "'DM Sans','Helvetica Neue',sans-serif"
const base = { fontFamily:font }
const Inp = { width:'100%', background:C.panel, border:`1px solid ${C.border2}`, borderRadius:10, padding:'10px 13px', color:C.text, fontSize:14, boxSizing:'border-box', outline:'none', marginBottom:10, fontFamily:font }
const Sel = { ...Inp }
const Lbl = { fontSize:10, color:C.gold, fontWeight:700, letterSpacing:'0.08em', textTransform:'uppercase', marginBottom:4, display:'block' }
const Sec = { padding:'0 15px 110px' }
const SecH = { fontSize:10, color:C.gold, fontWeight:700, letterSpacing:'0.1em', textTransform:'uppercase', marginBottom:8, marginTop:18 }
const Tag = { display:'inline-block', background:'#1A2230', border:`1px solid ${C.border}`, borderRadius:12, padding:'3px 8px', fontSize:10, color:'#889', marginRight:4, marginBottom:4 }
const Btn = (v='p') => ({ background:v==='p'?`linear-gradient(135deg,${C.gold},${C.goldDim})`:v==='d'?'#3A1510':C.panel, color:v==='p'?'#0A0C0F':v==='d'?C.red:C.gold, border:v==='s'?`1px solid ${C.gold}44`:v==='d'?`1px solid ${C.red}44`:'none', borderRadius:10, padding:'11px 18px', fontWeight:700, fontSize:14, cursor:'pointer', fontFamily:font })
const Tab = a => ({ flex:1, padding:'9px 2px', textAlign:'center', fontSize:11, fontWeight:a?700:400, color:a?C.gold:'#556', background:'none', border:'none', borderBottom:`2px solid ${a?C.gold:'transparent'}`, cursor:'pointer' })
const Box = { background:C.card, border:`1px solid ${C.border}`, borderRadius:12, padding:14, marginBottom:14 }
const Code = { background:'#080B0F', border:`1px solid ${C.border}`, borderRadius:8, padding:'10px 12px', fontSize:11, color:'#7BAACC', fontFamily:'monospace', wordBreak:'break-all', lineHeight:1.6 }
const Row = { display:'flex', justifyContent:'space-between', padding:'9px 0', borderBottom:`1px solid ${C.panel}` }
const Nav = { position:'fixed', bottom:0, left:'50%', transform:'translateX(-50%)', width:'100%', maxWidth:480, background:'#0D1117', borderTop:`1px solid ${C.border}`, display:'flex', zIndex:150 }
const NavBtn = a => ({ flex:1, padding:'10px 4px 14px', display:'flex', flexDirection:'column', alignItems:'center', gap:2, cursor:'pointer', background:'none', border:'none', color:a?C.gold:'#445', fontFamily:font })
const Fab = { position:'fixed', bottom:80, right:16, width:50, height:50, borderRadius:'50%', background:`linear-gradient(135deg,${C.gold},${C.goldDim})`, border:'none', fontSize:22, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', boxShadow:`0 4px 20px ${C.gold}44`, zIndex:200 }
const BackBtn = { background:'none', border:'none', color:C.gold, fontSize:22, cursor:'pointer', marginRight:8, padding:0 }
const Hdr = { background:'linear-gradient(135deg,#0D1117,#111827)', borderBottom:`1px solid ${C.border}`, padding:'13px 16px 10px', position:'sticky', top:0, zIndex:100 }
const Textarea = { ...Inp, minHeight:100, resize:'vertical', marginBottom:0 }
const IntItem = { background:C.panel, border:`1px solid ${C.border}`, borderRadius:8, padding:'9px 11px', marginBottom:7 }
const Chip = (a,color) => ({ background:a?(color||C.gold):C.panel, color:a?'#0A0C0F':'#889', border:`1px solid ${a?(color||C.gold):C.border}`, borderRadius:20, padding:'4px 10px', fontSize:10, fontWeight:a?700:400, cursor:'pointer', whiteSpace:'nowrap', fontFamily:font })
const PRI_COLOR = { high:'#E8572A', medium:'#E8A82A', low:'#2AE87B' }
const PRI_LABEL = { high:'High', medium:'Medium', low:'Low' }

const NEXT_STEP = {
  'None':'👋 Send a warm intro email or invite to a Mintz event. Look for a mutual connection.',
  'Intro Made':'📅 Schedule a 30-min call. Identify their current legal counsel and any near-term financing or M&A timeline.',
  'Meeting Scheduled':'📋 Prepare a tailored briefing. Identify 1-2 specific ways Mintz adds value vs. incumbent counsel.',
  'Proposal Sent':'⏰ Follow up within 5 business days. Offer a client reference call if helpful.',
  'Engagement Letter':'✍️ Finalize terms and get signed. Confirm billing prefs and key contacts.',
  'Active Matter':'⭐ Deliver excellent work and cross-sell. Identify referral opportunities.',
  'Closed':'🔁 Stay in touch quarterly. Look for the next opportunity.',
}

export default function MintzBDCRM() {
  const [contacts, setContacts] = useState([])
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState(false)
  const [syncStatus, setSyncStatus] = useState(null) // 'ok' | 'error' | null
  const [lastSync, setLastSync] = useState(() => { try { return localStorage.getItem('mintz_bd_sync')||null } catch { return null } })
  const [view, setView] = useState('list')
  const [selected, setSelected] = useState(null)
  const [search, setSearch] = useState('')
  const [filterCat, setFilterCat] = useState('all')
  const [filterPri, setFilterPri] = useState('all')
  const [sortBy, setSortBy] = useState('last_contact')
  const [form, setForm] = useState({...EMPTY})
  const [tagInput, setTagInput] = useState('')
  const [noteInput, setNoteInput] = useState('')
  const [intForm, setIntForm] = useState({type:'Call',note:''})
  const [importText, setImportText] = useState('')
  const [importResult, setImportResult] = useState(null)
  const [activeTab, setActiveTab] = useState('profile')
  const [importStep, setImportStep] = useState(1)
  const [copied, setCopied] = useState(false)

  // ─── SUPABASE LOAD ───
  const loadContacts = useCallback(async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase.from('contacts').select('*').order('last_contact', { ascending: false })
      if (error) throw error
      setContacts(data || [])
      setSyncStatus('ok')
    } catch (e) {
      console.error('Load error:', e)
      setSyncStatus('error')
      // Fall back to localStorage
      try { const s = localStorage.getItem('mintz_bd_v2'); if(s) setContacts(JSON.parse(s)) } catch {}
    }
    setLoading(false)
  }, [])

  useEffect(() => { loadContacts() }, [loadContacts])

  // Mirror to localStorage as offline backup
  useEffect(() => { try { localStorage.setItem('mintz_bd_v2', JSON.stringify(contacts)) } catch {} }, [contacts])

  // ─── SUPABASE WRITE HELPERS ───
  const upsertContact = async (contact) => {
    setSyncing(true)
    try {
      const { error } = await supabase.from('contacts').upsert(contact, { onConflict: 'id' })
      if (error) throw error
      setSyncStatus('ok')
    } catch (e) {
      console.error('Save error:', e)
      setSyncStatus('error')
    }
    setSyncing(false)
  }

  const deleteContactDB = async (id) => {
    try {
      const { error } = await supabase.from('contacts').delete().eq('id', id)
      if (error) throw error
    } catch (e) { console.error('Delete error:', e) }
  }

  const cat = id => CATEGORIES.find(c => c.id === id) || CATEGORIES[CATEGORIES.length-1]

  const filtered = contacts.filter(c => {
    const q = search.toLowerCase()
    return (!q || [c.name,c.company,c.title,c.email,...(c.tags||[])].some(v=>(v||'').toLowerCase().includes(q)))
      && (filterCat==='all' || c.category===filterCat)
      && (filterPri==='all' || c.priority===filterPri)
  }).sort((a,b) => {
    if (sortBy==='name') return a.name.localeCompare(b.name)
    if (sortBy==='connected_date') return new Date(b.connected_date||0)-new Date(a.connected_date||0)
    return new Date(b.last_contact||0)-new Date(a.last_contact||0)
  })

  const openDetail = c => { setSelected(c); setView('detail'); setActiveTab('profile') }
  const openEdit = c => { setForm({...c}); setView('edit') }
  const openAdd = () => { setForm({...EMPTY, id:`c_${Date.now()}`}); setView('add') }

  const saveContact = async () => {
    const isNew = view==='add'
    const updated = isNew ? [form,...contacts] : contacts.map(c=>c.id===form.id?form:c)
    setContacts(updated)
    if (!isNew) setSelected(form)
    setView(isNew?'list':'detail')
    await upsertContact(form)
  }

  const delContact = async (id) => {
    setContacts(p=>p.filter(c=>c.id!==id))
    setView('list')
    await deleteContactDB(id)
  }

  const logInt = async () => {
    const today = new Date().toISOString().split('T')[0]
    const u = { ...selected, interactions:[{date:today,...intForm},...(selected.interactions||[])], last_contact:today }
    setContacts(p=>p.map(c=>c.id===selected.id?u:c))
    setSelected(u)
    setIntForm({type:'Call',note:''})
    await upsertContact(u)
  }

  const saveNote = async () => {
    if (!noteInput.trim()) return
    const d = new Date().toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})
    const u = { ...selected, notes:(selected.notes?selected.notes+'\n\n':'')+`[${d}] ${noteInput}` }
    setContacts(p=>p.map(c=>c.id===selected.id?u:c))
    setSelected(u)
    setNoteInput('')
    await upsertContact(u)
  }

  const doImport = async () => {
    const parsed = parseLinkedInCSV(importText)
    if (!parsed.length) { setImportResult({error:true}); return }
    const keys = new Set(contacts.flatMap(c=>[c.linked_in,c.email,c.name].filter(Boolean)))
    const newOnes = parsed.filter(c=>!keys.has(c.linked_in)&&!keys.has(c.email)&&!keys.has(c.name))
    if (newOnes.length > 0) {
      setContacts(p=>[...newOnes,...p])
      // Batch upsert to Supabase
      setSyncing(true)
      try {
        const { error } = await supabase.from('contacts').upsert(newOnes, { onConflict: 'id' })
        if (error) throw error
        setSyncStatus('ok')
      } catch (e) { console.error('Import error:', e); setSyncStatus('error') }
      setSyncing(false)
    }
    const today = new Date().toISOString().split('T')[0]
    setLastSync(today)
    try { localStorage.setItem('mintz_bd_sync', today) } catch {}
    setImportResult({error:false,count:newOnes.length,skipped:parsed.length-newOnes.length})
    setImportStep(3)
  }

  const copyBM = () => {
    navigator.clipboard.writeText(BOOKMARKLET).then(()=>{setCopied(true);setTimeout(()=>setCopied(false),2500)})
  }

  const syncAge = lastSync ? daysSince(lastSync) : null
  const syncDue = syncAge===null||syncAge>=7

  const stats = {
    total:contacts.length,
    high:contacts.filter(c=>c.priority==='high').length,
    active:contacts.filter(c=>c.deal_stage==='Active Matter').length,
    month:contacts.filter(c=>{const d=new Date(c.connected_date),n=new Date();return d.getMonth()===n.getMonth()&&d.getFullYear()===n.getFullYear();}).length,
  }

  const SyncBadge = () => (
    <div style={{display:'flex',alignItems:'center',gap:6,marginBottom:8}}>
      <div style={{width:7,height:7,borderRadius:'50%',background:syncStatus==='ok'?C.green:syncStatus==='error'?C.red:'#555'}}/>
      <span style={{fontSize:10,color:syncStatus==='ok'?C.green:syncStatus==='error'?C.red:'#667',fontWeight:600}}>
        {syncing?'Syncing…':syncStatus==='ok'?'Supabase synced':syncStatus==='error'?'Sync error — using local data':'Connecting…'}
      </span>
    </div>
  )

  // ─── LOADING ───
  if (loading) return (
    <div style={{...base,background:C.bg,minHeight:'100vh',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',color:C.gold}}>
      <div style={{fontSize:24,marginBottom:12}}>⚖️</div>
      <div style={{fontSize:13,fontWeight:700,letterSpacing:'0.12em',textTransform:'uppercase'}}>Mintz BD</div>
      <div style={{fontSize:11,color:C.muted,marginTop:6}}>Loading contacts…</div>
    </div>
  )

  // ─── BOOKMARKLET SETUP ───
  if (view==='bookmarklet') return (
    <div style={{...base,background:C.bg,minHeight:'100vh',color:C.text,maxWidth:480,margin:'0 auto'}}>
      <div style={Hdr}>
        <div style={{display:'flex',alignItems:'center'}}>
          <button style={BackBtn} onClick={()=>setView('list')}>←</button>
          <div><div style={{fontSize:16,fontWeight:700,color:C.text}}>Weekly Sync Setup</div><div style={{fontSize:11,color:C.muted}}>Chrome Bookmarklet · Pixel Fold 9</div></div>
        </div>
      </div>
      <div style={{...Sec,paddingTop:16}}>
        <SyncBadge/>
        <div style={{background:'#0A1520',border:`1px solid ${C.blue}44`,borderRadius:12,padding:14,marginBottom:16}}>
          <div style={{fontSize:12,fontWeight:700,color:'#5AB0E8',marginBottom:6}}>How it works</div>
          <div style={{fontSize:12,color:'#889',lineHeight:1.7}}>Save this as a Chrome bookmark on your Pixel. Every Monday, tap it — it opens LinkedIn's export page in one tap with step-by-step instructions. Paste the CSV here and new contacts sync instantly to Supabase, appearing on all your devices.</div>
        </div>
        <div style={Box}>
          <div style={{width:22,height:22,borderRadius:'50%',background:C.gold,color:'#0A0C0F',fontSize:11,fontWeight:800,display:'flex',alignItems:'center',justifyContent:'center',marginBottom:8}}>1</div>
          <div style={{fontSize:13,fontWeight:700,color:C.text,marginBottom:4}}>Copy the bookmarklet code</div>
          <div style={{fontSize:12,color:C.muted,marginBottom:10}}>A tiny script that opens LinkedIn's export page when tapped.</div>
          <div style={Code}>{BOOKMARKLET}</div>
          <button style={{...Btn(copied?'s':'p'),width:'100%',marginTop:10}} onClick={copyBM}>{copied?'✓ Copied!':'Copy Bookmarklet Code'}</button>
        </div>
        <div style={Box}>
          <div style={{width:22,height:22,borderRadius:'50%',background:C.gold,color:'#0A0C0F',fontSize:11,fontWeight:800,display:'flex',alignItems:'center',justifyContent:'center',marginBottom:8}}>2</div>
          <div style={{fontSize:13,fontWeight:700,color:C.text,marginBottom:8}}>Add to Chrome on Pixel Fold 9</div>
          {['Open Chrome → tap ⋮ → Bookmarks → Add bookmark','Name it: MintzBD Sync','Tap URL field → Select All → Delete → Paste the code','Tap Save'].map((s,i)=>(
            <div key={i} style={{display:'flex',gap:10,marginBottom:8}}>
              <div style={{width:18,height:18,borderRadius:'50%',background:C.border,color:C.gold,fontSize:10,fontWeight:700,display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0,marginTop:2}}>{i+1}</div>
              <div style={{fontSize:12,color:'#AAB',lineHeight:1.6}}>{s}</div>
            </div>
          ))}
        </div>
        <div style={Box}>
          <div style={{width:22,height:22,borderRadius:'50%',background:C.gold,color:'#0A0C0F',fontSize:11,fontWeight:800,display:'flex',alignItems:'center',justifyContent:'center',marginBottom:8}}>3</div>
          <div style={{fontSize:13,fontWeight:700,color:C.text,marginBottom:8}}>Monday routine (~90 sec)</div>
          {['Tap MintzBD Sync bookmark','LinkedIn export page opens → check Connections only','Tap Request archive → LinkedIn emails you a ZIP','Download ZIP → open Connections.csv','Select all → Copy','Paste into MintzBD Import → contacts sync to all devices'].map((s,i)=>(
            <div key={i} style={{display:'flex',gap:10,marginBottom:8}}>
              <div style={{color:C.gold,fontSize:12,fontWeight:700,minWidth:16}}>{i+1}.</div>
              <div style={{fontSize:12,color:'#AAB',lineHeight:1.6}}>{s}</div>
            </div>
          ))}
        </div>
        <div style={{...Box,background:C.panel}}>
          <div style={{fontSize:10,fontWeight:700,color:C.gold,letterSpacing:'0.07em',textTransform:'uppercase',marginBottom:6}}>Direct URL (alternative)</div>
          <div style={Code}>https://www.linkedin.com/mypreferences/d/download-my-data</div>
        </div>
        <button style={{...Btn(),width:'100%',padding:14}} onClick={()=>{setImportStep(1);setImportResult(null);setImportText('');setView('import')}}>⬆ Go to Import</button>
      </div>
      <div style={Nav}>
        {[['🏠','Contacts','list'],['⬆','Import','import'],['⚙','Sync Setup','bookmarklet']].map(([ic,lb,v])=>(
          <button key={v} style={NavBtn(view===v)} onClick={()=>setView(v)}>
            <span style={{fontSize:18}}>{ic}</span><span style={{fontSize:9,letterSpacing:'0.05em',textTransform:'uppercase',fontWeight:600}}>{lb}</span>
          </button>
        ))}
      </div>
    </div>
  )

  // ─── IMPORT ───
  if (view==='import') return (
    <div style={{...base,background:C.bg,minHeight:'100vh',color:C.text,maxWidth:480,margin:'0 auto'}}>
      <div style={Hdr}>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:10}}>
          <div style={{display:'flex',alignItems:'center'}}>
            <button style={BackBtn} onClick={()=>{setView('list');setImportStep(1);setImportResult(null);setImportText('')}}>←</button>
            <div><div style={{fontSize:16,fontWeight:700,color:C.text}}>LinkedIn Sync</div><div style={{fontSize:11,color:C.muted}}>Step {importStep} of 3</div></div>
          </div>
          <button onClick={()=>setView('bookmarklet')} style={{background:C.panel,border:`1px solid ${C.gold}33`,borderRadius:8,padding:'6px 10px',color:C.gold,fontSize:10,fontWeight:700,cursor:'pointer',fontFamily:font}}>⚙ Bookmarklet</button>
        </div>
        <div style={{background:C.border,borderRadius:4,height:3}}>
          <div style={{background:C.gold,borderRadius:4,height:3,width:`${(importStep/3)*100}%`,transition:'width 0.3s'}}/>
        </div>
      </div>
      <div style={{...Sec,paddingTop:16}}>
        {importStep===1&&<>
          <div style={{fontSize:15,fontWeight:700,color:C.text,marginBottom:4}}>Step 1: Export from LinkedIn</div>
          <div style={{fontSize:13,color:C.muted,marginBottom:14}}>Open LinkedIn's data export and download your Connections CSV.</div>
          <a href="https://www.linkedin.com/mypreferences/d/download-my-data" target="_blank" rel="noopener noreferrer"
            style={{display:'block',background:'linear-gradient(135deg,#0A3A6A,#0A2A4A)',border:`1px solid ${C.blue}44`,borderRadius:12,padding:16,textDecoration:'none',marginBottom:16}}>
            <div style={{fontSize:13,fontWeight:700,color:'#5AB0E8',marginBottom:4}}>🔗 Open LinkedIn Data Export →</div>
            <div style={{fontSize:11,color:'#667'}}>Tap to open in browser</div>
          </a>
          {[['Check',"'Connections' only"],['Tap',"'Request archive'"],['Wait','for LinkedIn email (usually minutes)'],['Download','ZIP → open Connections.csv'],['Select all & copy','the full CSV text']].map(([b,r],i)=>(
            <div key={i} style={{display:'flex',gap:10,marginBottom:10,alignItems:'flex-start'}}>
              <div style={{width:22,height:22,borderRadius:'50%',background:`${C.gold}22`,color:C.gold,fontSize:11,fontWeight:800,display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>{i+1}</div>
              <div style={{fontSize:13,color:'#BBC',lineHeight:1.6}}><strong style={{color:C.gold}}>{b}</strong> {r}</div>
            </div>
          ))}
          <button style={{...Btn(),width:'100%',padding:14,marginTop:8}} onClick={()=>setImportStep(2)}>I have the CSV text →</button>
        </>}
        {importStep===2&&<>
          <div style={{fontSize:15,fontWeight:700,color:C.text,marginBottom:4}}>Step 2: Paste Connections CSV</div>
          <div style={{fontSize:13,color:C.muted,marginBottom:12}}>Paste the full contents of Connections.csv. Duplicates are skipped. New contacts sync to all devices instantly.</div>
          <textarea style={{...Textarea,minHeight:200,marginBottom:12,fontSize:12}} autoFocus
            placeholder={'First Name,Last Name,Email Address,Company,Position,Connected On\n"Jane","Smith","j@co.com","Acme","CEO","2026-01-15"'}
            value={importText} onChange={e=>setImportText(e.target.value)}/>
          {importResult?.error&&<div style={{background:'#3A1510',border:`1px solid ${C.red}44`,borderRadius:10,padding:12,marginBottom:12,color:C.red,fontSize:13}}>⚠ No contacts found. Copy the full CSV including the header row.</div>}
          <div style={{display:'flex',gap:8}}>
            <button style={{...Btn('s'),flex:1}} onClick={()=>setImportStep(1)}>‹ Back</button>
            <button style={{...Btn(),flex:2,opacity:syncing?0.7:1}} onClick={doImport} disabled={syncing}>{syncing?'Syncing…':'Import Contacts →'}</button>
          </div>
        </>}
        {importStep===3&&importResult&&!importResult.error&&<>
          <div style={{textAlign:'center',padding:'28px 0'}}>
            <div style={{fontSize:52,marginBottom:12}}>✅</div>
            <div style={{fontSize:22,fontWeight:800,color:C.green,marginBottom:6}}>Sync Complete!</div>
            <div style={{fontSize:14,color:'#BBC',marginBottom:4}}>{importResult.count} new contact{importResult.count!==1?'s':''} added</div>
            {importResult.skipped>0&&<div style={{fontSize:12,color:'#556'}}>{importResult.skipped} duplicate{importResult.skipped!==1?'s':''} skipped</div>}
            <div style={{fontSize:11,color:C.dim,marginTop:8}}>Synced to Supabase — available on all devices</div>
          </div>
          <div style={{background:'#0A1A10',border:`1px solid ${C.green}33`,borderRadius:12,padding:14,marginBottom:16}}>
            <div style={{fontSize:12,fontWeight:700,color:C.green,marginBottom:6}}>Next sync: in 7 days</div>
            <div style={{fontSize:12,color:'#667'}}>Tap MintzBD Sync bookmark in Chrome next Monday. New contacts appear on your phone, laptop, and any other device automatically.</div>
          </div>
          <button style={{...Btn(),width:'100%',padding:14}} onClick={()=>{setView('list');setImportStep(1);setImportResult(null);setImportText('')}}>View My Contacts</button>
        </>}
      </div>
      <div style={Nav}>
        {[['🏠','Contacts','list'],['⬆','Import','import'],['⚙','Sync Setup','bookmarklet']].map(([ic,lb,v])=>(
          <button key={v} style={NavBtn(view===v)} onClick={()=>setView(v)}>
            <span style={{fontSize:18}}>{ic}</span><span style={{fontSize:9,letterSpacing:'0.05em',textTransform:'uppercase',fontWeight:600}}>{lb}</span>
          </button>
        ))}
      </div>
    </div>
  )

  // ─── DETAIL ───
  if (view==='detail'&&selected) {
    const c=selected; const ct=cat(c.category)
    return (
      <div style={{...base,background:C.bg,minHeight:'100vh',color:C.text,maxWidth:480,margin:'0 auto'}}>
        <div style={Hdr}>
          <div style={{display:'flex',alignItems:'center',marginBottom:10}}>
            <button style={BackBtn} onClick={()=>setView('list')}>←</button>
            <div style={{flex:1}}>
              <div style={{fontSize:17,fontWeight:700,color:C.text}}>{c.name}</div>
              <div style={{fontSize:12,color:C.muted}}>{c.title}{c.title&&c.company?' · ':''}{c.company}</div>
            </div>
            <button style={{background:'none',border:`1px solid ${C.gold}44`,borderRadius:8,padding:'6px 11px',color:C.gold,fontSize:12,cursor:'pointer',fontFamily:font}} onClick={()=>openEdit(c)}>Edit</button>
          </div>
          <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
            <span style={{background:ct.color+'22',color:ct.color,border:`1px solid ${ct.color}44`,borderRadius:12,padding:'2px 9px',fontSize:10,fontWeight:600}}>{ct.icon} {ct.label}</span>
            <span style={{background:PRI_COLOR[c.priority]+'22',color:PRI_COLOR[c.priority],border:`1px solid ${PRI_COLOR[c.priority]}44`,borderRadius:12,padding:'2px 9px',fontSize:10,fontWeight:600}}>{PRI_LABEL[c.priority]} Priority</span>
            <span style={{background:C.panel,color:'#889',border:`1px solid ${C.border}`,borderRadius:12,padding:'2px 9px',fontSize:10,fontWeight:600}}>{c.deal_stage||'None'}</span>
          </div>
        </div>
        <div style={{display:'flex',background:'#0D1117',borderBottom:`1px solid ${C.border}`,position:'sticky',top:97,zIndex:90}}>
          {['profile','notes','interactions','intel'].map(t=><button key={t} style={Tab(activeTab===t)} onClick={()=>setActiveTab(t)}>{t.charAt(0).toUpperCase()+t.slice(1)}</button>)}
        </div>
        <div style={Sec}>
          {activeTab==='profile'&&<>
            <div style={SecH}>Contact Info</div>
            {[['Email',c.email,`mailto:${c.email}`],['Phone',c.phone,`tel:${c.phone}`],['LinkedIn',c.linked_in,c.linked_in?.startsWith('http')?c.linked_in:`https://${c.linked_in}`],['Location',c.location,null],['Connected',c.connected_date,null],['Last Contact',c.last_contact,null]].filter(([,v])=>v).map(([l,v,href])=>(
              <div key={l} style={Row}><span style={{fontSize:12,color:'#556'}}>{l}</span>{href?<a href={href} style={{fontSize:13,color:C.gold,textDecoration:'none',fontWeight:500}}>{v}</a>:<span style={{fontSize:13,color:C.text,fontWeight:500,textAlign:'right',maxWidth:'60%'}}>{v}</span>}</div>
            ))}
            {c.revenue&&<><div style={SecH}>Business</div><div style={Row}><span style={{fontSize:12,color:'#556'}}>Revenue / AUM</span><span style={{fontSize:13,color:C.text,fontWeight:500}}>{c.revenue}</span></div></>}
            {(c.tags||[]).length>0&&<><div style={SecH}>Tags</div><div>{c.tags.map(t=><span key={t} style={Tag}>{t}</span>)}</div></>}
            <div style={{marginTop:20,display:'flex',gap:8}}>
              <button style={{...Btn('s'),flex:1}} onClick={()=>openEdit(c)}>✏️ Edit</button>
              <button style={Btn('d')} onClick={()=>{if(window.confirm('Delete this contact?'))delContact(c.id)}}>🗑</button>
            </div>
          </>}
          {activeTab==='notes'&&<>
            <div style={SecH}>Personal Notes</div>
            <div style={{background:C.panel,border:`1px solid ${C.border}`,borderRadius:12,padding:14,fontSize:13,color:'#BBC',lineHeight:1.8,minHeight:60,whiteSpace:'pre-wrap'}}>
              {c.notes||<span style={{color:C.dim}}>No notes yet — add family info, interests, referral history, deal context…</span>}
            </div>
            <div style={SecH}>Add Note</div>
            <textarea style={{...Textarea,minHeight:90,marginBottom:10}} placeholder="Kids, spouse, pets, hobbies, how you met, key context…" value={noteInput} onChange={e=>setNoteInput(e.target.value)}/>
            <button style={{...Btn(),width:'100%'}} onClick={saveNote}>Save Note</button>
          </>}
          {activeTab==='interactions'&&<>
            <div style={SecH}>Log Interaction</div>
            <select style={Sel} value={intForm.type} onChange={e=>setIntForm(p=>({...p,type:e.target.value}))}>
              {INTERACTION_TYPES.map(t=><option key={t}>{t}</option>)}
            </select>
            <input style={Inp} placeholder="Notes…" value={intForm.note} onChange={e=>setIntForm(p=>({...p,note:e.target.value}))}/>
            <button style={{...Btn(),width:'100%',marginBottom:14}} onClick={logInt}>Log Interaction</button>
            <div style={SecH}>History ({(c.interactions||[]).length})</div>
            {!(c.interactions||[]).length&&<div style={{color:C.dim,fontSize:13}}>No interactions logged yet.</div>}
            {(c.interactions||[]).map((item,i)=>(
              <div key={i} style={IntItem}>
                <div style={{display:'flex',justifyContent:'space-between',marginBottom:4}}>
                  <span style={{fontSize:12,fontWeight:700,color:C.gold}}>{item.type}</span>
                  <span style={{fontSize:11,color:'#556'}}>{item.date}</span>
                </div>
                {item.note&&<div style={{fontSize:13,color:'#BBC'}}>{item.note}</div>}
              </div>
            ))}
          </>}
          {activeTab==='intel'&&<>
            <div style={SecH}>BD Intelligence</div>
            <div style={{background:'#0F1922',border:`1px solid ${C.border}`,borderRadius:12,padding:14}}>
              {[['Category',cat(c.category).label],['Deal Stage',c.deal_stage],['Priority',PRI_LABEL[c.priority]],['Revenue',c.revenue||'Unknown'],['Days Since Contact',daysSince(c.last_contact)+'d'],['Total Interactions',(c.interactions||[]).length]].map(([l,v])=>(
                <div key={l} style={Row}><span style={{fontSize:12,color:'#556'}}>{l}</span><span style={{fontSize:13,color:C.text,fontWeight:500}}>{v}</span></div>
              ))}
            </div>
            <div style={SecH}>Suggested Next Step</div>
            <div style={{background:'#0F1922',border:`1px solid ${C.border}`,borderRadius:12,padding:14,fontSize:13,color:'#BBC',lineHeight:1.7}}>
              {NEXT_STEP[c.deal_stage]||NEXT_STEP['None']}
            </div>
          </>}
        </div>
      </div>
    )
  }

  // ─── ADD / EDIT ───
  if (view==='add'||view==='edit') return (
    <div style={{...base,background:C.bg,minHeight:'100vh',color:C.text,maxWidth:480,margin:'0 auto'}}>
      <div style={Hdr}>
        <div style={{display:'flex',alignItems:'center'}}>
          <button style={BackBtn} onClick={()=>setView(view==='add'?'list':'detail')}>←</button>
          <div style={{fontSize:16,fontWeight:700,color:C.text}}>{view==='add'?'Add Contact':'Edit Contact'}</div>
        </div>
      </div>
      <div style={{...Sec,paddingTop:14}}>
        {[['Name','name','Full name'],['Title','title','Job title'],['Company','company','Company / Firm'],['Email','email','Email address'],['Phone','phone','Phone number'],['LinkedIn','linked_in','linkedin.com/in/...'],['Location','location','City, State'],['Revenue','revenue','Revenue, stage, or AUM']].map(([label,key,ph])=>(
          <div key={key}><label style={Lbl}>{label}</label><input style={Inp} placeholder={ph} value={form[key]||''} onChange={e=>setForm(p=>({...p,[key]:e.target.value}))}/></div>
        ))}
        <label style={Lbl}>Category</label>
        <select style={Sel} value={form.category} onChange={e=>setForm(p=>({...p,category:e.target.value}))}>
          {CATEGORIES.map(c=><option key={c.id} value={c.id}>{c.icon} {c.label}</option>)}
        </select>
        <label style={Lbl}>Deal Stage</label>
        <select style={Sel} value={form.deal_stage||'None'} onChange={e=>setForm(p=>({...p,deal_stage:e.target.value}))}>
          {DEAL_STAGES.map(st=><option key={st}>{st}</option>)}
        </select>
        <label style={Lbl}>Priority</label>
        <select style={Sel} value={form.priority||'medium'} onChange={e=>setForm(p=>({...p,priority:e.target.value}))}>
          <option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option>
        </select>
        <label style={Lbl}>Connected Date</label>
        <input type="date" style={Inp} value={form.connected_date||''} onChange={e=>setForm(p=>({...p,connected_date:e.target.value}))}/>
        <label style={Lbl}>Tags</label>
        <div style={{display:'flex',gap:8,marginBottom:8}}>
          <input style={{...Inp,marginBottom:0,flex:1}} placeholder="Series A, IoT, Referral Source…" value={tagInput} onChange={e=>setTagInput(e.target.value)}
            onKeyDown={e=>{if(e.key==='Enter'&&tagInput.trim()){setForm(p=>({...p,tags:[...(p.tags||[]),tagInput.trim()]}));setTagInput('')}}}/>
          <button style={{...Btn('s'),padding:'10px 14px'}} onClick={()=>{if(tagInput.trim()){setForm(p=>({...p,tags:[...(p.tags||[]),tagInput.trim()]}));setTagInput('')}}}>+</button>
        </div>
        <div style={{marginBottom:10}}>{(form.tags||[]).map(t=><span key={t} style={{...Tag,cursor:'pointer'}} onClick={()=>setForm(p=>({...p,tags:p.tags.filter(x=>x!==t)}))}>{ t} ✕</span>)}</div>
        <label style={Lbl}>Personal Notes</label>
        <textarea style={{...Textarea,minHeight:100,marginBottom:16}} placeholder="Family (kids, spouse), hobbies, how you met, referral history…" value={form.notes||''} onChange={e=>setForm(p=>({...p,notes:e.target.value}))}/>
        <button style={{...Btn(),width:'100%',padding:14,opacity:syncing?0.7:1}} onClick={saveContact} disabled={syncing}>{syncing?'Saving…':view==='add'?'Add Contact':'Save Changes'}</button>
        {view==='edit'&&<button style={{...Btn('d'),width:'100%',padding:13,marginTop:10}} onClick={()=>{if(window.confirm('Delete this contact?'))delContact(form.id)}}>Delete Contact</button>}
      </div>
    </div>
  )

  // ─── LIST (main) ───
  return (
    <div style={{...base,background:C.bg,minHeight:'100vh',color:C.text,maxWidth:480,margin:'0 auto',position:'relative'}}>
      <div style={Hdr}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:10}}>
          <div>
            <div style={{fontSize:13,fontWeight:700,letterSpacing:'0.12em',color:C.gold,textTransform:'uppercase'}}>Mintz BD</div>
            <div style={{fontSize:10,color:'#556',letterSpacing:'0.06em',marginTop:1}}>Business Development CRM · Amit Singh</div>
          </div>
          <div style={{display:'flex',gap:6,alignItems:'center'}}>
            {syncStatus==='ok'&&<div style={{width:6,height:6,borderRadius:'50%',background:C.green}}/>}
            {syncStatus==='error'&&<div style={{width:6,height:6,borderRadius:'50%',background:C.red}}/>}
            <button onClick={()=>{setImportStep(1);setImportResult(null);setImportText('');setView('import')}}
              style={{background:`linear-gradient(135deg,${C.gold},${C.goldDim})`,border:'none',borderRadius:8,padding:'7px 12px',color:'#0A0C0F',fontSize:11,fontWeight:800,cursor:'pointer',fontFamily:font}}>⬆ Sync</button>
          </div>
        </div>
        <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:6,marginBottom:8}}>
          {[['CONTACTS',stats.total,C.gold],['HIGH PRI',stats.high,'#E8572A'],['ACTIVE',stats.active,C.green],['NEW/MO',stats.month,C.blue]].map(([l,n,c])=>(
            <div key={l} style={{background:C.panel,borderRadius:8,padding:'7px 4px',textAlign:'center',border:`1px solid ${C.border}`}}>
              <div style={{fontSize:18,fontWeight:700,color:c,lineHeight:1}}>{n}</div>
              <div style={{fontSize:8,color:'#667',marginTop:2,letterSpacing:'0.05em',textTransform:'uppercase'}}>{l}</div>
            </div>
          ))}
        </div>
        <div style={{background:syncDue?'#1A0F00':'#0A1A10',border:`1px solid ${syncDue?'#E8A82A44':'#2AE87B33'}`,borderRadius:10,padding:'8px 12px',display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:8,cursor:'pointer'}}
          onClick={()=>{setImportStep(1);setImportResult(null);setImportText('');setView('import')}}>
          <span style={{fontSize:11,color:syncDue?'#E8A82A':C.green,fontWeight:600}}>
            {syncDue?(syncAge===null?'⚠ Never synced — tap to set up weekly import':`⚠ Sync overdue (${syncAge}d ago) — tap to import`):`✓ Synced ${syncAge===0?'today':`${syncAge}d ago`} — next in ${7-syncAge}d`}
          </span>
          <span style={{fontSize:12,color:C.gold}}>›</span>
        </div>
        <input style={{...Inp,marginBottom:8}} placeholder="🔍  Search contacts, companies, tags…" value={search} onChange={e=>setSearch(e.target.value)}/>
        <div style={{display:'flex',gap:6,overflowX:'auto',paddingBottom:4,marginBottom:8}}>
          {['all',...CATEGORIES.map(c=>c.id)].map(id=>{const ct=id==='all'?null:cat(id);return<button key={id} style={Chip(filterCat===id,ct?.color)} onClick={()=>setFilterCat(id)}>{id==='all'?'All':`${ct.icon} ${ct.label}`}</button>})}
        </div>
        <div style={{display:'flex',gap:8}}>
          <select style={{...Sel,marginBottom:0,flex:1,fontSize:11,padding:'7px 10px'}} value={sortBy} onChange={e=>setSortBy(e.target.value)}>
            <option value="last_contact">Last Contact</option>
            <option value="name">Name A–Z</option>
            <option value="connected_date">Connected Date</option>
          </select>
          <select style={{...Sel,marginBottom:0,flex:1,fontSize:11,padding:'7px 10px'}} value={filterPri} onChange={e=>setFilterPri(e.target.value)}>
            <option value="all">All Priorities</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>
      </div>

      <div style={{padding:'10px 14px',display:'flex',flexDirection:'column',gap:8,paddingBottom:90}}>
        {!filtered.length&&<div style={{textAlign:'center',color:C.dim,padding:40}}>{contacts.length?'No contacts match your filters':'No contacts yet — tap + to add or ⬆ to import'}</div>}
        {filtered.map(c=>{
          const ct=cat(c.category); const stale=daysSince(c.last_contact)>30
          return (
            <div key={c.id} style={{background:C.card,border:`1px solid ${C.border}`,borderLeft:`3px solid ${PRI_COLOR[c.priority]||'#333'}`,borderRadius:12,padding:'12px 13px',cursor:'pointer'}} onClick={()=>openDetail(c)}>
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start'}}>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{fontSize:15,fontWeight:700,color:C.text,marginBottom:2}}>{c.name}</div>
                  <div style={{fontSize:12,color:C.muted,marginBottom:7}}>{c.title}{c.title&&c.company?' · ':''}{c.company}</div>
                </div>
                <div style={{display:'flex',flexDirection:'column',alignItems:'flex-end',gap:4,marginLeft:8}}>
                  <span style={{background:ct.color+'22',color:ct.color,border:`1px solid ${ct.color}44`,borderRadius:12,padding:'2px 8px',fontSize:10,fontWeight:600}}>{ct.icon} {ct.label}</span>
                  <span style={{fontSize:10,color:stale?'#E8572A':C.dim}}>{stale?`⚠ ${daysSince(c.last_contact)}d ago`:c.last_contact}</span>
                </div>
              </div>
              <div style={{display:'flex',gap:8,alignItems:'center'}}>
                <span><span style={{display:'inline-block',width:7,height:7,borderRadius:'50%',background:c.deal_stage==='Active Matter'?C.green:c.deal_stage==='None'?'#334':'#E8A82A',marginRight:4,verticalAlign:'middle'}}/><span style={{fontSize:11,color:'#667'}}>{c.deal_stage||'None'}</span></span>
                {c.location&&<span style={{fontSize:11,color:C.dim}}>📍 {c.location}</span>}
              </div>
              {(c.tags||[]).length>0&&<div style={{marginTop:6}}>{c.tags.slice(0,3).map(t=><span key={t} style={Tag}>{t}</span>)}{c.tags.length>3&&<span style={{...Tag,color:C.gold}}>+{c.tags.length-3}</span>}</div>}
            </div>
          )
        })}
      </div>

      <button style={Fab} onClick={openAdd}>+</button>
      <div style={Nav}>
        {[['🏠','Contacts','list'],['⬆','Import','import'],['⚙','Sync Setup','bookmarklet']].map(([ic,lb,v])=>(
          <button key={v} style={NavBtn(view===v)} onClick={()=>setView(v)}>
            <span style={{fontSize:18}}>{ic}</span><span style={{fontSize:9,letterSpacing:'0.05em',textTransform:'uppercase',fontWeight:600}}>{lb}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
