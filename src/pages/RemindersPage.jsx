import { useEffect, useState } from 'react'
import { Bell, Plus, Check, Trash2, X, Calendar, Building2 } from 'lucide-react'
import { getReminders, addReminder, toggleReminder, deleteReminder, getCompanies } from '../lib/db'
import { format, parseISO, isToday, isTomorrow, isPast } from 'date-fns'

const STAGE_LABELS = ['Enquiry', 'Quotation', 'Purchase Order', 'Sale Report', 'GST Report']

function AddReminderModal({ companies, onClose, onAdded }) {
  const [form, setForm] = useState({
    company_id: '', stage: '', reminder_date: '', note: ''
  })
  const [saving, setSaving] = useState(false)

  async function handleSubmit() {
    if (!form.note.trim() || !form.reminder_date) return
    setSaving(true)
    try {
      const r = await addReminder({
        company_id: form.company_id || null,
        stage: form.stage ? Number(form.stage) : null,
        reminder_date: form.reminder_date,
        note: form.note,
        is_done: false,
      })
      onAdded(r)
      onClose()
    } catch (e) { console.error(e) }
    finally { setSaving(false) }
  }

  return (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
      <div className="bg-brand-gray-800 border border-brand-gray-600 w-full max-w-md">
        <div className="flex items-center justify-between px-5 py-4 border-b border-brand-gray-700">
          <p className="font-display font-700 text-lg tracking-wider uppercase">New Reminder</p>
          <button onClick={onClose} className="text-brand-gray-400 hover:text-white cursor-pointer"><X size={16}/></button>
        </div>
        <div className="p-5 space-y-4">
          <div>
            <label className="label">Note *</label>
            <input className="input" placeholder="e.g. Send quotation to Tata Motors"
              value={form.note} onChange={e => setForm(f => ({ ...f, note: e.target.value }))}/>
          </div>
          <div>
            <label className="label">Date *</label>
            <input className="input" type="date" value={form.reminder_date}
              onChange={e => setForm(f => ({ ...f, reminder_date: e.target.value }))}/>
          </div>
          <div>
            <label className="label">Company (optional)</label>
            <select className="input" value={form.company_id}
              onChange={e => setForm(f => ({ ...f, company_id: e.target.value }))}>
              <option value="">— None —</option>
              {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Stage (optional)</label>
            <select className="input" value={form.stage}
              onChange={e => setForm(f => ({ ...f, stage: e.target.value }))}>
              <option value="">— None —</option>
              {STAGE_LABELS.map((s, i) => <option key={i} value={i+1}>{s}</option>)}
            </select>
          </div>
        </div>
        <div className="px-5 pb-5 flex gap-2 justify-end">
          <button onClick={onClose} className="btn-ghost">Cancel</button>
          <button onClick={handleSubmit} disabled={saving || !form.note.trim() || !form.reminder_date}
            className="btn-primary">{saving ? 'Saving...' : 'Add Reminder'}</button>
        </div>
      </div>
    </div>
  )
}

function ReminderCard({ reminder, companies, onToggle, onDelete }) {
  const company = companies.find(c => c.id === reminder.company_id)
  const date = parseISO(reminder.reminder_date)
  const overdue = isPast(date) && !isToday(date) && !reminder.is_done

  const dateLabel = isToday(date) ? 'Today'
    : isTomorrow(date) ? 'Tomorrow'
    : format(date, 'dd MMM yyyy')

  const dotColor = reminder.is_done ? 'bg-brand-gray-600'
    : overdue ? 'bg-red-400 animate-pulse'
    : isToday(date) ? 'bg-orange-400'
    : isTomorrow(date) ? 'bg-yellow-400'
    : 'bg-brand-gray-600'

  return (
    <div className={`card flex items-start gap-3 transition-opacity ${reminder.is_done ? 'opacity-50' : ''}`}>
      <div className={`w-2 h-2 rounded-full flex-shrink-0 mt-1.5 ${dotColor}`}/>
      <div className="flex-1 min-w-0">
        <p className={`text-sm ${reminder.is_done ? 'line-through text-brand-gray-400' : 'text-brand-white'}`}>
          {reminder.note}
        </p>
        <div className="flex items-center gap-2 mt-1 flex-wrap">
          <span className={`text-[10px] font-mono ${
            overdue ? 'text-red-400' : isToday(date) ? 'text-orange-400' : 'text-brand-gray-400'
          }`}>
            <Calendar size={9} className="inline mr-1"/>{dateLabel}
            {overdue && ' · OVERDUE'}
          </span>
          {company && (
            <span className="text-[10px] font-mono text-brand-gray-400">
              <Building2 size={9} className="inline mr-1"/>{company.name}
            </span>
          )}
          {reminder.stage && (
            <span className="text-[10px] font-mono text-brand-accent border border-brand-accent/30 px-1.5 py-0.5">
              {STAGE_LABELS[reminder.stage - 1]}
            </span>
          )}
        </div>
      </div>
      <div className="flex items-center gap-1 flex-shrink-0">
        <button onClick={() => onToggle(reminder.id, !reminder.is_done)}
          className={`w-6 h-6 border flex items-center justify-center transition-colors cursor-pointer
            ${reminder.is_done
              ? 'border-brand-gray-600 text-brand-gray-600 hover:border-brand-gray-400'
              : 'border-brand-accent text-brand-accent hover:bg-brand-accent hover:text-brand-black'
            }`}>
          <Check size={11}/>
        </button>
        <button onClick={() => onDelete(reminder.id)}
          className="w-6 h-6 border border-brand-gray-700 text-brand-gray-600 hover:border-red-800
                     hover:text-red-400 flex items-center justify-center transition-colors cursor-pointer">
          <Trash2 size={11}/>
        </button>
      </div>
    </div>
  )
}

export default function RemindersPage() {
  const [reminders, setReminders] = useState([])
  const [companies, setCompanies] = useState([])
  const [loading, setLoading] = useState(true)
  const [showAdd, setShowAdd] = useState(false)
  const [filter, setFilter] = useState('pending') // pending | done | all

  useEffect(() => {
    Promise.all([getReminders(), getCompanies()])
      .then(([r, c]) => { setReminders(r || []); setCompanies(c || []) })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  async function handleToggle(id, isDone) {
    try {
      const updated = await toggleReminder(id, isDone)
      setReminders(prev => prev.map(r => r.id === id ? { ...r, is_done: isDone } : r))
    } catch (e) { console.error(e) }
  }

  async function handleDelete(id) {
    if (!confirm('Delete this reminder?')) return
    try {
      await deleteReminder(id)
      setReminders(prev => prev.filter(r => r.id !== id))
    } catch (e) { console.error(e) }
  }

  const filtered = reminders.filter(r => {
    if (filter === 'pending') return !r.is_done
    if (filter === 'done') return r.is_done
    return true
  })

  const pendingCount = reminders.filter(r => !r.is_done).length
  const overdueCount = reminders.filter(r => {
    if (r.is_done) return false
    const d = parseISO(r.reminder_date)
    return isPast(d) && !isToday(d)
  }).length

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="eyebrow">Reminders</p>
          <h2 className="section-title mt-0.5">Task Tracker</h2>
        </div>
        <button onClick={() => setShowAdd(true)} className="btn-primary flex items-center gap-2">
          <Plus size={13}/> Add Reminder
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Pending', value: pendingCount, color: 'text-brand-accent' },
          { label: 'Overdue', value: overdueCount, color: 'text-red-400' },
          { label: 'Total', value: reminders.length, color: 'text-brand-gray-200' },
        ].map(({ label, value, color }) => (
          <div key={label} className="card text-center py-3">
            <p className={`font-display font-700 text-3xl ${color}`}>{loading ? '—' : value}</p>
            <p className="label mt-1">{label}</p>
          </div>
        ))}
      </div>

      {/* Filter */}
      <div className="flex gap-1">
        {[['pending','Pending'], ['done','Completed'], ['all','All']].map(([val, lbl]) => (
          <button key={val} onClick={() => setFilter(val)}
            className={`px-3 py-1.5 text-xs font-mono border transition-colors cursor-pointer
              ${filter === val
                ? 'border-brand-accent text-brand-accent bg-brand-accent/10'
                : 'border-brand-gray-600 text-brand-gray-400 hover:border-brand-gray-400'
              }`}>
            {lbl}
          </button>
        ))}
      </div>

      {/* List */}
      {loading ? (
        <div className="text-center py-12 text-brand-gray-400 font-mono text-sm">Loading...</div>
      ) : filtered.length === 0 ? (
        <div className="card text-center py-12">
          <Bell size={24} className="text-brand-gray-600 mx-auto mb-3"/>
          <p className="text-brand-gray-400 text-sm font-mono">
            {filter === 'pending' ? 'No pending reminders' : filter === 'done' ? 'No completed reminders' : 'No reminders yet'}
          </p>
          {filter !== 'done' && (
            <button onClick={() => setShowAdd(true)}
              className="text-brand-accent text-xs font-mono hover:underline mt-2 cursor-pointer">
              + Add a reminder
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map(r => (
            <ReminderCard
              key={r.id} reminder={r} companies={companies}
              onToggle={handleToggle} onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      {showAdd && (
        <AddReminderModal
          companies={companies}
          onClose={() => setShowAdd(false)}
          onAdded={r => setReminders(prev => [r, ...prev])}
        />
      )}
    </div>
  )
}
