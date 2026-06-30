import { findUserById } from '../models/userModel.js';

export async function getUserById(req, res) {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid user ID' });
    }

    const user = await findUserById(id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    return res.json({
      success: true,
      user: {
        id:           user.id,
        full_name:    user.full_name,
        email:        user.email,
        balance:      Number(user.balance),
        status:       user.status,
        username:     user.username     || null,
        phone_number: user.phone_number || null,
        country:      user.country      || null,
        created_at:   user.created_at,
      },
    });
  } catch (err) {
    console.error('[getUserById]', err.message);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}
