const express = require('express');
const Joi = require('joi');
const User = require('../models/User');
const { auth } = require('../middleware/auth');

const router = express.Router();

/* ================= VALIDATION ================= */

const updateProfileSchema = Joi.object({
  username: Joi.string().min(3).max(30),
  email: Joi.string().email()
});

const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().required(),
  newPassword: Joi.string()
    .min(8)
    .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/)
    .required()
});

/* ================= GET USER PROFILE ================= */

router.get('/profile', auth, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({
      success: true,
      data: user.toJSON() // Excludes password & sensitive fields
    });
  } catch (err) {
    next(err);
  }
});

/* ================= UPDATE USER PROFILE ================= */

router.put('/profile', auth, async (req, res, next) => {
  const { error } = updateProfileSchema.validate(req.body);
  if (error) return res.status(400).json({ message: error.details[0].message });

  try {
    const { username, email } = req.body;
    const userId = req.user.id;

    // Check if new username already exists (if changing)
    if (username) {
      const existingUsername = await User.findOne({ username, _id: { $ne: userId } });
      if (existingUsername) {
        return res.status(400).json({ message: 'Username already taken' });
      }
    }

    // Check if new email already exists (if changing)
    if (email) {
      const existingEmail = await User.findOne({ email, _id: { $ne: userId } });
      if (existingEmail) {
        return res.status(400).json({ message: 'Email already registered' });
      }
    }

    // Update user
    const user = await User.findByIdAndUpdate(
      userId,
      { ...(username && { username }), ...(email && { email }) },
      { new: true }
    );

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: user.toJSON()
    });
  } catch (err) {
    next(err);
  }
});

/* ================= CHANGE PASSWORD ================= */

router.put('/change-password', auth, async (req, res, next) => {
  const { error } = changePasswordSchema.validate(req.body);
  if (error) return res.status(400).json({ message: error.details[0].message });

  try {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user.id;

    // Get user with password field (toJSON() excludes it)
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Verify current password
    const isPasswordValid = await user.comparePassword(currentPassword);
    if (!isPasswordValid) {
      return res.status(401).json({ message: 'Current password is incorrect' });
    }

    // Update password
    user.password = newPassword;
    await user.save();

    res.json({
      success: true,
      message: 'Password changed successfully'
    });
  } catch (err) {
    next(err);
  }
});

/* ================= DELETE USER ACCOUNT ================= */

router.delete('/account', auth, async (req, res, next) => {
  try {
    const userId = req.user.id;

    await User.findByIdAndDelete(userId);

    res.json({
      success: true,
      message: 'Account deleted successfully'
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
