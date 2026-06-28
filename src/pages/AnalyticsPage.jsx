import { useEffect, useState } from 'react'
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid,
         Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts'
import { TrendingUp, TrendingDown, IndianRupee, Building2, Receipt,
         Factory, Plus, X, Minus } from 'lucide-react'
import { getAllOrderFinancials, getCompanies, getFinancials,
         upsertFinancial, getOrders } from '../lib/db'

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
const COLORS = ['#C8F000','#60A5FA','#F59E0B','#34D399','#F87171','#A78BFA','#FB923C','#22D3EE']

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-brand-gray-800 border border-brand-gray-600 p-3 text-xs font-mono min-w-40">
      <p className="text-brand-gray-400 mb-2 border-b border-brand-gray-700 pb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }} className="flex justify-between gap-4">
          <span>{p.name}:</span>
          <span>₹{Number(p.value).toLocaleString('en-IN')}</span>
        </p>
      ))}
    </div>
  )
}

// Add retainer entry modal
function AddRetainerModal({ companies, onClose, onAdded }) {
  const retainers = companies.filter(c => c.role === 'retainer')
  const [form, setForm] = useState({ company_id: '', amount_ex_gst: '', gst_amount: '', month: new Date().getMonth()+1, year: new Date().getFullYear(), notes: '' })
  const [saving, setSaving] = useState(false)

  async function handleSubmit() {
    if (!form.company_id || !form.amount_ex_gst) return
    setSaving(true)
    try {
      const f = await upsertFinancial({ ...form, amount_ex_gst: parseFloat(form.amount_ex_gst), gst_amount: parseFloat(form.gst_amount)||0, month: Number(form.month), year: Number(form.year) })
      onAdded(f); onClose()
    } catch (e) { console.error(e) }
    finally { setSaving(false) }
  }

  return (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
      <div className="bg-brand-gray-800 border border-brand-gray-600 w-full max-w-md">
        <div className="flex items-center justify-between px-5 py-4 border-b border-brand-gray-700">
          <p className="font-display font-bold text-lg tracking-wider uppercase">Add Retainer Revenue</p>
          <button onClick={onClose} className="text-brand-gray-400 hover:text-white cursor-pointer"><X size={16}/></button>
        </div>
        <div className="p-5 space-y-4">
          <div>
            <label className="label">Retainer Company</label>
            <select className="input" value={form.company_id} onChange={e => setForm(f => ({ ...f, company_id: e.target.value }))}>
              <option value="">Select...</option>
              {retainers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Amount (Ex-GST) ₹</label>
              <input className="input" type="number" placeholder="0" value={form.amount_ex_gst} onChange={e => setForm(f => ({ ...f, amount_ex_gst: e.target.value }))}/></div>
            <div><label className="label">GST Amount ₹</label>
              <input className="input" type="number" placeholder="0" value={form.gst_amount} onChange={e => setForm(f => ({ ...f, gst_amount: e.target.value }))}/></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Month</label>
              <select className="input" value={form.month} onChange={e => setForm(f => ({ ...f, month: e.target.value }))}>
                {MONTHS.map((m,i) => <option key={i} value={i+1}>{m}</option>)}
              </select></div>
            <div><label className="label">Year</label>
              <input className="input" type="number" value={form.year} onChange={e => setForm(f => ({ ...f, year: e.target.value }))}/></div>
          </div>
          <div><label className="label">Notes</label>
            <input className="input" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}/></div>
        </div>
        <div className="px-5 pb-5 flex gap-2 justify-end">
          <button onClick={onClose} className="btn-ghost">Cancel</button>
          <button onClick={handleSubmit} disabled={saving || !form.company_id || !form.amount_ex_gst} className="btn-primary">
            {saving ? 'Saving...' : 'Add Entry'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function AnalyticsPage() {
  const [orderFins, setOrderFins] = useState([])
  const [retainerFins, setRetainerFins] = useState([])
  const [companies, setCompanies] = useState([])
  const [loading, setLoading] = useState(true)
  const [viewMode, setViewMode] = useState('monthly')
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear())
  const [filterCompany, setFilterCompany] = useState('all')
  const [showAddRetainer, setShowAddRetainer] = useState(false)
  const [activeTab, setActiveTab] = useState('overview') // overview | orders | retainer | manufacturers | gst

  useEffect(() => {
    Promise.all([getAllOrderFinancials(), getCompanies(), getFinancials()])
      .then(([of, c, rf]) => { setOrderFins(of||[]); setCompanies(c||[]); setRetainerFins(rf||[]) })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  // ── CALCULATIONS ──────────────────────────────────────────
  const filteredOrderFins = filterCompany === 'all' ? orderFins
    : orderFins.filter(f => f.orders?.company_id === filterCompany)

  // Total KPIs
  const totalRevenue = filteredOrderFins.reduce((s,f) => s + (f.customer_amount||0), 0)
    + retainerFins.reduce((s,f) => s + (f.amount_ex_gst||0), 0)
  const totalMfgCost = filteredOrderFins.reduce((s,f) => s + (f.has_manufacturer ? (f.manufacturer_amount||0) : 0), 0)
  const totalMaterialCost = filteredOrderFins.reduce((s,f) => s + (f.has_material ? (f.material_cost||0) : 0), 0)
  const totalGstToGovt = filteredOrderFins.reduce((s,f) => s + (f.net_gst_to_govt||0), 0)
  const totalNetProfit = filteredOrderFins.reduce((s,f) => s + (f.net_profit||0), 0)
    + retainerFins.reduce((s,f) => s + (f.amount_ex_gst||0), 0)
  const zeroOrLossOrders = filteredOrderFins.filter(f => f.net_profit <= 0).length

  // Monthly chart data
  const monthlyData = MONTHS.map((month, i) => {
    const mFins = filteredOrderFins.filter(f => f.orders?.month === i+1 && f.orders?.year === selectedYear)
    const rFins = retainerFins.filter(f => f.month === i+1 && f.year === selectedYear)
    return {
      month,
      revenue: mFins.reduce((s,f) => s+(f.customer_amount||0),0) + rFins.reduce((s,f) => s+(f.amount_ex_gst||0),0),
      mfgCost: mFins.reduce((s,f) => s+(f.has_manufacturer?(f.manufacturer_amount||0):0),0),
      materialCost: mFins.reduce((s,f) => s+(f.has_material?(f.material_cost||0):0),0),
      gstToGovt: mFins.reduce((s,f) => s+(f.net_gst_to_govt||0),0),
      netProfit: mFins.reduce((s,f) => s+(f.net_profit||0),0) + rFins.reduce((s,f) => s+(f.amount_ex_gst||0),0),
    }
  })

  // Yearly chart data
  const years = [...new Set([
    ...orderFins.map(f => f.orders?.year),
    ...retainerFins.map(f => f.year)
  ].filter(Boolean))].sort()

  const yearlyData = years.map(year => {
    const yFins = filteredOrderFins.filter(f => f.orders?.year === year)
    const rFins = retainerFins.filter(f => f.year === year)
    return {
      year: String(year),
      revenue: yFins.reduce((s,f) => s+(f.customer_amount||0),0) + rFins.reduce((s,f) => s+(f.amount_ex_gst||0),0),
      mfgCost: yFins.reduce((s,f) => s+(f.has_manufacturer?(f.manufacturer_amount||0):0),0),
      netProfit: yFins.reduce((s,f) => s+(f.net_profit||0),0) + rFins.reduce((s,f) => s+(f.amount_ex_gst||0),0),
    }
  })

  // Company-wise
  const customerCompanies = companies.filter(c => c.role === 'customer' || c.role === 'retainer')
  const companyData = customerCompanies.map((c,i) => {
    const cFins = orderFins.filter(f => f.orders?.company_id === c.id)
    const rFins = retainerFins.filter(f => f.company_id === c.id)
    const rev = cFins.reduce((s,f) => s+(f.customer_amount||0),0) + rFins.reduce((s,f) => s+(f.amount_ex_gst||0),0)
    const profit = cFins.reduce((s,f) => s+(f.net_profit||0),0) + rFins.reduce((s,f) => s+(f.amount_ex_gst||0),0)
    return { name: c.name, revenue: rev, profit, color: COLORS[i%COLORS.length], role: c.role }
  }).filter(c => c.revenue > 0).sort((a,b) => b.revenue - a.revenue)

  // Manufacturer-wise cost
  const manufacturerCompanies = companies.filter(c => c.role === 'manufacturer')
  const mfgData = manufacturerCompanies.map((m,i) => {
    const mFins = orderFins.filter(f => f.orders?.manufacturer_id === m.id)
    const totalPaid = mFins.reduce((s,f) => s+(f.manufacturer_amount||0),0)
    const totalGstPaid = mFins.reduce((s,f) => s+(f.input_gst_manufacturer||0),0)
    return { name: m.name, paid: totalPaid, gstPaid: totalGstPaid, orders: mFins.length, color: COLORS[i%COLORS.length] }
  }).filter(m => m.paid > 0)

  const chartData = viewMode === 'monthly' ? monthlyData : yearlyData
  const xKey = viewMode === 'monthly' ? 'month' : 'year'

  const kpis = [
    { label: 'Total Revenue', value: `₹${totalRevenue.toLocaleString('en-IN')}`, icon: IndianRupee, color: 'text-brand-accent' },
    { label: 'Mfg Cost Paid', value: `₹${totalMfgCost.toLocaleString('en-IN')}`, icon: Factory, color: 'text-yellow-400' },
    { label: 'Net GST to Govt', value: `₹${totalGstToGovt.toLocaleString('en-IN')}`, icon: Receipt, color: 'text-orange-400' },
    { label: 'Net Profit', value: `₹${totalNetProfit.toLocaleString('en-IN')}`, icon: totalNetProfit >= 0 ? TrendingUp : TrendingDown, color: totalNetProfit >= 0 ? 'text-green-400' : 'text-red-400' },
  ]

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div><p className="eyebrow">Analytics</p><h2 className="section-title mt-0.5">Financial Overview</h2></div>
        <div className="flex gap-2">
          <button onClick={() => setShowAddRetainer(true)} className="btn-ghost flex items-center gap-2 text-xs">
            <Plus size={13}/> Retainer Entry
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {kpis.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="card">
            <div className="flex items-start justify-between">
              <div>
                <p className="label">{label}</p>
                <p className={`font-display font-bold text-2xl ${color} mt-1`}>{loading ? '—' : value}</p>
              </div>
              <Icon size={14} className={`${color} opacity-60 mt-1`}/>
            </div>
          </div>
        ))}
      </div>

      {/* Zero/Loss orders alert */}
      {zeroOrLossOrders > 0 && (
        <div className="border border-red-800 bg-red-950/20 px-4 py-2.5 flex items-center gap-2">
          <TrendingDown size={13} className="text-red-400 flex-shrink-0"/>
          <p className="text-red-400 text-xs font-mono">
            {zeroOrLossOrders} order{zeroOrLossOrders > 1 ? 's' : ''} with zero or negative profit
          </p>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 flex-wrap">
        {[
          ['overview','Overview'],
          ['orders','Order-wise'],
          ['retainer','Retainer'],
          ['manufacturers','Manufacturers'],
          ['gst','GST'],
        ].map(([val,lbl]) => (
          <button key={val} onClick={() => setActiveTab(val)}
            className={`px-3 py-1.5 text-xs font-mono border transition-colors cursor-pointer
              ${activeTab === val ? 'border-brand-accent text-brand-accent bg-brand-accent/10' : 'border-brand-gray-600 text-brand-gray-400 hover:border-brand-gray-400'}`}>
            {lbl}
          </button>
        ))}
      </div>

      {/* Controls */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex gap-1">
          {[['monthly','Monthly'],['yearly','Yearly']].map(([val,lbl]) => (
            <button key={val} onClick={() => setViewMode(val)}
              className={`px-3 py-1.5 text-xs font-mono border transition-colors cursor-pointer
                ${viewMode === val ? 'border-brand-accent text-brand-accent bg-brand-accent/10' : 'border-brand-gray-600 text-brand-gray-400'}`}>
              {lbl}
            </button>
          ))}
        </div>
        {viewMode === 'monthly' && (
          <select className="input w-auto text-xs py-1.5" value={selectedYear} onChange={e => setSelectedYear(Number(e.target.value))}>
            {[2023,2024,2025,2026].map(y => <option key={y}>{y}</option>)}
          </select>
        )}
        <select className="input w-auto text-xs py-1.5 ml-auto" value={filterCompany} onChange={e => setFilterCompany(e.target.value)}>
          <option value="all">All Companies</option>
          {customerCompanies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>

      {/* ── OVERVIEW TAB ── */}
      {activeTab === 'overview' && (
        <div className="space-y-5">
          <div className="card">
            <p className="eyebrow mb-4">{viewMode === 'monthly' ? `Revenue vs Profit — ${selectedYear}` : 'Year-on-Year'}</p>
            {orderFins.length === 0 && retainerFins.length === 0 ? (
              <div className="h-48 flex items-center justify-center">
                <p className="text-brand-gray-400 text-xs font-mono">No financial data yet</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={chartData} barSize={viewMode==='monthly'?12:36} barGap={2}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2A2A2A" vertical={false}/>
                  <XAxis dataKey={xKey} tick={{ fill:'#888', fontSize:10, fontFamily:'JetBrains Mono' }} axisLine={false} tickLine={false}/>
                  <YAxis tick={{ fill:'#888', fontSize:10, fontFamily:'JetBrains Mono' }} axisLine={false} tickLine={false}
                    tickFormatter={v => `₹${v>=1000?`${(v/1000).toFixed(0)}K`:v}`}/>
                  <Tooltip content={<CustomTooltip/>}/>
                  <Legend wrapperStyle={{ fontSize:10, fontFamily:'JetBrains Mono' }}/>
                  <Bar dataKey="revenue" name="Revenue" fill="#C8F000" radius={[2,2,0,0]}/>
                  <Bar dataKey="mfgCost" name="Mfg Cost" fill="#F59E0B" radius={[2,2,0,0]}/>
                  <Bar dataKey="netProfit" name="Net Profit" radius={[2,2,0,0]}
                    fill="#34D399"
                    label={false}>
                    {chartData.map((entry, i) => (
                      <Cell key={i} fill={entry.netProfit < 0 ? '#F87171' : entry.netProfit === 0 ? '#888' : '#34D399'}/>
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Company pie */}
          <div className="grid lg:grid-cols-2 gap-5">
            <div className="card">
              <p className="eyebrow mb-4">Revenue by Company</p>
              {companyData.length === 0 ? (
                <div className="h-40 flex items-center justify-center">
                  <p className="text-brand-gray-400 text-xs font-mono">No data</p>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={companyData} dataKey="revenue" nameKey="name" cx="50%" cy="50%" outerRadius={80} innerRadius={45}>
                      {companyData.map((entry, i) => <Cell key={i} fill={entry.color}/>)}
                    </Pie>
                    <Tooltip formatter={(v,n) => [`₹${Number(v).toLocaleString('en-IN')}`, n]}
                      contentStyle={{ background:'#1A1A1A', border:'1px solid #3A3A3A', fontSize:11, fontFamily:'JetBrains Mono' }}/>
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
            <div className="card">
              <p className="eyebrow mb-4">Company Breakdown</p>
              <div className="space-y-3">
                {companyData.map((c, i) => (
                  <div key={i}>
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full" style={{ background: c.color }}/>
                        <span className="text-brand-white text-xs truncate max-w-28">{c.name}</span>
                        <span className={`text-[9px] font-mono ${c.role==='retainer'?'text-brand-accent':'text-blue-400'}`}>
                          {c.role}
                        </span>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-mono" style={{ color: c.color }}>₹{c.revenue.toLocaleString('en-IN')}</p>
                        <p className={`text-[10px] font-mono ${c.profit<0?'text-red-400':c.profit===0?'text-brand-gray-400':'text-green-400'}`}>
                          profit: ₹{c.profit.toLocaleString('en-IN')}
                        </p>
                      </div>
                    </div>
                    <div className="h-0.5 bg-brand-gray-700">
                      <div className="h-full transition-all" style={{ width:`${(c.revenue/Math.max(...companyData.map(x=>x.revenue)))*100}%`, background:c.color }}/>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── ORDERS TAB ── */}
      {activeTab === 'orders' && (
        <div className="card">
          <p className="eyebrow mb-4">All Order Financials</p>
          {filteredOrderFins.length === 0 ? (
            <p className="text-brand-gray-400 text-xs font-mono text-center py-8">No order financial data yet</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs font-mono">
                <thead>
                  <tr className="border-b border-brand-gray-700">
                    {['Order','Customer','Mfg','Customer ₹','Mfg Cost ₹','Material ₹','Net GST ₹','Net Profit'].map(h => (
                      <th key={h} className="text-brand-gray-400 text-left py-2 pr-4 font-normal whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredOrderFins.map((f, i) => (
                    <tr key={i} className={`border-b border-brand-gray-800 hover:bg-brand-gray-800/50
                      ${f.net_profit < 0 ? 'bg-red-950/10' : f.net_profit === 0 ? 'bg-brand-gray-800/30' : ''}`}>
                      <td className="py-2 pr-4 text-brand-white truncate max-w-32">{f.orders?.label || '—'}</td>
                      <td className="py-2 pr-4 text-blue-400 truncate max-w-24">{f.orders?.company?.name || '—'}</td>
                      <td className="py-2 pr-4 text-yellow-400 truncate max-w-24">{f.orders?.manufacturer?.name || '—'}</td>
                      <td className="py-2 pr-4 text-brand-accent">₹{(f.customer_amount||0).toLocaleString('en-IN')}</td>
                      <td className="py-2 pr-4 text-yellow-400">{f.has_manufacturer ? `₹${(f.manufacturer_amount||0).toLocaleString('en-IN')}` : '—'}</td>
                      <td className="py-2 pr-4 text-purple-400">{f.has_material ? `₹${(f.material_cost||0).toLocaleString('en-IN')}` : '—'}</td>
                      <td className="py-2 pr-4 text-orange-400">₹{(f.net_gst_to_govt||0).toLocaleString('en-IN')}</td>
                      <td className={`py-2 pr-4 font-bold ${f.net_profit<0?'text-red-400':f.net_profit===0?'text-brand-gray-400':'text-green-400'}`}>
                        {f.net_profit<0?'▼':f.net_profit===0?'—':'▲'} ₹{Math.abs(f.net_profit||0).toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ── RETAINER TAB ── */}
      {activeTab === 'retainer' && (
        <div className="space-y-4">
          <div className="card">
            <p className="eyebrow mb-4">Retainer Revenue (Monthly Fixed)</p>
            {retainerFins.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-brand-gray-400 text-xs font-mono">No retainer entries yet</p>
                <button onClick={() => setShowAddRetainer(true)} className="text-brand-accent text-xs font-mono hover:underline mt-2 cursor-pointer">
                  + Add retainer entry
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs font-mono">
                  <thead>
                    <tr className="border-b border-brand-gray-700">
                      {['Company','Month','Year','Amount ₹','GST ₹','Total ₹'].map(h => (
                        <th key={h} className="text-brand-gray-400 text-left py-2 pr-4 font-normal">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {retainerFins.map((f, i) => {
                      const c = companies.find(c => c.id === f.company_id)
                      return (
                        <tr key={i} className="border-b border-brand-gray-800 hover:bg-brand-gray-800/50">
                          <td className="py-2 pr-4 text-brand-accent">{c?.name||'—'}</td>
                          <td className="py-2 pr-4 text-brand-gray-400">{MONTHS[(f.month||1)-1]}</td>
                          <td className="py-2 pr-4 text-brand-gray-400">{f.year}</td>
                          <td className="py-2 pr-4 text-green-400">₹{(f.amount_ex_gst||0).toLocaleString('en-IN')}</td>
                          <td className="py-2 pr-4 text-orange-400">₹{(f.gst_amount||0).toLocaleString('en-IN')}</td>
                          <td className="py-2 pr-4 text-brand-white">₹{((f.amount_ex_gst||0)+(f.gst_amount||0)).toLocaleString('en-IN')}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── MANUFACTURERS TAB ── */}
      {activeTab === 'manufacturers' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
            {mfgData.length === 0 ? (
              <div className="col-span-3 card text-center py-8">
                <p className="text-brand-gray-400 text-xs font-mono">No manufacturer payments recorded yet</p>
              </div>
            ) : mfgData.map((m, i) => (
              <div key={i} className="card border-yellow-900/40">
                <div className="flex items-center gap-2 mb-3">
                  <Factory size={13} className="text-yellow-400"/>
                  <p className="text-brand-white text-sm font-medium truncate">{m.name}</p>
                </div>
                <p className="label">Total Paid (Ex-GST)</p>
                <p className="text-yellow-400 font-display font-bold text-2xl">₹{m.paid.toLocaleString('en-IN')}</p>
                <p className="text-orange-400 text-xs font-mono mt-1">+ ₹{m.gstPaid.toLocaleString('en-IN')} GST paid</p>
                <p className="text-brand-gray-400 text-[10px] font-mono mt-2">{m.orders} order{m.orders!==1?'s':''}</p>
              </div>
            ))}
          </div>

          {mfgData.length > 0 && (
            <div className="card">
              <p className="eyebrow mb-4">Manufacturer Cost Comparison</p>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={mfgData} barSize={40}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2A2A2A" vertical={false}/>
                  <XAxis dataKey="name" tick={{ fill:'#888', fontSize:10, fontFamily:'JetBrains Mono' }} axisLine={false} tickLine={false}/>
                  <YAxis tick={{ fill:'#888', fontSize:10, fontFamily:'JetBrains Mono' }} axisLine={false} tickLine={false}
                    tickFormatter={v => `₹${v>=1000?`${(v/1000).toFixed(0)}K`:v}`}/>
                  <Tooltip content={<CustomTooltip/>}/>
                  <Bar dataKey="paid" name="Amount Paid" fill="#F59E0B" radius={[2,2,0,0]}/>
                  <Bar dataKey="gstPaid" name="GST Paid" fill="#FB923C" radius={[2,2,0,0]}/>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}

      {/* ── GST TAB ── */}
      {activeTab === 'gst' && (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Total Output GST', desc: 'Collected from customers', value: filteredOrderFins.reduce((s,f)=>s+(f.output_gst||0),0), color: 'text-orange-400' },
              { label: 'Total Input GST', desc: 'Paid to manufacturers + material', value: filteredOrderFins.reduce((s,f)=>s+(f.input_gst_manufacturer||0)+(f.input_gst_material||0),0), color: 'text-yellow-400' },
              { label: 'Net GST to Govt', desc: 'Output − Input', value: totalGstToGovt, color: 'text-red-400' },
            ].map(({ label, desc, value, color }) => (
              <div key={label} className="card">
                <p className="label">{label}</p>
                <p className={`font-display font-bold text-2xl ${color} mt-1`}>₹{value.toLocaleString('en-IN')}</p>
                <p className="text-brand-gray-600 text-[10px] font-mono mt-1">{desc}</p>
              </div>
            ))}
          </div>

          <div className="card">
            <p className="eyebrow mb-4">GST Breakdown by Order</p>
            {filteredOrderFins.length === 0 ? (
              <p className="text-brand-gray-400 text-xs font-mono text-center py-6">No data</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs font-mono">
                  <thead>
                    <tr className="border-b border-brand-gray-700">
                      {['Order','Output GST','Input GST (Mfg)','Input GST (Material)','Net to Govt'].map(h => (
                        <th key={h} className="text-brand-gray-400 text-left py-2 pr-4 font-normal whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrderFins.map((f, i) => (
                      <tr key={i} className="border-b border-brand-gray-800 hover:bg-brand-gray-800/50">
                        <td className="py-2 pr-4 text-brand-white truncate max-w-32">{f.orders?.label||'—'}</td>
                        <td className="py-2 pr-4 text-orange-400">₹{(f.output_gst||0).toLocaleString('en-IN')}</td>
                        <td className="py-2 pr-4 text-yellow-400">{f.has_manufacturer?`₹${(f.input_gst_manufacturer||0).toLocaleString('en-IN')}`:'—'}</td>
                        <td className="py-2 pr-4 text-purple-400">{f.has_material?`₹${(f.input_gst_material||0).toLocaleString('en-IN')}`:'—'}</td>
                        <td className="py-2 pr-4 text-red-400 font-bold">₹{(f.net_gst_to_govt||0).toLocaleString('en-IN')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {showAddRetainer && (
        <AddRetainerModal companies={companies} onClose={() => setShowAddRetainer(false)}
          onAdded={f => { setRetainerFins(prev => [...prev, f]); setShowAddRetainer(false) }}/>
      )}
    </div>
  )
}