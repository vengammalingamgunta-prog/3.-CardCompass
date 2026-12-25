import React, { useState } from 'react';
import { DashboardLayout } from '../components/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { userAPI } from '../services/api';
import { Save, CheckCircle2 } from 'lucide-react';

const CATEGORY_CHOICES = ['Travel', 'Cashback', 'Rewards', 'Shopping', 'Fuel', 'Lifestyle', 'Dining', 'Lifetime Free'];

export const ProfilePage: React.FC = () => {
  const { user, refreshProfile } = useAuth();
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [annualFeePreference, setAnnualFeePreference] = useState(user?.preferences?.annualFeePreference || 'Below ₹1,000');
  const [preferredCategories, setPreferredCategories] = useState<string[]>(user?.preferences?.preferredCategories || ['Travel']);
  const [travelFrequency, setTravelFrequency] = useState(user?.preferences?.travelFrequency || 'Occasional');
  const [shoppingPreference, setShoppingPreference] = useState(user?.preferences?.shoppingPreference || 'Online Shopping & Groceries');
  const [loungeAccessNeeded, setLoungeAccessNeeded] = useState<boolean>(user?.preferences?.loungeAccessNeeded ?? true);
  const [savedNotice, setSavedNotice] = useState('');
  const [saving, setSaving] = useState(false);

  const toggleCategory = (cat: string) => setPreferredCategories((prev) => (prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true); setSavedNotice('');
    try {
      await userAPI.updateProfile({ fullName, preferences: { preferredCategories, annualFeePreference, travelFrequency, shoppingPreference, loungeAccessNeeded } });
      await refreshProfile();
      setSavedNotice('Profile and preferences updated successfully.');
    } finally { setSaving(false); }
  };

  return (
    <DashboardLayout>
      <div className="max-w-3xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">User Profile & Preferences</h1>
          <p className="text-sm text-slate-500">Keep your spending profile updated for sharper credit card recommendations.</p>
        </div>

        {savedNotice && <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-sm font-medium text-emerald-700"><CheckCircle2 className="h-4 w-4" /> {savedNotice}</div>}

        <form onSubmit={handleSave} className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5 shadow-sm">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name</label>
              <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Email Address</label>
              <input type="email" value={user?.email || ''} disabled className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-2">Preferred Credit Card Categories</label>
            <div className="flex flex-wrap gap-2">
              {CATEGORY_CHOICES.map((cat) => {
                const active = preferredCategories.includes(cat);
                return (
                  <button type="button" key={cat} onClick={() => toggleCategory(cat)} className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border transition ${active ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 text-slate-700 border-slate-200'}`}>{cat}</button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Annual Fee Preference</label>
              <select value={annualFeePreference} onChange={(e) => setAnnualFeePreference(e.target.value as any)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm">
                <option>Lifetime Free</option><option>Below ₹1,000</option><option>₹1,000–₹3,000</option><option>Above ₹3,000</option><option>Any</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Travel Frequency</label>
              <select value={travelFrequency} onChange={(e) => setTravelFrequency(e.target.value as any)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm">
                <option>Rarely</option><option>Occasional</option><option>Frequent</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Shopping & Spending Preference</label>
            <input type="text" value={shoppingPreference} onChange={(e) => setShoppingPreference(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
          </div>

          <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
            <input type="checkbox" checked={loungeAccessNeeded} onChange={(e) => setLoungeAccessNeeded(e.target.checked)} className="h-4 w-4 rounded border-slate-300 text-blue-600" />
            Require complimentary airport lounge access
          </label>

          <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-900">
            <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>
    </DashboardLayout>
  );
};
