import { useState } from 'react';
import { ChevronDown, ChevronUp, X } from 'lucide-react';
import { apiFetch } from '../lib/api';
import {
  SEEKING_GENDERS,
  DATING_INTENTIONS,
  FAMILY_PLANS,
  YES_SOMETIMES_NO,
  EDUCATION_OPTIONS,
  ETHNICITY_OPTIONS,
  RELIGION_OPTIONS,
} from '../constants/profileOptions';

function IOSToggle({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={Boolean(checked)}
      onClick={() => onChange(!checked)}
      className="flex items-center gap-2.5 cursor-pointer select-none"
    >
      {label && <span className="text-[13px] font-medium text-[#484848]">{label}</span>}
      <span
        className={`relative inline-flex h-[26px] w-[46px] shrink-0 rounded-full transition-colors duration-150 ${
          checked ? 'bg-[#67295F]' : 'bg-[#D6D2CC]'
        }`}
      >
        <span
          className={`inline-block h-[22px] w-[22px] transform rounded-full bg-[#FFFEFD] transition-transform duration-150 mt-[2px] ${
            checked ? 'translate-x-[22px]' : 'translate-x-[2px]'
          }`}
        />
      </span>
    </button>
  );
}

function ChipSelector({ options, selected = [], onChange }) {
  const toggle = (val) => {
    const next = selected.includes(val)
      ? selected.filter((item) => item !== val)
      : [...selected, val];
    onChange(next);
  };

  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => {
        const value = typeof opt === 'string' ? opt : opt.value;
        const label = typeof opt === 'string' ? opt : opt.label;
        const active = selected.includes(value);
        return (
          <button
            key={value}
            type="button"
            onClick={() => toggle(value)}
            className={`px-3.5 py-1.5 rounded-full text-[13px] font-medium border transition cursor-pointer ${
              active
                ? 'bg-[#67295F] text-[#FFFEFD] border-[#67295F]'
                : 'bg-[#FFFEFD] text-[#484848] border-[#E6E2DC]'
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

function FilterAccordionRow({ title, summary, dealbreakerKey, dealbreakers, onToggleDealbreaker, children }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="border-b border-[#ECEAE5]">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full py-4 flex items-center justify-between text-left cursor-pointer"
      >
        <div>
          <p className="text-[15px] font-semibold text-[#1A1A1A]">{title}</p>
          <p className="text-[13px] text-[#7A7A7A] mt-0.5">{summary}</p>
        </div>
        {open ? (
          <ChevronUp className="w-4 h-4 text-[#7A7A7A]" />
        ) : (
          <ChevronDown className="w-4 h-4 text-[#7A7A7A]" />
        )}
      </button>

      {open && (
        <div className="pb-5 space-y-4">
          {children}
          {dealbreakerKey && (
            <div className="flex items-center justify-between pt-2">
              <span className="text-[13px] text-[#484848]">
                Only show people who match this
              </span>
              <IOSToggle
                label="Dealbreaker"
                checked={dealbreakers?.[dealbreakerKey]}
                onChange={(v) => onToggleDealbreaker(dealbreakerKey, v)}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function PreferencesDrawer({ profile, onClose, onSaved }) {
  const [prefs, setPrefs] = useState({
    seekingGenders: profile?.preferences?.seekingGenders || [],
    minAge: profile?.preferences?.minAge ?? 18,
    maxAge: profile?.preferences?.maxAge ?? 60,
    maxDistanceKm: profile?.preferences?.maxDistanceKm ?? 50,
    minHeightCm: profile?.preferences?.minHeightCm ?? 150,
    maxHeightCm: profile?.preferences?.maxHeightCm ?? 205,
    datingIntentions: profile?.preferences?.datingIntentions || [],
    familyPlans: profile?.preferences?.familyPlans || [],
    drinking: profile?.preferences?.drinking || [],
    smoking: profile?.preferences?.smoking || [],
    education: profile?.preferences?.education || [],
    ethnicities: profile?.preferences?.ethnicities || [],
    religions: profile?.preferences?.religions || [],
    dealbreakers: {
      distance: profile?.preferences?.dealbreakers?.distance ?? true,
      age: profile?.preferences?.dealbreakers?.age ?? true,
      datingIntention: profile?.preferences?.dealbreakers?.datingIntention ?? true,
      height: profile?.preferences?.dealbreakers?.height ?? false,
      familyPlans: profile?.preferences?.dealbreakers?.familyPlans ?? false,
      drinking: profile?.preferences?.dealbreakers?.drinking ?? false,
      smoking: profile?.preferences?.dealbreakers?.smoking ?? false,
      education: profile?.preferences?.dealbreakers?.education ?? false,
      ethnicity: profile?.preferences?.dealbreakers?.ethnicity ?? false,
      religion: profile?.preferences?.dealbreakers?.religion ?? false,
    },
  });

  const [feedFilters, setFeedFilters] = useState({
    newHere: profile?.feedFilters?.newHere ?? false,
    activeToday: profile?.feedFilters?.activeToday ?? false,
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const setDealbreaker = (key, value) => {
    setPrefs((prev) => ({
      ...prev,
      dealbreakers: { ...prev.dealbreakers, [key]: value },
    }));
  };

  const handleApply = async () => {
    setSaving(true);
    setError('');
    try {
      const data = await apiFetch('/api/profile/preferences', {
        method: 'PUT',
        body: JSON.stringify({ preferences: prefs, feedFilters }),
      });
      onSaved(data.preferences, data.feedFilters);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to save preferences');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-center bg-black/45">
      <div className="w-full max-w-[430px] bg-[#FFFEFD] h-full flex flex-col">
        {/* Header */}
        <div className="h-[56px] px-4 border-b border-[#E6E2DC] flex items-center justify-between">
          <h2 className="font-serif text-[22px] text-[#1A1A1A]">Dating Preferences</h2>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full hover:bg-[#F7F5F2] flex items-center justify-center text-[#1A1A1A] cursor-pointer"
          >
            <X className="w-5 h-5" strokeWidth={1.75} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5">
          {error && (
            <div className="mt-4 p-3 rounded-[12px] bg-[#F4ECF3] text-[#D45847] text-[13px]">
              {error}
            </div>
          )}

          {/* Temporary Quick Discovery Filters */}
          <div className="py-4 border-b border-[#ECEAE5] space-y-3">
            <p className="text-[12px] font-semibold uppercase tracking-wider text-[#7A7A7A]">
              Quick Discovery Filters
            </p>
            <div className="flex items-center justify-between">
              <span className="text-[15px] font-medium text-[#1A1A1A]">New here</span>
              <IOSToggle
                checked={feedFilters.newHere}
                onChange={(v) => setFeedFilters((f) => ({ ...f, newHere: v }))}
              />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[15px] font-medium text-[#1A1A1A]">Active today</span>
              <IOSToggle
                checked={feedFilters.activeToday}
                onChange={(v) => setFeedFilters((f) => ({ ...f, activeToday: v }))}
              />
            </div>
          </div>

          <FilterAccordionRow
            title="Looking for"
            summary={
              prefs.seekingGenders.length
                ? prefs.seekingGenders.join(', ')
                : 'Open to all'
            }
          >
            <ChipSelector
              options={SEEKING_GENDERS}
              selected={prefs.seekingGenders}
              onChange={(val) => setPrefs((p) => ({ ...p, seekingGenders: val }))}
            />
          </FilterAccordionRow>

          <FilterAccordionRow
            title="Age range"
            summary={`${prefs.minAge} – ${prefs.maxAge}${prefs.dealbreakers.age ? ' · Dealbreaker' : ''}`}
            dealbreakerKey="age"
            dealbreakers={prefs.dealbreakers}
            onToggleDealbreaker={setDealbreaker}
          >
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] text-[#7A7A7A] mb-1">Min age</label>
                <input
                  type="number"
                  min={18}
                  max={prefs.maxAge}
                  value={prefs.minAge}
                  onChange={(e) => setPrefs((p) => ({ ...p, minAge: Number(e.target.value) }))}
                  className="w-full px-3 py-2 rounded-[12px] bg-[#EFECE8] text-[14px]"
                />
              </div>
              <div>
                <label className="block text-[12px] text-[#7A7A7A] mb-1">Max age</label>
                <input
                  type="number"
                  min={prefs.minAge}
                  max={99}
                  value={prefs.maxAge}
                  onChange={(e) => setPrefs((p) => ({ ...p, maxAge: Number(e.target.value) }))}
                  className="w-full px-3 py-2 rounded-[12px] bg-[#EFECE8] text-[14px]"
                />
              </div>
            </div>
          </FilterAccordionRow>

          <FilterAccordionRow
            title="Maximum distance"
            summary={`Up to ${prefs.maxDistanceKm} km${prefs.dealbreakers.distance ? ' · Dealbreaker' : ''}`}
            dealbreakerKey="distance"
            dealbreakers={prefs.dealbreakers}
            onToggleDealbreaker={setDealbreaker}
          >
            <input
              type="range"
              min={5}
              max={200}
              value={prefs.maxDistanceKm}
              onChange={(e) =>
                setPrefs((p) => ({ ...p, maxDistanceKm: Number(e.target.value) }))
              }
              className="w-full accent-[#67295F]"
            />
          </FilterAccordionRow>

          <FilterAccordionRow
            title="Dating intentions"
            summary={
              prefs.datingIntentions.length
                ? `${prefs.datingIntentions.length} selected`
                : 'Open to all'
            }
            dealbreakerKey="datingIntention"
            dealbreakers={prefs.dealbreakers}
            onToggleDealbreaker={setDealbreaker}
          >
            <ChipSelector
              options={DATING_INTENTIONS}
              selected={prefs.datingIntentions}
              onChange={(val) => setPrefs((p) => ({ ...p, datingIntentions: val }))}
            />
          </FilterAccordionRow>

          <FilterAccordionRow
            title="Height"
            summary={`${prefs.minHeightCm} – ${prefs.maxHeightCm} cm`}
            dealbreakerKey="height"
            dealbreakers={prefs.dealbreakers}
            onToggleDealbreaker={setDealbreaker}
          >
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                min={120}
                max={prefs.maxHeightCm}
                value={prefs.minHeightCm}
                onChange={(e) =>
                  setPrefs((p) => ({ ...p, minHeightCm: Number(e.target.value) }))
                }
                className="px-3 py-2 rounded-[12px] bg-[#EFECE8] text-[14px]"
              />
              <input
                type="number"
                min={prefs.minHeightCm}
                max={230}
                value={prefs.maxHeightCm}
                onChange={(e) =>
                  setPrefs((p) => ({ ...p, maxHeightCm: Number(e.target.value) }))
                }
                className="px-3 py-2 rounded-[12px] bg-[#EFECE8] text-[14px]"
              />
            </div>
          </FilterAccordionRow>

          <FilterAccordionRow
            title="Family plans"
            summary={prefs.familyPlans.length ? `${prefs.familyPlans.length} selected` : 'Open to all'}
            dealbreakerKey="familyPlans"
            dealbreakers={prefs.dealbreakers}
            onToggleDealbreaker={setDealbreaker}
          >
            <ChipSelector
              options={FAMILY_PLANS}
              selected={prefs.familyPlans}
              onChange={(val) => setPrefs((p) => ({ ...p, familyPlans: val }))}
            />
          </FilterAccordionRow>

          <FilterAccordionRow
            title="Drinking"
            summary={prefs.drinking.length ? prefs.drinking.join(', ') : 'Open to all'}
            dealbreakerKey="drinking"
            dealbreakers={prefs.dealbreakers}
            onToggleDealbreaker={setDealbreaker}
          >
            <ChipSelector
              options={YES_SOMETIMES_NO}
              selected={prefs.drinking}
              onChange={(val) => setPrefs((p) => ({ ...p, drinking: val }))}
            />
          </FilterAccordionRow>

          <FilterAccordionRow
            title="Smoking"
            summary={prefs.smoking.length ? prefs.smoking.join(', ') : 'Open to all'}
            dealbreakerKey="smoking"
            dealbreakers={prefs.dealbreakers}
            onToggleDealbreaker={setDealbreaker}
          >
            <ChipSelector
              options={YES_SOMETIMES_NO}
              selected={prefs.smoking}
              onChange={(val) => setPrefs((p) => ({ ...p, smoking: val }))}
            />
          </FilterAccordionRow>

          <FilterAccordionRow
            title="Education"
            summary={prefs.education.length ? prefs.education.join(', ') : 'Open to all'}
            dealbreakerKey="education"
            dealbreakers={prefs.dealbreakers}
            onToggleDealbreaker={setDealbreaker}
          >
            <ChipSelector
              options={EDUCATION_OPTIONS}
              selected={prefs.education}
              onChange={(val) => setPrefs((p) => ({ ...p, education: val }))}
            />
          </FilterAccordionRow>

          <FilterAccordionRow
            title="Ethnicity"
            summary={prefs.ethnicities.length ? `${prefs.ethnicities.length} selected` : 'Open to all'}
            dealbreakerKey="ethnicity"
            dealbreakers={prefs.dealbreakers}
            onToggleDealbreaker={setDealbreaker}
          >
            <ChipSelector
              options={ETHNICITY_OPTIONS}
              selected={prefs.ethnicities}
              onChange={(val) => setPrefs((p) => ({ ...p, ethnicities: val }))}
            />
          </FilterAccordionRow>

          <FilterAccordionRow
            title="Religion"
            summary={prefs.religions.length ? `${prefs.religions.length} selected` : 'Open to all'}
            dealbreakerKey="religion"
            dealbreakers={prefs.dealbreakers}
            onToggleDealbreaker={setDealbreaker}
          >
            <ChipSelector
              options={RELIGION_OPTIONS}
              selected={prefs.religions}
              onChange={(val) => setPrefs((p) => ({ ...p, religions: val }))}
            />
          </FilterAccordionRow>
        </div>

        {/* Footer CTA */}
        <div className="p-4 border-t border-[#E6E2DC] bg-[#FFFEFD]">
          <button
            type="button"
            onClick={handleApply}
            disabled={saving}
            className="w-full h-[48px] rounded-full bg-[#67295F] hover:bg-[#521F4B] text-[#FFFEFD] text-[15px] font-semibold transition cursor-pointer disabled:opacity-50"
          >
            {saving ? 'Applying...' : 'Apply'}
          </button>
        </div>
      </div>
    </div>
  );
}
