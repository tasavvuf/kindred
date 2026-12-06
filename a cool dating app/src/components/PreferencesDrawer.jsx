import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown, ChevronUp, X } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { SPRING_SMOOTH, SPRING_SNAPPY } from '../lib/motion';
import {
  SEEKING_GENDERS,
  DATING_INTENTIONS,
  FAMILY_PLANS,
  YES_SOMETIMES_NO,
  EDUCATION_LEVELS,
  ETHNICITY_OPTIONS,
  RELIGION_OPTIONS,
} from '../constants/profileOptions';
import VaulSheet from './VaulSheet';

function IOSToggle({ checked, onChange, label }) {
  return (
    <motion.button
      type="button"
      role="switch"
      aria-checked={Boolean(checked)}
      whileTap={{ scale: 0.94 }}
      transition={SPRING_SNAPPY}
      onClick={() => onChange(!checked)}
      className="flex items-center gap-2.5 cursor-pointer select-none min-h-[44px]"
    >
      {label && <span className="text-[13px] font-medium text-[#525252]">{label}</span>}
      <span
        className={`relative inline-flex h-[26px] w-[46px] shrink-0 rounded-full transition-colors duration-150 ${
          checked ? 'bg-[#67295F]' : 'bg-[#D6D2CC]'
        }`}
      >
        <span
          className={`inline-block h-[22px] w-[22px] transform rounded-full bg-[#FFFFFF] transition-transform duration-150 mt-[2px] ${
            checked ? 'translate-x-[22px]' : 'translate-x-[2px]'
          }`}
        />
      </span>
    </motion.button>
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
          <motion.button
            key={value}
            type="button"
            whileTap={{ scale: 0.93 }}
            transition={SPRING_SNAPPY}
            onClick={() => toggle(value)}
            className={`px-3.5 py-2 rounded-full text-[13px] font-medium border transition-colors cursor-pointer ${
              active
                ? 'bg-[#67295F] text-[#FFFFFF] border-[#67295F]'
                : 'bg-[#FFFFFF] text-[#525252] border-[#EAE7E2]'
            }`}
          >
            {label}
          </motion.button>
        );
      })}
    </div>
  );
}

function FilterAccordionRow({
  title,
  summary,
  dealbreakerKey,
  dealbreakers,
  onToggleDealbreaker,
  children,
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="border-b border-[#EAE7E2]">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full py-3.5 flex items-center justify-between text-left cursor-pointer"
      >
        <div>
          <p className="text-[15px] font-semibold text-[#1A1A1A]">{title}</p>
          <p className="text-[13px] text-[#8A8A8A] mt-0.5">{summary}</p>
        </div>
        {open ? (
          <ChevronUp className="w-4 h-4 text-[#8A8A8A]" />
        ) : (
          <ChevronDown className="w-4 h-4 text-[#8A8A8A]" />
        )}
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={SPRING_SMOOTH}
            className="overflow-hidden"
          >
            <div className="pb-4 space-y-3">
              {children}
              {dealbreakerKey && (
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[13px] text-[#525252]">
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
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function PreferencesDrawer({ open = true, profile, onClose, onSaved }) {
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
    educationLevels: profile?.preferences?.educationLevels || [],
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
    <VaulSheet
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
      title="Dating Preferences"
      description="Customize your free dating filters and dealbreakers."
      maxHeight="max-h-[92dvh]"
    >
      {/* Header */}
      <div className="px-5 pb-3 border-b border-[#EAE7E2] flex items-center justify-between shrink-0">
        <h2 className="font-serif text-[23px] font-semibold text-[#1A1A1A]">
          Dating Preferences
        </h2>
        <motion.button
          type="button"
          whileTap={{ scale: 0.93 }}
          transition={SPRING_SNAPPY}
          onClick={onClose}
          aria-label="Close preferences"
          className="w-10 h-10 rounded-full hover:bg-[#F5F4F2] flex items-center justify-center text-[#1A1A1A] cursor-pointer"
        >
          <X className="w-5 h-5" strokeWidth={1.75} />
        </motion.button>
      </div>

      <div className="flex-1 overflow-y-auto px-5">
        {error && (
          <div className="mt-4 p-3 rounded-[12px] bg-[#F3EDF5] text-[#D45847] text-[13px]">
            {error}
          </div>
        )}

        {/* Quick Discovery Filters */}
        <div className="py-4 border-b border-[#EAE7E2] space-y-2">
          <p className="text-[12px] font-semibold uppercase tracking-wider text-[#8A8A8A]">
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
            prefs.seekingGenders.length ? prefs.seekingGenders.join(', ') : 'Open to all'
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
          summary={`${prefs.minAge} – ${prefs.maxAge}${
            prefs.dealbreakers.age ? ' · Dealbreaker' : ''
          }`}
          dealbreakerKey="age"
          dealbreakers={prefs.dealbreakers}
          onToggleDealbreaker={setDealbreaker}
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] text-[#8A8A8A] mb-1">Min age</label>
              <input
                type="number"
                min={18}
                max={prefs.maxAge}
                value={prefs.minAge}
                onChange={(e) => setPrefs((p) => ({ ...p, minAge: Number(e.target.value) }))}
                className="w-full px-3 py-2.5 rounded-[12px] bg-[#F5F4F2] text-[14px]"
              />
            </div>
            <div>
              <label className="block text-[12px] text-[#8A8A8A] mb-1">Max age</label>
              <input
                type="number"
                min={prefs.minAge}
                max={99}
                value={prefs.maxAge}
                onChange={(e) => setPrefs((p) => ({ ...p, maxAge: Number(e.target.value) }))}
                className="w-full px-3 py-2.5 rounded-[12px] bg-[#F5F4F2] text-[14px]"
              />
            </div>
          </div>
        </FilterAccordionRow>

        <FilterAccordionRow
          title="Maximum distance"
          summary={`Up to ${prefs.maxDistanceKm} km${
            prefs.dealbreakers.distance ? ' · Dealbreaker' : ''
          }`}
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
              className="px-3 py-2.5 rounded-[12px] bg-[#F5F4F2] text-[14px]"
            />
            <input
              type="number"
              min={prefs.minHeightCm}
              max={230}
              value={prefs.maxHeightCm}
              onChange={(e) =>
                setPrefs((p) => ({ ...p, maxHeightCm: Number(e.target.value) }))
              }
              className="px-3 py-2.5 rounded-[12px] bg-[#F5F4F2] text-[14px]"
            />
          </div>
        </FilterAccordionRow>

        <FilterAccordionRow
          title="Family plans"
          summary={
            prefs.familyPlans.length ? `${prefs.familyPlans.length} selected` : 'Open to all'
          }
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
          summary={
            prefs.educationLevels.length
              ? `${prefs.educationLevels.length} selected`
              : 'Open to all'
          }
          dealbreakerKey="education"
          dealbreakers={prefs.dealbreakers}
          onToggleDealbreaker={setDealbreaker}
        >
          <ChipSelector
            options={EDUCATION_LEVELS}
            selected={prefs.educationLevels}
            onChange={(val) => setPrefs((p) => ({ ...p, educationLevels: val }))}
          />
        </FilterAccordionRow>

        <FilterAccordionRow
          title="Ethnicity"
          summary={
            prefs.ethnicities.length ? `${prefs.ethnicities.length} selected` : 'Open to all'
          }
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
          summary={
            prefs.religions.length ? `${prefs.religions.length} selected` : 'Open to all'
          }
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
      <div className="p-4 border-t border-[#EAE7E2] bg-[#FFFFFF] shrink-0">
        <motion.button
          type="button"
          whileTap={{ scale: 0.95 }}
          transition={SPRING_SNAPPY}
          onClick={handleApply}
          disabled={saving}
          className="w-full h-[48px] rounded-full bg-[#67295F] hover:bg-[#511E4A] text-[#FFFFFF] text-[15px] font-semibold transition-colors cursor-pointer disabled:opacity-50"
        >
          {saving ? 'Applying...' : 'Apply Filters'}
        </motion.button>
      </div>
    </VaulSheet>
  );
}
