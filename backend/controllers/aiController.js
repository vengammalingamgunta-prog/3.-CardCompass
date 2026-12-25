const Conversation = require('../models/Conversation');
const { runCreditCardAgent } = require('../services/openaiAgentService');
const { containsSensitiveFinancialData, isOffTopicProductRequest } = require('../utils/securityFilter');

exports.chatWithAgent = async (req, res, next) => {
  try {
    const { message, conversationId } = req.body;
    if (!message || !message.trim()) return res.status(400).json({ success: false, message: 'Please enter a message.' });
    if (containsSensitiveFinancialData(message)) {
      return res.status(400).json({ success: false, message: 'Security Alert: Never share credit card numbers, CVV, PIN, OTP, or banking passwords.' });
    }

    let conversation = conversationId ? await Conversation.findOne({ _id: conversationId, user: req.user._id }) : null;
    if (!conversation) {
      conversation = await Conversation.create({
        user: req.user._id,
        title: message.slice(0, 48),
        collectedPreferences: {},
        messages: [],
      });
    }

    if (isOffTopicProductRequest(message)) {
      const refusal = `I saw you asked about **"${message.trim()}"** — I'm the **CardCompass AI Assistant**, specialized exclusively in **credit cards**! 💳\n\nI can't help with non-credit-card products, but feel free to ask me about credit card offers, fees, lounge access, CIBIL score, or card comparisons.`;
      conversation.messages.push({ role: 'user', content: message });
      conversation.messages.push({ role: 'assistant', content: refusal, followUpOptions: ['Best travel credit card', 'Best cashback credit card', 'Lifetime free credit cards'] });
      await conversation.save();
      return res.json({ success: true, conversation });
    }

    const result = await runCreditCardAgent({ message, history: conversation.messages, existingPreferences: conversation.collectedPreferences || {} });
    conversation.collectedPreferences = result.extractedPreferences || {};
    conversation.messages.push({ role: 'user', content: message });
    conversation.messages.push({ role: 'assistant', content: result.replyText, followUpOptions: result.followUpOptions, recommendations: result.recommendations, researchMetadata: result.researchMetadata });
    await conversation.save();

    res.json({ success: true, conversation, recommendations: result.recommendations, researchMetadata: result.researchMetadata });
  } catch (error) { next(error); }
};

exports.getChatHistory = async (req, res, next) => {
  try {
    const conversations = await Conversation.find({ user: req.user._id }).sort({ updatedAt: -1 }).limit(20);
    res.json({ success: true, conversations });
  } catch (error) { next(error); }
};

exports.clearConversation = async (req, res, next) => {
  try {
    const { conversationId } = req.params;
    if (conversationId === 'all') await Conversation.deleteMany({ user: req.user._id });
    else await Conversation.deleteOne({ _id: conversationId, user: req.user._id });
    res.json({ success: true, message: 'Conversation history cleared.' });
  } catch (error) { next(error); }
};

exports.finderQuery = async (req, res, next) => {
  try {
    const { query, followUpPreferences = {} } = req.body;
    if (!query || !query.trim()) return res.status(400).json({ success: false, message: 'Describe what you want in a credit card.' });
    if (containsSensitiveFinancialData(query)) return res.status(400).json({ success: false, message: 'Do not enter card numbers, CVV, PIN, or OTP.' });
    if (isOffTopicProductRequest(query)) return res.status(400).json({ success: false, message: 'CardCompass evaluates and recommends credit cards only.' });

    const result = await runCreditCardAgent({ message: query, history: [], existingPreferences: followUpPreferences });
    res.json({ success: true, replyText: result.replyText, followUpOptions: result.followUpOptions, recommendations: result.recommendations, extractedPreferences: result.extractedPreferences, researchMetadata: result.researchMetadata });
  } catch (error) { next(error); }
};
