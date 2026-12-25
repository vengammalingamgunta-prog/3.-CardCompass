const mongoose = require('mongoose');

const cardApplicationSchema = new mongoose.Schema(
  {
    card: { type: mongoose.Schema.Types.ObjectId, ref: 'CreditCard', required: true },
    cardSlug: { type: String, required: true },
    cardName: { type: String, required: true },
    bankName: { type: String, required: true },
    applicantLabel: { type: String, default: 'Website Visitor' },
    affiliateNetwork: { type: String, default: 'ProfitShare' },
    totalCommission: { type: Number, default: 0 },
    userCashbackAmount: { type: Number, default: 0 },
    hostProfit: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ['Pending', 'Purchased', 'Rejected'],
      default: 'Pending',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('CardApplication', cardApplicationSchema);
