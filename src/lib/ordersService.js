import { supabase, isSupabaseConfigured } from './supabaseClient.js'

export const ORDER_STATUSES = [
  'Pending',
  'Documents Required',
  'Documents Received',
  'Processing',
  'Submitted',
  'Completed',
  'Rejected',
  'Cancelled',
]

// Pending requirement guidance shown to customers when an order needs documents.
export const DEFAULT_PUBLIC_MESSAGES = {
  Pending: 'Your order has been created and is awaiting review.',
  'Documents Required': 'Please provide the documents listed in pending requirements.',
  'Documents Received': 'We have received your documents and will verify them.',
  Processing: 'Your service request is being processed.',
  Submitted: 'Your application has been submitted for further action.',
  Completed: 'Your service request is complete.',
  Rejected: 'We could not proceed with this request. Please contact us for details.',
  Cancelled: 'This order has been cancelled.',
}

function requireSupabase() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('The database is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.')
  }
}

// Admin-only list of all service orders with their status history.
export async function fetchServiceOrders() {
  requireSupabase()
  const { data, error } = await supabase
    .from('service_orders')
    .select(`
      id, order_reference, enquiry_id, customer_name, mobile_number,
      service_name, state, district, status, pending_requirements,
      internal_notes, created_at, updated_at,
      service_order_status_history (
        id, status, public_message, created_at
      )
    `)
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data || []).map((o) => ({
    ...o,
    history: Array.isArray(o.service_order_status_history)
      ? [...o.service_order_status_history].sort(
          (a, b) => new Date(a.created_at) - new Date(b.created_at),
        )
      : [],
  }))
}

// Convert an existing enquiry into a unique order (server-side RPC enforces
// is_admin(), generates a non-guessable reference, and blocks duplicates).
export async function createOrderFromEnquiry(enquiryId) {
  requireSupabase()
  const { data, error } = await supabase.rpc('create_service_order_from_enquiry', {
    p_enquiry_id: enquiryId,
  })
  if (error) throw error
  return Array.isArray(data) ? data[0] : data
}

export async function updateOrderStatus(orderId, status, publicMessage = '', pendingRequirements = null) {
  requireSupabase()
  const { data, error } = await supabase.rpc('update_service_order_status', {
    p_order_id: orderId,
    p_status: status,
    p_public_message: publicMessage || null,
    p_pending_requirements: pendingRequirements,
  })
  if (error) throw error
  return data
}

export async function updateOrderAdminFields(orderId, fields) {
  requireSupabase()
  const { error } = await supabase
    .from('service_orders')
    .update(fields)
    .eq('id', orderId)
  if (error) throw error
}

export async function resetOrderAccessCode(orderId) {
  requireSupabase()
  const { data, error } = await supabase.rpc('reset_order_access_code', {
    p_order_id: orderId,
  })
  if (error) throw error
  return data
}

// Public lookup: requires BOTH order reference and customer verification code.
// The SECURITY DEFINER RPC returns no PII and no other customer's records.
export async function lookupServiceOrder(orderReference, accessCode) {
  requireSupabase()
  const { data, error } = await supabase.rpc('get_service_order_tracking', {
    p_order_reference: orderReference.trim().toUpperCase(),
    p_access_code: accessCode.trim().toUpperCase(),
  })
  if (error) throw error
  return Array.isArray(data) && data.length > 0 ? data[0] : null
}
