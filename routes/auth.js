const express = require('express');
const jwt = require('jsonwebtoken');
const sgMail = require('@sendgrid/mail');
const Joi = require('joi');
const User = require('../models/User');

const router = express.Router();

// SendGrid API setup
sgMail.setApiKey(process.env.SENDGRID_API_KEY);

/* ================= VALIDATION ================= */

const registerSchema = Joi.object({
  username: Joi.string().min(3).max(30).required(),
  email: Joi.string().email().required(),
  password: Joi.string()
    .min(8)
    .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/)
    .required()
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required()
});

const forgotSchema = Joi.object({
  email: Joi.string().email().required()
});

const resetSchema = Joi.object({
  token: Joi.string().required(),
  newPassword: Joi.string()
    .min(8)
    .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/)
    .required()
});

/* ================= REGISTER ================= */

router.post('/register', async (req, res, next) => {
  console.log('Register endpoint hit'); // Debug log

console.log("REGISTER BODY:", req.body);

  const { error } = registerSchema.validate(req.body);
  if (error) return res.status(400).json({ message: error.details[0].message });

  try {
    const { username, email, password } = req.body;

    // Check if email already exists
    if (await User.findOne({ email })) {
      return res.status(400).json({ message: 'Email already registered' });
    }

    // Check if username already exists
    if (await User.findOne({ username })) {
      return res.status(400).json({ message: 'Username already taken' });
    }

    const user = new User({
      username,
      email,
      password,
      role: 'user',
      isVerified: true // Set to true for testing; change to false in production
    });

    // Create verify token
    // const token = jwt.sign(
    //   { id: user._id },
    //   process.env.JWT_SECRET,
    //   { expiresIn: '24h' }
    // );

    // user.verificationToken = token;
    await user.save();

    // const link = `${process.env.FRONTEND_URL}/verify-email?token=${token}`;

    // // Send verification email
    // await sgMail.send({
    //   to: email,
    //   from: process.env.EMAIL_FROM,
    //   subject: 'Verify Email',
    //   html: `<a href="${link}">Verify your email</a>`
    // });

    res.status(201).json({ message: 'Check email to verify account' });
  } catch (err) {
    next(err); // Forward error
  }
});

/* ================= VERIFY EMAIL ================= */

// router.get('/verify-email', async (req, res, next) => {
//   try {
//     const { token } = req.query;
//     if (!token) return res.status(400).json({ message: 'Token missing' });

//     const decoded = jwt.verify(token, process.env.JWT_SECRET);
//     const user = await User.findById(decoded.id);

//     if (!user || user.verificationToken !== token) {
//       return res.status(400).json({ message: 'Invalid token' });
//     }

//     user.isVerified = true;
//     user.verificationToken = null;
//     await user.save();

//     res.json({ message: 'Email verified successfully' });
//   } catch (err) {
//     next(err);
//   }
// });

/* ================= LOGIN ================= */

router.post('/login', async (req, res, next) => {
  console.log('Login endpoint hit'); // Debug log

// 👉 ADD THIS LINE HERE
  console.log("REQ BODY:", req.body);

  const { error } = loginSchema.validate(req.body);
  if (error) return res.status(400).json({ message: error.details[0].message });

  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    if (!user.isVerified) {
      return res.status(403).json({ message: 'Verify email first' });
    }

   
    const token = jwt.sign(
      { id: user._id, role: user.role, username: user.username, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      token,
      role: user.role,
      success: true,
      user: { username: user.username, email: user.email, id: user._id }
    });
  } catch (err) {
    next(err);
  }
});

/* ================= FORGOT PASSWORD ================= */

router.post('/forgot-password', async (req, res, next) => {
  const { error } = forgotSchema.validate(req.body);
  if (error) return res.status(400).json({ message: error.details[0].message });

  try {
    const { email } = req.body;
    const user = await User.findOne({ email });

    if (!user) {
      return res.json({ message: 'If email exists, link sent' });
    }

    const token = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET,
      { expiresIn: '15m' }
    );

    user.resetToken = token;
    user.resetTokenExpiry = Date.now() + 15 * 60 * 1000;
    await user.save();

    const link = `${process.env.FRONTEND_URL}/reset-password?token=${token}`;

    await sgMail.send({
      to: email,
      from: process.env.EMAIL_FROM,
      subject: 'Reset Password',
      html: `<a href="${link}">Reset password</a>`
    });

    res.json({ message: 'If email exists, link sent' });
  } catch (err) {
    next(err);
  }
});

/* ================= RESET PASSWORD ================= */

router.post('/reset-password', async (req, res, next) => {
  const { error } = resetSchema.validate(req.body);
  if (error) return res.status(400).json({ message: error.details[0].message });

  try {
    const { token, newPassword } = req.body;
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);

    if (
      !user ||
      user.resetToken !== token ||
      user.resetTokenExpiry < Date.now()
    ) {
      return res.status(400).json({ message: 'Invalid or expired token' });
    }

    user.password = newPassword;
    user.resetToken = null;
    user.resetTokenExpiry = null;
    await user.save();

    res.json({ message: 'Password reset successful' });
  } catch (err) {
    next(err);
  }
});

module.exports = router; // Export router
