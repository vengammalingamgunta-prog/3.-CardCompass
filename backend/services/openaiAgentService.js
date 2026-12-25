const OpenAI = require('openai');
const CreditCard = require('../models/CreditCard');
const { scoreCardForPreferences } = require('../utils/scoringEngine');

const getTodayDate = () => new Date().toISOString().split('T')[0];

let cachedCards = null;
let cacheTimestamp = 0;
let cachedWorkingGeminiModel = null;

async function getFastCards() {
  const now = Date.now();
  if (cachedCards && now - cacheTimestamp < 60000) return cachedCards;
  cachedCards = await CreditCard.find().lean();
  cacheTimestamp = now;
  return cachedCards;
}

const COMPACT_CATALOG = `
1. sbi-cashback-card | CASHBACK SBI Card | ₹999+GST (waived ₹2L/yr) | 5% online cashback
2. hdfc-millennia | HDFC Millennia | ₹1,000+GST (waived ₹1L/yr) | 5% Amazon/Flipkart/Myntra/Swiggy/Zomato
3. hsbc-live-plus | HSBC Live+ | ₹999+GST (waived ₹2L/yr) | 10% dining/food/groceries, 1.5% base, domestic lounge
4. federal-scapia | Scapia Federal | ₹0 Free | 0% Forex, unlimited domestic lounge (spend criteria)
5. indusind-tiger | IndusInd Tiger | ₹0 Free | 8 domestic + 2 intl lounges/yr
6. hdfc-regalia-gold | HDFC Regalia Gold | ₹2,500+GST | Domestic & intl lounges, SmartBuy travel
7. bpcl-sbi-octane | BPCL SBI Octane | ₹1,499+GST | 25 RP/₹100 BPCL fuel, 4 domestic lounges/yr
8. hdfc-pixel-play | HDFC PIXEL Play | ₹500+GST | 5% chosen packs, 3% Amazon/Flipkart/PayZapp, 1% RuPay UPI
9. hdfc-upi-rupay | HDFC UPI RuPay | ₹99+GST (waived ₹25k/yr) | 3% CashPoints groceries/dining on UPI
10. idfc-first-power | IDFC FIRST Power | ₹199+GST (waived ₹50k/yr) | Up to 5% HPCL fuel + RuPay UPI
11. idfc-first-power-plus | IDFC FIRST Power+ | ₹499+GST | Up to 6.5% HPCL fuel, domestic lounge, 30X grocery/utility
12. idfc-first-millennia | IDFC FIRST Millennia | ₹0 Free | Up to 10X online, 0% Forex, 4 railway lounges/qtr
13. hdfc-shoppers-stop | Shoppers Stop HDFC | ₹299+GST | 3% Shoppers Stop + ₹500 voucher
14. bpcl-sbi-card | BPCL SBI Card | ₹499+GST (waived ₹1L/yr) | 4.25% BPCL fuel value back
15. sbi-flipkart | Flipkart SBI Card | ₹500+GST | 7.5% Myntra, 5% Flipkart cashback
16. hdfc-swiggy-ornge | Swiggy Ornge HDFC | ₹500+GST (waived ₹1.5L/yr) | 5% Swiggy & major online apps
`;

const SYSTEM_INSTRUCTIONS = `
You are CardCompass AI Assistant (Indian credit cards only). Reply concisely in clean English (under 110 words) directly answering the user's message.
Rules: Credit cards & credit-card finance only. Never ask for card number, CVV, PIN, or OTP. Never invent fees.
Catalog:
${COMPACT_CATALOG}
End with:
\`\`\`json_payload
{"followUpOptions":["Opt 1","Opt 2"],"extractedPreferences":{"annualFeePreference":"","categories":[],"needsLoungeAccess":false},"recommendedSlugs":[],"sources":[]}
\`\`\`
Put ONLY 1 slug in recommendedSlugs (the #1 best match), 2 only if comparing, or [] for greetings/general Q&A.
`;

function inferPreferencesFromText(text = '', existing = {}, resetCategoriesIfNew = false) {
  const lower = text.toLowerCase();
  const prefs = { ...existing };

  const detectedCats = [];
  if (/\b(travel|flight|flights|airline|hotel|hotels|lounge|airport|trip|abroad|international|forex)\b/.test(lower)) detectedCats.push('Travel');
  if (/\b(cashback|cash back|5%|10%|discount|offer|offers)\b/.test(lower)) detectedCats.push('Cashback');
  if (/\b(shop|shopping|online|amazon|flipkart|myntra|ecommerce|e-commerce|ajio|nykaa)\b/.test(lower)) detectedCats.push('Shopping');
  if (/\b(fuel|petrol|diesel|gas|bpcl|hpcl|pump)\b/.test(lower)) detectedCats.push('Fuel');
  if (/\b(dining|food|restaurant|restaurants|grocer|groceries|swiggy|zomato|eat)\b/.test(lower)) detectedCats.push('Dining');
  if (/\b(reward|rewards|points|miles|edge)\b/.test(lower)) detectedCats.push('Rewards');
  if (/\b(lifestyle|movie|movies|bookmyshow|entertainment|wellness|cult)\b/.test(lower)) detectedCats.push('Lifestyle');

  if (detectedCats.length > 0 && resetCategoriesIfNew) {
    prefs.categories = detectedCats;
  } else {
    prefs.categories = Array.from(new Set([...(prefs.categories || []), ...detectedCats]));
  }

  if (/\b(lifetime free|no annual fee|zero fee|free card|0 fee|without fee)\b/.test(lower)) {
    prefs.annualFeePreference = 'Lifetime Free';
    if (!prefs.categories.includes('Lifetime Free')) prefs.categories.push('Lifetime Free');
  } else if (/\b(below 1000|below ₹1,000|under 1000|under ₹1,000|below 500|under 500|low annual fee|low fee|cheap|budget)\b/.test(lower)) {
    prefs.annualFeePreference = 'Below ₹1,000';
  } else if (/\b(1,000–₹3,000|1000 to 3000|1000-3000|under 3000|below 3000|mid tier|mid-tier)\b/.test(lower)) {
    prefs.annualFeePreference = '₹1,000–₹3,000';
  } else if (/\b(above 3000|above ₹3,000|premium|luxury|high end)\b/.test(lower)) {
    prefs.annualFeePreference = 'Above ₹3,000';
  }

  if (/\b(lounge|airport)\b/.test(lower)) prefs.needsLoungeAccess = true;
  prefs.rawQuery = text.trim();
  return prefs;
}

const CARD_KEYWORDS = [
  { slug: 'hdfc-swiggy-ornge', terms: ['swiggy', 'ornge'] },
  { slug: 'sbi-flipkart', terms: ['flipkart sbi', 'sbi flipkart', 'flipkart card'] },
  { slug: 'bpcl-sbi-octane', terms: ['octane'] },
  { slug: 'bpcl-sbi-card', terms: ['sbi bpcl', 'bpcl sbi', 'bpcl'] },
  { slug: 'hdfc-shoppers-stop', terms: ['shoppers stop'] },
  { slug: 'idfc-first-power-plus', terms: ['power plus', 'power+'] },
  { slug: 'idfc-first-power', terms: ['first power', 'idfc power'] },
  { slug: 'idfc-first-millennia', terms: ['idfc millennia', 'idfc first'] },
  { slug: 'hdfc-pixel-play', terms: ['pixel', 'pixel play'] },
  { slug: 'hdfc-upi-rupay', terms: ['upi rupay', 'hdfc rupay'] },
  { slug: 'sbi-cashback-card', terms: ['sbi cashback', 'cashback sbi'] },
  { slug: 'hdfc-millennia', terms: ['millennia'] },
  { slug: 'hsbc-live-plus', terms: ['hsbc', 'live+', 'live plus'] },
  { slug: 'federal-scapia', terms: ['scapia', 'federal'] },
  { slug: 'indusind-tiger', terms: ['tiger', 'indusind'] },
  { slug: 'hdfc-regalia-gold', terms: ['regalia'] },
];

const buildReply = (replyText, followUpOptions = [], recommendations = [], extractedPreferences = {}) => ({
  replyText,
  followUpOptions,
  recommendations,
  extractedPreferences,
  researchMetadata: {
    mode: 'demo_sample_data',
    checkedDate: getTodayDate(),
    sources: recommendations.map((r) => r.officialUrl).filter(Boolean),
    extractedPreferences,
  },
});

async function runContextualLocalAgent(userMessage, existingPreferences = {}) {
  const trimmed = userMessage.trim();
  const lower = trimmed.toLowerCase();

  if (/^(hi+|hlo+|helo+|hello+|hey+|hai+|namaste|gm|ga|ge|gn|good morning|good afternoon|good evening|yo+)(\s+(bro|sir|friend|mate|team|ai|bot|assistant|there|everyone))?[!.,\s]*$/i.test(lower)) {
    const greet = lower.includes('morning') ? 'Good morning!' : lower.includes('afternoon') ? 'Good afternoon!' : lower.includes('evening') ? 'Good evening!' : 'Hello!';
    return buildReply(
      `${greet} 👋 I'm the **CardCompass AI Assistant**.\n\nAsk me anything about credit cards — recommendations, comparing cards, annual fees, CIBIL score, lounge access, or how credit cards work!`,
      ['Best travel credit card', 'Best cashback credit card', 'Lifetime free credit cards', 'How do credit cards work?'],
      [],
      existingPreferences
    );
  }

  if (/\b(how are you|how r u|how do you do|who are you|what is your name|what can you do|what do you do|help me)\b/i.test(lower) && !/\b(card|credit)\b/i.test(lower)) {
    return buildReply(
      /\b(how are you|how r u|how do you do)\b/i.test(lower)
        ? `I'm doing great, thank you for asking! 😊 How can I help you with credit cards today?`
        : `I'm the **CardCompass AI Assistant**! 💳 I can recommend the #1 best credit card for your spending, compare cards side by side, and explain CIBIL, fees, EMI, and UPI on RuPay.`,
      ['Best cashback credit card', 'Best travel credit card', 'What is CIBIL score?'],
      [],
      existingPreferences
    );
  }

  if (/^(thanks?|thank you|thx|tq|ty|ok+|okay|k|cool|nice|great|awesome|super|good|fine|got it|alright|bye+|see you|good night|good nyt|gn)(\s+(bro|sir|mate))?[!.,\s]*$/i.test(lower)) {
    if (/\b(bye|see you|good night|good nyt|gn)\b/i.test(lower)) {
      return buildReply(`Goodbye! 👋 Come back anytime you need help with credit cards.`, [], [], existingPreferences);
    }
    return buildReply(`You're welcome! 😊 Let me know if you want to check another card or compare options.`, ['Compare top 2 cards', 'Lifetime free credit cards'], [], existingPreferences);
  }

  if (lower.includes('reset preferences') || lower === 'reset' || lower === 'clear preferences') {
    return buildReply(`Preferences cleared! 🔄 What kind of credit card are you looking for now?`, ['Best travel credit card', 'Best cashback credit card', 'Best card for fuel', 'Lifetime free credit cards'], [], {});
  }

  if (/\b(cibil|credit score|score)\b/i.test(lower)) {
    return buildReply(`**CIBIL / Credit Score:** A 3-digit score (**300–900**) showing repayment reliability. **750+** gives the best card approval odds. Pay bills in full on time and keep usage under **30%** of your limit.`, ['Best card for beginners', 'Lifetime free credit cards'], [], existingPreferences);
  }

  if (/\b(minimum due|minimum amount|billing cycle|statement|due date|grace period|interest rate|interest|late fee|apr)\b/i.test(lower)) {
    return buildReply(`**Total Due vs Minimum Due:** Pay **100% Total Amount Due** on time for **₹0 interest**. Paying only Minimum Due (~5%) avoids late fees, **but** banks charge **36%–45% p.a. interest** on the rest.`, ['How do credit cards work?', 'Best cashback credit card'], [], existingPreferences);
  }

  if (/\b(how do credit cards work|what is a credit card|benefits of credit card|advantages)\b/i.test(lower)) {
    return buildReply(`**How Credit Cards Work:** Spend now, pay monthly with up to 45–50 days interest-free credit (if paid in full), earn cashback/rewards/lounge access, and build your CIBIL score.`, ['What is CIBIL score?', 'Best cashback credit card'], [], existingPreferences);
  }

  const allCards = await getFastCards();

  if (/\b(compare|vs|versus|difference between|which is better)\b/i.test(lower)) {
    if (/\b(visa|mastercard|rupay)\b/i.test(lower)) {
      return buildReply(`**Visa / Mastercard vs RuPay:** Visa & Mastercard work globally. **RuPay** supports **Credit Card on UPI** (scan & pay via GPay/PhonePe/Paytm).`, ['Best travel credit card', 'Lifetime free credit cards'], [], existingPreferences);
    }
    const mentionedSlugs = CARD_KEYWORDS.filter((k) => k.terms.some((t) => lower.includes(t))).map((k) => k.slug);
    const mergedPrefs = inferPreferencesFromText(userMessage, existingPreferences);
    const pool = mentionedSlugs.length >= 2
      ? allCards.filter((c) => mentionedSlugs.includes(c.slug))
      : allCards.map((c) => ({ ...c, ...scoreCardForPreferences(c, mergedPrefs) })).sort((a, b) => b.matchScore - a.matchScore).slice(0, 2);
    const [a, b] = pool;
    if (a && b) {
      return buildReply(
        `**Comparison: ${a.cardName} vs ${b.cardName}**\n• **Annual Fee:** ${a.annualFee} vs ${b.annualFee}\n• **Lounge:** ${a.airportLoungeAccess} vs ${b.airportLoungeAccess}\n• **Rewards:** ${a.cashback !== 'Not verified' ? a.cashback : a.rewardPoints} **vs** ${b.cashback !== 'Not verified' ? b.cashback : b.rewardPoints}`,
        ['Show Lifetime Free alternatives', 'Reset preferences'],
        pool.map((c) => ({ ...c, ...scoreCardForPreferences(c, mergedPrefs) })),
        mergedPrefs
      );
    }
  }

  const mentionedSlugs = CARD_KEYWORDS.filter((k) => k.terms.some((t) => lower.includes(t))).map((k) => k.slug);
  if (mentionedSlugs.length > 0) {
    const matched = allCards.filter((c) => mentionedSlugs.includes(c.slug));
    const card = matched[0];
    if (card) {
      return buildReply(
        `**${card.cardName}** (${card.bankName}):\n• **Annual Fee:** ${card.annualFee} (${card.feeWaiverCondition})\n• **Cashback / Rewards:** ${card.cashback !== 'Not verified' ? card.cashback : card.rewardPoints}\n• **Lounge Access:** ${card.airportLoungeAccess}`,
        ['Compare top 2 cards', 'Show Lifetime Free alternatives'],
        matched.slice(0, 1).map((c) => ({ ...c, ...scoreCardForPreferences(c, existingPreferences) })),
        existingPreferences
      );
    }
  }

  if (/\b(lifetime free|zero fee|free card|no annual fee)\b/i.test(lower) && !/\b(travel|lounge|cashback|shopping|fuel|dining|petrol)\b/i.test(lower)) {
    const prefs = inferPreferencesFromText(userMessage, { annualFeePreference: 'Lifetime Free' }, true);
    const ltfCards = allCards.filter((c) => c.isLifetimeFree).map((c) => ({ ...c, ...scoreCardForPreferences(c, prefs) })).sort((a, b) => b.matchScore - a.matchScore).slice(0, 1);
    const topLtf = ltfCards[0];
    return buildReply(
      topLtf ? `Your #1 **Lifetime Free (₹0 annual fee)** card is **${topLtf.cardName}** (${topLtf.matchScore}% match).` : 'No lifetime free cards found.',
      ['Compare top 2 cards', 'Best card with airport lounge access'],
      ltfCards,
      prefs
    );
  }

  const currentMessagePrefs = inferPreferencesFromText(userMessage, {}, true);
  const hasCardIntent =
    currentMessagePrefs.categories.length > 0 ||
    Boolean(currentMessagePrefs.annualFeePreference) ||
    /\b(card|cards|credit|fee|lounge|cashback|reward|travel|flight|hotel|shop|fuel|petrol|dining|food|grocer|movie|forex|salary|earn|best|suggest|recommend|which)\b/i.test(lower);

  if (!hasCardIntent) {
    return buildReply(
      `I'm your **CardCompass AI Assistant**, focused exclusively on **credit cards**. Ask me for the best card for travel, shopping, fuel, dining, or zero annual fee!`,
      ['Best travel credit card', 'Best cashback credit card', 'Lifetime free credit cards'],
      [],
      existingPreferences
    );
  }

  const effectivePrefs =
    currentMessagePrefs.categories.length > 0
      ? { ...currentMessagePrefs, annualFeePreference: currentMessagePrefs.annualFeePreference || existingPreferences.annualFeePreference }
      : { ...existingPreferences, ...currentMessagePrefs, categories: existingPreferences.categories || [] };

  const scoredCards = allCards
    .map((card) => ({ ...card, ...scoreCardForPreferences(card, effectivePrefs) }))
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, 1);

  const top = scoredCards[0];
  return buildReply(
    `Your #1 best card for **${trimmed}** is **${top.cardName}** (**${top.matchScore}% match**) — ${top.annualFee} annual fee.\n\n**Why it fits best:** ${top.whyRecommended}`,
    ['Compare top 2 cards', 'Show Lifetime Free alternatives', 'Reset preferences'],
    scoredCards,
    effectivePrefs
  );
}

function parseStructuredReply(rawOutput, message, existingPreferences) {
  let parsedPayload = {
    followUpOptions: [],
    extractedPreferences: inferPreferencesFromText(message, existingPreferences, true),
    recommendedSlugs: [],
    sources: [],
  };
  let cleanReplyText = rawOutput;

  const jsonMatch = rawOutput.match(/```json_payload\s*([\s\S]*?)```/);
  if (jsonMatch && jsonMatch[1]) {
    try {
      parsedPayload = { ...parsedPayload, ...JSON.parse(jsonMatch[1].trim()) };
      cleanReplyText = rawOutput.replace(/```json_payload[\s\S]*?```/, '').trim();
    } catch {}
  }
  return { parsedPayload, cleanReplyText };
}

async function formatLiveAIResult(rawOutput, message, existingPreferences) {
  const { parsedPayload, cleanReplyText } = parseStructuredReply(rawOutput, message, existingPreferences);
  const mergedPrefs = { ...existingPreferences, ...(parsedPayload.extractedPreferences && typeof parsedPayload.extractedPreferences === 'object' ? parsedPayload.extractedPreferences : {}), rawQuery: message };
  let recommendations = [];
  if (Array.isArray(parsedPayload.recommendedSlugs) && parsedPayload.recommendedSlugs.length > 0) {
    const slugs = parsedPayload.recommendedSlugs.map((x) => String(x)).filter(Boolean);
    const allCards = await getFastCards();
    const matchedCards = allCards.filter((c) => slugs.includes(c.slug));
    recommendations = matchedCards.map((c) => ({ ...c, ...scoreCardForPreferences(c, mergedPrefs) })).sort((a, b) => b.matchScore - a.matchScore).slice(0, message.toLowerCase().includes('compare') ? 2 : 1);
  }
  const rawSources = Array.isArray(parsedPayload.sources) && parsedPayload.sources.length > 0 ? parsedPayload.sources : recommendations.map((r) => r.officialUrl);
  const cleanSources = rawSources.map((x) => (typeof x === 'string' ? x : (x && (x.url || x.link || x.officialUrl || x.name)) || '')).filter(Boolean).map(String);
  const cleanFollowUps = (Array.isArray(parsedPayload.followUpOptions) ? parsedPayload.followUpOptions : []).map((o) => (typeof o === 'string' ? o : (o && (o.label || o.text || o.title)) || '')).filter(Boolean).map(String);
  return {
    replyText: cleanReplyText,
    followUpOptions: cleanFollowUps,
    recommendations,
    extractedPreferences: mergedPrefs,
    researchMetadata: { mode: 'live_ai_web_search', checkedDate: getTodayDate(), sources: cleanSources, extractedPreferences: mergedPrefs },
  };
}

async function runCreditCardAgent({ message, history = [], existingPreferences = {} }) {
  const recentHistory = history.slice(-4).map((m) => ({ role: m.role, content: m.content }));

  // 1. Fast OpenAI Chat Completions (under 2.6s timeout)
  if (process.env.OPENAI_API_KEY) {
    try {
      const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY, timeout: 2600 });
      const completion = await client.chat.completions.create({
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        max_tokens: 380,
        messages: [
          { role: 'system', content: SYSTEM_INSTRUCTIONS },
          ...recentHistory,
          { role: 'user', content: message },
        ],
      });
      const txt = completion.choices?.[0]?.message?.content;
      if (txt) return formatLiveAIResult(txt, message, existingPreferences);
    } catch (e) {
      console.error('OpenAI Fast Error:', e.message);
    }
  }

  // 2. Fast Groq API (under 2.6s timeout)
  if (process.env.GROQ_API_KEY) {
    try {
      const groqClient = new OpenAI({ apiKey: process.env.GROQ_API_KEY, baseURL: 'https://api.groq.com/openai/v1', timeout: 2600 });
      const completion = await groqClient.chat.completions.create({
        model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
        max_tokens: 380,
        messages: [
          { role: 'system', content: SYSTEM_INSTRUCTIONS },
          ...recentHistory,
          { role: 'user', content: message },
        ],
      });
      const txt = completion.choices?.[0]?.message?.content;
      if (txt) return formatLiveAIResult(txt, message, existingPreferences);
    } catch (e) {
      console.error('Groq Fast Error:', e.message);
    }
  }

  // 3. Fast Google Gemini API (minimal thinking + 2.6s timeout + zero 404 retry waste)
  if (process.env.GEMINI_API_KEY) {
    const geminiClient = new OpenAI({
      apiKey: process.env.GEMINI_API_KEY,
      baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai/',
      timeout: 2600,
    });

    const candidates = cachedWorkingGeminiModel
      ? [cachedWorkingGeminiModel]
      : [
          process.env.GEMINI_MODEL,
          'gemini-3.5-flash-lite',
          'gemini-2.5-flash-lite',
          'gemini-3.8-flash',
        ].filter(Boolean);

    for (const m of candidates) {
      try {
        const payload = {
          model: m,
          max_tokens: 380,
          messages: [
            { role: 'system', content: SYSTEM_INSTRUCTIONS },
            ...recentHistory,
            { role: 'user', content: message },
          ],
        };
        if (m.includes('flash-lite')) {
          payload.reasoning_effort = 'minimal';
        } else if (m.includes('3.8-flash')) {
          payload.reasoning_effort = 'low';
        }
        const completion = await geminiClient.chat.completions.create(payload);
        const txt = completion.choices?.[0]?.message?.content;
        if (txt) {
          cachedWorkingGeminiModel = m;
          return formatLiveAIResult(txt, message, existingPreferences);
        }
      } catch (e) {
        console.error('Gemini (' + m + ') Fast Error:', e.message);
      }
    }
  }

  // 4. Instant (<15ms) local fallback if network/API exceeds 2.6s
  return runContextualLocalAgent(message, existingPreferences);
}

module.exports = { runCreditCardAgent, inferPreferencesFromText };
