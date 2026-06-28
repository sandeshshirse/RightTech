import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Building2, FileText, TrendingUp, Bell, ArrowRight, Cpu, Settings2 } from 'lucide-react'
import { getCompanies, getOrders, getReminders, getFinancials, getAllOrderFinancials } from '../lib/db'
import { format, isToday, isTomorrow, parseISO } from 'date-fns'
import { ExportTriggerButton } from '../components/shared/ExportModal'

const SERVICES = [
  { label: 'Die Design',   desc: 'Precision die tooling in CATIA V5' },
  { label: 'Punch Design', desc: 'Custom punch tool engineering' },
  { label: 'Assembly',     desc: 'Full assembly modelling & validation' },
  { label: 'Fixtures',     desc: 'Jig & fixture 3D design' },
  { label: 'Modelling',    desc: 'Surface & solid part modelling' },
]

export default function DashboardPage() {
  const [companies, setCompanies] = useState([])
  const [orders, setOrders] = useState([])
  const [reminders, setReminders] = useState([])
  const [retainerFins, setRetainerFins] = useState([])
  const [orderFins, setOrderFins] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      try {
        const [c, o, r, rf, of_] = await Promise.all([
          getCompanies(),
          getOrders(),
          getReminders(),
          getFinancials(),
          getAllOrderFinancials(),
        ])
        setCompanies(c || [])
        setOrders(o || [])
        setReminders((r || []).filter(r => !r.is_done))
        setRetainerFins(rf || [])
        setOrderFins(of_ || [])
      } catch (e) {
        console.error(e)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  // Revenue from customer orders (ex-GST)
  const orderRevenue = orderFins.reduce((s, f) => s + (f.customer_amount || 0), 0)
  // Revenue from retainer companies (ex-GST)
  const retainerRevenue = retainerFins.reduce((s, f) => s + (f.amount_ex_gst || 0), 0)
  // Total net revenue
  const totalRevenue = orderRevenue + retainerRevenue

  // Net profit from orders
  const totalNetProfit = orderFins.reduce((s, f) => s + (f.net_profit || 0), 0)
    + retainerRevenue

  const upcomingReminders = reminders.slice(0, 3)

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Hero */}
      <div className="relative border border-brand-gray-700 bg-brand-gray-900 p-6 lg:p-8 overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 opacity-5">
          <svg viewBox="0 0 200 200" fill="none">
            <circle cx="100" cy="100" r="80" stroke="#C8F000" strokeWidth="2"/>
            <circle cx="100" cy="100" r="60" stroke="#C8F000" strokeWidth="1"/>
            <line x1="20" y1="100" x2="180" y2="100" stroke="#C8F000" strokeWidth="0.5"/>
            <line x1="100" y1="20" x2="100" y2="180" stroke="#C8F000" strokeWidth="0.5"/>
          </svg>
        </div>
        <p className="eyebrow mb-2">Welcome back, Dnyanoba</p>
        <h1 className="font-display font-extrabold text-4xl lg:text-5xl uppercase tracking-wider text-brand-white">
          Right Tech<span className="text-brand-accent">.</span>
        </h1>
        <p className="text-brand-gray-400 text-sm mt-1 font-mono">3D Automobile Designs</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/docs" className="btn-primary text-xs inline-flex items-center gap-2">
            Documentation <ArrowRight size={13}/>
          </Link>
          <Link to="/analytics" className="btn-ghost text-xs inline-flex items-center gap-2">
            View Analytics <ArrowRight size={13}/>
          </Link>
          <ExportTriggerButton/>
          

          
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Total Companies', value: companies.length, icon: Building2, color: 'text-brand-accent' },
          { label: 'Total Orders', value: orders.length, icon: FileText, color: 'text-blue-400' },
          { label: 'Net Revenue', value: `₹${totalRevenue.toLocaleString('en-IN')}`, icon: TrendingUp, color: 'text-green-400' },
          { label: 'Net Profit', value: `₹${totalNetProfit.toLocaleString('en-IN')}`, icon: TrendingUp, color: totalNetProfit >= 0 ? 'text-brand-accent' : 'text-red-400' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="card">
            <div className="flex items-start justify-between">
              <div>
                <p className="label">{label}</p>
                <p className={`font-display font-bold text-2xl ${color} mt-1`}>
                  {loading ? '—' : value}
                </p>
              </div>
              <Icon size={16} className={`${color} opacity-60 mt-1`}/>
            </div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Services */}
        <div>
          <p className="eyebrow mb-3">Our Services</p>
          <div className="space-y-2">
            {SERVICES.map((s, i) => (
              <div key={i} className="flex items-center gap-4 card py-3">
                <span className="font-mono text-brand-accent text-xs w-4">{String(i+1).padStart(2,'0')}</span>
                <div>
                  <p className="text-brand-white text-sm font-medium">{s.label}</p>
                  <p className="text-brand-gray-400 text-xs mt-0.5">{s.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Reminders + Companies */}
        <div className="space-y-5">
          {/* Reminders */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <p className="eyebrow">Upcoming Reminders</p>
              <Link to="/reminders" className="text-brand-accent text-xs font-mono hover:underline">View all</Link>
            </div>
            {upcomingReminders.length === 0 ? (
              <div className="card py-6 text-center">
                <p className="text-brand-gray-400 text-xs font-mono">No pending reminders</p>
              </div>
            ) : (
              <div className="space-y-2">
                {upcomingReminders.map(r => (
                  <div key={r.id} className="card py-3 flex items-center gap-3">
                    <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                      isToday(parseISO(r.reminder_date)) ? 'bg-red-400' :
                      isTomorrow(parseISO(r.reminder_date)) ? 'bg-orange-400' : 'bg-brand-gray-600'
                    }`}/>
                    <div className="flex-1 min-w-0">
                      <p className="text-brand-white text-xs truncate">{r.note}</p>
                      <p className="text-brand-gray-400 text-[10px] font-mono mt-0.5">
                        {r.companies?.name} · {format(parseISO(r.reminder_date), 'dd MMM yyyy')}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent companies */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <p className="eyebrow">Recent Companies</p>
              <Link to="/docs" className="text-brand-accent text-xs font-mono hover:underline">Manage</Link>
            </div>
            {companies.length === 0 ? (
              <div className="card py-6 text-center">
                <p className="text-brand-gray-400 text-xs font-mono">No companies added yet</p>
                <Link to="/docs" className="text-brand-accent text-xs font-mono hover:underline mt-1 block">
                  + Add your first company
                </Link>
              </div>
            ) : (
              <div className="space-y-2">
                {companies.slice(0, 4).map(c => (
                  <Link key={c.id} to={`/docs`}
                    className="card-hover py-3 flex items-center justify-between">
                    <div>
                      <p className="text-brand-white text-xs font-medium">{c.name}</p>
                      <p className="text-brand-gray-400 text-[10px] font-mono mt-0.5">
                        {c.industry || 'Automobile'}
                      </p>
                    </div>
                    <span className={`stage-badge text-[9px] ${
                      c.role === 'manufacturer' ? 'border-yellow-800 text-yellow-400' :
                      c.role === 'retainer' ? 'border-brand-accent/30 text-brand-accent' :
                      'border-blue-800 text-blue-400'
                    }`}>
                      {c.role === 'manufacturer' ? 'Manufacturer' :
                       c.role === 'retainer' ? 'Retainer' : 'Customer'}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tools banner */}
      <div className="border border-brand-gray-700 p-4 flex items-center gap-4 bg-brand-gray-900/40">
        <div className="flex gap-3">
          <div className="flex items-center gap-2 text-brand-gray-400 text-xs font-mono">
            <Cpu size={12} className="text-brand-accent"/> CATIA V5
          </div>
          <div className="w-px h-3 bg-brand-gray-700 self-center"/>
          <div className="flex items-center gap-2 text-brand-gray-400 text-xs font-mono">
            <Settings2 size={12} className="text-brand-accent"/> AutoCAD
          </div>
        </div>
        <div className="flex-1"/>
        <p className="text-brand-gray-600 text-[10px] font-mono">Founded by Dnyanoba Shirse</p>
      </div>
    </div>
  )
}