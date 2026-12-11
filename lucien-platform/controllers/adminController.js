export const getDashboardOverview = async (req, res) => res.json({ total_users: 0, total_premium: 0, total_free: 0, total_sessions: 0, online: 0, offline: 0, pending_payments: 0 });
export const updateFeaturePermissions = async (req, res) => res.json({ updated: true, permissions: req.body });
