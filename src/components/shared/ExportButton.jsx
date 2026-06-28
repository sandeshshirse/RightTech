import { useState } from 'react'
import * as XLSX from 'xlsx'
import { Download, FileSpreadsheet, Loader } from 'lucide-react'
import { getCompanies, getOrders, getFinancials } from '../../lib/db'

const STAGE_LABELS = ['Enquiry', 'Quotation', 'Purchase Order', 'Sale Report', 'GST Report']
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

export default function ExportButton() {
  const [loading, setLoading] = useState(false)

  async function handleExport() {
    setLoading(true)
    try {
      // Fetch all data
      const [companies, financials] = await Promise.all([
        getCompanies(),
        getFinancials(),
      ])

      // Fetch all orders for all companies
      const allOrders = []
      for (const company of companies) {
        const orders = await getOrders(company.id)
        if (orders) {
          orders.forEach(order => allOrders.push({ ...order, companyName: company.name, companyType: company.type }))
        }
      }

      // Sort orders by created_at (oldest first — sequential)
      allOrders.sort((a, b) => new Date(a.created_at) - new Date(b.created_at))

      const wb = XLSX.utils.book_new()

      // ─── SHEET 1: COVER ───────────────────────────────────────
      const coverData = [
        ['RIGHT TECH SOLUTIONS'],
        ['3D Automobile Designs · CATIA V5 · AutoCAD'],
        ['Founder: Dnyanoba Shirse'],
        [''],
        [`Export Date: ${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}`],
        [''],
        ['SUMMARY'],
        ['Total Companies', companies.length],
        ['Total Orders', allOrders.length],
        ['Total Revenue (Ex-GST)', `₹${financials.reduce((s, f) => s + (f.amount_ex_gst || 0), 0).toLocaleString('en-IN')}`],
        ['Total GST Collected', `₹${financials.reduce((s, f) => s + (f.gst_amount || 0), 0).toLocaleString('en-IN')}`],
        ['Total Revenue (Incl. GST)', `₹${financials.reduce((s, f) => s + (f.amount_ex_gst || 0) + (f.gst_amount || 0), 0).toLocaleString('en-IN')}`],
      ]
      const coverSheet = XLSX.utils.aoa_to_sheet(coverData)
      coverSheet['!cols'] = [{ wch: 30 }, { wch: 40 }]
      coverSheet['A1'].s = { font: { bold: true, sz: 18 } }
      XLSX.utils.book_append_sheet(wb, coverSheet, 'Cover')

      // ─── SHEET 2: ALL ORDERS (Sequential) ─────────────────────
      const ordersHeader = [
        'Sr. No.',
        'Company Name',
        'Company Type',
        'Order Label',
        'Month',
        'Year',
        // Stage columns
        'Enquiry — Start Date',
        'Enquiry — End Date',
        'Enquiry — Status',
        'Enquiry — File URL',
        'Quotation — Start Date',
        'Quotation — End Date',
        'Quotation — Status',
        'Quotation — File URL',
        'Purchase Order — Start Date',
        'Purchase Order — End Date',
        'Purchase Order — Status',
        'Purchase Order — File URL',
        'Sale Report — Start Date',
        'Sale Report — End Date',
        'Sale Report — Status',
        'Sale Report — File URL',
        'GST Report — Start Date',
        'GST Report — End Date',
        'GST Report — Status',
        'GST Report — File URL',
        // Financial
        'Amount (Ex-GST) ₹',
        'GST Amount ₹',
        'Total Amount ₹',
        'Notes',
      ]

      const ordersRows = [ordersHeader]

      allOrders.forEach((order, index) => {
        const stages = order.order_stages || []
        const financial = financials.find(f => f.order_id === order.id)

        const getStage = (num) => stages.find(s => s.stage_number === num)

        const row = [
          index + 1,
          order.companyName,
          order.companyType === 1 ? 'Type 1 — Order Based' : 'Type 2 — Retainer',
          order.label || `Order ${index + 1}`,
          order.month ? MONTHS[order.month - 1] : '',
          order.year || '',
        ]

        // Add 5 stage columns (4 cols each)
        for (let i = 1; i <= 5; i++) {
          const stage = getStage(i)
          row.push(
            stage?.start_date || '',
            stage?.end_date || '',
            stage?.is_complete ? 'Complete' : 'Pending',
            stage?.file_url || '',
          )
        }

        // Financial
        const netAmt = financial?.amount_ex_gst || 0
        const gstAmt = financial?.gst_amount || 0
        row.push(
          netAmt > 0 ? netAmt : '',
          gstAmt > 0 ? gstAmt : '',
          netAmt + gstAmt > 0 ? netAmt + gstAmt : '',
          order.notes || '',
        )

        ordersRows.push(row)
      })

      const ordersSheet = XLSX.utils.aoa_to_sheet(ordersRows)

      // Column widths
      ordersSheet['!cols'] = [
        { wch: 6 },   // Sr No
        { wch: 25 },  // Company
        { wch: 20 },  // Type
        { wch: 30 },  // Label
        { wch: 8 },   // Month
        { wch: 6 },   // Year
        // 5 stages × 4 cols
        ...Array(20).fill({ wch: 18 }),
        { wch: 18 },  // Amount
        { wch: 15 },  // GST
        { wch: 18 },  // Total
        { wch: 25 },  // Notes
      ]

      XLSX.utils.book_append_sheet(wb, ordersSheet, 'All Orders')

      // ─── SHEET 3: COMPANY WISE ────────────────────────────────
      const companyHeader = [
        'Company Name',
        'Type',
        'Industry',
        'Total Orders',
        'Completed Orders',
        'Total Revenue (Ex-GST) ₹',
        'Total GST ₹',
        'Total Revenue (Incl. GST) ₹',
      ]

      const companyRows = [companyHeader]

      companies.forEach(company => {
        const compOrders = allOrders.filter(o => o.companyName === company.name)
        const compFinancials = financials.filter(f => f.company_id === company.id)
        const completedOrders = compOrders.filter(o =>
          (o.order_stages || []).filter(s => s.is_complete).length === 5
        ).length

        const net = compFinancials.reduce((s, f) => s + (f.amount_ex_gst || 0), 0)
        const gst = compFinancials.reduce((s, f) => s + (f.gst_amount || 0), 0)

        companyRows.push([
          company.name,
          company.type === 1 ? 'Order Based' : 'Retainer',
          company.industry || 'Automobile',
          compOrders.length,
          completedOrders,
          net > 0 ? net : '',
          gst > 0 ? gst : '',
          net + gst > 0 ? net + gst : '',
        ])
      })

      // Total row
      const totalNet = financials.reduce((s, f) => s + (f.amount_ex_gst || 0), 0)
      const totalGst = financials.reduce((s, f) => s + (f.gst_amount || 0), 0)
      companyRows.push([
        'TOTAL',
        '', '', '',
        '',
        totalNet,
        totalGst,
        totalNet + totalGst,
      ])

      const companySheet = XLSX.utils.aoa_to_sheet(companyRows)
      companySheet['!cols'] = [
        { wch: 28 }, { wch: 15 }, { wch: 15 },
        { wch: 14 }, { wch: 18 },
        { wch: 22 }, { wch: 15 }, { wch: 24 },
      ]
      XLSX.utils.book_append_sheet(wb, companySheet, 'Company Wise')

      // ─── SHEET 4: REVENUE MONTH WISE ──────────────────────────
      const monthHeader = ['Year', 'Month', 'Company', 'Order', 'Amount (Ex-GST) ₹', 'GST ₹', 'Total ₹', 'Notes']
      const monthRows = [monthHeader]

      const sortedFinancials = [...financials].sort((a, b) =>
        a.year !== b.year ? a.year - b.year : a.month - b.month
      )

      sortedFinancials.forEach(f => {
        const company = companies.find(c => c.id === f.company_id)
        const order = allOrders.find(o => o.id === f.order_id)
        monthRows.push([
          f.year || '',
          f.month ? MONTHS[f.month - 1] : '',
          company?.name || '',
          order?.label || '',
          f.amount_ex_gst || '',
          f.gst_amount || '',
          (f.amount_ex_gst || 0) + (f.gst_amount || 0),
          f.notes || '',
        ])
      })

      const monthSheet = XLSX.utils.aoa_to_sheet(monthRows)
      monthSheet['!cols'] = [
        { wch: 8 }, { wch: 8 }, { wch: 25 }, { wch: 25 },
        { wch: 20 }, { wch: 12 }, { wch: 18 }, { wch: 25 },
      ]
      XLSX.utils.book_append_sheet(wb, monthSheet, 'Revenue Month Wise')

      // ─── DOWNLOAD ─────────────────────────────────────────────
      const date = new Date().toISOString().split('T')[0]
      XLSX.writeFile(wb, `RightTechSolutions_Backup_${date}.xlsx`)

    } catch (err) {
      console.error('Export error:', err)
      alert('Export failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <button
      onClick={handleExport}
      disabled={loading}
      className="flex items-center gap-2 border border-brand-accent text-brand-accent hover:bg-brand-accent
                 hover:text-brand-black px-4 py-2 text-xs font-mono uppercase tracking-widest
                 transition-colors duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
    >
      {loading
        ? <><Loader size={13} className="animate-spin"/> Exporting...</>
        : <><FileSpreadsheet size={13}/> Export Excel</>
      }
    </button>
  )
}
