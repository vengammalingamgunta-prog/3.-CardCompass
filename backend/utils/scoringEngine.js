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

  const budgetLimit = parseFeeBudgetLimit(prefs.annualFeePreference || '');
  if (prefs.annualFeePreference && prefs.annualFeePreference !== 'Any') {
    if (card.annualFeeNumeric <= budgetLimit) {
      breakdown.feeFit = 30;
      reasons.push(`Fits your annual fee preference (${card.annualFee})`);
    } else if (card.annualFeeNumeric <= budgetLimit + 1500) {
      breakdown.feeFit = 14;
      reasons.push(`Slightly above preferred fee (${card.annualFee}), check fee waiver: ${card.feeWaiverCondition}`);
    } else {
      breakdown.feeFit = 4;
    }
  } else {
    breakdown.feeFit = card.isLifetimeFree ? 28 : 22;
  }

  const desiredCategories = (prefs.categories || []).map((c) => c.toLowerCase());
  const cardCats = (card.categories || []).map((c) => c.toLowerCase());

  if (desiredCategories.length > 0) {
    const matched = desiredCategories.filter((dc) =>
      cardCats.some((cc) => cc.includes(dc) || dc.includes(cc.replace(' credit cards', '')))
    );
    if (matched.length > 0) {
      breakdown.categoryFit = Math.min(30, 18 + matched.length * 6);
      reasons.push(`Matches your focus area: ${matched.join(', ')}`);
    } else {
      breakdown.categoryFit = 8;
    }
  } else {
    breakdown.categoryFit = 18;
  }

  if (prefs.needsLoungeAccess || desiredCategories.some((c) => c.includes('travel'))) {
    if (card.hasLoungeAccess) {
      breakdown.loungeAndTravelFit += 14;
      reasons.push(`Includes airport lounge access (${card.airportLoungeAccess})`);
    }
    if (card.travelBenefits && card.travelBenefits !== 'Not verified') breakdown.loungeAndTravelFit += 6;
  } else {
    breakdown.loungeAndTravelFit = 12;
  }

  const queryText = (prefs.rawQuery || '').toLowerCase();
  if (queryText.includes('cashback') || desiredCategories.some((c) => c.includes('cashback'))) {
    if (card.cashback && !card.cashback.toLowerCase().includes('not applicable') && card.cashback !== 'Not verified') {
      breakdown.cashbackAndShoppingFit += 14;
      reasons.push(`Strong cashback structure: ${card.cashback.slice(0, 75)}...`);
    }
  }
  if (queryText.includes('shop') || queryText.includes('online') || queryText.includes('amazon') || queryText.includes('flipkart')) {
    if (card.shoppingOffers && card.shoppingOffers !== 'Not verified') {
      breakdown.cashbackAndShoppingFit += 10;
      reasons.push('Offers dedicated online/retail shopping benefits');
    }
  }
  if (queryText.includes('fuel') || desiredCategories.some((c) => c.includes('fuel'))) {
    if (cardCats.some((c) => c.includes('fuel'))) {
      breakdown.cashbackAndShoppingFit += 20;
      reasons.push('Dedicated fuel rewards card');
    }
  }
  if (queryText.includes('dining') || queryText.includes('food') || queryText.includes('grocery')) {
    if (card.diningBenefits && card.diningBenefits !== 'Not verified') {
      breakdown.cashbackAndShoppingFit += 15;
      reasons.push(`Dining/food benefit: ${card.diningBenefits}`);
    }
  }

  breakdown.cashbackAndShoppingFit = Math.min(20, Math.max(8, breakdown.cashbackAndShoppingFit));
  score = Math.min(99, breakdown.feeFit + breakdown.categoryFit + breakdown.loungeAndTravelFit + breakdown.cashbackAndShoppingFit);

  return {
    matchScore: score,
    scoreBreakdown: breakdown,
    scoreDisclaimer: 'Match score reflects alignment with your stated preferences (fees, categories, perks) — not approval probability or guaranteed savings.',
    whyRecommended: reasons.length > 0 ? reasons.join('. ') + '.' : `Balanced option in ${card.categories[0]} with transparent fee structure (${card.annualFee}).`,
  };
};

module.exports = { scoreCardForPreferences, parseFeeBudgetLimit };
