const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  displayName: {
    type: String,
    required: true,
    trim: true,
    maxlength: 50
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: true
  },
  role: {
    type: String,
    enum: ['member', 'admin'],
    default: 'member'
  },
  pushSubscription: {
    type: mongoose.Schema.Types.Mixed,
    default: null
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Note: email field has unique: true which automatically creates an index
// No need for explicit userSchema.index({ email: 1 })

// Accepts a plaintext password; the pre-save hook is the only hasher.
userSchema.methods.setPassword = function(plainPassword) {
  this.password = plainPassword;
};

// Hash the password once per change. Saves that leave it untouched (profile
// edits) must keep the stored hash, or the next login fails.
userSchema.pre('save', async function() {
  if (!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Compare password method
userSchema.methods.matchPassword = async function(enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// The one user shape every auth response returns.
const userView = (user) => ({
  id: user._id,
  displayName: user.displayName,
  email: user.email,
  role: user.role
});

const User = mongoose.model('User', userSchema);
User.userView = userView;

module.exports = User;
