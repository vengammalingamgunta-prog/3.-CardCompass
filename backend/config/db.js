const mongoose = require('mongoose');
const CreditCard = require('../models/CreditCard');
const seedCards = require('../data/seedCards');

const CARD_META_BY_SLUG = {
  'amazon-pay-icici': { minAge: 18, maxAge: 65, minSalaryText: '₹30,000+/mo (Invite-only)', minSalaryNumeric: 30000, totalCommission: 0, userCashbackAmount: 0, affiliateUrl: '' },
  'sbi-cashback-card': { minAge: 21, maxAge: 65, minSalaryText: 'Not verified (check SBI Card)', minSalaryNumeric: 0, totalCommission: 1800, userCashbackAmount: 500, affiliateUrl: 'https://linkzip.in/92gv00' },
  'hdfc-millennia': { minAge: 21, maxAge: 60, minSalaryText: 'Not verified (check HDFC Bank)', minSalaryNumeric: 0, totalCommission: 1500, userCashbackAmount: 400, affiliateUrl: 'https://bitli.in/nb8lqjI' },
  'hsbc-live-plus': { minAge: 21, maxAge: 65, minSalaryText: 'Salaried in select cities (Not verified exact)', minSalaryNumeric: 0, totalCommission: 3000, userCashbackAmount: 800, affiliateUrl: 'https://bitli.in/gd8cahh' },
  'federal-scapia': { minAge: 21, maxAge: 60, minSalaryText: 'Not verified (digital check)', minSalaryNumeric: 0, totalCommission: 770, userCashbackAmount: 200, affiliateUrl: 'https://linkzip.in/efk86q' },
  'indusind-tiger': { minAge: 21, maxAge: 65, minSalaryText: 'Not verified (check IndusInd)', minSalaryNumeric: 0, totalCommission: 1600, userCashbackAmount: 400, affiliateUrl: 'https://linkzip.in/qg5719' },
  'hdfc-regalia-gold': { minAge: 21, maxAge: 60, minSalaryText: 'Mid-to-high income (Not verified exact)', minSalaryNumeric: 0, totalCommission: 2000, userCashbackAmount: 500, affiliateUrl: 'https://linkzip.in/k9dba6' },
  'axis-atlas': { minAge: 21, maxAge: 65, minSalaryText: 'High income / check Axis availability', minSalaryNumeric: 0, totalCommission: 0, userCashbackAmount: 0, affiliateUrl: '' },
  'bpcl-sbi-octane': { minAge: 21, maxAge: 70, minSalaryText: 'Not verified (check SBI Card)', minSalaryNumeric: 0, totalCommission: 1500, userCashbackAmount: 400, affiliateUrl: 'https://bitli.in/cu7FtQw' },
  'hdfc-infinia-metal': { minAge: 21, maxAge: 65, minSalaryText: 'Invite-only Super Premium', minSalaryNumeric: 0, totalCommission: 0, userCashbackAmount: 0, affiliateUrl: '' },
  'hdfc-pixel-play': { minAge: 21, maxAge: 60, minSalaryText: '₹25,000+/mo (Salaried) or ITR > ₹6L', minSalaryNumeric: 25000, totalCommission: 1500, userCashbackAmount: 400, affiliateUrl: 'https://bitli.in/8Aq5txz' },
  'hdfc-upi-rupay': { minAge: 21, maxAge: 65, minSalaryText: 'Existing HDFC Credit Cardholder', minSalaryNumeric: 0, totalCommission: 1000, userCashbackAmount: 250, affiliateUrl: 'https://bitli.in/Ug2j2tp' },
  'idfc-first-power': { minAge: 21, maxAge: 65, minSalaryText: 'Stable income (Not verified exact)', minSalaryNumeric: 0, totalCommission: 1200, userCashbackAmount: 300, affiliateUrl: 'https://bitli.in/SbafXXK' },
  'idfc-first-power-plus': { minAge: 21, maxAge: 65, minSalaryText: 'Stable income (Not verified exact)', minSalaryNumeric: 0, totalCommission: 1500, userCashbackAmount: 400, affiliateUrl: 'https://bitli.in/zCfxn9m' },
  'idfc-first-millennia': { minAge: 21, maxAge: 65, minSalaryText: '₹25,000+/mo', minSalaryNumeric: 25000, totalCommission: 1200, userCashbackAmount: 300, affiliateUrl: 'https://bitli.in/gi8Dc1U' },
  'hdfc-shoppers-stop': { minAge: 21, maxAge: 60, minSalaryText: '₹20,000+/mo (Salaried) or ITR > ₹6L', minSalaryNumeric: 20000, totalCommission: 1200, userCashbackAmount: 300, affiliateUrl: 'https://linkzip.in/w3akdu' },
  'bpcl-sbi-card': { minAge: 21, maxAge: 70, minSalaryText: 'Salaried / Self-Employed (Not verified exact)', minSalaryNumeric: 0, totalCommission: 1200, userCashbackAmount: 300, affiliateUrl: 'https://linkzip.in/r3b2as' },
  'sbi-flipkart': { minAge: 21, maxAge: 65, minSalaryText: 'Not verified (check SBI Card)', minSalaryNumeric: 0, totalCommission: 1400, userCashbackAmount: 350, affiliateUrl: 'https://linkzip.in/e91df7' },
  'hdfc-swiggy-ornge': { minAge: 21, maxAge: 60, minSalaryText: '₹20,000+/mo (Salaried)', minSalaryNumeric: 20000, totalCommission: 1500, userCashbackAmount: 400, affiliateUrl: 'https://linkzip.in/buyw63' },
};

const LINKZIP_MIGRATE_SLUGS = new Set([
  'hdfc-shoppers-stop', 'bpcl-sbi-card', 'hdfc-swiggy-ornge', 'sbi-flipkart',
  'sbi-cashback-card', 'hdfc-regalia-gold', 'indusind-tiger', 'federal-scapia',
]);

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB Connected: ' + conn.connection.host);

    for (const sc of seedCards) {
      const meta = CARD_META_BY_SLUG[sc.slug] || {};
      const existing = await CreditCard.findOne({ slug: sc.slug });
      if (!existing) {
        await CreditCard.create({ ...sc, ...meta });
      } else {
        const updates = {};
        if (LINKZIP_MIGRATE_SLUGS.has(sc.slug) && meta.affiliateUrl && (!existing.affiliateUrl || existing.affiliateUrl.includes('bitli.in'))) {
          updates.affiliateUrl = meta.affiliateUrl;
        } else if (!existing.affiliateUrl && meta.affiliateUrl) {
          updates.affiliateUrl = meta.affiliateUrl;
        }
        if (existing.minAge === undefined) updates.minAge = meta.minAge ?? 21;
        if (existing.maxAge === undefined) updates.maxAge = meta.maxAge ?? 65;
        if (!existing.minSalaryText) updates.minSalaryText = meta.minSalaryText || 'Not verified';
        if (existing.minSalaryNumeric === undefined) updates.minSalaryNumeric = meta.minSalaryNumeric ?? 0;
        if (!existing.cibilRequirement) updates.cibilRequirement = '750+ recommended';
        if (!existing.documentsRequired) updates.documentsRequired = 'PAN Card, Aadhaar, Salary Slip / ITR';
        if (existing.totalCommission === undefined) updates.totalCommission = meta.totalCommission ?? 0;
        if (existing.userCashbackAmount === undefined) updates.userCashbackAmount = meta.userCashbackAmount ?? 0;
        if (Object.keys(updates).length > 0) {
          await CreditCard.updateOne({ _id: existing._id }, { $set: updates });
        }
      }
    }
    console.log('All 19 credit cards synced in MongoDB.');
  } catch (error) {
    console.error('MongoDB Connection Error: ' + error.message);
    process.exit(1);
  }
};

module.exports = connectDB;
