const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const mockDb = require('../utils/mockDb');
const bcrypt = require('bcryptjs');
const router = express.Router();

const signToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'fallback-secret-key-123456', {
    expiresIn: process.env.JWT_EXPIRES_IN || '90d'
  });
};

const createSendToken = (user, statusCode, res) => {
  const token = signToken(user._id);
  
  // Always work on a COPY so we never mutate shared references (e.g. mockDb)
  let safeUser;
  if (user.toObject) {
    safeUser = user.toObject();
  } else {
    safeUser = { ...user };
  }
  delete safeUser.password;

  res.status(statusCode).json({
    status: 'success',
    token,
    data: {
      user: safeUser
    }
  });
};

// Register
router.post('/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;
    console.log('Registration attempt:', email);

    let newUser;
    if (global.isDbConnected) {
      newUser = await User.create({ username, email, password });
    } else {
      // Mock DB Fallback
      if (mockDb.findUserByEmail(email)) throw new Error('User already exists');
      const hashedPassword = await bcrypt.hash(password, 12);
      newUser = mockDb.createUser({ username, email, password: hashedPassword });
    }

    console.log('User registered successfully:', newUser.email);
    createSendToken(newUser, 201, res);
  } catch (err) {
    console.warn('Registration failed:', err.message);
    res.status(400).json({ status: 'fail', message: err.message });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        status: 'fail',
        message: 'Please provide email and password!'
      });
    }

    let user;
    if (global.isDbConnected) {
      user = await User.findOne({ email }).select('+password');
      if (!user || !(await user.correctPassword(password, user.password))) {
        throw new Error('Incorrect email or password');
      }
    } else {
      // Mock DB Fallback
      user = mockDb.findUserByEmail(email);
      if (!user || !(await bcrypt.compare(password, user.password))) {
        throw new Error('Incorrect email or password');
      }
    }

    createSendToken(user, 200, res);
  } catch (err) {
    res.status(400).json({
      status: 'fail',
      message: err.message
    });
  }
});

module.exports = router;
