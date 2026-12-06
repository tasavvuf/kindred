import { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Check, Plus, X } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { SPRING_SNAPPY } from '../lib/motion';
import {
  GENDERS,
  SEEKING_GENDERS,
  DATING_INTENTIONS,
  FAMILY_PLANS,
  YES_SOMETIMES_NO,
  EDUCATION_LEVELS,
  ETHNICITY_OPTIONS,
  RELIGION_OPTIONS,
  FUN_PROMPTS,
} from '../constants/profileOptions';
import LocationMapPicker from './LocationMapPicker';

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

  const [name, setName] = useState(user?.name || '');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('');
  const [seekingGenders, setSeekingGenders] = useState([]);
  const [location, setLocation] = useState({
    type: 'Point',
    coordinates: [-97.7431, 30.2672],
    displayName: 'Austin, United States',
    neighborhood: '',
    city: 'Austin',
    country: 'United States',
  });

  const [work, setWork] = useState({
    jobTitle: '',
    company: '',
    isVisible: true,
  });

  const [education, setEducation] = useState({
    degreeTitle: '',
    institution: '',
    highestDegreeLevel: 'NONE',
    isVisible: true,
  });

  const [vitals, setVitals] = useState({
    heightCm: 170,
    datingIntention: '',
    drinking: '',
    smoking: '',
    familyPlans: '',
    ethnicity: '',
    religion: '',
  });

  const [prompts, setPrompts] = useState([
    { question: FUN_PROMPTS[0], answer: '' },
    { question: FUN_PROMPTS[4], answer: '' },
    { question: FUN_PROMPTS[9], answer: '' },
  ]);

  const [media, setMedia] = useState([]);
  const [uploading, setUploading] = useState(false);

  const toggleSeeking = (val) => {
    setSeekingGenders((prev) =>
      prev.includes(val) ? prev.filter((item) => item !== val) : [...prev, val]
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
          location,
          work,
          education,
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
    <div className="h-[100dvh] w-full bg-[#EFECE8] flex justify-center overflow-hidden">
      <div className="w-full max-w-[460px] h-full bg-[#FFFFFF] md:border-x md:border-[#EAE7E2] flex flex-col relative">
        {/* Thin 2px #1A1A1A progress bar */}
        <div className="w-full h-[2px] bg-[#EAE7E2] shrink-0">
          <div
            className="h-full bg-[#1A1A1A] transition-all duration-200 ease-out"
            style={{ width: `${(step / 4) * 100}%` }}
          />
        </div>

        <div className="flex-1 overflow-y-auto px-6 pt-8 pb-28">
          <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-[#8A8A8A]">
            Step {step} of 4
          </p>
          <h1 className="font-serif text-[28px] font-semibold leading-[1.2] tracking-[-0.02em] text-[#1A1A1A] mt-2 mb-6">
            {headlines[step]}
          </h1>

          {error && (
            <div className="mb-5 p-3 rounded-[12px] bg-[#F3EDF5] border border-[#D45847]/40 text-[#D45847] text-[13px]">
              {error}
            </div>
          )}

          {step === 1 && (
            <div className="space-y-6">
              <div>
                <label className="block text-[13px] font-semibold text-[#525252] mb-1">
                  First name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your first name"
                  className="w-full py-2.5 bg-transparent border-b border-[#EAE7E2] focus:border-[#1A1A1A] focus:outline-none text-[16px] text-[#1A1A1A]"
                />
              </div>

              <div>
                <label className="block text-[13px] font-semibold text-[#525252] mb-1">
                  Birthday (must be 18+)
                </label>
                <input
                  type="date"
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  className="w-full py-2.5 bg-transparent border-b border-[#EAE7E2] focus:border-[#1A1A1A] focus:outline-none text-[16px] text-[#1A1A1A]"
                />
              </div>

              <div>
                <label className="block text-[13px] font-semibold text-[#525252] mb-2">
                  My gender
                </label>
                <div className="space-y-2">
                  {GENDERS.map((g) => (
                    <motion.button
                      key={g.value}
                      type="button"
                      whileTap={{ scale: 0.98 }}
                      transition={SPRING_SNAPPY}
                      onClick={() => setGender(g.value)}
                      className={`w-full flex items-center justify-between px-4 py-3 rounded-[12px] border text-[15px] font-medium cursor-pointer ${
                        gender === g.value
                          ? 'border-[#1A1A1A] bg-[#F5F4F2] text-[#1A1A1A]'
                          : 'border-[#EAE7E2] bg-[#FFFFFF] text-[#525252]'
                      }`}
                    >
                      <span>{g.label}</span>
                      {gender === g.value && <Check className="w-4 h-4 text-[#67295F]" />}
                    </motion.button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[13px] font-semibold text-[#525252] mb-2">
                  Who I&apos;d like to date (multi-select)
                </label>
                <div className="space-y-2">
                  {SEEKING_GENDERS.map((g) => {
                    const selected = seekingGenders.includes(g.value);
                    return (
                      <motion.button
                        key={g.value}
                        type="button"
                        whileTap={{ scale: 0.98 }}
                        transition={SPRING_SNAPPY}
                        onClick={() => toggleSeeking(g.value)}
                        className={`w-full flex items-center justify-between px-4 py-3 rounded-[12px] border text-[15px] font-medium cursor-pointer ${
                          selected
                            ? 'border-[#1A1A1A] bg-[#F5F4F2] text-[#1A1A1A]'
                            : 'border-[#EAE7E2] bg-[#FFFFFF] text-[#525252]'
                        }`}
                      >
                        <span>{g.label}</span>
                        {selected && <Check className="w-4 h-4 text-[#67295F]" />}
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-[13px] font-semibold text-[#525252] mb-2">
                  Where do you live?
                </label>
                <LocationMapPicker value={location} onChange={setLocation} />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div>
                <div className="flex justify-between text-[13px] font-semibold text-[#525252] mb-2">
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
                <label className="block text-[13px] font-semibold text-[#525252] mb-1.5">
                  Dating intention
                </label>
                <select
                  value={vitals.datingIntention}
                  onChange={(e) => setVitals({ ...vitals, datingIntention: e.target.value })}
                  className="w-full px-3.5 py-3 rounded-[12px] border border-[#EAE7E2] bg-[#FFFFFF] text-[15px]"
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
                <label className="block text-[13px] font-semibold text-[#525252] mb-1.5">
                  Family plans
                </label>
                <select
                  value={vitals.familyPlans}
                  onChange={(e) => setVitals({ ...vitals, familyPlans: e.target.value })}
                  className="w-full px-3.5 py-3 rounded-[12px] border border-[#EAE7E2] bg-[#FFFFFF] text-[15px]"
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
                  <label className="block text-[13px] font-semibold text-[#525252] mb-1.5">
                    Drinking
                  </label>
                  <select
                    value={vitals.drinking}
                    onChange={(e) => setVitals({ ...vitals, drinking: e.target.value })}
                    className="w-full px-3 py-3 rounded-[12px] border border-[#EAE7E2] bg-[#FFFFFF] text-[14px]"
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
                  <label className="block text-[13px] font-semibold text-[#525252] mb-1.5">
                    Smoking
                  </label>
                  <select
                    value={vitals.smoking}
                    onChange={(e) => setVitals({ ...vitals, smoking: e.target.value })}
                    className="w-full px-3 py-3 rounded-[12px] border border-[#EAE7E2] bg-[#FFFFFF] text-[14px]"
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

              {/* Optional Work Section */}
              <div className="p-4 rounded-[12px] bg-[#F5F4F2] border border-[#EAE7E2] space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-semibold text-[#1A1A1A]">
                    Work (Optional)
                  </span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setWork({ jobTitle: '', company: '', isVisible: false })}
                      className="text-[12px] font-medium text-[#8A8A8A] hover:text-[#1A1A1A] cursor-pointer"
                    >
                      Skip for now
                    </button>
                    <button
                      type="button"
                      onClick={() => setWork((w) => ({ ...w, isVisible: !w.isVisible }))}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
                        work.isVisible
                          ? 'bg-[#67295F] text-[#FFFFFF]'
                          : 'bg-[#FFFFFF] text-[#525252] border border-[#EAE7E2]'
                      }`}
                    >
                      {work.isVisible ? 'Visible' : 'Hidden'}
                    </button>
                  </div>
                </div>
                <input
                  type="text"
                  placeholder="Job title (e.g. Product Designer)"
                  value={work.jobTitle}
                  onChange={(e) => setWork((w) => ({ ...w, jobTitle: e.target.value, isVisible: true }))}
                  className="w-full px-3 py-2.5 rounded-[10px] bg-[#FFFFFF] border border-[#EAE7E2] text-[14px]"
                />
                <input
                  type="text"
                  placeholder="Company (e.g. Figma)"
                  value={work.company}
                  onChange={(e) => setWork((w) => ({ ...w, company: e.target.value, isVisible: true }))}
                  className="w-full px-3 py-2.5 rounded-[10px] bg-[#FFFFFF] border border-[#EAE7E2] text-[14px]"
                />
              </div>

              {/* Optional Education Section */}
              <div className="p-4 rounded-[12px] bg-[#F5F4F2] border border-[#EAE7E2] space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-semibold text-[#1A1A1A]">
                    Education (Optional)
                  </span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setEducation({
                          degreeTitle: '',
                          institution: '',
                          highestDegreeLevel: 'NONE',
                          isVisible: false,
                        })
                      }
                      className="text-[12px] font-medium text-[#8A8A8A] hover:text-[#1A1A1A] cursor-pointer"
                    >
                      Skip for now
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setEducation((ed) => ({ ...ed, isVisible: !ed.isVisible }))
                      }
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
                        education.isVisible
                          ? 'bg-[#67295F] text-[#FFFFFF]'
                          : 'bg-[#FFFFFF] text-[#525252] border border-[#EAE7E2]'
                      }`}
                    >
                      {education.isVisible ? 'Visible' : 'Hidden'}
                    </button>
                  </div>
                </div>
                <input
                  type="text"
                  placeholder="Degree / Field (e.g. B.Tech, MBA)"
                  value={education.degreeTitle}
                  onChange={(e) =>
                    setEducation((ed) => ({ ...ed, degreeTitle: e.target.value, isVisible: true }))
                  }
                  className="w-full px-3 py-2.5 rounded-[10px] bg-[#FFFFFF] border border-[#EAE7E2] text-[14px]"
                />
                <input
                  type="text"
                  placeholder="University / College (e.g. IIT Bombay)"
                  value={education.institution}
                  onChange={(e) =>
                    setEducation((ed) => ({ ...ed, institution: e.target.value, isVisible: true }))
                  }
                  className="w-full px-3 py-2.5 rounded-[10px] bg-[#FFFFFF] border border-[#EAE7E2] text-[14px]"
                />
                <div>
                  <p className="text-[12px] text-[#8A8A8A] mb-1.5">
                    Highest education level
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {EDUCATION_LEVELS.map((lvl) => {
                      const active = education.highestDegreeLevel === lvl.value;
                      return (
                        <button
                          key={lvl.value}
                          type="button"
                          onClick={() =>
                            setEducation((ed) => ({
                              ...ed,
                              highestDegreeLevel: active ? 'NONE' : lvl.value,
                            }))
                          }
                          className={`px-3 py-1.5 rounded-full text-[12px] font-medium border cursor-pointer ${
                            active
                              ? 'bg-[#67295F] text-[#FFFFFF] border-[#67295F]'
                              : 'bg-[#FFFFFF] text-[#525252] border-[#EAE7E2]'
                          }`}
                        >
                          {lvl.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[13px] font-semibold text-[#525252] mb-1.5">
                    Ethnicity
                  </label>
                  <select
                    value={vitals.ethnicity}
                    onChange={(e) => setVitals({ ...vitals, ethnicity: e.target.value })}
                    className="w-full px-3 py-3 rounded-[12px] border border-[#EAE7E2] bg-[#FFFFFF] text-[14px]"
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
                  <label className="block text-[13px] font-semibold text-[#525252] mb-1.5">
                    Religion
                  </label>
                  <select
                    value={vitals.religion}
                    onChange={(e) => setVitals({ ...vitals, religion: e.target.value })}
                    className="w-full px-3 py-3 rounded-[12px] border border-[#EAE7E2] bg-[#FFFFFF] text-[14px]"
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

          {step === 3 && (
            <div className="space-y-4">
              {prompts.map((prompt, index) => (
                <div
                  key={index}
                  className="p-4 rounded-[12px] bg-[#F5F4F2] border border-[#EAE7E2] space-y-2.5"
                >
                  <select
                    value={prompt.question}
                    onChange={(e) => {
                      const updated = [...prompts];
                      updated[index] = { ...updated[index], question: e.target.value };
                      setPrompts(updated);
                    }}
                    className="w-full px-3 py-2 rounded-[10px] border border-[#EAE7E2] bg-[#FFFFFF] text-[13px] font-semibold text-[#525252]"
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
                    className="w-full px-3 py-2 rounded-[10px] border border-[#EAE7E2] bg-[#FFFFFF] font-serif text-[20px] font-semibold leading-[1.25] text-[#1A1A1A] placeholder:text-[#8A8A8A] focus:outline-none focus:border-[#1A1A1A]"
                  />
                </div>
              ))}
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-2.5">
                {media.map((item, idx) => (
                  <div
                    key={idx}
                    className="relative aspect-[4/5] rounded-[12px] overflow-hidden border border-[#EAE7E2]"
                  >
                    <img
                      src={item.url}
                      alt={`Photo ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setMedia((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-[#1A1A1A]/75 text-[#FFFFFF] flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}

                {media.length < 6 && (
                  <label className="aspect-[4/5] rounded-[12px] border border-dashed border-[#8A8A8A] bg-[#F5F4F2] flex flex-col items-center justify-center gap-1 text-[#525252] hover:border-[#67295F] hover:text-[#67295F] cursor-pointer">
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
              <p className="text-[13px] text-[#8A8A8A]">
                {media.length} of 6 added · minimum 3 required
              </p>
            </div>
          )}
        </div>

        {/* Bottom Action Bar */}
        <div className="px-6 py-4 bg-[#FFFFFF] border-t border-[#EAE7E2] flex items-center justify-between shrink-0 safe-pb">
          {step > 1 ? (
            <motion.button
              type="button"
              whileTap={{ scale: 0.93 }}
              transition={SPRING_SNAPPY}
              onClick={() => setStep((s) => s - 1)}
              className="w-[44px] h-[44px] rounded-full border border-[#EAE7E2] flex items-center justify-center text-[#525252] hover:text-[#1A1A1A] cursor-pointer"
              aria-label="Back"
            >
              <ArrowLeft className="w-5 h-5" strokeWidth={1.75} />
            </motion.button>
          ) : (
            <span className="text-[12px] text-[#8A8A8A]">
              Your profile stays private until complete
            </span>
          )}

          <motion.button
            type="button"
            whileTap={{ scale: 0.93 }}
            transition={SPRING_SNAPPY}
            onClick={step < 4 ? handleNext : handleSubmit}
            disabled={submitting || uploading}
            className="w-[52px] h-[52px] rounded-full bg-[#67295F] hover:bg-[#511E4A] text-[#FFFFFF] flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
            aria-label={step < 4 ? 'Next step' : 'Complete onboarding'}
          >
            {step < 4 ? (
              <ArrowRight className="w-5 h-5" strokeWidth={2} />
            ) : (
              <Check className="w-5 h-5" strokeWidth={2} />
            )}
          </motion.button>
        </div>
      </div>
    </div>
  );
}
