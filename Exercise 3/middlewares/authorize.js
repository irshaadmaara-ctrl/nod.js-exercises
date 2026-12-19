function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Access denied: Requires one of [${allowedRoles.join(', ')}]`
      });
    }

    return next();
  };
}

module.exports = { authorize };
