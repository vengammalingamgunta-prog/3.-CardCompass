const containsSensitiveFinancialData = (text = '') => {
  const cardNumberPattern = /\b(?:\d[ -]*?){13,19}\b/;
  const cvvOtpPattern = /\b(cvv|cvc|atm pin|mpin|banking password|otp)\s*[:=]?\s*\d{3,8}\b/i;
  return cardNumberPattern.test(text) || cvvOtpPattern.test(text);
};

const isOffTopicProductRequest = (text = '') => {
  const offTopicTerms = [
    'recommend a laptop', 'best laptop', 'best mobile phone', 'buy a smartphone',
    'recommend a phone', 'health insurance', 'life insurance', 'book a hotel',
    'best software', 'antivirus software', 'gaming pc',
  ];
  const lower = text.toLowerCase();
  return offTopicTerms.some((term) => lower.includes(term)) && !lower.includes('credit card');
};

module.exports = { containsSensitiveFinancialData, isOffTopicProductRequest };
