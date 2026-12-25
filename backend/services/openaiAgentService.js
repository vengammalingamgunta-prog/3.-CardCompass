const OpenAI = require('openai');
const CreditCard = require('../models/CreditCard');
const { scoreCardForPreferences } = require('../utils/scoringEngine');

const getTodayDate = () => new Date().toISOString().split('T')[0];

let cachedCards = null;
let cacheTimestamp = 0;
let cachedWorkingGeminiModel = null;

async function getFastCards() {
  const now = Date.now();
  if (cachedCards && now - cacheTimestamp < 15000) return cachedCards;
  cachedCards = await CreditCard.find().lean();
  cacheTimestamp = now;
  return cachedCards;
}

const COMPACT_CATALOG = `
1. amazon-pay-icici | Amazon Pay ICICI Bank Credit Card | ₹0 Free | 5% Amazon Prime cashback
2. sbi-cashback-card | CASHBACK SBI Card | ₹999+GST | 5% online cashback
3. hdfc-millennia | HDFC Bank Millennia Credit Card | ₹1,000+GST | 5% Amazon/Flipkart/Myntra/Swiggy/Zomato
4. hsbc-live-plus | HSBC Live+ Credit Card | ₹999+GST | 10% dining/food/groceries, domestic lounge
5. federal-scapia | Scapia Federal Credit Card | ₹0 Free | 0% Forex, unlimited domestic lounge
6. indusind-tiger | IndusInd Bank Tiger Credit Card | ₹0 Free | 8 domestic + 2 intl lounges/yr
7. hdfc-regalia-gold | HDFC Bank Regalia Gold Credit Card | ₹2,500+GST | Domestic & intl lounges, SmartBuy travel
8. axis-atlas | Axis Bank Atlas Credit Card | ₹5,000+GST | EDGE Miles for airlines & hotels, global lounges
9. bpcl-sbi-octane | BPCL SBI Card Octane | ₹1,499+GST | 25 RP/₹100 BPCL fuel, 4 domestic lounges/yr
10. hdfc-infinia-metal | HDFC Bank Infinia Metal Edition | ₹12,500+GST | Invite-only, unlimited global lounges
11. hdfc-pixel-play | HDFC Bank PIXEL Play Credit Card | ₹500+GST | 5% chosen packs, 3% Amazon/Flipkart/PayZapp, 1% UPI
12. hdfc-upi-rupay | HDFC Bank UPI RuPay Credit Card | ₹99+GST | 3% CashPoints groceries/dining on UPI
13. idfc-first-power | IDFC FIRST Power Credit Card | ₹199+GST | Up to 5% HPCL fuel + RuPay UPI
14. idfc-first-power-plus | IDFC FIRST Power+ Credit Card | ₹499+GST | Up to 6.5% HPCL fuel, domestic lounge
15. idfc-first-millennia | IDFC FIRST Millennia Credit Card | ₹0 Free | Up to 10X online, 0% Forex, 4 railway lounges
16. hdfc-shoppers-stop | Shoppers Stop HDFC Bank Credit Card | ₹299+GST | 3% Shoppers Stop + ₹500 voucher
17. bpcl-sbi-card | BPCL SBI Card | ₹499+GST | 4.25% BPCL fuel value back
18. sbi-flipkart | Flipkart SBI Card | ₹500+GST | 7.5% Myntra, 5% Flipkart cashback
19. hdfc-swiggy-ornge | Swiggy Ornge HDFC Bank Credit Card | ₹500+GST | 5% Swiggy & major online apps
`;

const SYSTEM_INSTRUCTIONS = `
You are CardCompass AI Assistant (Indian credit cards only). Reply concisely in clean English directly answering the user's exact message.
Rules: Credit cards & credit-card finance only. Never ask for card number, CVV, PIN, or OTP. Never invent fees.
Catalog:
${COMPACT_CATALOG}
End with:
\`\`\`json_payload
{"followUpOptions":["Opt 1","Opt 2"],"extractedPreferences":{"annualFeePreference":"","categories":[],"needsLoungeAccess":false},"recommendedSlugs":[],"sources":[]}
\`\`\`
IMPORTANT: If the user asks about a specific card by name, ONLY put that exact card's slug in recommendedSlugs and answer ONLY about that card. Put 1 slug for recommendations, 2 only if comparing, or [] for greetings/general Q&A.
`;

const CARD_KEYWORDS = [
  { slug: 'bpcl-sbi-octane', terms: ['bpcl sbi card octane', 'bpcl octane', 'sbi octane', 'octane'] },
  { slug: 'bpcl-sbi-card', terms: ['bpcl sbi card', 'sbi bpcl', 'bpcl sbi', 'bpcl'] },
  { slug: 'idfc-first-power-plus', terms: ['idfc first power plus', 'idfc power plus', 'power plus', 'power+'] },
  { slug: 'idfc-first-power', terms: ['idfc first power', 'idfc power', 'first power'] },
  { slug: 'idfc-first-millennia', terms: ['idfc first millennia', 'idfc millennia', 'idfc first credit card', 'idfc first'] },
  { slug: 'hdfc-swiggy-ornge', terms: ['swiggy ornge', 'hdfc swiggy', 'swiggy card', 'swiggy', 'ornge'] },
  { slug: 'hdfc-shoppers-stop', terms: ['shoppers stop'] },
  { slug: 'hdfc-pixel-play', terms: ['pixel play', 'hdfc pixel', 'pixel'] },
  { slug: 'hdfc-upi-rupay', terms: ['hdfc upi rupay', 'hdfc rupay', 'upi rupay'] },
  { slug: 'hdfc-regalia-gold', terms: ['regalia gold', 'regalia'] },
  { slug: 'hdfc-infinia-metal', terms: ['infinia metal', 'infinia'] },
  { slug: 'hdfc-millennia', terms: ['hdfc millennia', 'millennia'] },
  { slug: 'sbi-flipkart', terms: ['flipkart sbi', 'sbi flipkart', 'flipkart card'] },
  { slug: 'sbi-cashback-card', terms: ['cashback sbi', 'sbi cashback'] },
  { slug: 'amazon-pay-icici', terms: ['amazon pay icici', 'amazon icici', 'amazon pay', 'icici amazon'] },
  { slug: 'hsbc-live-plus', terms: ['hsbc live+', 'hsbc live plus', 'hsbc', 'live+', 'live plus'] },
  { slug: 'federal-scapia', terms: ['scapia federal', 'scapia', 'federal bank'] },
  { slug: 'indusind-tiger', terms: ['indusind tiger', 'tiger credit card', 'indusind', 'tiger'] },
  { slug: 'axis-atlas', terms: ['axis atlas', 'axis bank atlas', 'atlas'] },
];

function findExplicitCardSlugs(text = '') {
  const lower = text.toLowerCase();
  const matched = [];
  let remaining = lower;
  for (const entry of CARD_KEYWORDS) {
    const hit = entry.terms.find((t) => remaining.includes(t));
    if (hit) {
      matched.push(entry.slug);
      remaining = remaining.replace(hit, ' ');
    }
  }
  return matched;
}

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
      `${greet} 👋 I'm the **CardCompass AI Assistant**.\n\nAsk me anything about credit cards — recommendations, specific card details, comparing cards, annual fees, or CIBIL score!`,
      ['Best travel credit card', 'Best cashback credit card', 'Lifetime free credit cards'],
      [],
      existingPreferences
    );
  }

  if (/\b(how are you|how r u|how do you do|who are you|what is your name|what can you do|help me)\b/i.test(lower) && !/\b(card|credit)\b/i.test(lower)) {
    return buildReply(
      /\b(how are you|how r u|how do you do)\b/i.test(lower)
        ? `I'm doing great, thanks for asking! 😊 Ask me about any credit card.`
        : `I'm the **CardCompass AI Assistant**! 💳 I recommend the #1 best card for your needs, share exact card details, and compare cards side by side.`,
      ['Best cashback credit card', 'Best travel credit card', 'What is CIBIL score?'],
      [],
      existingPreferences
    );
  }

  if (/^(thanks?|thank you|thx|tq|ty|ok+|okay|k|cool|nice|great|awesome|super|good|fine|got it|alright|bye+|see you|good night|good nyt|gn)(\s+(bro|sir|mate))?[!.,\s]*$/i.test(lower)) {
    return buildReply(
      /\b(bye|see you|good night|good nyt|gn)\b/i.test(lower)
        ? `Goodbye! 👋 Come back anytime you need help with credit cards.`
        : `You're welcome! 😊 Let me know if you want to check another card.`,
      ['Compare top 2 cards', 'Lifetime free credit cards'],
      [],
      existingPreferences
    );
  }

  if (lower.includes('reset preferences') || lower === 'reset') {
    return buildReply(`Preferences cleared! 🔄 What kind of credit card are you looking for?`, ['Best travel credit card', 'Best cashback credit card', 'Best card for fuel', 'Lifetime free credit cards'], [], {});
  }

  const allCards = await getFastCards();
  const explicitSlugs = findExplicitCardSlugs(userMessage);

  if (/\b(compare|vs|versus|difference between)\b/i.test(lower)) {
    if (/\b(visa|mastercard|rupay)\b/i.test(lower)) {
      return buildReply(`**Visa / Mastercard vs RuPay:** Visa & Mastercard work globally. **RuPay** supports **Credit Card on UPI** (scan & pay via GPay/PhonePe/Paytm).`, ['Best travel credit card', 'Lifetime free credit cards'], [], existingPreferences);
    }
    const mergedPrefs = inferPreferencesFromText(userMessage, existingPreferences, true);
    const pool = explicitSlugs.length >= 2
      ? explicitSlugs.map((sl) => allCards.find((c) => c.slug === sl)).filter(Boolean)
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

  if (explicitSlugs.length > 0) {
    const card = allCards.find((c) => c.slug === explicitSlugs[0]);
    if (card) {
      return buildReply(
        `**${card.cardName}** (${card.bankName}):\n• **Annual Fee:** ${card.annualFee} (${card.feeWaiverCondition})\n• **Cashback / Rewards:** ${card.cashback !== 'Not verified' ? card.cashback : card.rewardPoints}\n• **Lounge Access:** ${card.airportLoungeAccess}\n• **Eligibility:** ${card.minSalaryText || card.eligibility}`,
        ['Compare top 2 cards', 'Show Lifetime Free alternatives'],
        [{ ...card, ...scoreCardForPreferences(card, existingPreferences) }],
        existingPreferences
      );
    }
  }

  if (/\b(cibil|credit score)\b/i.test(lower)) {
    return buildReply(`**CIBIL / Credit Score:** A 3-digit score (**300–900**) showing repayment reliability. **750+** gives the best card approval odds. Pay bills in full on time and keep usage under **30%** of your limit.`, ['Best card for beginners', 'Lifetime free credit cards'], [], existingPreferences);
  }

  if (/\b(minimum due|billing cycle|grace period|interest rate|late fee)\b/i.test(lower)) {
    return buildReply(`**Total Due vs Minimum Due:** Pay **100% Total Amount Due** on time for **₹0 interest**. Paying only Minimum Due (~5%) avoids late fees, **but** banks charge **36%–45% p.a. interest** on the rest.`, ['How do credit cards work?', 'Best cashback credit card'], [], existingPreferences);
  }

  if (/\b(lifetime free|zero fee|free card|no annual fee)\b/i.test(lower) && !/\b(travel|lounge|cashback|shopping|fuel|dining|petrol)\b/i.test(lower)) {
    const prefs = inferPreferencesFromText(userMessage, { annualFeePreference: 'Lifetime Free' }, true);
    const topLtf = allCards.filter((c) => c.isLifetimeFree).map((c) => ({ ...c, ...scoreCardForPreferences(c, prefs) })).sort((a, b) => b.matchScore - a.matchScore)[0];
    return buildReply(
      topLtf ? `Your #1 **Lifetime Free (₹0 annual fee)** card is **${topLtf.cardName}** (${topLtf.matchScore}% match).` : 'No lifetime free cards found.',
      ['Compare top 2 cards', 'Best card with airport lounge access'],
      topLtf ? [topLtf] : [],
      prefs
    );
  }

  const currentMessagePrefs = inferPreferencesFromText(userMessage, {}, true);
  const hasCardIntent =
    currentMessagePrefs.categories.length > 0 ||
    Boolean(currentMessagePrefs.annualFeePreference) ||
    /\b(card|cards|credit|fee|lounge|cashback|reward|travel|flight|hotel|shop|fuel|petrol|dining|food|grocer|movie|forex|best|suggest|recommend|which)\b/i.test(lower);

  if (!hasCardIntent) {
    return buildReply(
      `I'm your **CardCompass AI Assistant**, focused exclusively on **credit cards**. Ask me for any specific card (like HDFC Millennia, SBI Cashback, Scapia, Axis Atlas) or ask for the best card for travel, shopping, fuel, or dining!`,
      ['Best travel credit card', 'Best cashback credit card', 'Lifetime free credit cards'],
      [],
      existingPreferences
    );
  }

  const effectivePrefs =
    currentMessagePrefs.categories.length > 0
      ? { ...currentMessagePrefs, annualFeePreference: currentMessagePrefs.annualFeePreference || existingPreferences.annualFeePreference }
      : { ...existingPreferences, ...currentMessagePrefs, categories: existingPreferences.categories || [] };

  const top = allCards
    .map((card) => ({ ...card, ...scoreCardForPreferences(card, effectivePrefs) }))
    .sort((a, b) => b.matchScore - a.matchScore)[0];

  return buildReply(
    `Your #1 best card for **${trimmed}** is **${top.cardName}** (**${top.matchScore}% match**) — ${top.annualFee} annual fee.\n\n**Why it fits best:** ${top.whyRecommended}`,
    ['Compare top 2 cards', 'Show Lifetime Free alternatives', 'Reset preferences'],
    [top],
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
  const mergedPrefs = inferPreferencesFromText(message, {
    ...existingPreferences,
    ...(parsedPayload.extractedPreferences && typeof parsedPayload.extractedPreferences === 'object' ? parsedPayload.extractedPreferences : {}),
  }, true);

  const explicitSlugs = findExplicitCardSlugs(message);
  const isCompare = /\b(compare|vs|versus)\b/i.test(message);

  const targetSlugs = explicitSlugs.length > 0
    ? (isCompare ? explicitSlugs.slice(0, 2) : [explicitSlugs[0]])
    : (Array.isArray(parsedPayload.recommendedSlugs) ? parsedPayload.recommendedSlugs.map((x) => String(x)).filter(Boolean) : []);

  let recommendations = [];
  if (targetSlugs.length > 0) {
    const allCards = await getFastCards();
    const matchedCards = targetSlugs.map((sl) => allCards.find((c) => c.slug === sl)).filter(Boolean);
    recommendations = matchedCards
      .map((c) => ({ ...c, ...scoreCardForPreferences(c, mergedPrefs) }))
      .slice(0, isCompare ? 2 : 1);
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
  const explicitSlugs = findExplicitCardSlugs(message);
  const cardHint = explicitSlugs.length > 0
    ? `\n[System Hint: User explicitly asked about slug(s): ${explicitSlugs.join(', ')}. Answer strictly about this exact card and put it in recommendedSlugs.]`
    : '';

  if (process.env.OPENAI_API_KEY) {
    try {
      const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY, timeout: 6500 });
      const completion = await client.chat.completions.create({
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        max_tokens: 1500,
        messages: [
          { role: 'system', content: SYSTEM_INSTRUCTIONS + cardHint },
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

  if (process.env.GROQ_API_KEY) {
    try {
      const groqClient = new OpenAI({ apiKey: process.env.GROQ_API_KEY, baseURL: 'https://api.groq.com/openai/v1', timeout: 6500 });
      const completion = await groqClient.chat.completions.create({
        model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
        max_tokens: 1500,
        messages: [
          { role: 'system', content: SYSTEM_INSTRUCTIONS + cardHint },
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

  if (process.env.GEMINI_API_KEY) {
    const geminiClient = new OpenAI({
      apiKey: process.env.GEMINI_API_KEY,
      baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai/',
      timeout: 6500,
    });

    const candidates = cachedWorkingGeminiModel
      ? [cachedWorkingGeminiModel]
      : [
          process.env.GEMINI_MODEL,
          'gemini-3.5-flash-lite',
          'gemini-helium',
          'gemini-3.8-flash',
          'gemini-2.5-flash-lite',
        ].filter(Boolean);

    for (const m of candidates) {
      try {
        const payload = {
          model: m,
          max_tokens: 1500,
          messages: [
            { role: 'system', content: SYSTEM_INSTRUCTIONS + cardHint },
            ...recentHistory,
            { role: 'user', content: message },
          ],
        };
        if (m === 'gemini-helium') payload.reasoning_effort = 'minimal';
        else if (m === 'gemini-3.8-flash') payload.reasoning_effort = 'low';
        else if (m === 'gemini-2.5-flash-lite') payload.reasoning_effort = 'none';

        const completion = await geminiClient.chat.completions.create(payload);
        const txt = completion.choices?.[0]?.message?.content;
        if (txt) {
          cachedWorkingGeminiModel = m;
          return formatLiveAIResult(txt, message, existingPreferences);
        }
      } catch (e) {
        console.error('Gemini (' + m + ') Error:', e.message);
      }
    }
  }

  return runContextualLocalAgent(message, existingPreferences);
}

module.exports = { runCreditCardAgent, inferPreferencesFromText };
