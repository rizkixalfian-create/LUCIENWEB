export const sendMessage = async (req, res) => res.json({ sent: true, message: req.body });
export const getMessages = async (req, res) => res.json({ messages: [], conversation_id: req.params.id });
