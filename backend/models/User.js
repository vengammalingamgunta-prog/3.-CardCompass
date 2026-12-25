const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: [true, 'Full name is required'], trim: true, minlength: 2, maxlength: 80 },
    email: { type: String, required: [true, 'Email is required'], unique: true, lowercase: true, trim: true, match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email address'] },
    password: {
      type: String,
      required: function () { return this.authProvider === 'local'; },
      minlength: 6,
      select: false,
    },
    authProvider: { type: String, enum: ['local', 'google', 'github'], default: 'local' },
    lastLoginAt: { type: Date, default: null },
    preferences: {
      preferredCategories: { type: [String], default: ['Travel', 'Cashback'] },
      annualFeePreference: { type: String, enum: ['Lifetime Free', 'Below ₹1,000', '₹1,000–₹3,000', 'Above ₹3,000', 'Any'], default: 'Below ₹1,000' },
      monthlySpendRange: { type: String, default: '₹20,000–₹50,000' },
      travelFrequency: { type: String, enum: ['Rarely', 'Occasional', 'Frequent'], default: 'Occasional' },
      shoppingPreference: { type: String, default: 'Online Shopping & Groceries' },
      loungeAccessNeeded: { type: Boolean, default: true },
    },
    savedCards: [{ type: mongoose.Schema.Types.ObjectId, ref: 'CreditCard' }],
    compareCards: [{ type: mongoose.Schema.Types.ObjectId, ref: 'CreditCard' }],
    resetPasswordToken: String,
    resetPasswordExpires: Date,
  },
  { timestamps: true }
);

userSchema.pre('save', async function (next) {
  if (!this.password || !this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  if (!this.password) return false;
  return bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
