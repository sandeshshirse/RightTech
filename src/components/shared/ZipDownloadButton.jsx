import { useState } from 'react'
import { FolderDown, Loader } from 'lucide-react'
import { getCompanies, getOrders } from '../../lib/db'

export default function ZipDownloadButton() {
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState('')

  async function handleDownload() {
    setLoading(true)
    setProgress('Loading companies...')

    try {
      // Dynamically import JSZip
      const JSZip = (await import('jszip')).default

      const zip = new JSZip()
      const companies = await getCompanies()
      const date = new Date().toISOString().split('T')[0]
      const rootFolder = zip.folder(`RightTech_Backup_${date}`)

      let totalFiles = 0
      let downloadedFiles = 0

      // Helper to sanitize folder/file names
      const sanitize = (str) => (str || 'Unknown').replace(/[/\\?%*:|"<>]/g, '-').trim()

      // Helper to fetch file as blob
      async function fetchFile(url) {
        try {
          const response = await fetch(url)
          if (!response.ok) return null
          return await response.blob()
        } catch {
          return null
        }
      }

      // Helper to get extension from URL or filename
      function getExt(url, fileName) {
        if (fileName) {
          const parts = fileName.split('.')
          if (parts.length > 1) return `.${parts[parts.length - 1]}`
        }
        try {
          const urlPath = new URL(url).pathname
          const parts = urlPath.split('.')
          if (parts.length > 1) return `.${parts[parts.length - 1].split('?')[0]}`
        } catch {}
        return '.jpg'
      }

      const STAGE_NAMES = {
        customer: ['1_Enquiry', '2_Quotation', '3_PurchaseOrder', '4_SaleReport', '5_GSTReport'],
        manufacturer: ['6_Enquiry_toMfg', '7_Quotation_fromMfg', '8_PO_toMfg', '9_SaleReport_fromMfg', '10_GSTReport_toMfg'],
      }

      // Count total files first
      for (const company of companies) {
        if (company.role === 'manufacturer') continue
        const orders = await getOrders(company.id)
        for (const order of (orders || [])) {
          for (const stage of (order.order_stages || [])) {
            if (stage.file_url) totalFiles++
          }
          // material bill
          if (order.order_financials?.[0]?.material_bill_url) totalFiles++
        }
      }

      setProgress(`Downloading ${totalFiles} files...`)

      // Build ZIP structure
      for (const company of companies) {
        if (company.role === 'manufacturer') continue

        const orders = await getOrders(company.id)
        if (!orders || orders.length === 0) continue

        const companyFolder = rootFolder.folder(sanitize(company.name))

        for (const order of orders) {
          const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
          const monthStr = order.month ? months[order.month - 1] : ''
          const orderName = sanitize(`${order.label || 'Order'}_${monthStr}${order.year || ''}`)
          const orderFolder = companyFolder.folder(orderName)

          const stages = order.order_stages || []

          // Customer stages
          const custFolder = orderFolder.folder('Customer_Documents')
          for (const stage of stages.filter(s => s.party === 'customer' || !s.party)) {
            if (!stage.file_url) continue
            const stageName = STAGE_NAMES.customer[stage.stage_number - 1] || `Stage_${stage.stage_number}`
            const ext = getExt(stage.file_url, stage.file_name)
            const blob = await fetchFile(stage.file_url)
            if (blob) custFolder.file(`${stageName}${ext}`, blob)
            downloadedFiles++
            setProgress(`Downloading ${downloadedFiles}/${totalFiles} files...`)
          }

          // Manufacturer stages (if any)
          const mfgStages = stages.filter(s => s.party === 'manufacturer')
          if (mfgStages.length > 0) {
            const mfgName = order.manufacturer?.name || 'Manufacturer'
            const mfgFolder = orderFolder.folder(`Manufacturer_Documents_${sanitize(mfgName)}`)
            for (const stage of mfgStages) {
              if (!stage.file_url) continue
              const stageName = STAGE_NAMES.manufacturer[stage.stage_number - 1] || `Stage_${stage.stage_number}`
              const ext = getExt(stage.file_url, stage.file_name)
              const blob = await fetchFile(stage.file_url)
              if (blob) mfgFolder.file(`${stageName}${ext}`, blob)
              downloadedFiles++
              setProgress(`Downloading ${downloadedFiles}/${totalFiles} files...`)
            }
          }

          // Material bill
          const fin = order.order_financials?.[0]
          if (fin?.material_bill_url) {
            const ext = getExt(fin.material_bill_url, fin.material_bill_name)
            const blob = await fetchFile(fin.material_bill_url)
            if (blob) orderFolder.file(`Material_Bill${ext}`, blob)
            downloadedFiles++
            setProgress(`Downloading ${downloadedFiles}/${totalFiles} files...`)
          }
        }
      }

      // Also add retainer company docs
      for (const company of companies) {
        if (company.role !== 'retainer') continue
        const orders = await getOrders(company.id)
        if (!orders || orders.length === 0) continue

        const companyFolder = rootFolder.folder(`${sanitize(company.name)}_Retainer`)
        for (const order of orders) {
          const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
          const monthStr = order.month ? months[order.month - 1] : ''
          const orderName = sanitize(`${order.label || 'Order'}_${monthStr}${order.year || ''}`)
          const orderFolder = companyFolder.folder(orderName)

          for (const stage of (order.order_stages || [])) {
            if (!stage.file_url) continue
            const stageName = STAGE_NAMES.customer[stage.stage_number - 1] || `Stage_${stage.stage_number}`
            const ext = getExt(stage.file_url, stage.file_name)
            const blob = await fetchFile(stage.file_url)
            if (blob) orderFolder.file(`${stageName}${ext}`, blob)
            downloadedFiles++
            setProgress(`Downloading ${downloadedFiles}/${totalFiles} files...`)
          }
        }
      }

      setProgress('Creating ZIP file...')
      const zipBlob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' })

      // Trigger download
      const url = URL.createObjectURL(zipBlob)
      const a = document.createElement('a')
      a.href = url
      a.download = `RightTech_Backup_${date}.zip`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)

      setProgress('')
    } catch (err) {
      console.error('ZIP error:', err)
      setProgress('Failed. Try again.')
      setTimeout(() => setProgress(''), 3000)
    } finally {
      setLoading(false)
    }
  }

  return (
    <button
      onClick={handleDownload}
      disabled={loading}
      className="flex items-center gap-2 border border-brand-gray-600 text-brand-gray-200
                 hover:border-brand-accent hover:text-brand-accent px-4 py-2 text-xs font-mono
                 uppercase tracking-widest transition-colors duration-200 cursor-pointer
                 disabled:opacity-50 disabled:cursor-not-allowed"
    >
      {loading ? (
        <>
          <Loader size={13} className="animate-spin flex-shrink-0"/>
          <span className="truncate max-w-40">{progress || 'Preparing...'}</span>
        </>
      ) : (
        <>
          <FolderDown size={13}/>
          Download ZIP
        </>
      )}
    </button>
  )
}
