import { useEffect, useState } from 'react'
import { Plus, Search, ChevronDown, ChevronRight, Upload, Trash2,
         FileText, Check, X, Building2, Calendar, Factory, Users,
         IndianRupee, TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { getCompanies, addCompany, deleteCompany, getOrders, getOrdersByManufacturer,
         addOrder, deleteOrder, upsertStage, uploadFile,
         getOrderFinancial, saveOrderFinancial } from '../lib/db'
import { format, parseISO } from 'date-fns'

import OrderSummaryPDFButton from '../components/shared/OrderSummaryPDF'

const GST_RATE = 18

// Customer stages (1-5)
const CUSTOMER_STAGES = [
  { num: 1, label: 'Enquiry',        shortLabel: 'ENQ', color: 'text-blue-400',   border: 'border-blue-800',   accept: 'image/*',      direction: '← Received from Customer' },
  { num: 2, label: 'Quotation',      shortLabel: 'QUO', color: 'text-purple-400', border: 'border-purple-800', accept: 'image/*',      direction: '→ Sent to Customer' },
  { num: 3, label: 'PO',             shortLabel: 'PO',  color: 'text-yellow-400', border: 'border-yellow-800', accept: 'image/*',      direction: '← Received from Customer' },
  { num: 4, label: 'Sale Report',    shortLabel: 'SAL', color: 'text-green-400',  border: 'border-green-800',  accept: '.pdf,image/*', direction: '→ Sent to Customer' },
  { num: 5, label: 'GST Report',     shortLabel: 'GST', color: 'text-orange-400', border: 'border-orange-800', accept: '.pdf,image/*', direction: '→ Sent to Customer' },
]

// Manufacturer stages (1-5 with party=manufacturer)
const MANUFACTURER_STAGES = [
  { num: 1, label: 'Enquiry',        shortLabel: 'ENQ', color: 'text-blue-400',   border: 'border-blue-800',   accept: 'image/*',      direction: '→ Sent to Manufacturer' },
  { num: 2, label: 'Quotation',      shortLabel: 'QUO', color: 'text-purple-400', border: 'border-purple-800', accept: 'image/*',      direction: '← Received from Manufacturer' },
  { num: 3, label: 'PO',             shortLabel: 'PO',  color: 'text-yellow-400', border: 'border-yellow-800', accept: 'image/*',      direction: '→ Sent to Manufacturer' },
  { num: 4, label: 'Sale Report',    shortLabel: 'SAL', color: 'text-green-400',  border: 'border-green-800',  accept: '.pdf,image/*', direction: '← Received from Manufacturer' },
  { num: 5, label: 'GST Report',     shortLabel: 'GST', color: 'text-orange-400', border: 'border-orange-800', accept: '.pdf,image/*', direction: '→ Sent to Manufacturer' },
]

// Retainer stages
const RETAINER_STAGES = [
  { num: 1, label: 'Enquiry',        shortLabel: 'ENQ', color: 'text-blue-400',   border: 'border-blue-800',   accept: 'image/*',      direction: '← Received from Company' },
  { num: 2, label: 'Quotation',      shortLabel: 'QUO', color: 'text-purple-400', border: 'border-purple-800', accept: 'image/*',      direction: '→ Sent to Company' },
  { num: 3, label: 'PO',             shortLabel: 'PO',  color: 'text-yellow-400', border: 'border-yellow-800', accept: 'image/*',      direction: '← Received from Company' },
  { num: 4, label: 'Sale Report',    shortLabel: 'SAL', color: 'text-green-400',  border: 'border-green-800',  accept: '.pdf,image/*', direction: '→ Sent to Company' },
  { num: 5, label: 'GST Report',     shortLabel: 'GST', color: 'text-orange-400', border: 'border-orange-800', accept: '.pdf,image/*', direction: '→ Sent to Company' },
]

const ROLE_META = {
  customer:     { label: 'Customer',     icon: Users,    color: 'text-blue-400',    border: 'border-blue-800',         bg: 'bg-blue-950/40'   },
  manufacturer: { label: 'Manufacturer', icon: Factory,  color: 'text-yellow-400',  border: 'border-yellow-800',       bg: 'bg-yellow-950/40' },
  retainer:     { label: 'Retainer',     icon: Building2,color: 'text-brand-accent', border: 'border-brand-accent/40', bg: 'bg-brand-gray-800' },
}

// ─── STAGE ROW ────────────────────────────────────────────────
function StageRow({ meta, stageData, orderId, companyId, party, onChange }) {
  const [uploading, setUploading] = useState(false)
  const [editDates, setEditDates] = useState(false)
  const [dates, setDates] = useState({ start: stageData?.start_date || '', end: stageData?.end_date || '' })

  async function handleFile(e) {
    const file = e.target.files[0]
    if (!file) return
    setUploading(true)
    try {
      const path = `${companyId}/${orderId}/${party}_stage${meta.num}/${Date.now()}_${file.name}`
      const url = await uploadFile(file, path)
      const updated = await upsertStage({
        order_id: orderId, stage_number: meta.num, party,
        file_url: url, file_name: file.name,
        start_date: stageData?.start_date, end_date: stageData?.end_date,
        is_complete: stageData?.is_complete || false,
      })
      onChange(updated)
    } catch (err) { console.error(err) }
    finally { setUploading(false) }
  }

  async function handleComplete() {
    try {
      const updated = await upsertStage({
        order_id: orderId, stage_number: meta.num, party,
        is_complete: !stageData?.is_complete,
        file_url: stageData?.file_url, file_name: stageData?.file_name,
        start_date: stageData?.start_date, end_date: stageData?.end_date,
      })
      onChange(updated)
    } catch (err) { console.error(err) }
  }

  async function saveDates() {
    try {
      const updated = await upsertStage({
        order_id: orderId, stage_number: meta.num, party,
        start_date: dates.start || null, end_date: dates.end || null,
        file_url: stageData?.file_url, file_name: stageData?.file_name,
        is_complete: stageData?.is_complete || false,
      })
      onChange(updated)
      setEditDates(false)
    } catch (err) { console.error(err) }
  }

  const isComplete = stageData?.is_complete

  return (
    <div className="stage-line flex gap-3 pb-4">
      <div className={`w-5 h-5 rounded-full border-2 flex-shrink-0 flex items-center justify-center mt-0.5
        ${isComplete ? 'bg-brand-accent border-brand-accent' : `bg-brand-gray-800 ${meta.border}`}`}>
        {isComplete
          ? <Check size={9} className="text-brand-black" strokeWidth={3}/>
          : <span className="text-[7px] font-mono text-brand-gray-400">{meta.num}</span>}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1 flex-wrap">
          <span className={`font-mono text-xs font-medium ${meta.color}`}>{meta.label}</span>
          <span className={`stage-badge text-[9px] ${meta.border} ${meta.color}`}>{meta.shortLabel}</span>
          <span className="text-[9px] font-mono text-brand-gray-600">{meta.direction}</span>
          {isComplete && <span className="text-[9px] font-mono text-brand-accent">✓</span>}
        </div>

        {editDates ? (
          <div className="flex gap-2 mb-1.5 items-end flex-wrap">
            <div>
              <label className="label text-[9px]">Start</label>
              <input type="date" className="input text-xs py-1 px-2 w-32"
                value={dates.start} onChange={e => setDates(d => ({ ...d, start: e.target.value }))}/>
            </div>
            <div>
              <label className="label text-[9px]">End</label>
              <input type="date" className="input text-xs py-1 px-2 w-32"
                value={dates.end} onChange={e => setDates(d => ({ ...d, end: e.target.value }))}/>
            </div>
            <button onClick={saveDates} className="btn-primary text-[10px] px-3 py-1.5">Save</button>
            <button onClick={() => setEditDates(false)} className="btn-ghost text-[10px] px-2 py-1.5">✕</button>
          </div>
        ) : (
          <button onClick={() => setEditDates(true)}
            className="flex items-center gap-1.5 text-brand-gray-400 hover:text-brand-white text-[10px] font-mono cursor-pointer mb-1.5">
            <Calendar size={9}/>
            {stageData?.start_date
              ? `${format(parseISO(stageData.start_date), 'dd MMM')}${stageData?.end_date ? ` → ${format(parseISO(stageData.end_date), 'dd MMM yy')}` : ' (ongoing)'}`
              : 'Set dates'}
          </button>
        )}

        <div className="flex items-center gap-2 flex-wrap">
          {stageData?.file_url && (
            <a href={stageData.file_url} target="_blank" rel="noreferrer"
              className={`inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 border ${meta.border} ${meta.color} hover:opacity-80`}>
              <FileText size={8}/> {stageData.file_name || 'View'}
            </a>
          )}
          <label className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 border border-brand-gray-600
                            text-brand-gray-400 hover:border-brand-gray-400 cursor-pointer">
            <Upload size={8}/> {uploading ? 'Uploading...' : stageData?.file_url ? 'Replace' : 'Upload'}
            <input type="file" className="hidden" accept={meta.accept} onChange={handleFile} disabled={uploading}/>
          </label>
          <button onClick={handleComplete}
            className={`inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 border cursor-pointer
              ${isComplete
                ? 'border-brand-gray-600 text-brand-gray-400 hover:border-red-800 hover:text-red-400'
                : 'border-brand-gray-600 text-brand-gray-400 hover:border-brand-accent hover:text-brand-accent'}`}>
            {isComplete ? '↩ Reopen' : '✓ Done'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── FINANCIAL SECTION ────────────────────────────────────────
function FinancialSection({ orderId, companyId, hasManufacturer }) {
  const [fin, setFin] = useState(null)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [form, setForm] = useState({
    order_id: orderId,
    customer_amount: '',
    has_manufacturer: hasManufacturer,
    manufacturer_amount: '',
    has_material: false,
    material_cost: '',
    material_bill_url: '',
    material_bill_name: '',
    notes: '',
  })

  useEffect(() => {
    getOrderFinancial(orderId).then(data => {
      if (data) {
        setFin(data)
        setForm({
          order_id: orderId,
          customer_amount: data.customer_amount || '',
          has_manufacturer: data.has_manufacturer,
          manufacturer_amount: data.manufacturer_amount || '',
          has_material: data.has_material,
          material_cost: data.material_cost || '',
          material_bill_url: data.material_bill_url || '',
          material_bill_name: data.material_bill_name || '',
          notes: data.notes || '',
        })
      }
    }).catch(console.error)
  }, [orderId])

  async function handleMaterialBill(e) {
    const file = e.target.files[0]
    if (!file) return
    setUploading(true)
    try {
      const path = `${companyId}/${orderId}/material_bill/${Date.now()}_${file.name}`
      const url = await uploadFile(file, path)
      setForm(f => ({ ...f, material_bill_url: url, material_bill_name: file.name }))
    } catch (err) { console.error(err) }
    finally { setUploading(false) }
  }

  async function handleSave() {
    setSaving(true)
    try {
      const saved = await saveOrderFinancial({
        ...form,
        customer_amount: parseFloat(form.customer_amount) || 0,
        manufacturer_amount: parseFloat(form.manufacturer_amount) || 0,
        material_cost: parseFloat(form.material_cost) || 0,
      })
      setFin(saved)
      setEditing(false)
    } catch (err) { console.error(err) }
    finally { setSaving(false) }
  }

  // Calculate preview
  const custAmt = parseFloat(form.customer_amount) || 0
  const mfgAmt = form.has_manufacturer ? parseFloat(form.manufacturer_amount) || 0 : 0
  const matCost = form.has_material ? parseFloat(form.material_cost) || 0 : 0
  const outputGst = custAmt * GST_RATE / 100
  const inputGstMfg = mfgAmt * GST_RATE / 100
  const inputGstMat = matCost * GST_RATE / 100
  const netGst = outputGst - inputGstMfg - inputGstMat
  const netProfit = custAmt - mfgAmt - matCost - netGst
  const isZeroProfit = netProfit <= 0

  if (!editing && !fin) {
    return (
      <div className="border border-dashed border-brand-gray-600 p-3 flex items-center justify-between">
        <span className="text-brand-gray-400 text-xs font-mono">No financial data yet</span>
        <button onClick={() => setEditing(true)}
          className="text-brand-accent text-xs font-mono border border-brand-accent/40 hover:border-brand-accent px-2 py-1 cursor-pointer">
          + Add Financials
        </button>
      </div>
    )
  }

  if (!editing && fin) {
    const profit = fin.net_profit
    const profitColor = profit < 0 ? 'text-red-400' : profit === 0 ? 'text-brand-gray-400' : 'text-green-400'
    const profitBg = profit < 0 ? 'bg-red-950/30 border-red-900/40' : profit === 0 ? 'bg-brand-gray-800 border-brand-gray-600' : 'bg-green-950/20 border-green-900/30'

    return (
      <div className={`border p-3 space-y-2 ${profitBg}`}>
        <div className="flex items-center justify-between mb-2">
          <span className="eyebrow text-[10px]">Financials — 18% GST</span>
          <button onClick={() => setEditing(true)}
            className="text-brand-gray-400 hover:text-brand-accent text-[10px] font-mono cursor-pointer">Edit</button>
        </div>
        <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-xs font-mono">
          <div className="flex justify-between">
            <span className="text-brand-gray-400">Customer (Ex-GST)</span>
            <span className="text-brand-white">₹{fin.customer_amount?.toLocaleString('en-IN')}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-brand-gray-400">Output GST</span>
            <span className="text-orange-400">₹{fin.output_gst?.toLocaleString('en-IN')}</span>
          </div>
          {fin.has_manufacturer && (
            <>
              <div className="flex justify-between">
                <span className="text-brand-gray-400">Manufacturer (Ex-GST)</span>
                <span className="text-yellow-400">- ₹{fin.manufacturer_amount?.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-brand-gray-400">Input GST (Mfg)</span>
                <span className="text-yellow-400">- ₹{fin.input_gst_manufacturer?.toLocaleString('en-IN')}</span>
              </div>
            </>
          )}
          {fin.has_material && (
            <>
              <div className="flex justify-between">
                <span className="text-brand-gray-400">Material Cost</span>
                <span className="text-purple-400">- ₹{fin.material_cost?.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-brand-gray-400">Input GST (Material)</span>
                <span className="text-purple-400">- ₹{fin.input_gst_material?.toLocaleString('en-IN')}</span>
              </div>
            </>
          )}
          <div className="flex justify-between border-t border-brand-gray-600 pt-1 col-span-2">
            <span className="text-brand-gray-400">Net GST to Govt</span>
            <span className="text-red-400">₹{fin.net_gst_to_govt?.toLocaleString('en-IN')}</span>
          </div>
        </div>
        <div className={`flex items-center justify-between pt-2 border-t ${profit < 0 ? 'border-red-900/40' : 'border-green-900/30'}`}>
          <span className="text-xs font-mono text-brand-gray-400">NET PROFIT</span>
          <div className="flex items-center gap-1.5">
            {profit < 0 ? <TrendingDown size={12} className="text-red-400"/> :
             profit === 0 ? <Minus size={12} className="text-brand-gray-400"/> :
             <TrendingUp size={12} className="text-green-400"/>}
            <span className={`font-display font-bold text-lg ${profitColor}`}>
              ₹{Math.abs(profit).toLocaleString('en-IN')}
              {profit < 0 && ' (Loss)'}
              {profit === 0 && ' (Break-even)'}
            </span>
          </div>
        </div>
        {fin.material_bill_url && (
          <a href={fin.material_bill_url} target="_blank" rel="noreferrer"
            className="inline-flex items-center gap-1 text-[10px] font-mono text-purple-400 border border-purple-800 px-2 py-0.5 hover:opacity-80">
            <FileText size={8}/> Material Bill
          </a>
        )}
      </div>
    )
  }

  // Edit form
  return (
    <div className="border border-brand-gray-600 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <span className="eyebrow text-[10px]">Financial Details — GST @18%</span>
        <button onClick={() => setEditing(false)} className="text-brand-gray-400 hover:text-white cursor-pointer"><X size={13}/></button>
      </div>

      {/* Customer amount */}
      <div>
        <label className="label">Customer Amount (Ex-GST) ₹</label>
        <input className="input" type="number" placeholder="0"
          value={form.customer_amount} onChange={e => setForm(f => ({ ...f, customer_amount: e.target.value }))}/>
        {custAmt > 0 && (
          <p className="text-[10px] font-mono text-orange-400 mt-1">
            + ₹{outputGst.toFixed(2)} GST = Total ₹{(custAmt + outputGst).toFixed(2)}
          </p>
        )}
      </div>

      {/* Manufacturer toggle */}
      {hasManufacturer && (
        <div>
          <div className="flex items-center gap-2 mb-2">
            <button onClick={() => setForm(f => ({ ...f, has_manufacturer: !f.has_manufacturer }))}
              className={`w-8 h-4 rounded-full transition-colors relative cursor-pointer
                ${form.has_manufacturer ? 'bg-yellow-500' : 'bg-brand-gray-600'}`}>
              <span className={`absolute top-0.5 w-3 h-3 rounded-full bg-white transition-transform
                ${form.has_manufacturer ? 'translate-x-4' : 'translate-x-0.5'}`}/>
            </button>
            <label className="label mb-0">Include Manufacturer Payment</label>
          </div>
          {form.has_manufacturer && (
            <div>
              <input className="input" type="number" placeholder="Manufacturer amount (Ex-GST)"
                value={form.manufacturer_amount} onChange={e => setForm(f => ({ ...f, manufacturer_amount: e.target.value }))}/>
              {mfgAmt > 0 && (
                <p className="text-[10px] font-mono text-yellow-400 mt-1">
                  + ₹{inputGstMfg.toFixed(2)} GST = Total ₹{(mfgAmt + inputGstMfg).toFixed(2)}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Material toggle */}
      <div>
        <div className="flex items-center gap-2 mb-2">
          <button onClick={() => setForm(f => ({ ...f, has_material: !f.has_material }))}
            className={`w-8 h-4 rounded-full transition-colors relative cursor-pointer
              ${form.has_material ? 'bg-purple-500' : 'bg-brand-gray-600'}`}>
            <span className={`absolute top-0.5 w-3 h-3 rounded-full bg-white transition-transform
              ${form.has_material ? 'translate-x-4' : 'translate-x-0.5'}`}/>
          </button>
          <label className="label mb-0">Include Material Purchase</label>
        </div>
        {form.has_material && (
          <div className="space-y-2">
            <input className="input" type="number" placeholder="Material cost (Ex-GST)"
              value={form.material_cost} onChange={e => setForm(f => ({ ...f, material_cost: e.target.value }))}/>
            {matCost > 0 && (
              <p className="text-[10px] font-mono text-purple-400">
                + ₹{inputGstMat.toFixed(2)} GST = Total ₹{(matCost + inputGstMat).toFixed(2)}
              </p>
            )}
            <label className="flex items-center gap-2 text-[10px] font-mono text-brand-gray-400 border border-brand-gray-600
                              hover:border-brand-gray-400 px-2 py-1.5 cursor-pointer w-fit">
              <Upload size={10}/> {uploading ? 'Uploading...' : form.material_bill_name || 'Upload Material Bill'}
              <input type="file" className="hidden" accept=".pdf,image/*" onChange={handleMaterialBill} disabled={uploading}/>
            </label>
          </div>
        )}
      </div>

      {/* Live calculation preview */}
      {custAmt > 0 && (
        <div className={`p-3 border text-xs font-mono space-y-1
          ${netProfit < 0 ? 'border-red-800 bg-red-950/20' :
            netProfit === 0 ? 'border-brand-gray-600 bg-brand-gray-800' :
            'border-green-800 bg-green-950/20'}`}>
          <p className="eyebrow text-[9px] mb-2">Live Calculation</p>
          <div className="flex justify-between"><span className="text-brand-gray-400">Net GST to Govt</span><span className="text-red-400">₹{netGst.toFixed(2)}</span></div>
          <div className={`flex justify-between font-bold border-t border-brand-gray-600 pt-1
            ${netProfit < 0 ? 'text-red-400' : netProfit === 0 ? 'text-brand-gray-400' : 'text-green-400'}`}>
            <span>NET PROFIT</span>
            <span>₹{netProfit.toFixed(2)}{netProfit < 0 ? ' (Loss)' : netProfit === 0 ? ' (Break-even)' : ''}</span>
          </div>
        </div>
      )}

      <div>
        <label className="label">Notes</label>
        <textarea className="input resize-none text-xs" rows={2}
          value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}/>
      </div>

      <div className="flex gap-2 justify-end">
        <button onClick={() => setEditing(false)} className="btn-ghost text-xs">Cancel</button>
        <button onClick={handleSave} disabled={saving} className="btn-primary text-xs">
          {saving ? 'Saving...' : 'Save Financials'}
        </button>
      </div>
    </div>
  )
}

// ─── ORDER CARD ───────────────────────────────────────────────


function OrderCard({ order, company, onDelete }) {
  const [expanded, setExpanded] = useState(false)
  const [stages, setStages] = useState(order.order_stages || [])
  const [showMfgDocs, setShowMfgDocs] = useState(false)
  const isRetainer = company.role === 'retainer'
  const hasManufacturer = !!order.manufacturer_id
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

  const custStages = stages.filter(s => s.party === 'customer' || !s.party)
  const mfgStages = stages.filter(s => s.party === 'manufacturer')
  const completedCust = custStages.filter(s => s.is_complete).length
  const completedMfg = mfgStages.filter(s => s.is_complete).length
  const totalDone = completedCust + (hasManufacturer ? completedMfg : 0)
  const totalStages = hasManufacturer ? 10 : 5
  const progress = Math.round((totalDone / totalStages) * 100)

  const fin = order.order_financials?.[0]
  const profitColor = !fin ? '' : fin.net_profit < 0 ? 'border-l-2 border-l-red-500' :
    fin.net_profit === 0 ? 'border-l-2 border-l-brand-gray-500' : 'border-l-2 border-l-green-500'

  function handleStageChange(updated) {
    setStages(prev => {
      const idx = prev.findIndex(s => s.stage_number === updated.stage_number && s.party === updated.party)
      if (idx >= 0) { const n = [...prev]; n[idx] = updated; return n }
      return [...prev, updated]
    })
  }

  return (
    <div className={`border border-brand-gray-700 bg-brand-gray-900 ${profitColor}`}>
      {/* Header */}
      <button onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-brand-gray-800 transition-colors cursor-pointer text-left">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-brand-white text-sm font-medium truncate">
              {order.label || `Order — ${months[(order.month||1)-1]} ${order.year}`}
            </p>
            {fin && (
              <span className={`text-[9px] font-mono px-1.5 py-0.5 border
                ${fin.net_profit < 0 ? 'border-red-800 text-red-400 bg-red-950/30' :
                  fin.net_profit === 0 ? 'border-brand-gray-600 text-brand-gray-400' :
                  'border-green-800 text-green-400 bg-green-950/20'}`}>
                {fin.net_profit < 0 ? `Loss ₹${Math.abs(fin.net_profit).toLocaleString('en-IN')}` :
                 fin.net_profit === 0 ? 'Break-even' :
                 `Profit ₹${fin.net_profit.toLocaleString('en-IN')}`}
              </span>
            )}
          </div>
          <div className="flex items-center gap-3 mt-0.5 flex-wrap">
            <span className="text-brand-gray-400 text-[10px] font-mono">
              {months[(order.month||1)-1]} {order.year}
            </span>
            {order.manufacturer && (
              <span className="flex items-center gap-1 text-yellow-400 text-[10px] font-mono">
                <Factory size={8}/> {order.manufacturer.name}
              </span>
            )}
            <div className="flex items-center gap-1.5">
              <div className="w-16 h-0.5 bg-brand-gray-700">
                <div className="h-full bg-brand-accent" style={{ width: `${progress}%` }}/>
              </div>
              <span className="text-brand-accent text-[10px] font-mono">{progress}%</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div onClick={e => e.stopPropagation()}>
            <OrderSummaryPDFButton order={{ ...order, order_stages: stages, order_financials: order.order_financials }} company={company} />
          </div>
          <button onClick={e => { e.stopPropagation(); onDelete(order.id) }}
            className="text-brand-gray-600 hover:text-red-400 transition-colors p-1 cursor-pointer">
            <Trash2 size={11} />
          </button>
          {expanded ? <ChevronDown size={13} className="text-brand-gray-400" /> : <ChevronRight size={13} className="text-brand-gray-400" />}
        </div>
      </button>

      {/* Expanded content */}
      {expanded && (
        <div className="border-t border-brand-gray-700">
          <div className="p-4 space-y-4">

            {/* CUSTOMER DOCUMENTS */}
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Users size={11} className="text-blue-400"/>
                <span className="eyebrow text-[10px] text-blue-400">
                  Customer Documents — {order.company?.name || company.name}
                </span>
                <span className="text-brand-gray-600 text-[9px] font-mono">{completedCust}/5</span>
              </div>
              {(isRetainer ? RETAINER_STAGES : CUSTOMER_STAGES).map(meta => (
                <StageRow key={`c-${meta.num}`} meta={meta}
                  stageData={custStages.find(s => s.stage_number === meta.num)}
                  orderId={order.id} companyId={company.id} party="customer"
                  onChange={handleStageChange}/>
              ))}
            </div>

            {/* MANUFACTURER DOCUMENTS — only for Type 1 */}
            {hasManufacturer && (
              <div className="border border-yellow-900/40 bg-yellow-950/10 p-3">
                <button onClick={() => setShowMfgDocs(!showMfgDocs)}
                  className="w-full flex items-center gap-2 cursor-pointer">
                  <Factory size={11} className="text-yellow-400"/>
                  <span className="eyebrow text-[10px] text-yellow-400">
                    Manufacturer Documents — {order.manufacturer?.name}
                  </span>
                  <span className="text-brand-gray-600 text-[9px] font-mono">{completedMfg}/5</span>
                  <div className="ml-auto">
                    {showMfgDocs
                      ? <ChevronDown size={12} className="text-yellow-400"/>
                      : <ChevronRight size={12} className="text-yellow-400"/>}
                  </div>
                </button>

                {showMfgDocs && (
                  <div className="mt-3 pt-3 border-t border-yellow-900/30">
                    {MANUFACTURER_STAGES.map(meta => (
                      <StageRow key={`m-${meta.num}`} meta={meta}
                        stageData={mfgStages.find(s => s.stage_number === meta.num)}
                        orderId={order.id} companyId={company.id} party="manufacturer"
                        onChange={handleStageChange}/>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* FINANCIALS */}
            <div>
              <div className="flex items-center gap-2 mb-2">
                <IndianRupee size={11} className="text-brand-accent"/>
                <span className="eyebrow text-[10px]">Financial Breakdown</span>
              </div>
              <FinancialSection
                orderId={order.id}
                companyId={company.id}
                hasManufacturer={hasManufacturer}
              />
            </div>

          </div>
        </div>
      )}
    </div>
  )
}

// ─── ADD COMPANY MODAL ────────────────────────────────────────
function AddCompanyModal({ onClose, onAdded }) {
  const [form, setForm] = useState({ name: '', role: 'customer', industry: 'Automobile', contact: '', notes: '' })
  const [saving, setSaving] = useState(false)

  async function handleSubmit() {
    if (!form.name.trim()) return
    setSaving(true)
    try { const c = await addCompany(form); onAdded(c); onClose() }
    catch (e) { console.error(e) }
    finally { setSaving(false) }
  }

  return (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
      <div className="bg-brand-gray-800 border border-brand-gray-600 w-full max-w-md">
        <div className="flex items-center justify-between px-5 py-4 border-b border-brand-gray-700">
          <p className="font-display font-bold text-lg tracking-wider uppercase">Add Company</p>
          <button onClick={onClose} className="text-brand-gray-400 hover:text-white cursor-pointer"><X size={16}/></button>
        </div>
        <div className="p-5 space-y-4">
          <div>
            <label className="label">Company Name *</label>
            <input className="input" placeholder="e.g. Tata Motors Ltd."
              value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}/>
          </div>
          <div>
            <label className="label">Role</label>
            <div className="grid grid-cols-3 gap-2">
              {Object.entries(ROLE_META).map(([val, meta]) => {
                const Icon = meta.icon
                return (
                  <button key={val} onClick={() => setForm(f => ({ ...f, role: val }))}
                    className={`text-left p-3 border text-xs transition-colors cursor-pointer
                      ${form.role === val ? `${meta.border} ${meta.bg} ${meta.color}` : 'border-brand-gray-600 text-brand-gray-400 hover:border-brand-gray-500'}`}>
                    <Icon size={13} className="mb-1"/>
                    <p className="font-medium">{meta.label}</p>
                    <p className="opacity-60 mt-0.5 text-[9px]">
                      {val === 'customer' ? 'Gives enquiry' : val === 'manufacturer' ? 'Receives PO' : 'Monthly retainer'}
                    </p>
                  </button>
                )
              })}
            </div>
          </div>
          <div><label className="label">Industry</label>
            <input className="input" value={form.industry} onChange={e => setForm(f => ({ ...f, industry: e.target.value }))}/></div>
          <div><label className="label">Contact</label>
            <input className="input" placeholder="contact@company.com" value={form.contact} onChange={e => setForm(f => ({ ...f, contact: e.target.value }))}/></div>
          <div><label className="label">Notes</label>
            <textarea className="input resize-none" rows={2} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}/></div>
        </div>
        <div className="px-5 pb-5 flex gap-2 justify-end">
          <button onClick={onClose} className="btn-ghost">Cancel</button>
          <button onClick={handleSubmit} disabled={saving || !form.name.trim()} className="btn-primary">
            {saving ? 'Adding...' : 'Add Company'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── ADD ORDER MODAL ──────────────────────────────────────────
function AddOrderModal({ company, manufacturers, onClose, onAdded }) {
  const [form, setForm] = useState({ label: '', month: new Date().getMonth() + 1, year: new Date().getFullYear(), manufacturer_id: '', notes: '' })
  const [saving, setSaving] = useState(false)
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

  async function handleSubmit() {
    setSaving(true)
    try {
      const o = await addOrder({ company_id: company.id, ...form, month: Number(form.month), year: Number(form.year), manufacturer_id: form.manufacturer_id || null })
      onAdded(o); onClose()
    } catch (e) { console.error(e) }
    finally { setSaving(false) }
  }

  return (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
      <div className="bg-brand-gray-800 border border-brand-gray-600 w-full max-w-md">
        <div className="flex items-center justify-between px-5 py-4 border-b border-brand-gray-700">
          <div>
            <p className="font-display font-bold text-lg tracking-wider uppercase">New Order</p>
            <p className="text-brand-gray-400 text-xs font-mono">{company.name}</p>
          </div>
          <button onClick={onClose} className="text-brand-gray-400 hover:text-white cursor-pointer"><X size={16}/></button>
        </div>
        <div className="p-5 space-y-4">
          <div><label className="label">Order Label</label>
            <input className="input" placeholder="e.g. Dashboard Bracket" value={form.label} onChange={e => setForm(f => ({ ...f, label: e.target.value }))}/></div>
          {company.role === 'customer' && (
            <div>
              <label className="label">Manufacturer (Company B) — optional</label>
              <select className="input" value={form.manufacturer_id} onChange={e => setForm(f => ({ ...f, manufacturer_id: e.target.value }))}>
                <option value="">None (direct order)</option>
                {manufacturers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Month</label>
              <select className="input" value={form.month} onChange={e => setForm(f => ({ ...f, month: e.target.value }))}>
                {months.map((m, i) => <option key={i} value={i+1}>{m}</option>)}
              </select></div>
            <div><label className="label">Year</label>
              <input className="input" type="number" value={form.year} onChange={e => setForm(f => ({ ...f, year: e.target.value }))}/></div>
          </div>
          <div><label className="label">Notes</label>
            <textarea className="input resize-none" rows={2} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}/></div>
        </div>
        <div className="px-5 pb-5 flex gap-2 justify-end">
          <button onClick={onClose} className="btn-ghost">Cancel</button>
          <button onClick={handleSubmit} disabled={saving} className="btn-primary">{saving ? 'Creating...' : 'Create Order'}</button>
        </div>
      </div>
    </div>
  )
}

// ─── COMPANY SECTION ──────────────────────────────────────────
function CompanySection({ company, manufacturers, allCompanies, onDeleteCompany }) {
  const [orders, setOrders] = useState([])
  const [expanded, setExpanded] = useState(false)
  const [showAddOrder, setShowAddOrder] = useState(false)
  const [loading, setLoading] = useState(false)
  const roleMeta = ROLE_META[company.role] || ROLE_META.customer
  const RoleIcon = roleMeta.icon

  async function loadOrders() {
    if (orders.length > 0) return
    setLoading(true)
    try {
      const data = company.role === 'manufacturer'
        ? await getOrdersByManufacturer(company.id)
        : await getOrders(company.id)
      setOrders(data || [])
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }

  function handleExpand() { setExpanded(!expanded); if (!expanded) loadOrders() }

  async function handleDeleteOrder(orderId) {
    if (!confirm('Delete this order?')) return
    try { await deleteOrder(orderId); setOrders(prev => prev.filter(o => o.id !== orderId)) }
    catch (e) { console.error(e) }
  }

  return (
    <div className="border border-brand-gray-700 bg-brand-gray-800">
      <div className="flex items-center gap-3 px-4 py-3 border-b border-brand-gray-700">
        <button onClick={handleExpand} className="flex-1 flex items-center gap-3 text-left cursor-pointer">
          <div className={`w-8 h-8 border flex items-center justify-center flex-shrink-0 ${roleMeta.border} ${roleMeta.bg}`}>
            <RoleIcon size={13} className={roleMeta.color}/>
          </div>
          <div>
            <p className="text-brand-white font-medium text-sm">{company.name}</p>
            <div className="flex items-center gap-2 mt-0.5">
              <span className={`stage-badge text-[9px] ${roleMeta.border} ${roleMeta.color}`}>{roleMeta.label}</span>
              {company.industry && <span className="text-brand-gray-400 text-[10px] font-mono">{company.industry}</span>}
            </div>
          </div>
          {expanded ? <ChevronDown size={13} className="text-brand-gray-400 ml-auto"/> : <ChevronRight size={13} className="text-brand-gray-400 ml-auto"/>}
        </button>
        {company.role !== 'manufacturer' && (
          <button onClick={() => { if (!expanded) { setExpanded(true); loadOrders() } setShowAddOrder(true) }}
            className="flex items-center gap-1.5 text-brand-accent text-xs font-mono border border-brand-accent/40 hover:border-brand-accent px-2 py-1 transition-colors cursor-pointer">
            <Plus size={11}/> Order
          </button>
        )}
        <button onClick={() => onDeleteCompany(company.id)} className="text-brand-gray-600 hover:text-red-400 cursor-pointer p-1">
          <Trash2 size={13}/>
        </button>
      </div>

      {expanded && (
        <div className="p-3 space-y-2">
          {company.role === 'manufacturer' && orders.length > 0 && (
            <div className="text-[10px] font-mono text-yellow-400 px-1 mb-2 flex items-center gap-1">
              <Factory size={9}/> Orders linked to this manufacturer:
            </div>
          )}
          {loading && <p className="text-brand-gray-400 text-xs font-mono text-center py-4">Loading...</p>}
          {!loading && orders.length === 0 && (
            <div className="text-center py-5">
              <p className="text-brand-gray-400 text-xs font-mono">
                {company.role === 'manufacturer' ? 'No orders linked to this manufacturer yet' : 'No orders yet'}
              </p>
              {company.role !== 'manufacturer' && (
                <button onClick={() => setShowAddOrder(true)} className="text-brand-accent text-xs font-mono hover:underline mt-1 cursor-pointer">
                  + Create first order
                </button>
              )}
            </div>
          )}
          {orders.map(order => (
            <OrderCard key={order.id} order={order}
              company={company.role === 'manufacturer' ? (allCompanies.find(c => c.id === order.company_id) || company) : company}
              onDelete={handleDeleteOrder}/>
          ))}
        </div>
      )}

      {showAddOrder && (
        <AddOrderModal company={company} manufacturers={manufacturers}
          onClose={() => setShowAddOrder(false)}
          onAdded={o => { setOrders(prev => [o, ...prev]); setShowAddOrder(false) }}/>
      )}
    </div>
  )
}

// ─── MAIN PAGE ────────────────────────────────────────────────
export default function DocumentationPage() {
  const [companies, setCompanies] = useState([])
  const [loading, setLoading] = useState(true)
  const [showAddCompany, setShowAddCompany] = useState(false)
  const [search, setSearch] = useState('')
  const [filterRole, setFilterRole] = useState('all')

  useEffect(() => {
    getCompanies().then(data => { setCompanies(data || []); setLoading(false) }).catch(console.error)
  }, [])

  const manufacturers = companies.filter(c => c.role === 'manufacturer')

  async function handleDeleteCompany(id) {
    if (!confirm('Delete this company?')) return
    try { await deleteCompany(id); setCompanies(prev => prev.filter(c => c.id !== id)) }
    catch (e) { console.error(e) }
  }

  const filtered = companies.filter(c => {
    const matchSearch = c.name.toLowerCase().includes(search.toLowerCase())
    const matchRole = filterRole === 'all' || c.role === filterRole
    return matchSearch && matchRole
  })

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div><p className="eyebrow">Documentation</p><h2 className="section-title mt-0.5">Companies & Orders</h2></div>
        <button onClick={() => setShowAddCompany(true)} className="btn-primary flex items-center gap-2"><Plus size={13}/> Add Company</button>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Customers', value: companies.filter(c=>c.role==='customer').length, color: 'text-blue-400', icon: Users },
          { label: 'Manufacturers', value: companies.filter(c=>c.role==='manufacturer').length, color: 'text-yellow-400', icon: Factory },
          { label: 'Retainers', value: companies.filter(c=>c.role==='retainer').length, color: 'text-brand-accent', icon: Building2 },
        ].map(({ label, value, color, icon: Icon }) => (
          <div key={label} className="card py-3 flex items-center gap-3">
            <Icon size={14} className={`${color} flex-shrink-0`}/>
            <div><p className={`font-display font-bold text-2xl ${color}`}>{value}</p><p className="label mt-0">{label}</p></div>
          </div>
        ))}
      </div>

      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-gray-400"/>
          <input className="input pl-8" placeholder="Search companies..." value={search} onChange={e => setSearch(e.target.value)}/>
        </div>
        <div className="flex gap-1">
          {[['all','All'],['customer','Customers'],['manufacturer','Manufacturers'],['retainer','Retainers']].map(([val,lbl]) => (
            <button key={val} onClick={() => setFilterRole(val)}
              className={`px-3 py-2 text-xs font-mono border transition-colors cursor-pointer
                ${filterRole === val ? 'border-brand-accent text-brand-accent bg-brand-accent/10' : 'border-brand-gray-600 text-brand-gray-400 hover:border-brand-gray-400'}`}>
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12 text-brand-gray-400 font-mono text-sm">Loading...</div>
      ) : filtered.length === 0 ? (
        <div className="card text-center py-12">
          <Building2 size={24} className="text-brand-gray-600 mx-auto mb-3"/>
          <p className="text-brand-gray-400 text-sm font-mono">{search ? 'No companies match' : 'No companies added yet'}</p>
          {!search && <button onClick={() => setShowAddCompany(true)} className="text-brand-accent text-xs font-mono hover:underline mt-2 cursor-pointer">+ Add first company</button>}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(company => (
            <CompanySection key={company.id} company={company} manufacturers={manufacturers}
              allCompanies={companies} onDeleteCompany={handleDeleteCompany}/>
          ))}
        </div>
      )}

      {showAddCompany && (
        <AddCompanyModal onClose={() => setShowAddCompany(false)} onAdded={c => setCompanies(prev => [c, ...prev])}/>
      )}
    </div>
  )
}