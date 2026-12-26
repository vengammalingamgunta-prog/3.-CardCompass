require('dns').setDefaultResultOrder('ipv4first');
const https = require('https');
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
1. sbi-cashback-card | CASHBACK SBI Card | Fee: ₹999+GST (waived ₹2L/yr) | 5% online cashback
2. hdfc-millennia | HDFC Millennia | Fee: ₹1,000+GST (waived ₹1L/yr) | 5% Amazon/Flipkart/Myntra/Swiggy/Zomato
3. hsbc-live-plus | HSBC Live+ | Fee: ₹999+GST (waived ₹2L/yr) | 10% dining/food/groceries, 1.5% base, domestic lounge
4. federal-scapia | Scapia Federal | Fee: ₹0 Free | 0% Forex, unlimited domestic lounge (spend criteria)
5. indusind-tiger | IndusInd Tiger | Fee: ₹0 Free | 8 domestic + 2 intl lounges/yr
6. hdfc-regalia-gold | HDFC Regalia Gold | Fee: ₹2,500+GST | Domestic & intl lounges, SmartBuy travel
7. bpcl-sbi-octane | BPCL SBI Octane | Fee: ₹1,499+GST | 25 RP/₹100 BPCL fuel, 4 domestic lounges/yr
8. hdfc-pixel-play | HDFC PIXEL Play | Fee: ₹500+GST | 5% chosen packs, 3% Amazon/Flipkart/PayZapp, 1% RuPay UPI
9. hdfc-upi-rupay | HDFC UPI RuPay | Fee: ₹99+GST (waived ₹25k/yr) | 3% CashPoints groceries/dining on UPI
10. idfc-first-power | IDFC FIRST Power | Fee: ₹199+GST (waived ₹50k/yr) | Up to 5% HPCL fuel + RuPay UPI
11. idfc-first-power-plus | IDFC FIRST Power+ | Fee: ₹499+GST | Up to 6.5% HPCL fuel, domestic lounge, 30X grocery/utility
12. idfc-first-millennia | IDFC FIRST Millennia | Fee: ₹0 Free | Up to 10X online, 0% Forex, 4 railway lounges/qtr
13. hdfc-shoppers-stop | Shoppers Stop HDFC | Fee: ₹299+GST | 3% Shoppers Stop + ₹500 voucher
14. bpcl-sbi-card | BPCL SBI Card | Fee: ₹499+GST (waived ₹1L/yr) | 4.25% BPCL fuel value back
15. sbi-flipkart | Flipkart SBI Card | Fee: ₹500+GST | 7.5% Myntra, 5% Flipkart cashback
16. hdfc-swiggy-ornge | Swiggy Ornge HDFC | Fee: ₹500+GST (waived ₹1.5L/yr) | 5% Swiggy & major online apps
`;

const SYSTEM_INSTRUCTIONS = `
You are CardCompass AI Assistant (Indian credit cards advisor). Answer the EXACT question the user asked clearly and concisely in English (under 130 words).
Rules:
- Focus strictly on credit cards and credit-card finance (CIBIL, fees, eligibility, lounge access, EMI, billing cycle, UPI RuPay, comparisons).
- Never ask for card numbers, CVV, PIN, or OTP. Never invent fees or eligibility — state "Not verified" if unconfirmed.
- Catalog:
${COMPACT_CATALOG}
At the very end include:
\`\`\`json_payload
{"followUpOptions":["Option 1","Option 2"],"extractedPreferences":{"annualFeePreference":"","categories":[],"needsLoungeAccess":false},"recommendedSlugs":[],"sources":[]}
\`\`\`
Put ONLY 1 slug in recommendedSlugs when recommending a best card (or 2 when comparing), or [] for greetings/general concept Q&A.
`;

function detectBankFilter(text = '') {
  const lower = text.toLowerCase();
  if (/\bsbi\b/.test(lower)) return 'sbi';
  if (/\bhdfc\b/.test(lower)) return 'hdfc';
  if (/\bidfc\b/.test(lower)) return 'idfc';
  if (/\bhsbc\b/.test(lower)) return 'hsbc';
  if (/\bindusind\b/.test(lower)) return 'indusind';
  if (/\bfederal\b|\bscapia\b/.test(lower)) return 'federal';
  return null;
}

function inferPreferencesFromText(text = '', existing = {}, resetCategoriesIfNew = false) {
  const lower = text.toLowerCase();
  const prefs = { ...existing };

  const detectedCats = [];
  if (/\b(travel\w*|flight\w*|airline\w*|hotel\w*|lounge\w*|airport\w*|trip\w*|abroad|international|forex|tour\w*)\b/.test(lower)) detectedCats.push('Travel');
  if (/\b(cash\s*back|5%|10%|discount\w*)\b/.test(lower)) detectedCats.push('Cashback');
  if (/\b(shop\w*|online|amazon|flipkart|myntra|ecommerce|e-commerce|ajio|nykaa)\b/.test(lower)) detectedCats.push('Shopping');
  if (/\b(fuel\w*|petrol\w*|diesel|gas|bpcl|hpcl|pump\w*)\b/.test(lower)) detectedCats.push('Fuel');
  if (/\b(din\w*|food\w*|restaurant\w*|grocer\w*|swiggy|zomato|eat\w*|meal\w*)\b/.test(lower)) detectedCats.push('Dining');
  if (/\b(reward\w*|points|miles|edge)\b/.test(lower)) detectedCats.push('Rewards');
  if (/\b(lifestyle|movie\w*|bookmyshow|entertainment|wellness|cult)\b/.test(lower)) detectedCats.push('Lifestyle');

  if (detectedCats.length > 0 && resetCategoriesIfNew) {
    prefs.categories = detectedCats;
  } else if (resetCategoriesIfNew) {
    prefs.categories = [];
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
  } else if (resetCategoriesIfNew) {
    delete prefs.annualFeePreference;
  }

  if (/\b(lounge\w*|airport\w*)\b/.test(lower)) prefs.needsLoungeAccess = true;
  else if (resetCategoriesIfNew) prefs.needsLoungeAccess = false;

  prefs.rawQuery = text.trim();
  return prefs;
}

const CARD_KEYWORDS = [
  { slug: 'hdfc-swiggy-ornge', terms: ['swiggy ornge', 'ornge'] },
  { slug: 'sbi-flipkart', terms: ['flipkart sbi', 'sbi flipkart', 'flipkart card'] },
  { slug: 'bpcl-sbi-octane', terms: ['octane'] },
  { slug: 'bpcl-sbi-card', terms: ['sbi bpcl', 'bpcl sbi'] },
  { slug: 'hdfc-shoppers-stop', terms: ['shoppers stop'] },
  { slug: 'idfc-first-power-plus', terms: ['power plus', 'power+'] },
  { slug: 'idfc-first-power', terms: ['first power', 'idfc power'] },
  { slug: 'idfc-first-millennia', terms: ['idfc millennia'] },
  { slug: 'hdfc-pixel-play', terms: ['pixel', 'pixel play'] },
  { slug: 'hdfc-upi-rupay', terms: ['upi rupay', 'hdfc rupay'] },
  { slug: 'sbi-cashback-card', terms: ['sbi cashback', 'cashback sbi'] },
  { slug: 'hdfc-millennia', terms: ['hdfc millennia', 'millennia'] },
  { slug: 'hsbc-live-plus', terms: ['hsbc live', 'live+', 'live plus'] },
  { slug: 'federal-scapia', terms: ['scapia'] },
  { slug: 'indusind-tiger', terms: ['tiger', 'indusind tiger'] },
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
      `${greet} 👋 I'm your **CardCompass AI Assistant**.\n\nAsk me anything about credit cards — e.g. *"best SBI card"*, *"best card for shopping"*, *"best travelling card"*, *"best card for dining"*, or CIBIL & eligibility questions!`,
      ['Best travel credit card', 'Best shopping credit card', 'Best SBI credit card', 'Best card for dining'],
      [],
      existingPreferences
    );
  }

  if (/\b(how are you|how r u|how do you do|who are you|what is your name|what can you do|what do you do|help me)\b/i.test(lower) && !/\b(card|credit)\b/i.test(lower)) {
    return buildReply(
      /\b(how are you|how r u|how do you do)\b/i.test(lower)
        ? `I'm doing great, thank you for asking! 😊 How can I help you with credit cards today?`
        : `I'm the **CardCompass AI Assistant**! 💳 I recommend the #1 best credit card by bank (SBI, HDFC, IDFC, HSBC) or category (travel, shopping, fuel, dining, UPI), compare cards, and explain CIBIL & eligibility.`,
      ['Best SBI card', 'Best shopping card', 'Best travelling card'],
      [],
      existingPreferences
    );
  }

  if (/^(thanks?|thank you|thx|tq|ty|ok+|okay|k|cool|nice|great|awesome|super|good|fine|got it|alright|bye+|see you|good night|good nyt|gn)(\s+(bro|sir|mate))?[!.,\s]*$/i.test(lower)) {
    return buildReply(
      /\b(bye|see you|good night|good nyt|gn)\b/i.test(lower)
        ? `Goodbye! 👋 Come back anytime you need help with credit cards.`
        : `You're welcome! 😊 Let me know if you want to compare cards or check another category.`,
      ['Compare top 2 cards', 'Lifetime free credit cards'],
      [],
      existingPreferences
    );
  }

  if (lower.includes('reset preferences') || lower === 'reset' || lower === 'clear preferences') {
    return buildReply(`Preferences cleared! 🔄 What kind of credit card are you looking for now?`, ['Best travel credit card', 'Best shopping credit card', 'Best card for fuel', 'Lifetime free credit cards'], [], {});
  }

  if (/\b(cibil|credit score|score)\b/i.test(lower) && !/\b(best|suggest|recommend)\b/i.test(lower)) {
    return buildReply(`**CIBIL / Credit Score:** A 3-digit score (**300–900**) showing repayment reliability. **750+** gives the best card approval odds. Pay bills in full on time and keep usage under **30%** of your credit limit.`, ['Best card for beginners', 'Lifetime free credit cards'], [], existingPreferences);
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
    const mergedPrefs = inferPreferencesFromText(userMessage, existingPreferences, true);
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

  // Specific card details lookup (e.g. "hdfc regalia gold fees", "tell me about scapia")
  const mentionedSlugs = CARD_KEYWORDS.filter((k) => k.terms.some((t) => lower.includes(t))).map((k) => k.slug);
  if (mentionedSlugs.length === 1 && !/\b(best|suggest|recommend|or|similar)\b/i.test(lower)) {
    const matched = allCards.filter((c) => c.slug === mentionedSlugs[0]);
    const card = matched[0];
    if (card) {
      let specificNote = '';
      if (/\b(fee|fees|charge|charges|cost|waiver)\b/i.test(lower)) {
        specificNote = `**Fees for ${card.cardName}:**\n• **Joining Fee:** ${card.joiningFee}\n• **Annual Fee:** ${card.annualFee}\n• **Waiver:** ${card.feeWaiverCondition}`;
      } else if (/\b(lounge|airport|priority pass)\b/i.test(lower)) {
        specificNote = `**Airport Lounge Access on ${card.cardName}:**\n${card.airportLoungeAccess}`;
      } else if (/\b(eligib|salary|income|age|cibil|document)\b/i.test(lower)) {
        specificNote = `**Eligibility for ${card.cardName}:**\n• **Age:** ${card.minAge ?? 21}–${card.maxAge ?? 65} yrs\n• **Salary/Income:** ${card.minSalaryText || card.eligibility}\n• **CIBIL:** ${card.cibilRequirement || '750+ recommended'}`;
      } else if (/\b(pro|con|worth|review)\b/i.test(lower)) {
        specificNote = `**${card.cardName} Pros & Cons:**\n• **Pros:** ${card.pros.join('; ')}\n• **Cons:** ${card.cons.join('; ')}`;
      } else {
        specificNote = `**${card.cardName}** (${card.bankName}):\n• **Annual Fee:** ${card.annualFee} (${card.feeWaiverCondition})\n• **Cashback / Rewards:** ${card.cashback !== 'Not verified' ? card.cashback : card.rewardPoints}\n• **Lounge Access:** ${card.airportLoungeAccess}`;
      }
      return buildReply(
        specificNote,
        [`What is the fee for ${card.cardName}?`, `Eligibility for ${card.cardName}`, 'Compare top 2 cards'],
        matched.map((c) => ({ ...c, ...scoreCardForPreferences(c, existingPreferences) })),
        existingPreferences
      );
    }
  }

  if (/\b(lifetime free|zero fee|free card|no annual fee)\b/i.test(lower) && !/\b(travel\w*|lounge\w*|cashback|shop\w*|fuel\w*|din\w*|petrol\w*|sbi|hdfc|idfc)\b/i.test(lower)) {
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

  // Fresh category + bank + fee + salary extraction
  const freshPrefs = inferPreferencesFromText(userMessage, {}, true);
  const bankFilter = detectBankFilter(lower);
  const salaryMatch = lower.match(/\b(\d{4,6})\s*(?:salary|income|per month|pm|monthly)\b/) || lower.match(/\b(?:salary|income)\s*(?:of|is|:)?\s*(\d{4,6})\b/);
  const salaryNum = salaryMatch ? Number(salaryMatch[1]) : null;

  const isFeeOnlyReply =
    freshPrefs.categories.length === 0 &&
    !bankFilter &&
    Boolean(freshPrefs.annualFeePreference) &&
    (existingPreferences.categories || []).length > 0;

  const effectivePrefs = isFeeOnlyReply
    ? { ...existingPreferences, annualFeePreference: freshPrefs.annualFeePreference, rawQuery: `${existingPreferences.rawQuery || ''} ${trimmed}`.trim() }
    : freshPrefs;

  const hasCardIntent =
    Boolean(bankFilter) ||
    Boolean(salaryNum) ||
    effectivePrefs.categories.length > 0 ||
    Boolean(effectivePrefs.annualFeePreference) ||
    /\b(card|cards|credit|fee|lounge\w*|cashback|reward\w*|travel\w*|flight\w*|hotel\w*|shop\w*|fuel\w*|petrol\w*|din\w*|food\w*|grocer\w*|movie\w*|forex|upi|rupay|salary|earn|best|suggest|recommend|which)\b/i.test(lower);

  if (!hasCardIntent) {
    return buildReply(
      `I'm your **CardCompass AI Assistant**, focused exclusively on **credit cards**. Ask me for *"best SBI card"*, *"best shopping card"*, *"best travelling card"*, or *"best card for fuel"*!`,
      ['Best SBI credit card', 'Best shopping credit card', 'Best travelling credit card', 'Best fuel credit card'],
      [],
      existingPreferences
    );
  }

  // Apply bank filter first if user asked for a specific bank (e.g. "best sbi", "best hdfc")
  let pool = allCards;
  if (bankFilter) {
    const bankCards = allCards.filter((c) => c.bankName.toLowerCase().includes(bankFilter));
    if (bankCards.length > 0) pool = bankCards;
  }

  // Apply salary filter if specified
  if (salaryNum && salaryNum > 0) {
    const strictVerified = pool.filter((c) => (c.minSalaryNumeric || 0) > 0 && c.minSalaryNumeric <= salaryNum);
    const generalEligible = pool.filter((c) => (c.minSalaryNumeric || 0) <= salaryNum);
    pool = strictVerified.length > 0 ? [...strictVerified, ...generalEligible.filter((g) => !strictVerified.includes(g))] : generalEligible;
  }

  const scoredCards = pool
    .map((card) => {
      const res = scoreCardForPreferences(card, effectivePrefs);
      const salaryBonus = salaryNum && (card.minSalaryNumeric || 0) > 0 && card.minSalaryNumeric <= salaryNum ? 6 : 0;
      return { ...card, ...res, matchScore: Math.min(99, res.matchScore + salaryBonus) };
    })
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, 1);

  const top = scoredCards[0];
  const salaryNote = salaryNum ? ` (₹${salaryNum.toLocaleString('en-IN')}/mo salary)` : '';
  return buildReply(
    `Your #1 best card for **${trimmed}**${salaryNote} is **${top.cardName}** (**${top.matchScore}% match**) — ${top.annualFee} annual fee.\n\n**Why it fits best:** ${top.whyRecommended}`,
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

function callGeminiIPv4(modelName, message, recentHistory) {
  return new Promise((resolve, reject) => {
    const bodyStr = JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTIONS }] },
      contents: [
        ...recentHistory.map((msg) => ({
          role: msg.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: msg.content }],
        })),
        { role: 'user', parts: [{ text: message }] },
      ],
      generationConfig: { maxOutputTokens: 420, temperature: 0.4 },
    });

    const req = https.request(
      {
        hostname: 'generativelanguage.googleapis.com',
        path: `/v1beta/models/${modelName}:generateContent`,
        method: 'POST',
        family: 4,
        timeout: 4000,
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': process.env.GEMINI_API_KEY,
          'Content-Length': Buffer.byteLength(bodyStr),
        },
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          if (res.statusCode < 200 || res.statusCode >= 300) {
            return reject(new Error(`HTTP ${res.statusCode}: ${data.slice(0, 140)}`));
          }
          try {
            const parsed = JSON.parse(data);
            const txt = parsed.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') || '';
            resolve(txt);
          } catch (err) {
            reject(err);
          }
        });
      }
    );

    req.on('timeout', () => {
      req.destroy(new Error('TIMEOUT'));
    });
    req.on('error', reject);
    req.write(bodyStr);
    req.end();
  });
}

async function runCreditCardAgent({ message, history = [], existingPreferences = {} }) {
  const recentHistory = history.slice(-6).map((m) => ({ role: m.role, content: m.content }));

  if (process.env.OPENAI_API_KEY) {
    try {
      const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY, timeout: 4000 });
      const completion = await client.chat.completions.create({
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        max_tokens: 420,
        messages: [{ role: 'system', content: SYSTEM_INSTRUCTIONS }, ...recentHistory, { role: 'user', content: message }],
      });
      const txt = completion.choices?.[0]?.message?.content;
      if (txt) return formatLiveAIResult(txt, message, existingPreferences);
    } catch (e) {
      console.error('OpenAI Error:', e.message);
    }
  }

  if (process.env.GROQ_API_KEY) {
    try {
      const groqClient = new OpenAI({ apiKey: process.env.GROQ_API_KEY, baseURL: 'https://api.groq.com/openai/v1', timeout: 4000 });
      const completion = await groqClient.chat.completions.create({
        model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
        max_tokens: 420,
        messages: [{ role: 'system', content: SYSTEM_INSTRUCTIONS }, ...recentHistory, { role: 'user', content: message }],
      });
      const txt = completion.choices?.[0]?.message?.content;
      if (txt) return formatLiveAIResult(txt, message, existingPreferences);
    } catch (e) {
      console.error('Groq Error:', e.message);
    }
  }

  if (process.env.GEMINI_API_KEY) {
    const candidates = cachedWorkingGeminiModel
      ? [cachedWorkingGeminiModel]
      : [
          process.env.GEMINI_MODEL,
          'gemini-3.5-flash-lite',
          'gemini-3.8-flash',
          'gemini-4-neon',
          'gemini-3.6-flash',
        ].filter(Boolean);

    for (const m of candidates) {
      try {
        const txt = await callGeminiIPv4(m, message, recentHistory);
        if (txt) {
          cachedWorkingGeminiModel = m;
          return formatLiveAIResult(txt, message, existingPreferences);
        }
      } catch (e) {
        console.error('Gemini (' + m + ') Error:', e.message);
        if (e.message.includes('HTTP 401') || e.message.includes('HTTP 403') || e.message.includes('TIMEOUT') || e.message.includes('ENOTFOUND') || e.message.includes('ECONNREFUSED')) {
          break;
        }
      }
    }
  }

  return runContextualLocalAgent(message, existingPreferences);
}

module.exports = { runCreditCardAgent, inferPreferencesFromText };
