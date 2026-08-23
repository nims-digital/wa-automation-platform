const { User } = require('../models');
const { logAction } = require('../utils/audit');

// GET /api/users
async function list(req, res) {
  const users = await User.find().sort({ createdAt: -1 });
  res.json({ items: users.map((u) => u.toSafeJSON()) });
}

// POST /api/users — admin creates an agent or another admin
async function create(req, res) {
  const { name, email, password, role } = req.body;
  if (!name || !email || !password) return res.status(400).json({ error: 'Name, email, and password are required.' });
  if (password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters.' });

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) return res.status(409).json({ error: 'A user with this email already exists.' });

  const user = new User({ name, email: email.toLowerCase(), role: role === 'administrator' ? 'administrator' : 'agent' });
  await user.setPassword(password);
  await user.save();

  await logAction({ actor: req.user, action: 'user.create', targetType: 'User', targetId: user._id, details: { role: user.role }, ip: req.ip });
  res.status(201).json({ user: user.toSafeJSON() });
}

// PATCH /api/users/:id — edit role, active status, reset password
async function update(req, res) {
  const { role, isActive, newPassword, name } = req.body;
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found.' });

  if (isActive === false) {
    const adminCount = await User.countDocuments({ role: 'administrator', isActive: true });
    if (user.role === 'administrator' && adminCount <= 1) {
      return res.status(400).json({ error: 'Cannot disable the only active administrator.' });
    }
  }
  if (role && role !== user.role) {
    if (user.role === 'administrator' && role !== 'administrator') {
      const adminCount = await User.countDocuments({ role: 'administrator', isActive: true });
      if (adminCount <= 1) return res.status(400).json({ error: 'Cannot demote the only administrator.' });
    }
    user.role = role;
  }
  if (isActive !== undefined) user.isActive = isActive;
  if (name) user.name = name;
  if (newPassword) {
    if (newPassword.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters.' });
    await user.setPassword(newPassword);
  }

  await user.save();
  await logAction({ actor: req.user, action: 'user.update', targetType: 'User', targetId: user._id, ip: req.ip });
  res.json({ user: user.toSafeJSON() });
}

// DELETE /api/users/:id
async function remove(req, res) {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found.' });

  if (user.role === 'administrator') {
    const adminCount = await User.countDocuments({ role: 'administrator' });
    if (adminCount <= 1) return res.status(400).json({ error: 'Cannot delete the only administrator.' });
  }
  if (String(user._id) === String(req.user._id)) {
    return res.status(400).json({ error: 'You cannot delete your own account while logged in.' });
  }

  await user.deleteOne();
  await logAction({ actor: req.user, action: 'user.delete', targetType: 'User', targetId: req.params.id, ip: req.ip });
  res.json({ success: true });
}

module.exports = { list, create, update, remove };
