const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  role: { type: String, enum: ['user', 'assistant'], required: true },
  content: { type: String, required: true },
  followUpOptions: { type: [String], default: [] },
  recommendations: { type: Array, default: [] },
  researchMetadata: {
    mode: { type: String, enum: ['live_ai_web_search', 'demo_sample_data'], default: 'demo_sample_data' },
    checkedDate: { type: String },
    sources: { type: [String], default: [] },
    extractedPreferences: { type: Object, default: {} },
  },
  createdAt: { type: Date, default: Date.now },
});

const conversationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, default: 'Credit Card Consultation' },
    collectedPreferences: { type: Object, default: {} },
    messages: [messageSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Conversation', conversationSchema);
