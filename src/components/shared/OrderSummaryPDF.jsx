import { useState } from 'react'
import { FileDown, Loader } from 'lucide-react'

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

const CUST_STAGE_LABELS = ['Enquiry','Quotation','Purchase Order','Sale Report','GST Report']
const MFG_STAGE_LABELS  = ['Enquiry to Mfg','Quotation from Mfg','PO to Mfg','Sale Report from Mfg','GST Report to Mfg']

const CUST_DIRECTIONS = ['Received from Customer','Sent to Customer','Received from Customer','Sent to Customer','Sent to Customer']
const MFG_DIRECTIONS  = ['Sent to Manufacturer','Received from Manufacturer','Sent to Manufacturer','Received from Manufacturer','Sent to Manufacturer']

export default function OrderSummaryPDFButton({ order, company }) {
  const [loading, setLoading] = useState(false)

  async function generatePDF() {
    setLoading(true)
    try {
      const { jsPDF } = await import('jspdf')
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })

      const W = 210
      const margin = 18
      const contentW = W - margin * 2
      let y = 0

      const months = MONTHS
      const monthStr = order.month ? months[order.month - 1] : ''
      const orderLabel = order.label || `Order — ${monthStr} ${order.year || ''}`
      const custStages = (order.order_stages || []).filter(s => s.party === 'customer' || !s.party)
      const mfgStages  = (order.order_stages || []).filter(s => s.party === 'manufacturer')
      const fin = order.order_financials?.[0]
      const hasManufacturer = !!order.manufacturer_id
      const exportDate = new Date().toLocaleDateString('en-IN',{day:'numeric',month:'long',year:'numeric'})

      // ── HEADER BLOCK ─────────────────────────────────────
      // Black header bar
      doc.setFillColor(10, 10, 10)
      doc.rect(0, 0, W, 38, 'F')

      // Accent line
      doc.setFillColor(200, 240, 0)
      doc.rect(0, 38, W, 1.2, 'F')

      // Company name
      doc.setTextColor(245, 245, 245)
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(22)
      doc.text('RIGHT TECH SOLUTIONS', margin, 14)

      doc.setFont('helvetica', 'normal')
      doc.setFontSize(8)
      doc.setTextColor(200, 240, 0)
      doc.text('3D AUTOMOBILE DESIGNS  ·  CATIA V5  ·  AUTOCAD', margin, 21)

      doc.setTextColor(136, 136, 136)
      doc.setFontSize(7.5)
      doc.text('Founder: Dnyanoba Shirse', margin, 27)
      doc.text(`Generated: ${exportDate}`, margin, 32)

      // ORDER SUMMARY label on right
      doc.setTextColor(200, 240, 0)
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(9)
      doc.text('ORDER SUMMARY', W - margin, 20, { align: 'right' })

      y = 48

      // ── ORDER INFO ───────────────────────────────────────
      doc.setTextColor(30, 30, 30)
      doc.setFillColor(245, 245, 245)
      doc.rect(margin, y, contentW, 28, 'F')

      doc.setFont('helvetica', 'bold')
      doc.setFontSize(13)
      doc.setTextColor(10, 10, 10)
      doc.text(orderLabel, margin + 4, y + 9)

      doc.setFont('helvetica', 'normal')
      doc.setFontSize(8)
      doc.setTextColor(80, 80, 80)
      doc.text(`Month / Year:  ${monthStr} ${order.year || '—'}`, margin + 4, y + 16)
      doc.text(`Status:  ${(order.order_stages||[]).filter(s=>s.is_complete).length} / ${hasManufacturer ? 10 : 5} stages complete`, margin + 4, y + 22)

      // Accent dot
      doc.setFillColor(200, 240, 0)
      doc.rect(margin, y, 3, 28, 'F')

      y += 34

      // ── PARTIES ──────────────────────────────────────────
      const drawSection = (title, color) => {
        doc.setFillColor(...color)
        doc.rect(margin, y, contentW, 7, 'F')
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(8)
        doc.setTextColor(245, 245, 245)
        doc.text(title.toUpperCase(), margin + 3, y + 4.8)
        y += 10
        doc.setTextColor(40, 40, 40)
        doc.setFont('helvetica', 'normal')
        doc.setFontSize(8.5)
      }

      const drawRow = (label, value, highlight = false) => {
        if (highlight) { doc.setFillColor(248, 255, 220); doc.rect(margin, y - 1, contentW, 6.5, 'F') }
        doc.setFont('helvetica', 'bold')
        doc.setTextColor(80, 80, 80)
        doc.setFontSize(7.5)
        doc.text(label, margin + 3, y + 4)
        doc.setFont('helvetica', 'normal')
        doc.setTextColor(20, 20, 20)
        doc.setFontSize(8.5)
        doc.text(String(value || '—'), margin + 48, y + 4)
        y += 7
      }

      const drawDivider = () => {
        doc.setDrawColor(220, 220, 220)
        doc.line(margin, y, margin + contentW, y)
        y += 3
      }

      // Parties section
      drawSection('Parties Involved', [26, 26, 26])
      drawRow('Customer', company.name)
      if (hasManufacturer) drawRow('Manufacturer', order.manufacturer?.name)
      drawRow('Service Provider', 'Right Tech Solutions')
      y += 2

      // ── CUSTOMER STAGES ───────────────────────────────────
      drawSection('Customer Documents', [30, 60, 130])
      CUST_STAGE_LABELS.forEach((label, i) => {
        const stage = custStages.find(s => s.stage_number === i + 1)
        const done = stage?.is_complete
        const startDate = stage?.start_date ? new Date(stage.start_date).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}) : ''
        const endDate   = stage?.end_date   ? new Date(stage.end_date).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}) : ''
        const dateStr = startDate ? (endDate ? `${startDate} → ${endDate}` : `${startDate} (ongoing)`) : 'Date not set'

        // Status dot
        doc.setFillColor(done ? 100 : 200, done ? 200 : 100, done ? 100 : 100)
        doc.circle(margin + 5, y + 3.5, 1.5, 'F')

        doc.setFont('helvetica', done ? 'normal' : 'normal')
        doc.setFontSize(8)
        doc.setTextColor(done ? 20 : 120, 20, 20)
        doc.text(`${i+1}. ${label}`, margin + 9, y + 4.5)

        doc.setTextColor(100, 100, 100)
        doc.setFontSize(7)
        doc.text(CUST_DIRECTIONS[i], margin + 60, y + 4.5)
        doc.text(dateStr, margin + 110, y + 4.5)

        doc.setFontSize(7.5)
        doc.setTextColor(done ? 34 : 180, done ? 150 : 50, done ? 34 : 50)
        doc.text(done ? '✓ Done' : '○ Pending', W - margin, y + 4.5, { align: 'right' })

        y += 8
        doc.setDrawColor(235, 235, 235)
        doc.line(margin + 9, y - 1, margin + contentW, y - 1)
      })
      y += 3

      // ── MANUFACTURER STAGES ───────────────────────────────
      if (hasManufacturer && mfgStages.length > 0) {
        drawSection('Manufacturer Documents', [120, 80, 10])
        MFG_STAGE_LABELS.forEach((label, i) => {
          const stage = mfgStages.find(s => s.stage_number === i + 1)
          const done = stage?.is_complete
          const startDate = stage?.start_date ? new Date(stage.start_date).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}) : ''
          const endDate   = stage?.end_date   ? new Date(stage.end_date).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}) : ''
          const dateStr = startDate ? (endDate ? `${startDate} → ${endDate}` : `${startDate} (ongoing)`) : 'Date not set'

          doc.setFillColor(done ? 100 : 200, done ? 200 : 100, done ? 100 : 100)
          doc.circle(margin + 5, y + 3.5, 1.5, 'F')

          doc.setFont('helvetica', 'normal')
          doc.setFontSize(8)
          doc.setTextColor(20, 20, 20)
          doc.text(`${i+6}. ${label}`, margin + 9, y + 4.5)

          doc.setTextColor(100, 100, 100)
          doc.setFontSize(7)
          doc.text(MFG_DIRECTIONS[i], margin + 60, y + 4.5)
          doc.text(dateStr, margin + 110, y + 4.5)

          doc.setFontSize(7.5)
          doc.setTextColor(done ? 34 : 180, done ? 150 : 50, done ? 34 : 50)
          doc.text(done ? '✓ Done' : '○ Pending', W - margin, y + 4.5, { align: 'right' })

          y += 8
          doc.setDrawColor(235, 235, 235)
          doc.line(margin + 9, y - 1, margin + contentW, y - 1)
        })
        y += 3
      }

      // ── FINANCIAL SUMMARY ─────────────────────────────────
      if (fin) {
        drawSection('Financial Summary', [10, 80, 40])

        const drawFinRow = (label, value, color, bold = false) => {
          doc.setFont('helvetica', bold ? 'bold' : 'normal')
          doc.setFontSize(8.5)
          doc.setTextColor(60, 60, 60)
          doc.text(label, margin + 3, y + 4)
          doc.setFont('helvetica', bold ? 'bold' : 'normal')
          doc.setTextColor(...color)
          doc.text(`Rs. ${Number(value||0).toLocaleString('en-IN')}`, W - margin, y + 4, { align: 'right' })
          y += 7
        }

        drawFinRow('Customer Amount (Ex-GST)', fin.customer_amount, [20,20,20])
        drawFinRow(`Output GST @ ${fin.gst_rate||18}%`, fin.output_gst, [180, 100, 20])
        drawDivider()

        if (fin.has_manufacturer) {
          drawFinRow('Manufacturer Amount (Ex-GST)', fin.manufacturer_amount, [150, 100, 20])
          drawFinRow('Input GST Paid (Manufacturer)', fin.input_gst_manufacturer, [150, 100, 20])
        }

        if (fin.has_material) {
          drawFinRow('Material Cost (Ex-GST)', fin.material_cost, [120, 60, 180])
          drawFinRow('Input GST Paid (Material)', fin.input_gst_material, [120, 60, 180])
        }

        drawDivider()
        drawFinRow('Net GST to Government', fin.net_gst_to_govt, [200, 50, 50])
        drawDivider()

        // Net profit — highlight box
        const profitColor = fin.net_profit < 0 ? [200,50,50] : fin.net_profit === 0 ? [100,100,100] : [34,150,34]
        doc.setFillColor(fin.net_profit < 0 ? 80 : fin.net_profit === 0 ? 40 : 20,
                         fin.net_profit < 0 ? 10 : 40,
                         fin.net_profit < 0 ? 10 : fin.net_profit === 0 ? 40 : 10)
        doc.setFillColor(240, 255, 240)
        if (fin.net_profit < 0) doc.setFillColor(255, 240, 240)
        if (fin.net_profit === 0) doc.setFillColor(245, 245, 245)
        doc.rect(margin, y, contentW, 9, 'F')

        doc.setFont('helvetica', 'bold')
        doc.setFontSize(10)
        doc.setTextColor(60, 60, 60)
        doc.text('NET PROFIT', margin + 3, y + 6)
        doc.setTextColor(...profitColor)
        const profitLabel = fin.net_profit < 0 ? `(LOSS) Rs. ${Math.abs(fin.net_profit).toLocaleString('en-IN')}` :
                            fin.net_profit === 0 ? 'BREAK-EVEN' :
                            `Rs. ${fin.net_profit.toLocaleString('en-IN')}`
        doc.text(profitLabel, W - margin, y + 6, { align: 'right' })
        y += 13

        if (fin.notes) {
          doc.setFont('helvetica', 'italic')
          doc.setFontSize(7.5)
          doc.setTextColor(120,120,120)
          doc.text(`Note: ${fin.notes}`, margin + 3, y + 4)
          y += 8
        }
      } else {
        // No financial data yet
        drawSection('Financial Summary', [10, 80, 40])
        doc.setFont('helvetica', 'italic')
        doc.setFontSize(8)
        doc.setTextColor(150,150,150)
        doc.text('No financial data recorded for this order yet.', margin + 3, y + 5)
        y += 10
      }

      // ── FOOTER ────────────────────────────────────────────
      y = 285
      doc.setFillColor(10, 10, 10)
      doc.rect(0, y, W, 12, 'F')
      doc.setFillColor(200, 240, 0)
      doc.rect(0, y, W, 0.8, 'F')

      doc.setFont('helvetica', 'normal')
      doc.setFontSize(7)
      doc.setTextColor(136, 136, 136)
      doc.text('Right Tech Solutions  ·  Dnyanoba Shirse  ·  3D Automobile Designs', margin, y + 5)
      doc.setTextColor(200, 240, 0)
      doc.text('CONFIDENTIAL', W - margin, y + 5, { align: 'right' })

      // ── SAVE ──────────────────────────────────────────────
      const fileName = `OrderSummary_${sanitize(company.name)}_${sanitize(orderLabel)}.pdf`
      doc.save(fileName)

    } catch (err) {
      console.error('PDF error:', err)
      alert('PDF generation failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  function sanitize(str) {
    return (str||'Order').replace(/[/\\?%*:|"<>\s]/g,'_').trim()
  }

  return (
    <button
      onClick={generatePDF}
      disabled={loading}
      title="Download Order Summary PDF"
      className="inline-flex items-center gap-1.5 text-[10px] font-mono px-2 py-1
                 border border-brand-gray-600 text-brand-gray-400
                 hover:border-brand-accent hover:text-brand-accent
                 transition-colors cursor-pointer disabled:opacity-50"
    >
      {loading
        ? <><Loader size={10} className="animate-spin"/> Generating...</>
        : <><FileDown size={10}/> Summary PDF</>
      }
    </button>
  )
}