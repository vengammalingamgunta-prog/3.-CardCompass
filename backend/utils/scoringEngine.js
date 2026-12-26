const parseFeeBudgetLimit = (feePreference = '') => {
  const lower = feePreference.toLowerCase();
  if (lower.includes('lifetime free') || lower === 'free') return 0;
  if (lower.includes('below') || lower.includes('1,000') || lower.includes('1000')) return 1000;
  if (lower.includes('1,000–₹3,000') || lower.includes('3000')) return 3000;
  return Infinity;
};

const scoreCardForPreferences = (card, prefs = {}) => {
  let score = 0;
  const reasons = [];
  const breakdown = { feeFit: 0, categoryFit: 0, loungeAndTravelFit: 0, cashbackAndShoppingFit: 0 };

  // 1. Annual Fee Preference (Max 25 pts)
  const budgetLimit = parseFeeBudgetLimit(prefs.annualFeePreference || '');
  if (prefs.annualFeePreference && prefs.annualFeePreference !== 'Any') {
    if (card.annualFeeNumeric <= budgetLimit) {
      breakdown.feeFit = 25;
      reasons.push(`Fits your annual fee preference (${card.annualFee})`);
    } else if (card.annualFeeNumeric <= budgetLimit + 1500) {
      breakdown.feeFit = 12;
      reasons.push(`Slightly above preferred fee (${card.annualFee}), check fee waiver: ${card.feeWaiverCondition}`);
    } else {
      breakdown.feeFit = 2;
    }
  } else {
    breakdown.feeFit = card.isLifetimeFree ? 22 : 21;
  }

  // 2. Category & Primary Specialty Alignment (Max 35 pts)
  const desiredCategories = (prefs.categories || []).map((c) => c.toLowerCase());
  const cardCats = (card.categories || []).map((c) => c.toLowerCase());
  const primaryCat = cardCats[0] || '';

  if (desiredCategories.length > 0) {
    const matched = desiredCategories.filter((dc) =>
      cardCats.some((cc) => cc.includes(dc) || dc.includes(cc.replace(' credit cards', '')))
    );
    const primaryMatch = desiredCategories.some(
      (dc) => primaryCat.includes(dc) || dc.includes(primaryCat.replace(' credit cards', ''))
    );

    if (matched.length > 0) {
      breakdown.categoryFit = Math.min(35, 16 + matched.length * 5 + (primaryMatch ? 10 : 0));
      reasons.push(`Matches your focus area: ${matched.join(', ')}`);
    } else {
      breakdown.categoryFit = 4;
    }
  } else {
    breakdown.categoryFit = 16;
  }

  // 3. Lounge Access & Travel Benefits (Max 20 pts)
  if (prefs.needsLoungeAccess || desiredCategories.some((c) => c.includes('travel'))) {
    if (card.hasLoungeAccess) {
      breakdown.loungeAndTravelFit += 14;
      reasons.push(`Includes airport lounge access (${card.airportLoungeAccess})`);
    }
    if (card.travelBenefits && card.travelBenefits !== 'Not verified') breakdown.loungeAndTravelFit += 6;
  } else {
    breakdown.loungeAndTravelFit = 10;
  }

  // 4. Specific Merchant, Cashback, Shopping, Dining, Fuel & UPI Alignment (Max 25 pts)
  const queryText = (prefs.rawQuery || '').toLowerCase();
  let extra = 0;

  if (queryText.includes('swiggy') && card.slug === 'hdfc-swiggy-ornge') {
    extra += 25;
    reasons.push('Dedicated 5% cashback on Swiggy food, Instamart & Dineout');
  }
  if ((queryText.includes('flipkart') || queryText.includes('myntra')) && card.slug === 'sbi-flipkart') {
    extra += 25;
    reasons.push('Up to 7.5% cashback on Myntra & 5% on Flipkart');
  }
  if (queryText.includes('shoppers stop') && card.slug === 'hdfc-shoppers-stop') {
    extra += 25;
    reasons.push('Dedicated Shoppers Stop rewards & ₹500 voucher');
  }
  if (queryText.includes('hpcl') && (card.slug === 'idfc-first-power-plus' || card.slug === 'idfc-first-power')) {
    extra += 25;
    reasons.push('Dedicated HPCL fuel savings card');
  }
  if (queryText.includes('bpcl') && (card.slug === 'bpcl-sbi-octane' || card.slug === 'bpcl-sbi-card')) {
    extra += 25;
    reasons.push('Dedicated BPCL fuel rewards card');
  }
  if (queryText.includes('upi') && card.network && card.network.toLowerCase().includes('rupay')) {
    extra += 18;
    if (card.slug === 'hdfc-upi-rupay') extra += 7;
    reasons.push('Supports Credit Card on UPI payments via RuPay');
  }
  if (queryText.includes('forex') && card.forexMarkup && card.forexMarkup.includes('0%')) {
    extra += 22;
    reasons.push('Zero Forex Markup for international spends');
  }
  if (queryText.includes('cashback') || desiredCategories.some((c) => c.includes('cashback'))) {
    if (card.cashback && !card.cashback.toLowerCase().includes('not applicable') && card.cashback !== 'Not verified') {
      extra += 14;
      if (card.slug === 'sbi-cashback-card') extra += 8;
      reasons.push(`Strong cashback: ${card.cashback.slice(0, 70)}...`);
    }
  }
  if (/\bshop\w*|\bonline\b|\bamazon\b|\becommerce\b/.test(queryText) && !queryText.includes('shoppers stop')) {
    if (card.slug === 'sbi-cashback-card') {
      extra += 24;
      reasons.push('5% cashback across almost all online shopping platforms');
    } else if (card.slug === 'hdfc-millennia') {
      extra += 21;
      reasons.push('5% cashback on Amazon, Flipkart, Myntra & top shopping apps');
    } else if (card.slug === 'sbi-flipkart') {
      extra += 18;
      reasons.push('Up to 7.5% on Myntra & 5% on Flipkart');
    } else if (card.slug === 'hdfc-shoppers-stop') {
      extra += 4;
    } else if (card.shoppingOffers && card.shoppingOffers !== 'Not verified') {
      extra += 10;
      reasons.push('Strong online/retail shopping offers');
    }
  }
  if (/\bfuel\w*|\bpetrol\w*|\bdiesel\b/.test(queryText) || desiredCategories.some((c) => c.includes('fuel'))) {
    if (primaryCat.includes('fuel')) {
      extra += 24;
      if (card.slug === 'idfc-first-power-plus' || card.slug === 'bpcl-sbi-octane') extra += 1;
      reasons.push('Dedicated fuel rewards card');
    }
  }
  if (/\bdin\w*|\bfood\w*|\bgrocer\w*|\brestaurant\w*/.test(queryText) || desiredCategories.some((c) => c.includes('dining'))) {
    if (card.diningBenefits && card.diningBenefits !== 'Not verified') {
      extra += 15;
      if (primaryCat.includes('dining')) extra += 8;
      reasons.push(`Dining/food benefit: ${card.diningBenefits}`);
    }
  }

  // General bank best-card defaults (when user asks e.g. "best sbi card" without a specific category)
  if (desiredCategories.length === 0) {
    if (card.slug === 'sbi-cashback-card' || card.slug === 'hdfc-millennia' || card.slug === 'idfc-first-millennia') {
      extra += 12;
    }
  }

  breakdown.cashbackAndShoppingFit = Math.min(25, Math.max(5, extra));
  score = Math.min(99, breakdown.feeFit + breakdown.categoryFit + breakdown.loungeAndTravelFit + breakdown.cashbackAndShoppingFit);

  return {
    matchScore: score,
    scoreBreakdown: breakdown,
    scoreDisclaimer: 'Match score reflects alignment with your stated preferences (fees, categories, perks) — not approval probability or guaranteed savings.',
    whyRecommended: reasons.length > 0 ? reasons.join('. ') + '.' : `Balanced option in ${card.categories[0]} with transparent fee structure (${card.annualFee}).`,
  };
};

module.exports = { scoreCardForPreferences, parseFeeBudgetLimit };
