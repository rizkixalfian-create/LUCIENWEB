export const listOrders = async (req, res) => res.json({ orders: [] });
export const getOrder = async (req, res) => res.json({ order: { id: req.params.id } });
export const createOrder = async (req, res) => res.json({ created: true, order_code: 'LC-' + Date.now() });
export const approvePayment = async (req, res) => res.json({ approved: true, order_id: req.params.id });
export const rejectPayment = async (req, res) => res.json({ rejected: true, order_id: req.params.id, reason: req.body.reason });
