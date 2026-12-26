const CreditCard = require('../models/CreditCard');
const CardApplication = require('../models/CardApplication');
const { scoreCardForPreferences } = require('../utils/scoringEngine');

const otpStore = new Map();

const FALLBACK_AFFILIATE_URLS = {
  'federal-scapia': 'https://linkzip.in/efk86q',
  'hdfc-shoppers-stop': 'https://linkzip.in/w3akdu',
  'bpcl-sbi-card': 'https://linkzip.in/r3b2as',
  'hdfc-swiggy-ornge': 'https://linkzip.in/buyw63',
  'sbi-flipkart': 'https://linkzip.in/e91df7',
  'sbi-cashback-card': 'https://linkzip.in/92gv00',
  'hdfc-regalia-gold': 'https://linkzip.in/k9dba6',
  'indusind-tiger': 'https://linkzip.in/qg5719',
  'hdfc-upi-rupay': 'https://bitli.in/Ug2j2tp',
  'hdfc-millennia': 'https://bitli.in/nb8lqjI',
  'idfc-first-power-plus': 'https://bitli.in/zCfxn9m',
  'idfc-first-power': 'https://bitli.in/SbafXXK',
  'idfc-first-millennia': 'https://bitli.in/gi8Dc1U',
  'hsbc-live-plus': 'https://bitli.in/gd8cahh',
  'hdfc-pixel-play': 'https://bitli.in/8Aq5txz',
  'bpcl-sbi-octane': 'https://bitli.in/cu7FtQw',
};

const sanitizeForPublicUser = (card) => {
  const { totalCommission, ...publicCard } = card;
  return publicCard;
};

const getHostPin = () => process.env.HOST_PIN || '1234';

exports.getAllCards = async (req, res, next) => {
  try {
    const { category, search, feeFilter } = req.query;
    const query = {};
    if (category && category !== 'All') query.categories = category;
    if (feeFilter === 'Lifetime Free') query.isLifetimeFree = true;
    else if (feeFilter === 'Below ₹1,000') query.annualFeeNumeric = { $lte: 1000 };
    else if (feeFilter === '₹1,000–₹3,000') query.annualFeeNumeric = { $gte: 1000, $lte: 3000 };
    else if (feeFilter === 'Above ₹3,000') query.annualFeeNumeric = { $gt: 3000 };

    let cards = await CreditCard.find(query).lean();
    if (search) {
      const q = search.toLowerCase();
      cards = cards.filter(
        (c) =>
          c.cardName.toLowerCase().includes(q) ||
          c.bankName.toLowerCase().includes(q) ||
          c.cashback.toLowerCase().includes(q) ||
          c.travelBenefits.toLowerCase().includes(q) ||
          c.categories.some((cat) => cat.toLowerCase().includes(q))
      );
    }
    res.json({ success: true, count: cards.length, cards: cards.map(sanitizeForPublicUser) });
  } catch (error) { next(error); }
};

exports.getCardBySlug = async (req, res, next) => {
  try {
    const card = await CreditCard.findOne({ slug: req.params.slug }).lean();
    if (!card) return res.status(404).json({ success: false, message: 'Credit card not found.' });
    res.json({ success: true, card: sanitizeForPublicUser(card) });
  } catch (error) { next(error); }
};

exports.sendApplyOtp = async (req, res, next) => {
  try {
    const { slug, phone } = req.body;
    const cleanPhone = String(phone || '').replace(/\D/g, '');
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid 10-digit Indian mobile number.' });
    }
    const card = await CreditCard.findOne({ slug }).lean();
    if (!card) return res.status(404).json({ success: false, message: 'Credit card not found.' });

    const code = String(Math.floor(1000 + Math.random() * 9000));
    otpStore.set(`${slug}:${cleanPhone}`, { code, expiresAt: Date.now() + 5 * 60 * 1000 });

    res.json({
      success: true,
      demoOtp: code,
      notice: `Your OTP is ${code} (Demo Mode — enter this 4-digit code below to continue)`,
    });
  } catch (error) { next(error); }
};

exports.verifyApplyOtpAndTrack = async (req, res, next) => {
  try {
    const { slug, phone, otp } = req.body;
    const cleanPhone = String(phone || '').replace(/\D/g, '');
    const record = otpStore.get(`${slug}:${cleanPhone}`);
    if (!record || Date.now() > record.expiresAt) {
      return res.status(400).json({ success: false, message: 'OTP expired. Please request a new OTP.' });
    }
    if (String(otp || '').trim() !== record.code) {
      return res.status(400).json({ success: false, message: 'Incorrect OTP. Please try again.' });
    }
    otpStore.delete(`${slug}:${cleanPhone}`);

    const card = await CreditCard.findOne({ slug }).lean();
    if (!card) return res.status(404).json({ success: false, message: 'Credit card not found.' });

    const total = card.totalCommission ?? 0;
    const userCut = card.userCashbackAmount ?? 0;

    const app = await CardApplication.create({
      card: card._id,
      cardSlug: card.slug,
      cardName: card.cardName,
      bankName: card.bankName,
      applicantLabel: `+91 ${cleanPhone}`,
      affiliateNetwork: 'LinkZip / ProfitShare',
      totalCommission: total,
      userCashbackAmount: userCut,
      hostProfit: total - userCut,
      status: 'Pending',
    });

    const redirectUrl = card.affiliateUrl || FALLBACK_AFFILIATE_URLS[card.slug] || card.officialUrl;
    res.json({ success: true, application: app, redirectUrl });
  } catch (error) { next(error); }
};

exports.getRecommendations = async (req, res, next) => {
  try {
    const prefs = req.body.preferences || req.user?.preferences || {};
    const cards = await CreditCard.find().lean();
    const ranked = cards
      .map((card) => ({
        ...sanitizeForPublicUser(card),
        ...scoreCardForPreferences(card, {
          annualFeePreference: prefs.annualFeePreference,
          categories: prefs.preferredCategories || prefs.categories || [],
          needsLoungeAccess: prefs.loungeAccessNeeded ?? prefs.needsLoungeAccess,
          rawQuery: prefs.rawQuery || prefs.shoppingPreference || '',
        }),
      }))
      .sort((a, b) => b.matchScore - a.matchScore);
    res.json({ success: true, checkedDate: new Date().toISOString().split('T')[0], recommendations: ranked });
  } catch (error) { next(error); }
};

exports.compareCards = async (req, res, next) => {
  try {
    const { cardIds, preferences = {} } = req.body;
    if (!Array.isArray(cardIds) || cardIds.length < 2) {
      return res.status(400).json({ success: false, message: 'Select at least 2 credit cards to compare.' });
    }
    const cards = await CreditCard.find({ _id: { $in: cardIds } }).lean();
    const scored = cards
      .map((c) => ({ ...sanitizeForPublicUser(c), ...scoreCardForPreferences(c, preferences) }))
      .sort((a, b) => b.matchScore - a.matchScore);
    const winner = scored[0];
    res.json({
      success: true,
      cards: scored,
      bestMatchId: winner?._id,
      comparisonSummary: winner
        ? `${winner.cardName} (${winner.matchScore}% match) aligns best with your stated requirements: ${winner.whyRecommended}`
        : 'Comparison complete.',
    });
  } catch (error) { next(error); }
};

exports.trackApplyClick = async (req, res, next) => {
  try {
    const { cardId } = req.params;
    const card = await CreditCard.findById(cardId).lean();
    if (!card) return res.status(404).json({ success: false, message: 'Card not found.' });

    const total = card.totalCommission ?? 0;
    const userCut = card.userCashbackAmount ?? 0;

    const app = await CardApplication.create({
      card: card._id,
      cardSlug: card.slug,
      cardName: card.cardName,
      bankName: card.bankName,
      applicantLabel: req.body?.applicantLabel || 'Website Visitor',
      affiliateNetwork: 'LinkZip / ProfitShare',
      totalCommission: total,
      userCashbackAmount: userCut,
      hostProfit: total - userCut,
      status: 'Pending',
    });

    res.status(201).json({ success: true, application: app });
  } catch (error) { next(error); }
};

exports.hostVerifyAndList = async (req, res, next) => {
  try {
    const { pin } = req.body;
    if (String(pin || '') !== getHostPin()) {
      return res.status(401).json({ success: false, message: 'Invalid Host PIN.' });
    }
    const [cards, applications] = await Promise.all([
      CreditCard.find().sort({ bankName: 1, cardName: 1 }).lean(),
      CardApplication.find().sort({ createdAt: -1 }).limit(100).lean(),
    ]);
    res.json({ success: true, cards, applications });
  } catch (error) { next(error); }
};

exports.hostUpdateCard = async (req, res, next) => {
  try {
    const pin = req.headers['x-host-pin'];
    if (String(pin || '') !== getHostPin()) {
      return res.status(401).json({ success: false, message: 'Unauthorized: Invalid Host PIN.' });
    }
    const { cardId } = req.params;
    const { totalCommission, userCashbackAmount, affiliateUrl } = req.body;

    const updates = {};
    if (totalCommission !== undefined) updates.totalCommission = Math.max(0, Number(totalCommission) || 0);
    if (userCashbackAmount !== undefined) updates.userCashbackAmount = Math.max(0, Number(userCashbackAmount) || 0);
    if (typeof affiliateUrl === 'string') updates.affiliateUrl = affiliateUrl.trim();

    const updated = await CreditCard.findByIdAndUpdate(cardId, { $set: updates }, { new: true }).lean();
    if (!updated) return res.status(404).json({ success: false, message: 'Card not found.' });
    res.json({ success: true, card: updated });
  } catch (error) { next(error); }
};

exports.hostUpdateApplicationStatus = async (req, res, next) => {
  try {
    const pin = req.headers['x-host-pin'];
    if (String(pin || '') !== getHostPin()) {
      return res.status(401).json({ success: false, message: 'Unauthorized: Invalid Host PIN.' });
    }
    const { appId } = req.params;
    const { status } = req.body;
    if (!['Pending', 'Purchased', 'Rejected'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status value.' });
    }
    const updated = await CardApplication.findByIdAndUpdate(appId, { $set: { status } }, { new: true }).lean();
    if (!updated) return res.status(404).json({ success: false, message: 'Application record not found.' });
    res.json({ success: true, application: updated });
  } catch (error) { next(error); }
};

exports.hostAddManualPurchase = async (req, res, next) => {
  try {
    const pin = req.headers['x-host-pin'];
    if (String(pin || '') !== getHostPin()) {
      return res.status(401).json({ success: false, message: 'Unauthorized: Invalid Host PIN.' });
    }
    const { cardId, applicantLabel, status } = req.body;
    const card = await CreditCard.findById(cardId).lean();
    if (!card) return res.status(404).json({ success: false, message: 'Card not found.' });

    const total = card.totalCommission ?? 0;
    const userCut = card.userCashbackAmount ?? 0;

    const app = await CardApplication.create({
      card: card._id,
      cardSlug: card.slug,
      cardName: card.cardName,
      bankName: card.bankName,
      applicantLabel: (applicantLabel && applicantLabel.trim()) || 'ProfitShare Order',
      affiliateNetwork: 'LinkZip / ProfitShare',
      totalCommission: total,
      userCashbackAmount: userCut,
      hostProfit: total - userCut,
      status: ['Pending', 'Purchased', 'Rejected'].includes(status) ? status : 'Purchased',
    });

    res.status(201).json({ success: true, application: app });
  } catch (error) { next(error); }
};
