// middleware/roleAuth.js
// Usage: authorizeRoles('admin'), authorizeRoles('admin','clerk')

module.exports = function authorizeRoles(...allowedRoles) {
    const allowed = allowedRoles.map(r => String(r).toLowerCase());

    return (req, res, next) => {
        const role = req.user && req.user.role ? String(req.user.role).toLowerCase() : null;

        if (!role) {
            return res.status(401).json({ message: 'Unauthorized: role not present. Please login.' });
        }

        if (!allowed.includes(role)) {
            return res.status(403).json({ message: 'Forbidden: insufficient role' });
        }

        next();
    };
};