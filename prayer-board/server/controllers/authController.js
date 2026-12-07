const jwt = require('jsonwebtoken');
const User = require('../models/User');
const {
  EMAIL_PATTERN,
  sanitizeInput,
  displayNameError,
  emailError,
  passwordError
} = require('../validation/user');

const { userView } = User;

// Generate JWT
const generateToken = (id) => {
  return jwt.sign(
    { id },
    process.env.JWT_SECRET,
    {
      expiresIn: '1d',           // Reduced from 30d — limits stolen token window
      algorithm: 'HS256',        // Explicit algorithm — prevents alg:none attack
    }
  );
};

// @desc    Register new user
// @route   POST /api/auth/register
// @access  Public
const register = async (req, res) => {
  try {
    let { displayName, email, password } = req.body;

    // Sanitize inputs
    displayName = sanitizeInput(displayName);
    email = sanitizeInput(email)?.toLowerCase();

    // Validation
    if (!displayName || !email || !password) {
      return res.status(400).json({ error: 'Please provide all required fields' });
    }

    const invalid = emailError(email) || displayNameError(displayName) || passwordError(password);
    if (invalid) {
      return res.status(400).json({ error: invalid });
    }

    // Check if user exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    // Create user
    const user = new User({ displayName, email });
    user.setPassword(password);
    await user.save();

    res.status(201).json({
      token: generateToken(user._id),
      user: userView(user)
    });
  } catch (error) {
    console.error('Register error:', error.message);
    res.status(500).json({ error: 'Server error during registration' });
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res) => {
  try {
    let { email, password } = req.body;

    // Sanitize email
    email = sanitizeInput(email)?.toLowerCase();

    // Validation
    if (!email || !password) {
      return res.status(400).json({ error: 'Please provide email and password' });
    }

    // Email format validation
    if (!EMAIL_PATTERN.test(email)) {
      return res.status(400).json({ error: 'Invalid email format' });
    }

    // Check for user email
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Check if user is active
    if (!user.isActive) {
      return res.status(401).json({ error: 'Account is deactivated' });
    }

    // Check password
    const isMatch = await user.matchPassword(password);

    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    res.json({
      token: generateToken(user._id),
      user: userView(user)
    });
  } catch (error) {
    console.error('Login error:', error.message);
    res.status(500).json({ error: 'Server error during login' });
  }
};

// @desc    Get current user
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ user: userView(user) });
  } catch (error) {
    console.error('GetMe error:', error.message);
    res.status(500).json({ error: 'Server error' });
  }
};

// @desc    Update user profile
// @route   PATCH /api/auth/profile
// @access  Private
const updateProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    let { displayName, email, password } = req.body;

    if (displayName) {
      displayName = sanitizeInput(displayName);
      const invalid = displayNameError(displayName);
      if (invalid) {
        return res.status(400).json({ error: invalid });
      }
      user.displayName = displayName;
    }

    if (email) {
      email = sanitizeInput(email)?.toLowerCase();
      const invalid = emailError(email);
      if (invalid) {
        return res.status(400).json({ error: invalid });
      }

      // Check if email is already taken by another user
      const emailExists = await User.findOne({ email });
      if (emailExists && emailExists._id.toString() !== user._id.toString()) {
        return res.status(409).json({ error: 'Email already in use' });
      }
      user.email = email;
    }

    if (password) {
      const invalid = passwordError(password);
      if (invalid) {
        return res.status(400).json({ error: invalid });
      }
      user.setPassword(password);
    }

    await user.save();

    res.json({ user: userView(user) });
  } catch (error) {
    console.error('UpdateProfile error:', error.message);
    res.status(500).json({ error: 'Server error during profile update' });
  }
};

module.exports = {
  register,
  login,
  getMe,
  updateProfile
};
