import { useState, useEffect } from 'react'
import { X, FileSpreadsheet, FolderDown, Loader, Filter } from 'lucide-react'
import * as XLSX from 'xlsx'
import { getCompanies, getOrders, getFinancials, getAllOrderFinancials } from '../../lib/db'

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

const STAGE_NAMES_CUST = ['1_Enquiry','2_Quotation','3_PurchaseOrder','4_SaleReport','5_GSTReport']
const STAGE_NAMES_MFG  = ['6_Enquiry_toMfg','7_Quotation_fromMfg','8_PO_toMfg','9_SaleReport_fromMfg','10_GSTReport_toMfg']

const sanitize = str => (str||'Unknown').replace(/[/\\?%*:|"<>]/g,'-').trim()

function getExt(url, fileName) {
  if (fileName) { const p = fileName.split('.'); if (p.length>1) return `.${p[p.length-1]}` }
  try { const p = new URL(url).pathname.split('.'); if (p.length>1) return `.${p[p.length-1].split('?')[0]}` } catch {}
  return '.jpg'
}

async function fetchBlob(url) {
  try { const r = await fetch(url); if (!r.ok) return null; return await r.blob() } catch { return null }
}

// ── FILTER PANEL ─────────────────────────────────────────────
function FilterPanel({ companies, filters, onChange }) {
  return (
    <div className="space-y-5">
      {/* Company filter */}
      <div>
        <label className="label">Company</label>
        <div className="space-y-1.5">
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="radio" name="company" checked={filters.companyId === 'all'}
              onChange={() => onChange({ ...filters, companyId: 'all' })}
              className="accent-brand-accent"/>
            <span className="text-brand-white text-xs">All Companies</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="radio" name="company" checked={filters.companyId !== 'all'}
              onChange={() => onChange({ ...filters, companyId: companies[0]?.id || 'all' })}
              className="accent-brand-accent"/>
            <span className="text-brand-white text-xs">Specific Company</span>
          </label>
          {filters.companyId !== 'all' && (
            <select className="input text-xs mt-1" value={filters.companyId}
              onChange={e => onChange({ ...filters, companyId: e.target.value })}>
              {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          )}
        </div>
      </div>

      {/* Company type */}
      <div>
        <label className="label">Company Type</label>
        <div className="space-y-1.5">
          {[['customers','Customers (Company A)'],['manufacturers','Manufacturers (Company B)'],['retainers','Retainers']].map(([key,lbl]) => (
            <label key={key} className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={filters[key]}
                onChange={e => onChange({ ...filters, [key]: e.target.checked })}
                className="accent-brand-accent"/>
              <span className="text-brand-white text-xs">{lbl}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Time period */}
      <div>
        <label className="label">Time Period</label>
        <div className="space-y-1.5">
          {[['all','All Time'],['thisMonth','This Month'],['thisYear','This Year'],['custom','Custom Range']].map(([val,lbl]) => (
            <label key={val} className="flex items-center gap-2 cursor-pointer">
              <input type="radio" name="period" checked={filters.period === val}
                onChange={() => onChange({ ...filters, period: val })}
                className="accent-brand-accent"/>
              <span className="text-brand-white text-xs">{lbl}</span>
            </label>
          ))}
        </div>
        {filters.period === 'custom' && (
          <div className="grid grid-cols-2 gap-2 mt-2">
            <div><label className="label text-[9px]">From Month/Year</label>
              <div className="flex gap-1">
                <select className="input text-xs py-1" value={filters.fromMonth}
                  onChange={e => onChange({ ...filters, fromMonth: Number(e.target.value) })}>
                  {MONTHS.map((m,i) => <option key={i} value={i+1}>{m}</option>)}
                </select>
                <input className="input text-xs py-1 w-20" type="number" value={filters.fromYear}
                  onChange={e => onChange({ ...filters, fromYear: Number(e.target.value) })}/>
              </div>
            </div>
            <div><label className="label text-[9px]">To Month/Year</label>
              <div className="flex gap-1">
                <select className="input text-xs py-1" value={filters.toMonth}
                  onChange={e => onChange({ ...filters, toMonth: Number(e.target.value) })}>
                  {MONTHS.map((m,i) => <option key={i} value={i+1}>{m}</option>)}
                </select>
                <input className="input text-xs py-1 w-20" type="number" value={filters.toYear}
                  onChange={e => onChange({ ...filters, toYear: Number(e.target.value) })}/>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ZIP specific */}
      <div>
        <label className="label">Include in ZIP</label>
        <div className="space-y-1.5">
          {[['inclCustDocs','Customer Documents'],['inclMfgDocs','Manufacturer Documents'],['inclMaterialBill','Material Bills']].map(([key,lbl]) => (
            <label key={key} className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={filters[key]}
                onChange={e => onChange({ ...filters, [key]: e.target.checked })}
                className="accent-brand-accent"/>
              <span className="text-brand-white text-xs">{lbl}</span>
            </label>
          ))}
        </div>
      </div>
    </div>
  )
}

// ── MAIN EXPORT MODAL ─────────────────────────────────────────
export default function ExportModal({ onClose }) {
  const now = new Date()
  const [companies, setCompanies] = useState([])
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState('')
  const [filters, setFilters] = useState({
    companyId: 'all',
    customers: true, manufacturers: true, retainers: true,
    period: 'all',
    fromMonth: 1, fromYear: now.getFullYear(),
    toMonth: now.getMonth() + 1, toYear: now.getFullYear(),
    inclCustDocs: true, inclMfgDocs: true, inclMaterialBill: true,
  })

  useEffect(() => {
    getCompanies().then(setCompanies).catch(console.error)
  }, [])

  // Filter orders based on time period
  function inPeriod(month, year) {
    if (filters.period === 'all') return true
    if (filters.period === 'thisMonth') return month === now.getMonth()+1 && year === now.getFullYear()
    if (filters.period === 'thisYear') return year === now.getFullYear()
    if (filters.period === 'custom') {
      const orderDate = year * 12 + month
      const from = filters.fromYear * 12 + filters.fromMonth
      const to = filters.toYear * 12 + filters.toMonth
      return orderDate >= from && orderDate <= to
    }
    return true
  }

  function filterCompanies(allCompanies) {
    return allCompanies.filter(c => {
      if (filters.companyId !== 'all' && c.id !== filters.companyId) return false
      if (c.role === 'customer' && !filters.customers) return false
      if (c.role === 'manufacturer' && !filters.manufacturers) return false
      if (c.role === 'retainer' && !filters.retainers) return false
      return true
    })
  }

  // ── EXCEL EXPORT ───────────────────────────────────────────
  async function handleExcel() {
    setLoading(true)
    setProgress('Loading data...')
    try {
      const [allCompanies, retainerFins, orderFins] = await Promise.all([
        getCompanies(), getFinancials(), getAllOrderFinancials()
      ])

      const filteredCompanies = filterCompanies(allCompanies)
      const companyIds = new Set(filteredCompanies.map(c => c.id))

      const allOrders = []
      for (const company of filteredCompanies) {
        if (company.role === 'manufacturer') continue
        const orders = await getOrders(company.id)
        ;(orders || []).forEach(o => {
          if (inPeriod(o.month, o.year)) allOrders.push({ ...o, companyName: company.name, companyRole: company.role })
        })
      }
      allOrders.sort((a,b) => new Date(a.created_at) - new Date(b.created_at))

      const wb = XLSX.utils.book_new()
      const date = new Date().toLocaleDateString('en-IN',{day:'numeric',month:'long',year:'numeric'})

      // ── Sheet 1: Cover ──
      const coverData = [
        ['RIGHT TECH SOLUTIONS'],
        ['3D Automobile Designs · CATIA V5 · AutoCAD'],
        ['Founder: Dnyanoba Shirse'],
        [''],
        [`Export Date: ${date}`],
        [`Filter: ${filters.companyId === 'all' ? 'All Companies' : filteredCompanies.find(c=>c.id===filters.companyId)?.name}`],
        [`Period: ${filters.period === 'all' ? 'All Time' : filters.period === 'thisMonth' ? 'This Month' : filters.period === 'thisYear' ? 'This Year' : `${MONTHS[filters.fromMonth-1]} ${filters.fromYear} → ${MONTHS[filters.toMonth-1]} ${filters.toYear}`}`],
        [''],
        ['SUMMARY'],
        ['Total Companies', filteredCompanies.length],
        ['Total Orders', allOrders.length],
        ['Total Revenue (Ex-GST)', orderFins.filter(f=>companyIds.has(f.orders?.company_id)).reduce((s,f)=>s+(f.customer_amount||0),0)],
        ['Total Net Profit', orderFins.filter(f=>companyIds.has(f.orders?.company_id)).reduce((s,f)=>s+(f.net_profit||0),0)],
      ]
      const coverSheet = XLSX.utils.aoa_to_sheet(coverData)
      coverSheet['!cols'] = [{wch:30},{wch:40}]
      XLSX.utils.book_append_sheet(wb, coverSheet, 'Cover')

      // ── Sheet 2: Orders Summary ──
      const ordersRows = [['Sr.','Company','Role','Order Label','Month','Year','Customer ₹','Mfg Cost ₹','Material ₹','Net GST to Govt ₹','Net Profit ₹','Status']]
      allOrders.forEach((o,i) => {
        const fin = o.order_financials?.[0]
        const stages = o.order_stages || []
        const done = stages.filter(s=>s.is_complete).length
        ordersRows.push([
          i+1, o.companyName, o.companyRole,
          o.label || `Order ${i+1}`,
          o.month ? MONTHS[o.month-1] : '', o.year || '',
          fin?.customer_amount || '',
          fin?.has_manufacturer ? fin.manufacturer_amount : '',
          fin?.has_material ? fin.material_cost : '',
          fin?.net_gst_to_govt || '',
          fin?.net_profit || '',
          `${done}/${o.manufacturer_id ? 10 : 5} stages`,
        ])
      })
      const ordersSheet = XLSX.utils.aoa_to_sheet(ordersRows)
      ordersSheet['!cols'] = [{wch:5},{wch:25},{wch:14},{wch:28},{wch:8},{wch:6},{wch:16},{wch:14},{wch:14},{wch:18},{wch:14},{wch:12}]
      XLSX.utils.book_append_sheet(wb, ordersSheet, 'Orders Summary')

      // ── Sheet 3: Stage Timeline ──
      const stageRows = [['Company','Order','Month','Year','Stage No.','Stage Name','Party','Start Date','End Date','Status','File Link']]
      const stageLabels = { customer: ['Enquiry','Quotation','Purchase Order','Sale Report','GST Report'], manufacturer: ['Enquiry to Mfg','Quotation from Mfg','PO to Mfg','Sale Report from Mfg','GST Report to Mfg'] }
      allOrders.forEach(o => {
        ;(o.order_stages||[]).sort((a,b)=>a.stage_number-b.stage_number).forEach(s => {
          const party = s.party || 'customer'
          const label = stageLabels[party]?.[s.stage_number-1] || `Stage ${s.stage_number}`
          stageRows.push([
            o.companyName, o.label||'Order',
            o.month?MONTHS[o.month-1]:'', o.year||'',
            s.stage_number, label, party,
            s.start_date||'', s.end_date||'',
            s.is_complete?'Complete':'Pending',
            s.file_url||'',
          ])
        })
      })
      const stageSheet = XLSX.utils.aoa_to_sheet(stageRows)
      stageSheet['!cols'] = [{wch:22},{wch:25},{wch:8},{wch:6},{wch:8},{wch:22},{wch:12},{wch:12},{wch:12},{wch:10},{wch:40}]
      XLSX.utils.book_append_sheet(wb, stageSheet, 'Stage Timeline')

      // ── Sheet 4: GST Breakdown ──
      const gstRows = [['Company','Order','Month','Year','Customer ₹','Output GST ₹','Mfg Amount ₹','Input GST (Mfg) ₹','Material ₹','Input GST (Mat) ₹','Net GST to Govt ₹']]
      orderFins.filter(f=>companyIds.has(f.orders?.company_id)).forEach(f => {
        const o = allOrders.find(o=>o.id===f.order_id)
        if (!o) return
        gstRows.push([
          o.companyName, o.label||'', o.month?MONTHS[o.month-1]:'', o.year||'',
          f.customer_amount||'', f.output_gst||'',
          f.has_manufacturer?f.manufacturer_amount:'',
          f.has_manufacturer?f.input_gst_manufacturer:'',
          f.has_material?f.material_cost:'',
          f.has_material?f.input_gst_material:'',
          f.net_gst_to_govt||'',
        ])
      })
      const gstSheet = XLSX.utils.aoa_to_sheet(gstRows)
      gstSheet['!cols'] = [{wch:22},{wch:25},{wch:8},{wch:6},{wch:14},{wch:14},{wch:14},{wch:18},{wch:12},{wch:16},{wch:18}]
      XLSX.utils.book_append_sheet(wb, gstSheet, 'GST Breakdown')

      // ── Sheet 5: Company Summary ──
      const compRows = [['Company','Role','Industry','Total Orders','Total Revenue ₹','Total Mfg Cost ₹','Net Profit ₹']]
      filteredCompanies.filter(c=>c.role!=='manufacturer').forEach(c => {
        const cOrders = allOrders.filter(o=>o.companyName===c.name)
        const cFins = orderFins.filter(f=>f.orders?.company_id===c.id)
        const rFins = retainerFins.filter(f=>f.company_id===c.id)
        const rev = cFins.reduce((s,f)=>s+(f.customer_amount||0),0)+rFins.reduce((s,f)=>s+(f.amount_ex_gst||0),0)
        const mfg = cFins.reduce((s,f)=>s+(f.has_manufacturer?f.manufacturer_amount||0:0),0)
        const profit = cFins.reduce((s,f)=>s+(f.net_profit||0),0)+rFins.reduce((s,f)=>s+(f.amount_ex_gst||0),0)
        compRows.push([c.name, c.role, c.industry||'Automobile', cOrders.length, rev||'', mfg||'', profit||''])
      })
      const compSheet = XLSX.utils.aoa_to_sheet(compRows)
      compSheet['!cols'] = [{wch:25},{wch:14},{wch:15},{wch:13},{wch:16},{wch:16},{wch:14}]
      XLSX.utils.book_append_sheet(wb, compSheet, 'Company Summary')

      const exportDate = new Date().toISOString().split('T')[0]
      XLSX.writeFile(wb, `RightTech_Export_${exportDate}.xlsx`)
      setProgress('')
      onClose()
    } catch (err) {
      console.error(err)
      setProgress('Export failed. Try again.')
      setTimeout(() => setProgress(''), 3000)
    } finally {
      setLoading(false)
    }
  }

  // ── ZIP DOWNLOAD ───────────────────────────────────────────
  async function handleZip() {
    setLoading(true)
    setProgress('Loading data...')
    try {
      const JSZip = (await import('jszip')).default
      const zip = new JSZip()
      const exportDate = new Date().toISOString().split('T')[0]
      const root = zip.folder(`RightTech_Backup_${exportDate}`)

      const allCompanies = await getCompanies()
      const filteredCompanies = filterCompanies(allCompanies)

      let total = 0
      let done = 0

      // Count files
      for (const c of filteredCompanies) {
        const orders = await getOrders(c.id)
        for (const o of (orders||[])) {
          if (!inPeriod(o.month, o.year)) continue
          for (const s of (o.order_stages||[])) { if (s.file_url) total++ }
          if (o.order_financials?.[0]?.material_bill_url && filters.inclMaterialBill) total++
        }
      }

      for (const company of filteredCompanies) {
        const orders = await getOrders(company.id)
        const compFolder = root.folder(sanitize(company.name) + (company.role==='retainer'?'_Retainer':company.role==='manufacturer'?'_Manufacturer':''))

        for (const order of (orders||[])) {
          if (!inPeriod(order.month, order.year)) continue
          const monthStr = order.month ? MONTHS[order.month-1] : ''
          const orderFolder = compFolder.folder(sanitize(`${order.label||'Order'}_${monthStr}${order.year||''}`))
          const stages = order.order_stages || []

          // Customer docs
          if (filters.inclCustDocs) {
            const custFolder = orderFolder.folder('Customer_Docs')
            for (const s of stages.filter(st => st.party==='customer'||!st.party)) {
              if (!s.file_url) continue
              const name = STAGE_NAMES_CUST[s.stage_number-1] || `Stage_${s.stage_number}`
              const ext = getExt(s.file_url, s.file_name)
              const blob = await fetchBlob(s.file_url)
              if (blob) custFolder.file(`${name}${ext}`, blob)
              done++; setProgress(`Downloading ${done}/${total} files...`)
            }
          }

          // Manufacturer docs
          if (filters.inclMfgDocs) {
            const mfgStages = stages.filter(s => s.party==='manufacturer')
            if (mfgStages.length > 0) {
              const mfgFolder = orderFolder.folder(`Manufacturer_Docs_${sanitize(order.manufacturer?.name||'Mfg')}`)
              for (const s of mfgStages) {
                if (!s.file_url) continue
                const name = STAGE_NAMES_MFG[s.stage_number-1] || `Stage_${s.stage_number}`
                const ext = getExt(s.file_url, s.file_name)
                const blob = await fetchBlob(s.file_url)
                if (blob) mfgFolder.file(`${name}${ext}`, blob)
                done++; setProgress(`Downloading ${done}/${total} files...`)
              }
            }
          }

          // Material bill
          if (filters.inclMaterialBill) {
            const fin = order.order_financials?.[0]
            if (fin?.material_bill_url) {
              const ext = getExt(fin.material_bill_url, fin.material_bill_name)
              const blob = await fetchBlob(fin.material_bill_url)
              if (blob) orderFolder.file(`Material_Bill${ext}`, blob)
              done++; setProgress(`Downloading ${done}/${total} files...`)
            }
          }
        }
      }

      setProgress('Creating ZIP...')
      const zipBlob = await zip.generateAsync({ type:'blob', compression:'DEFLATE' })
      const url = URL.createObjectURL(zipBlob)
      const a = document.createElement('a')
      a.href = url; a.download = `RightTech_Backup_${exportDate}.zip`
      document.body.appendChild(a); a.click()
      document.body.removeChild(a); URL.revokeObjectURL(url)
      setProgress(''); onClose()
    } catch (err) {
      console.error(err)
      setProgress('Download failed. Try again.')
      setTimeout(() => setProgress(''), 3000)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
      <div className="bg-brand-gray-800 border border-brand-gray-600 w-full max-w-lg max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-brand-gray-700 flex-shrink-0">
          <div className="flex items-center gap-2">
            <Filter size={14} className="text-brand-accent"/>
            <p className="font-display font-bold text-lg tracking-wider uppercase">Export Options</p>
          </div>
          <button onClick={onClose} disabled={loading}
            className="text-brand-gray-400 hover:text-white cursor-pointer"><X size={16}/></button>
        </div>

        {/* Filters */}
        <div className="flex-1 overflow-y-auto p-5">
          <FilterPanel companies={companies} filters={filters} onChange={setFilters}/>
        </div>

        {/* Progress */}
        {progress && (
          <div className="px-5 py-2 bg-brand-gray-900 border-t border-brand-gray-700">
            <p className="text-brand-accent text-xs font-mono flex items-center gap-2">
              <Loader size={11} className="animate-spin"/> {progress}
            </p>
          </div>
        )}

        {/* Actions */}
        <div className="px-5 py-4 border-t border-brand-gray-700 flex gap-2 justify-end flex-shrink-0">
          <button onClick={onClose} disabled={loading} className="btn-ghost text-xs">Cancel</button>
          <button onClick={handleExcel} disabled={loading}
            className="flex items-center gap-2 bg-brand-gray-700 border border-brand-gray-500
                       hover:border-brand-accent text-brand-white text-xs font-mono px-4 py-2
                       transition-colors cursor-pointer disabled:opacity-50">
            <FileSpreadsheet size={13}/> Export Excel
          </button>
          <button onClick={handleZip} disabled={loading}
            className="flex items-center gap-2 bg-brand-accent text-brand-black text-xs
                       font-mono font-bold px-4 py-2 hover:bg-white transition-colors
                       cursor-pointer disabled:opacity-50">
            <FolderDown size={13}/> Download ZIP
          </button>
        </div>
      </div>
    </div>
  )
}

// ── TRIGGER BUTTON ────────────────────────────────────────────
export function ExportTriggerButton() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button onClick={() => setOpen(true)}
        className="flex items-center gap-2 border border-brand-gray-600 text-brand-gray-200
                   hover:border-brand-accent hover:text-brand-accent px-4 py-2 text-xs font-mono
                   uppercase tracking-widest transition-colors cursor-pointer">
        <FolderDown size={13}/> Export / Backup
      </button>
      {open && <ExportModal onClose={() => setOpen(false)}/>}
    </>
  )
}