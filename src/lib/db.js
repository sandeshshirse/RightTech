import { supabase } from './supabase'

// ─── COMPANIES ───────────────────────────────────────────────
export async function getCompanies(role = null) {
  const query = supabase
    .from('companies')
    .select('*')
    .order('created_at', { ascending: false })
  if (role) query.eq('role', role)
  const { data, error } = await query
  if (error) throw error
  return data
}

export async function addCompany(company) {
  const { data, error } = await supabase
    .from('companies')
    .insert([company])
    .select()
    .single()
  if (error) throw error
  return data
}

export async function updateCompany(id, updates) {
  const { data, error } = await supabase
    .from('companies')
    .update(updates)
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function deleteCompany(id) {
  const { error } = await supabase.from('companies').delete().eq('id', id)
  if (error) throw error
}

// ─── ORDERS ──────────────────────────────────────────────────
export async function getOrders(companyId) {
  const query = supabase
    .from('orders')
    .select(`*, order_stages(*), manufacturer:manufacturer_id(id,name,role), order_financials(*)`)
    .order('created_at', { ascending: false })
  if (companyId) query.eq('company_id', companyId)
  const { data, error } = await query
  if (error) throw error
  return data
}

export async function getOrdersByManufacturer(manufacturerId) {
  const { data, error } = await supabase
    .from('orders')
    .select(`*, order_stages(*), order_financials(*), company:company_id(id,name,role)`)
    .eq('manufacturer_id', manufacturerId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export async function addOrder(order) {
  const { data, error } = await supabase
    .from('orders')
    .insert([order])
    .select(`*, manufacturer:manufacturer_id(id,name,role), order_financials(*)`)
    .single()
  if (error) throw error
  return data
}

export async function deleteOrder(id) {
  const { error } = await supabase.from('orders').delete().eq('id', id)
  if (error) throw error
}

// ─── ORDER STAGES ─────────────────────────────────────────────
export async function upsertStage(stage) {
  const { data, error } = await supabase
    .from('order_stages')
    .upsert([stage], { onConflict: 'order_id,stage_number,party' })
    .select()
    .single()
  if (error) throw error
  return data
}

// ─── ORDER FINANCIALS ─────────────────────────────────────────
export async function getOrderFinancial(orderId) {
  const { data, error } = await supabase
    .from('order_financials')
    .select('*')
    .eq('order_id', orderId)
    .single()
  if (error && error.code !== 'PGRST116') throw error
  return data
}

export async function saveOrderFinancial(financial) {
  // Calculate GST values
  const gstRate = 18
  const outputGst = (financial.customer_amount || 0) * gstRate / 100
  const inputGstManufacturer = financial.has_manufacturer
    ? (financial.manufacturer_amount || 0) * gstRate / 100 : 0
  const inputGstMaterial = financial.has_material
    ? (financial.material_cost || 0) * gstRate / 100 : 0
  const netGstToGovt = outputGst - inputGstManufacturer - inputGstMaterial
  const netProfit = (financial.customer_amount || 0)
    - (financial.has_manufacturer ? (financial.manufacturer_amount || 0) : 0)
    - (financial.has_material ? (financial.material_cost || 0) : 0)
    - netGstToGovt

  const payload = {
    ...financial,
    gst_rate: gstRate,
    output_gst: outputGst,
    input_gst_manufacturer: inputGstManufacturer,
    input_gst_material: inputGstMaterial,
    net_gst_to_govt: netGstToGovt,
    net_profit: netProfit,
    updated_at: new Date().toISOString(),
  }

  const { data, error } = await supabase
    .from('order_financials')
    .upsert([payload], { onConflict: 'order_id' })
    .select()
    .single()
  if (error) throw error
  return data
}

// ─── ALL FINANCIALS FOR ANALYTICS ────────────────────────────
export async function getAllOrderFinancials() {
  const { data, error } = await supabase
    .from('order_financials')
    .select(`*, orders(id, label, month, year, company_id, manufacturer_id,
      company:company_id(id,name), manufacturer:manufacturer_id(id,name))`)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

// ─── OLD FINANCIALS (for retainer) ───────────────────────────
export async function getFinancials(companyId) {
  const query = supabase
    .from('financials')
    .select('*')
    .order('year', { ascending: true })
    .order('month', { ascending: true })
  if (companyId) query.eq('company_id', companyId)
  const { data, error } = await query
  if (error) throw error
  return data
}

export async function upsertFinancial(financial) {
  const { data, error } = await supabase
    .from('financials')
    .insert([financial])
    .select()
    .single()
  if (error) throw error
  return data
}

// ─── REMINDERS ────────────────────────────────────────────────
export async function getReminders() {
  const { data, error } = await supabase
    .from('reminders')
    .select('*, companies(name)')
    .order('reminder_date', { ascending: true })
  if (error) throw error
  return data
}

export async function addReminder(reminder) {
  const { data, error } = await supabase
    .from('reminders')
    .insert([reminder])
    .select()
    .single()
  if (error) throw error
  return data
}

export async function toggleReminder(id, isDone) {
  const { data, error } = await supabase
    .from('reminders')
    .update({ is_done: isDone })
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function deleteReminder(id) {
  const { error } = await supabase.from('reminders').delete().eq('id', id)
  if (error) throw error
}

// ─── FILE UPLOAD ──────────────────────────────────────────────
export async function uploadFile(file, path) {
  const { data, error } = await supabase.storage
    .from('documents')
    .upload(path, file, { upsert: true })
  if (error) throw error
  const { data: urlData } = supabase.storage.from('documents').getPublicUrl(path)
  return urlData.publicUrl
}

export async function deleteFile(path) {
  const { error } = await supabase.storage.from('documents').remove([path])
  if (error) throw error
}
