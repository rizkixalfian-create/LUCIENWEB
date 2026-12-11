export const googleCallback = (req, res) => {
  res.redirect('/dashboard');
};
export const getProfile = (req, res) => {
  res.json(req.user || null);
};
