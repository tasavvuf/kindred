import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, MapPin, Plus, X } from 'lucide-react';
import { apiFetch } from '../lib/api';
import {
  GENDERS,
  SEEKING_GENDERS,
  DATING_INTENTIONS,
  FAMILY_PLANS,
  YES_SOMETIMES_NO,
  EDUCATION_OPTIONS,
  ETHNICITY_OPTIONS,
  RELIGION_OPTIONS,
  FUN_PROMPTS,
} from '../constants/profileOptions';

const calculateAge = (dobStr) => {
  if (!dobStr) return 0;
  const birth = new Date(dobStr);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age;
};

export default function OnboardingWizard({ user, onComplete }) {
  const [step, setStep] = useState(1);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Step 1: Identity & Location
  const [name, setName] = useState(user?.name || '');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('');
  const [seekingGenders, setSeekingGenders] = useState([]);
  const [coordinates, setCoordinates] = useState([0, 0]);
  const [city, setCity] = useState('');
  const [locating, setLocating] = useState(false);

  // Step 2: Vitals
  const [vitals, setVitals] = useState({
    heightCm: 170,
    datingIntention: '',
    drinking: '',
    smoking: '',
    familyPlans: '',
    education: '',
    ethnicity: '',
    religion: '',
  });

  // Step 3: 3 Prompts
  const [prompts, setPrompts] = useState([
    { question: FUN_PROMPTS[0], answer: '' },
    { question: FUN_PROMPTS[4], answer: '' },
    { question: FUN_PROMPTS[9], answer: '' },
  ]);

  // Step 4: Photos (3 to 6)
  const [media, setMedia] = useState([]);
  const [uploading, setUploading] = useState(false);

  const toggleSeeking = (val) => {
    setSeekingGenders((prev) =>
      prev.includes(val) ? prev.filter((item) => item !== val) : [...prev, val]
    );
  };

  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser.');
      return;
    }
    setLocating(true);
    setError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoordinates([pos.coords.longitude, pos.coords.latitude]);
        setLocating(false);
      },
      (err) => {
        setError(`Could not get location: ${err.message}`);
        setLocating(false);
      }
    );
  };

  const handlePhotoUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    if (media.length + files.length > 6) {
      setError('Maximum 6 photos allowed.');
      return;
    }

    setUploading(true);
    setError('');

    try {
      const sig = await apiFetch('/api/upload/signature', { method: 'POST' });
      const uploaded = [];

      for (const file of files) {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('api_key', sig.apiKey);
        formData.append('timestamp', sig.timestamp);
        formData.append('signature', sig.signature);
        formData.append('folder', sig.folder);

        const res = await fetch(
          `https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`,
          { method: 'POST', body: formData }
        );
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error?.message || 'Cloudinary upload failed');
        }

        uploaded.push({
          url: data.secure_url,
          publicId: data.public_id,
          mediaType: 'IMAGE',
        });
      }

      setMedia((prev) => [...prev, ...uploaded]);
    } catch (err) {
      setError(err.message || 'Photo upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const validateStep = () => {
    setError('');
    if (step === 1) {
      if (!name.trim()) return setError('Please enter your first name.'), false;
      if (!dob) return setError('Please enter your birthday.'), false;
      if (calculateAge(dob) < 18)
        return setError('You must be at least 18 years old to join.'), false;
      if (!gender) return setError('Please select your gender.'), false;
      if (seekingGenders.length === 0)
        return setError('Please select who you want to date.'), false;
    }
    if (step === 3) {
      if (prompts.some((p) => !p.question || !p.answer.trim())) {
        setError('Please write an answer for all 3 prompts.');
        return false;
      }
    }
    if (step === 4) {
      if (media.length < 3) {
        setError('Please upload at least 3 photos to continue.');
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (validateStep()) setStep((s) => s + 1);
  };

  const handleSubmit = async () => {
    if (!validateStep()) return;
    setSubmitting(true);
    setError('');
    try {
      const data = await apiFetch('/api/profile/onboarding', {
        method: 'POST',
        body: JSON.stringify({
          name,
          dob,
          gender,
          seekingGenders,
          location: { type: 'Point', coordinates, city },
          vitals,
          prompts,
          media,
        }),
      });
      onComplete(data.profile);
    } catch (err) {
      setError(err.message || 'Failed to save profile');
    } finally {
      setSubmitting(false);
    }
  };

  const headlines = {
    1: "Let's start with the basics.",
    2: 'Tell people a bit about your life.',
    3: 'Choose 3 prompts that sound like you.',
    4: 'Add 3 to 6 photos of yourself.',
  };

  return (
    <div className="max-w-[430px] mx-auto min-h-screen bg-[#FFFEFD] border-x border-[#E8E5E0] flex flex-col">
      {/* Top 2px Progress Bar per DESIGN.md */}
      <div className="w-full h-[2px] bg-[#E6E2DC]">
        <div
          className="h-full bg-[#1A1A1A] transition-all duration-200 ease-out"
          style={{ width: `${(step / 4) * 100}%` }}
        />
      </div>

      <div className="flex-1 px-6 pt-8 pb-28 overflow-y-auto">
        <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-[#7A7A7A]">
          Step {step} of 4
        </p>
        <h1 className="font-serif text-[28px] leading-[1.2] tracking-[-0.015em] text-[#1A1A1A] mt-2 mb-6">
          {headlines[step]}
        </h1>

        {error && (
          <div className="mb-5 p-3 rounded-[12px] bg-[#F4ECF3] border border-[#D45847]/40 text-[#D45847] text-[13px]">
            {error}
          </div>
        )}

        {/* STEP 1 */}
        {step === 1 && (
          <div className="space-y-6">
            <div>
              <label className="block text-[13px] font-semibold text-[#484848] mb-1">
                First name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your first name"
                className="w-full py-2.5 bg-transparent border-b border-[#E6E2DC] focus:border-[#1A1A1A] focus:outline-none text-[16px] text-[#1A1A1A]"
              />
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-[#484848] mb-1">
                Birthday (must be 18+)
              </label>
              <input
                type="date"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                className="w-full py-2.5 bg-transparent border-b border-[#E6E2DC] focus:border-[#1A1A1A] focus:outline-none text-[16px] text-[#1A1A1A]"
              />
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-[#484848] mb-2">
                My gender
              </label>
              <div className="space-y-2">
                {GENDERS.map((g) => (
                  <button
                    key={g.value}
                    type="button"
                    onClick={() => setGender(g.value)}
                    className={`w-full flex items-center justify-between px-4 py-3 rounded-[12px] border text-[15px] font-medium transition cursor-pointer ${
                      gender === g.value
                        ? 'border-[#1A1A1A] bg-[#F7F5F2] text-[#1A1A1A]'
                        : 'border-[#E6E2DC] bg-[#FFFEFD] text-[#484848]'
                    }`}
                  >
                    <span>{g.label}</span>
                    {gender === g.value && <Check className="w-4 h-4 text-[#67295F]" />}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-[#484848] mb-2">
                Who I&apos;d like to date (multi-select)
              </label>
              <div className="space-y-2">
                {SEEKING_GENDERS.map((g) => {
                  const selected = seekingGenders.includes(g.value);
                  return (
                    <button
                      key={g.value}
                      type="button"
                      onClick={() => toggleSeeking(g.value)}
                      className={`w-full flex items-center justify-between px-4 py-3 rounded-[12px] border text-[15px] font-medium transition cursor-pointer ${
                        selected
                          ? 'border-[#1A1A1A] bg-[#F7F5F2] text-[#1A1A1A]'
                          : 'border-[#E6E2DC] bg-[#FFFEFD] text-[#484848]'
                      }`}
                    >
                      <span>{g.label}</span>
                      {selected && <Check className="w-4 h-4 text-[#67295F]" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-[#484848] mb-2">
                Where do you live?
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="text"
                  placeholder="Neighborhood or city"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="flex-1 py-2.5 bg-transparent border-b border-[#E6E2DC] focus:border-[#1A1A1A] focus:outline-none text-[15px] text-[#1A1A1A]"
                />
                <button
                  type="button"
                  onClick={handleGetLocation}
                  disabled={locating}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#E6E2DC] bg-[#F7F5F2] text-[13px] font-semibold text-[#1A1A1A] cursor-pointer"
                >
                  <MapPin className="w-4 h-4 text-[#67295F]" />
                  {locating ? 'Locating...' : 'Use GPS'}
                </button>
              </div>
              {coordinates[0] !== 0 && (
                <p className="text-[12px] text-[#097270] mt-2">
                  GPS locked [{coordinates[0].toFixed(3)}, {coordinates[1].toFixed(3)}]
                </p>
              )}
            </div>
          </div>
        )}

        {/* STEP 2 */}
        {step === 2 && (
          <div className="space-y-5">
            <div>
              <div className="flex justify-between text-[13px] font-semibold text-[#484848] mb-2">
                <span>Height</span>
                <span className="text-[#1A1A1A]">{vitals.heightCm} cm</span>
              </div>
              <input
                type="range"
                min={140}
                max={215}
                value={vitals.heightCm}
                onChange={(e) =>
                  setVitals({ ...vitals, heightCm: Number(e.target.value) })
                }
                className="w-full accent-[#67295F]"
              />
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-[#484848] mb-1.5">
                Dating intention
              </label>
              <select
                value={vitals.datingIntention}
                onChange={(e) => setVitals({ ...vitals, datingIntention: e.target.value })}
                className="w-full px-3.5 py-3 rounded-[12px] border border-[#E6E2DC] bg-[#FFFEFD] text-[15px]"
              >
                <option value="">Prefer not to say</option>
                {DATING_INTENTIONS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-[#484848] mb-1.5">
                Family plans
              </label>
              <select
                value={vitals.familyPlans}
                onChange={(e) => setVitals({ ...vitals, familyPlans: e.target.value })}
                className="w-full px-3.5 py-3 rounded-[12px] border border-[#E6E2DC] bg-[#FFFEFD] text-[15px]"
              >
                <option value="">Prefer not to say</option>
                {FAMILY_PLANS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[13px] font-semibold text-[#484848] mb-1.5">
                  Drinking
                </label>
                <select
                  value={vitals.drinking}
                  onChange={(e) => setVitals({ ...vitals, drinking: e.target.value })}
                  className="w-full px-3 py-3 rounded-[12px] border border-[#E6E2DC] bg-[#FFFEFD] text-[14px]"
                >
                  <option value="">Select</option>
                  {YES_SOMETIMES_NO.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[13px] font-semibold text-[#484848] mb-1.5">
                  Smoking
                </label>
                <select
                  value={vitals.smoking}
                  onChange={(e) => setVitals({ ...vitals, smoking: e.target.value })}
                  className="w-full px-3 py-3 rounded-[12px] border border-[#E6E2DC] bg-[#FFFEFD] text-[14px]"
                >
                  <option value="">Select</option>
                  {YES_SOMETIMES_NO.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-[#484848] mb-1.5">
                Education
              </label>
              <select
                value={vitals.education}
                onChange={(e) => setVitals({ ...vitals, education: e.target.value })}
                className="w-full px-3.5 py-3 rounded-[12px] border border-[#E6E2DC] bg-[#FFFEFD] text-[15px]"
              >
                <option value="">Prefer not to say</option>
                {EDUCATION_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[13px] font-semibold text-[#484848] mb-1.5">
                  Ethnicity
                </label>
                <select
                  value={vitals.ethnicity}
                  onChange={(e) => setVitals({ ...vitals, ethnicity: e.target.value })}
                  className="w-full px-3 py-3 rounded-[12px] border border-[#E6E2DC] bg-[#FFFEFD] text-[14px]"
                >
                  <option value="">Select</option>
                  {ETHNICITY_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[13px] font-semibold text-[#484848] mb-1.5">
                  Religion
                </label>
                <select
                  value={vitals.religion}
                  onChange={(e) => setVitals({ ...vitals, religion: e.target.value })}
                  className="w-full px-3 py-3 rounded-[12px] border border-[#E6E2DC] bg-[#FFFEFD] text-[14px]"
                >
                  <option value="">Select</option>
                  {RELIGION_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3 */}
        {step === 3 && (
          <div className="space-y-4">
            {prompts.map((prompt, index) => (
              <div
                key={index}
                className="p-4 rounded-[14px] bg-[#F7F5F2] border border-[#E6E2DC] space-y-2.5"
              >
                <select
                  value={prompt.question}
                  onChange={(e) => {
                    const updated = [...prompts];
                    updated[index] = { ...updated[index], question: e.target.value };
                    setPrompts(updated);
                  }}
                  className="w-full px-3 py-2 rounded-[10px] border border-[#E6E2DC] bg-[#FFFEFD] text-[13px] font-semibold text-[#484848]"
                >
                  {FUN_PROMPTS.map((q) => (
                    <option key={q} value={q}>
                      {q}
                    </option>
                  ))}
                </select>
                <textarea
                  rows={2}
                  placeholder="Write your answer..."
                  value={prompt.answer}
                  onChange={(e) => {
                    const updated = [...prompts];
                    updated[index] = { ...updated[index], answer: e.target.value };
                    setPrompts(updated);
                  }}
                  className="w-full px-3 py-2 rounded-[10px] border border-[#E6E2DC] bg-[#FFFEFD] font-serif text-[18px] leading-[1.3] text-[#1A1A1A] placeholder:text-[#7A7A7A] focus:outline-none focus:border-[#1A1A1A]"
                />
              </div>
            ))}
          </div>
        )}

        {/* STEP 4 */}
        {step === 4 && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2.5">
              {media.map((item, idx) => (
                <div
                  key={idx}
                  className="relative aspect-[4/5] rounded-[12px] overflow-hidden border border-[#E6E2DC]"
                >
                  <img
                    src={item.url}
                    alt={`Photo ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setMedia((prev) => prev.filter((_, i) => i !== idx))}
                    className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-[#1A1A1A]/75 text-[#FFFEFD] flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}

              {media.length < 6 && (
                <label className="aspect-[4/5] rounded-[12px] border border-dashed border-[#7A7A7A] bg-[#F7F5F2] flex flex-col items-center justify-center gap-1 text-[#484848] hover:border-[#67295F] hover:text-[#67295F] cursor-pointer">
                  <Plus className="w-5 h-5" />
                  <span className="text-[12px] font-semibold">
                    {uploading ? 'Uploading...' : 'Add'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    disabled={uploading}
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </label>
              )}
            </div>
            <p className="text-[13px] text-[#7A7A7A]">
              {media.length} of 6 added · minimum 3 required
            </p>
          </div>
        )}
      </div>

      {/* Floating circular Next/Finish action anchored bottom-right per DESIGN.md */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] px-6 py-4 bg-[#FFFEFD] border-t border-[#E6E2DC] flex items-center justify-between">
        {step > 1 ? (
          <button
            type="button"
            onClick={() => setStep((s) => s - 1)}
            className="w-[44px] h-[44px] rounded-full border border-[#E6E2DC] flex items-center justify-center text-[#484848] hover:text-[#1A1A1A] cursor-pointer"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" strokeWidth={1.75} />
          </button>
        ) : (
          <span className="text-[12px] text-[#7A7A7A]">Your profile stays private until complete</span>
        )}

        <button
          type="button"
          onClick={step < 4 ? handleNext : handleSubmit}
          disabled={submitting || uploading}
          className="w-[52px] h-[52px] rounded-full bg-[#67295F] hover:bg-[#521F4B] active:scale-95 text-[#FFFEFD] flex items-center justify-center transition duration-150 cursor-pointer disabled:opacity-50"
          aria-label={step < 4 ? 'Next step' : 'Complete onboarding'}
        >
          {step < 4 ? (
            <ArrowRight className="w-5 h-5" strokeWidth={2} />
          ) : (
            <Check className="w-5 h-5" strokeWidth={2} />
          )}
        </button>
      </div>
    </div>
  );
}
