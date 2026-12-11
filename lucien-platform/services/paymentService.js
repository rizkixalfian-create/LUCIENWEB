export const approvePayment = async (orderId, adminId) => ({ approved: true, order_id: orderId, verified_by: adminId, verified_at: new Date().toISOString() });
export const rejectPayment = async (orderId, adminId, reason) => ({ rejected: true, order_id: orderId, reason, verified_by: adminId, verified_at: new Date().toISOString() });
