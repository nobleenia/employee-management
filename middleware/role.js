// middleware/role.js
module.exports = (...requiredRoles) => (req, res, next) => {
  const roles = Array.isArray(requiredRoles[0]) ? requiredRoles[0] : requiredRoles;

  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ msg: 'Access Denied: Insufficient Permissions' });
  }
  next();
};
