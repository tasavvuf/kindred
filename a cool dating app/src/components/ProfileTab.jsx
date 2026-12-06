import { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  GripVertical,
  HelpCircle,
  LogOut,
  Mic,
  Pencil,
  Plus,
  Settings,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { authClient } from '../lib/auth-client';
import { apiFetch } from '../lib/api';
import { disconnectSocket } from '../lib/socket';
import { SPRING_SNAPPY } from '../lib/motion';
import {
  DATING_INTENTIONS,
  EDUCATION_LEVELS,
  ETHNICITY_OPTIONS,
  FAMILY_PLANS,
  FUN_PROMPTS,
  RELIGION_OPTIONS,
  YES_SOMETIMES_NO,
} from '../constants/profileOptions';
import ProfileCardView from './ProfileCardView';
import PreferencesDrawer from './PreferencesDrawer';
import WhatWorksGrid from './WhatWorksGrid';
import VaulSheet from './VaulSheet';
import LocationMapPicker from './LocationMapPicker';

const VOICE_PROMPTS = [
  'My best travel story in 20 seconds...',
  'The hill I will gladly die on...',
  'What a Sunday morning with me sounds like...',
  'An unpopular opinion I secretly stand by...',
];

function VisibilityToggle({ field, hiddenFields, onToggle }) {
  const visible = !hiddenFields.includes(field);
  return (
    <button
      type="button"
      onClick={() => onToggle(field)}
      className="flex items-center gap-2 text-[12px] font-medium text-[#525252] cursor-pointer"
    >
      <span>Visible on profile</span>
      <span
        className={`relative inline-flex h-[20px] w-[36px] rounded-full transition-colors ${
          visible ? 'bg-[#67295F]' : 'bg-[#D6D2CC]'
        }`}
      >
        <span
          className={`inline-block h-[16px] w-[16px] rounded-full bg-[#FFFFFF] transition-transform mt-[2px] ${
            visible ? 'translate-x-[18px]' : 'translate-x-[2px]'
          }`}
        />
      </span>
    </button>
  );
}

export default function ProfileTab({ user, profile, onProfileUpdate }) {
  const [subView, setSubView] = useState('main'); // 'main' | 'edit' | 'whatWorks' | 'settings' | 'help'
  const [previewOpen, setPreviewOpen] = useState(false);
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);

  // Voice prompt state
  const [voiceQuestion, setVoiceQuestion] = useState(
    profile?.voicePrompt?.question || VOICE_PROMPTS[0]
  );
  const [voiceAudioUrl, setVoiceAudioUrl] = useState(
    profile?.voicePrompt?.audioUrl || ''
  );
  const [voicePublicId, setVoicePublicId] = useState(
    profile?.voicePrompt?.publicId || ''
  );
  const [voiceDuration, setVoiceDuration] = useState(
    profile?.voicePrompt?.durationSec || 18
  );
  const [uploadingAudio, setUploadingAudio] = useState(false);
  const [voiceError, setVoiceError] = useState('');
  const [savingVoice, setSavingVoice] = useState(false);

  // Edit profile draft state
  const [draft, setDraft] = useState(() => ({
    name: profile?.name || '',
    location: profile?.location || { type: 'Point', coordinates: [0, 0], displayName: '' },
    work: {
      jobTitle: profile?.work?.jobTitle || '',
      company: profile?.work?.company || '',
      isVisible: profile?.work?.isVisible ?? true,
    },
    education: {
      degreeTitle: profile?.education?.degreeTitle || '',
      institution: profile?.education?.institution || '',
      highestDegreeLevel: profile?.education?.highestDegreeLevel || 'NONE',
      isVisible: profile?.education?.isVisible ?? true,
    },
    vitals: { ...(profile?.vitals || {}) },
    prompts: profile?.prompts?.length ? profile.prompts.map((p) => ({ ...p })) : [],
    media: profile?.media?.length ? profile.media.map((m) => ({ ...m })) : [],
    hiddenFields: [...(profile?.hiddenFields || [])],
  }));
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [dragIdx, setDragIdx] = useState(null);
  const [dragOverIdx, setDragOverIdx] = useState(null);

  const reorderMedia = (fromIdx, toIdx) => {
    if (
      fromIdx === null ||
      toIdx === null ||
      fromIdx === toIdx ||
      toIdx < 0 ||
      toIdx >= draft.media.length
    ) {
      return;
    }
    setDraft((prev) => {
      const next = [...prev.media];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return { ...prev, media: next };
    });
  };

  const handleSignOut = async () => {
    disconnectSocket();
    await authClient.signOut();
  };

  const toggleVisibility = (field) => {
    setDraft((prev) => {
      const exists = prev.hiddenFields.includes(field);
      return {
        ...prev,
        hiddenFields: exists
          ? prev.hiddenFields.filter((f) => f !== field)
          : [...prev.hiddenFields, field],
      };
    });
  };

  const handleAudioUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAudio(true);
    setVoiceError('');
    try {
      const sig = await apiFetch('/api/upload/signature', { method: 'POST' });
      const fd = new FormData();
      fd.append('file', file);
      fd.append('api_key', sig.apiKey);
      fd.append('timestamp', sig.timestamp);
      fd.append('signature', sig.signature);
      fd.append('folder', sig.folder);
      const res = await fetch(
        `https://api.cloudinary.com/v1_1/${sig.cloudName}/video/upload`,
        { method: 'POST', body: fd }
      );
      const d = await res.json();
      if (!res.ok) throw new Error(d.error?.message || 'Audio upload failed');
      setVoiceAudioUrl(d.secure_url);
      setVoicePublicId(d.public_id);
      if (d.duration) setVoiceDuration(Math.min(30, Math.max(3, Math.round(d.duration))));
    } catch (err) {
      setVoiceError(err.message || 'Audio upload failed');
    } finally {
      setUploadingAudio(false);
      e.target.value = '';
    }
  };

  const handleSaveVoicePrompt = async () => {
    setSavingVoice(true);
    setVoiceError('');
    try {
      const data = await apiFetch('/api/profile/me', {
        method: 'PUT',
        body: JSON.stringify({
          voicePrompt: {
            question: voiceQuestion,
            audioUrl: voiceAudioUrl || undefined,
            publicId: voicePublicId || undefined,
            durationSec: voiceDuration,
          },
        }),
      });
      onProfileUpdate(data.profile);
      setVoiceOpen(false);
    } catch (err) {
      setVoiceError(err.message || 'Could not save voice prompt');
    } finally {
      setSavingVoice(false);
    }
  };

  const handleEditPhotoUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length || draft.media.length + files.length > 6) return;
    setUploadingPhoto(true);
    setEditError('');
    try {
      const sig = await apiFetch('/api/upload/signature', { method: 'POST' });
      const uploaded = [];
      for (const file of files) {
        const fd = new FormData();
        fd.append('file', file);
        fd.append('api_key', sig.apiKey);
        fd.append('timestamp', sig.timestamp);
        fd.append('signature', sig.signature);
        fd.append('folder', sig.folder);
        const res = await fetch(
          `https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`,
          { method: 'POST', body: fd }
        );
        const d = await res.json();
        if (!res.ok) throw new Error(d.error?.message || 'Upload failed');
        uploaded.push({ url: d.secure_url, publicId: d.public_id, mediaType: 'IMAGE' });
      }
      setDraft((p) => ({ ...p, media: [...p.media, ...uploaded] }));
    } catch (err) {
      setEditError(err.message);
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const handleSaveEdit = async () => {
    if (draft.media.length < 3 || draft.media.length > 6) {
      setEditError('Please keep between 3 and 6 photos on your profile.');
      return;
    }
    setSavingEdit(true);
    setEditError('');
    try {
      const data = await apiFetch('/api/profile/me', {
        method: 'PUT',
        body: JSON.stringify({
          name: draft.name,
          location: draft.location,
          work: draft.work,
          education: draft.education,
          vitals: draft.vitals,
          prompts: draft.prompts,
          media: draft.media.map((m, idx) => ({ ...m, position: idx })),
          hiddenFields: draft.hiddenFields,
        }),
      });
      onProfileUpdate(data.profile);
      setSubView('main');
    } catch (err) {
      setEditError(err.message || 'Could not save profile');
    } finally {
      setSavingEdit(false);
    }
  };

  // Sub-view: What Works 2x2 Grid
  if (subView === 'whatWorks') {
    return (
      <div className="h-full overflow-y-auto bg-[#FFFFFF]">
        <div className="max-w-[460px] mx-auto pb-24">
          <header className="sticky top-0 z-10 h-[56px] px-4 bg-[#FFFFFF] border-b border-[#EAE7E2] flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSubView('main')}
              className="w-10 h-10 rounded-full hover:bg-[#F5F4F2] flex items-center justify-center cursor-pointer"
              aria-label="Back"
            >
              <ArrowLeft className="w-5 h-5" strokeWidth={1.75} />
            </button>
            <h1 className="font-serif text-[22px] font-semibold text-[#1A1A1A]">
              What Works
            </h1>
          </header>

          <div className="p-4 space-y-4">
            <p className="text-[14px] text-[#525252] leading-[1.5]">
              Research-backed ways to make your profile feel unmistakably like you.
            </p>
            <WhatWorksGrid />
          </div>
        </div>
      </div>
    );
  }

  // Sub-view: Edit Profile (Photos & Prompts, My Virtues, My Vitals, My Vices)
  if (subView === 'edit') {
    return (
      <div className="h-full overflow-y-auto bg-[#F5F4F2]">
        <div className="max-w-[460px] mx-auto pb-28">
          <header className="sticky top-0 z-10 h-[56px] px-4 bg-[#FFFFFF] border-b border-[#EAE7E2] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSubView('main')}
                className="w-10 h-10 rounded-full hover:bg-[#F5F4F2] flex items-center justify-center cursor-pointer"
                aria-label="Back"
              >
                <ArrowLeft className="w-5 h-5" strokeWidth={1.75} />
              </button>
              <h1 className="font-serif text-[22px] font-semibold text-[#1A1A1A]">
                Edit Profile
              </h1>
            </div>
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              transition={SPRING_SNAPPY}
              onClick={handleSaveEdit}
              disabled={savingEdit}
              className="px-4 h-9 rounded-full bg-[#67295F] text-[#FFFFFF] text-[13px] font-semibold cursor-pointer disabled:opacity-50"
            >
              {savingEdit ? 'Saving...' : 'Done'}
            </motion.button>
          </header>

          <div className="p-4 space-y-5">
            {editError && (
              <div className="p-3 rounded-[12px] bg-[#F3EDF5] text-[#D45847] text-[13px]">
                {editError}
              </div>
            )}

            {/* 1. Photos & Prompts */}
            <section className="bg-[#FFFFFF] rounded-[14px] border border-[#EAE7E2] p-4 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-[13px] font-bold uppercase tracking-wider text-[#8A8A8A]">
                  Photos &amp; Prompts
                </h2>
                <span className="text-[11px] font-medium text-[#8A8A8A]">
                  Drag to reorder · {draft.media.length}/6 (min 3)
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {draft.media.map((m, idx) => (
                  <div
                    key={m.url + idx}
                    draggable
                    onDragStart={() => setDragIdx(idx)}
                    onDragOver={(e) => {
                      e.preventDefault();
                      if (dragOverIdx !== idx) setDragOverIdx(idx);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      reorderMedia(dragIdx, idx);
                      setDragIdx(null);
                      setDragOverIdx(null);
                    }}
                    onDragEnd={() => {
                      setDragIdx(null);
                      setDragOverIdx(null);
                    }}
                    className={`relative aspect-[4/5] rounded-[10px] overflow-hidden border transition-all cursor-grab active:cursor-grabbing ${
                      dragOverIdx === idx && dragIdx !== idx
                        ? 'border-[#67295F] ring-2 ring-[#67295F]'
                        : dragIdx === idx
                          ? 'opacity-60 border-[#1A1A1A]'
                          : 'border-[#EAE7E2]'
                    }`}
                  >
                    <img
                      src={m.url}
                      alt={`Photo ${idx + 1}`}
                      draggable={false}
                      className="w-full h-full object-cover select-none"
                    />

                    {/* Main badge / drag handle */}
                    <div className="absolute top-1 left-1 flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-[#1A1A1A]/75 text-[#FFFFFF] text-[10px] font-semibold">
                      <GripVertical className="w-2.5 h-2.5" />
                      <span>{idx === 0 ? 'Main' : idx + 1}</span>
                    </div>

                    {/* Remove button (locked at minimum 3 photos) */}
                    {draft.media.length > 3 && (
                      <button
                        type="button"
                        aria-label={`Remove photo ${idx + 1}`}
                        onClick={() =>
                          setDraft((p) => ({
                            ...p,
                            media: p.media.filter((_, i) => i !== idx),
                          }))
                        }
                        className="absolute top-1 right-1 w-6 h-6 rounded-full bg-[#1A1A1A]/75 text-[#FFFFFF] flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {/* Touch/keyboard reorder arrows */}
                    <div className="absolute bottom-1 inset-x-1 flex items-center justify-between">
                      {idx > 0 ? (
                        <button
                          type="button"
                          aria-label="Move photo earlier"
                          onClick={() => reorderMedia(idx, idx - 1)}
                          className="w-6 h-6 rounded-full bg-[#FFFFFF]/90 text-[#1A1A1A] flex items-center justify-center cursor-pointer"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <span />
                      )}
                      {idx < draft.media.length - 1 && (
                        <button
                          type="button"
                          aria-label="Move photo later"
                          onClick={() => reorderMedia(idx, idx + 1)}
                          className="w-6 h-6 rounded-full bg-[#FFFFFF]/90 text-[#1A1A1A] flex items-center justify-center cursor-pointer"
                        >
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                {draft.media.length < 6 && (
                  <label className="aspect-[4/5] rounded-[10px] border border-dashed border-[#8A8A8A] flex flex-col items-center justify-center text-[#525252] cursor-pointer">
                    <Plus className="w-5 h-5" />
                    <span className="text-[11px] font-semibold mt-1">
                      {uploadingPhoto ? '...' : 'Add'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      disabled={uploadingPhoto}
                      onChange={handleEditPhotoUpload}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              <div className="space-y-3 pt-2">
                {draft.prompts.map((p, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-[12px] bg-[#F5F4F2] border border-[#EAE7E2] space-y-2"
                  >
                    <select
                      value={p.question}
                      onChange={(e) => {
                        const next = [...draft.prompts];
                        next[idx] = { ...next[idx], question: e.target.value };
                        setDraft((d) => ({ ...d, prompts: next }));
                      }}
                      className="w-full text-[13px] font-semibold text-[#525252] bg-transparent focus:outline-none"
                    >
                      {FUN_PROMPTS.map((q) => (
                        <option key={q} value={q}>
                          {q}
                        </option>
                      ))}
                    </select>
                    <textarea
                      rows={2}
                      value={p.answer}
                      onChange={(e) => {
                        const next = [...draft.prompts];
                        next[idx] = { ...next[idx], answer: e.target.value };
                        setDraft((d) => ({ ...d, prompts: next }));
                      }}
                      className="w-full font-serif text-[18px] text-[#1A1A1A] bg-[#FFFFFF] rounded-[10px] p-2.5 border border-[#EAE7E2] focus:outline-none"
                    />
                  </div>
                ))}
              </div>
            </section>

            {/* 2. My Virtues */}
            <section className="bg-[#FFFFFF] rounded-[14px] border border-[#EAE7E2] divide-y divide-[#F0EDE8]">
              <div className="p-4">
                <h2 className="text-[13px] font-bold uppercase tracking-wider text-[#8A8A8A]">
                  My Virtues
                </h2>
              </div>

              <div className="p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-[14px] font-semibold text-[#1A1A1A]">
                    Work (Optional)
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((d) => ({
                        ...d,
                        work: { ...d.work, isVisible: !d.work.isVisible },
                      }))
                    }
                    className="flex items-center gap-2 text-[12px] font-medium text-[#525252] cursor-pointer"
                  >
                    <span>Visible on profile</span>
                    <span
                      className={`relative inline-flex h-[20px] w-[36px] rounded-full transition-colors ${
                        draft.work.isVisible ? 'bg-[#67295F]' : 'bg-[#D6D2CC]'
                      }`}
                    >
                      <span
                        className={`inline-block h-[16px] w-[16px] rounded-full bg-[#FFFFFF] transition-transform mt-[2px] ${
                          draft.work.isVisible ? 'translate-x-[18px]' : 'translate-x-[2px]'
                        }`}
                      />
                    </span>
                  </button>
                </div>
                <input
                  type="text"
                  placeholder="Job title (e.g. Product Designer)"
                  value={draft.work.jobTitle}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      work: { ...d.work, jobTitle: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 rounded-[10px] bg-[#F5F4F2] text-[14px]"
                />
                <input
                  type="text"
                  placeholder="Company (e.g. Figma)"
                  value={draft.work.company}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      work: { ...d.work, company: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 rounded-[10px] bg-[#F5F4F2] text-[14px]"
                />
              </div>

              <div className="p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-[14px] font-semibold text-[#1A1A1A]">
                    Education (Optional)
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((d) => ({
                        ...d,
                        education: { ...d.education, isVisible: !d.education.isVisible },
                      }))
                    }
                    className="flex items-center gap-2 text-[12px] font-medium text-[#525252] cursor-pointer"
                  >
                    <span>Visible on profile</span>
                    <span
                      className={`relative inline-flex h-[20px] w-[36px] rounded-full transition-colors ${
                        draft.education.isVisible ? 'bg-[#67295F]' : 'bg-[#D6D2CC]'
                      }`}
                    >
                      <span
                        className={`inline-block h-[16px] w-[16px] rounded-full bg-[#FFFFFF] transition-transform mt-[2px] ${
                          draft.education.isVisible ? 'translate-x-[18px]' : 'translate-x-[2px]'
                        }`}
                      />
                    </span>
                  </button>
                </div>
                <input
                  type="text"
                  placeholder="Degree / Field (e.g. B.Tech, MBA)"
                  value={draft.education.degreeTitle}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      education: { ...d.education, degreeTitle: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 rounded-[10px] bg-[#F5F4F2] text-[14px]"
                />
                <input
                  type="text"
                  placeholder="University / College (e.g. IIT Bombay)"
                  value={draft.education.institution}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      education: { ...d.education, institution: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 rounded-[10px] bg-[#F5F4F2] text-[14px]"
                />
                <div>
                  <p className="text-[12px] text-[#8A8A8A] mb-1.5">
                    Highest education level (used for filters)
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {EDUCATION_LEVELS.map((lvl) => {
                      const active = draft.education.highestDegreeLevel === lvl.value;
                      return (
                        <button
                          key={lvl.value}
                          type="button"
                          onClick={() =>
                            setDraft((d) => ({
                              ...d,
                              education: {
                                ...d.education,
                                highestDegreeLevel: active ? 'NONE' : lvl.value,
                              },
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

              <div className="p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[14px] font-semibold text-[#1A1A1A]">
                    Dating Intention
                  </label>
                  <VisibilityToggle
                    field="datingIntention"
                    hiddenFields={draft.hiddenFields}
                    onToggle={toggleVisibility}
                  />
                </div>
                <select
                  value={draft.vitals.datingIntention || ''}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      vitals: { ...d.vitals, datingIntention: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 rounded-[10px] bg-[#F5F4F2] text-[14px]"
                >
                  <option value="">Select</option>
                  {DATING_INTENTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[14px] font-semibold text-[#1A1A1A]">
                    Religion
                  </label>
                  <VisibilityToggle
                    field="religion"
                    hiddenFields={draft.hiddenFields}
                    onToggle={toggleVisibility}
                  />
                </div>
                <select
                  value={draft.vitals.religion || ''}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      vitals: { ...d.vitals, religion: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 rounded-[10px] bg-[#F5F4F2] text-[14px]"
                >
                  <option value="">Select</option>
                  {RELIGION_OPTIONS.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              </div>
            </section>

            {/* 3. My Vitals */}
            <section className="bg-[#FFFFFF] rounded-[14px] border border-[#EAE7E2] divide-y divide-[#F0EDE8]">
              <div className="p-4">
                <h2 className="text-[13px] font-bold uppercase tracking-wider text-[#8A8A8A]">
                  My Vitals &amp; Location
                </h2>
              </div>

              <div className="p-4 space-y-2">
                <label className="block text-[14px] font-semibold text-[#1A1A1A]">
                  Location
                </label>
                <LocationMapPicker
                  value={draft.location}
                  onChange={(loc) => setDraft((d) => ({ ...d, location: loc }))}
                />
              </div>

              <div className="p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[14px] font-semibold text-[#1A1A1A]">
                    Height ({draft.vitals.heightCm || 170} cm)
                  </label>
                  <VisibilityToggle
                    field="heightCm"
                    hiddenFields={draft.hiddenFields}
                    onToggle={toggleVisibility}
                  />
                </div>
                <input
                  type="range"
                  min={140}
                  max={215}
                  value={draft.vitals.heightCm || 170}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      vitals: { ...d.vitals, heightCm: Number(e.target.value) },
                    }))
                  }
                  className="w-full accent-[#67295F]"
                />
              </div>

              <div className="p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[14px] font-semibold text-[#1A1A1A]">
                    Hometown
                  </label>
                  <VisibilityToggle
                    field="hometown"
                    hiddenFields={draft.hiddenFields}
                    onToggle={toggleVisibility}
                  />
                </div>
                <input
                  type="text"
                  placeholder="Where did you grow up?"
                  value={draft.vitals.hometown || ''}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      vitals: { ...d.vitals, hometown: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 rounded-[10px] bg-[#F5F4F2] text-[14px]"
                />
              </div>

              <div className="p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[14px] font-semibold text-[#1A1A1A]">
                    Family Plans
                  </label>
                  <VisibilityToggle
                    field="familyPlans"
                    hiddenFields={draft.hiddenFields}
                    onToggle={toggleVisibility}
                  />
                </div>
                <select
                  value={draft.vitals.familyPlans || ''}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      vitals: { ...d.vitals, familyPlans: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 rounded-[10px] bg-[#F5F4F2] text-[14px]"
                >
                  <option value="">Select</option>
                  {FAMILY_PLANS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[14px] font-semibold text-[#1A1A1A]">
                    Ethnicity
                  </label>
                  <VisibilityToggle
                    field="ethnicity"
                    hiddenFields={draft.hiddenFields}
                    onToggle={toggleVisibility}
                  />
                </div>
                <select
                  value={draft.vitals.ethnicity || ''}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      vitals: { ...d.vitals, ethnicity: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 rounded-[10px] bg-[#F5F4F2] text-[14px]"
                >
                  <option value="">Select</option>
                  {ETHNICITY_OPTIONS.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              </div>
            </section>

            {/* 4. My Vices */}
            <section className="bg-[#FFFFFF] rounded-[14px] border border-[#EAE7E2] divide-y divide-[#F0EDE8]">
              <div className="p-4">
                <h2 className="text-[13px] font-bold uppercase tracking-wider text-[#8A8A8A]">
                  My Vices
                </h2>
              </div>

              <div className="p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[14px] font-semibold text-[#1A1A1A]">
                    Drinking
                  </label>
                  <VisibilityToggle
                    field="drinking"
                    hiddenFields={draft.hiddenFields}
                    onToggle={toggleVisibility}
                  />
                </div>
                <select
                  value={draft.vitals.drinking || ''}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      vitals: { ...d.vitals, drinking: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 rounded-[10px] bg-[#F5F4F2] text-[14px]"
                >
                  <option value="">Select</option>
                  {YES_SOMETIMES_NO.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[14px] font-semibold text-[#1A1A1A]">
                    Smoking
                  </label>
                  <VisibilityToggle
                    field="smoking"
                    hiddenFields={draft.hiddenFields}
                    onToggle={toggleVisibility}
                  />
                </div>
                <select
                  value={draft.vitals.smoking || ''}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      vitals: { ...d.vitals, smoking: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 rounded-[10px] bg-[#F5F4F2] text-[14px]"
                >
                  <option value="">Select</option>
                  {YES_SOMETIMES_NO.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
            </section>
          </div>
        </div>
      </div>
    );
  }

  // Sub-view: Settings or Help
  if (subView === 'settings' || subView === 'help') {
    return (
      <div className="h-full overflow-y-auto bg-[#F5F4F2]">
        <div className="max-w-[460px] mx-auto pb-24">
          <header className="h-[56px] px-4 bg-[#FFFFFF] border-b border-[#EAE7E2] flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSubView('main')}
              className="w-10 h-10 rounded-full hover:bg-[#F5F4F2] flex items-center justify-center cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" strokeWidth={1.75} />
            </button>
            <h1 className="font-serif text-[22px] font-semibold text-[#1A1A1A]">
              {subView === 'settings' ? 'Account Settings' : 'Help Centre'}
            </h1>
          </header>

          <div className="p-4 space-y-4">
            <div className="bg-[#FFFFFF] rounded-[14px] border border-[#EAE7E2] p-5 space-y-2 text-[14px] text-[#525252]">
              {subView === 'settings' ? (
                <>
                  <p>
                    <strong className="text-[#1A1A1A]">Email:</strong> {user.email}
                  </p>
                  <p className="text-[12px] text-[#8A8A8A]">User ID: {user.id}</p>
                </>
              ) : (
                <p className="leading-[1.5]">
                  Every preference, dealbreaker, and incoming like on Kindred is free. If you run into any issue, report a match from the chat menu or open an issue on GitHub.
                </p>
              )}
            </div>

            {subView === 'settings' && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                transition={SPRING_SNAPPY}
                onClick={handleSignOut}
                className="w-full h-[48px] rounded-full border border-[#D45847] text-[#D45847] bg-[#FFFFFF] text-[15px] font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </motion.button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Main Profile Hub
  const menuItems = [
    { icon: Pencil, label: 'Edit profile', onClick: () => setSubView('edit') },
    { icon: SlidersHorizontal, label: 'Dating preferences', onClick: () => setPrefsOpen(true) },
    { icon: Settings, label: 'Settings', onClick: () => setSubView('settings') },
    { icon: BookOpen, label: 'What Works', onClick: () => setSubView('whatWorks') },
    { icon: HelpCircle, label: 'Help Centre', onClick: () => setSubView('help') },
  ];

  return (
    <div className="h-full overflow-y-auto bg-[#F5F4F2]">
      <div className="max-w-[460px] mx-auto px-4 pt-6 pb-28 space-y-5">
        {/* Profile Header: 64px avatar, bold First Name, soft #CBE3DF Preview pill */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-16 h-16 rounded-full overflow-hidden border border-[#EAE7E2] bg-[#EAE7E2] shrink-0">
              {profile.media?.[0]?.url && (
                <img
                  src={profile.media[0].url}
                  alt={profile.name}
                  className="w-full h-full object-cover"
                />
              )}
            </div>
            <div className="min-w-0">
              <h1 className="text-[24px] font-bold text-[#1A1A1A] truncate">
                {profile.name}
              </h1>
              <p className="text-[13px] text-[#525252] truncate">
                {profile.location?.displayName || profile.location?.city || user.email}
              </p>
            </div>
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.93 }}
            transition={SPRING_SNAPPY}
            onClick={() => setPreviewOpen(true)}
            className="px-4 h-9 rounded-full bg-[#CBE3DF] text-[#1A1A1A] text-[13px] font-semibold shrink-0 cursor-pointer"
          >
            Preview
          </motion.button>
        </div>

        {/* #F3EDF5 Voice Prompt Hero Card */}
        <div className="bg-[#F3EDF5] rounded-[16px] border border-[#EAE7E2] p-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-[#FFFFFF] flex items-center justify-center text-[#67295F] shrink-0">
              <Mic className="w-5 h-5" strokeWidth={1.75} />
            </div>
            <div className="flex-1">
              <h2 className="text-[16px] font-bold text-[#1A1A1A]">
                {profile.voicePrompt?.question ? 'Your Voice Prompt' : 'Stand out with a Voice Prompt'}
              </h2>
              <p className="text-[13px] text-[#525252] mt-1 leading-[1.4]">
                {profile.voicePrompt?.question ||
                  'Add a quick 18-second voice note so matches can hear your personality.'}
              </p>
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                transition={SPRING_SNAPPY}
                onClick={() => setVoiceOpen(true)}
                className="mt-3.5 px-5 h-10 rounded-full bg-[#67295F] hover:bg-[#511E4A] text-[#FFFFFF] text-[13px] font-semibold cursor-pointer"
              >
                {profile.voicePrompt?.question ? 'Update Voice Prompt' : 'Add Voice Prompt'}
              </motion.button>
            </div>
          </div>
        </div>

        {/* Clean Hairline Menu */}
        <div className="bg-[#FFFFFF] rounded-[14px] border border-[#EAE7E2] divide-y divide-[#F0EDE8]">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <motion.button
                key={item.label}
                type="button"
                whileTap={{ scale: 0.99 }}
                transition={SPRING_SNAPPY}
                onClick={item.onClick}
                className="w-full px-4 py-4 flex items-center justify-between text-left hover:bg-[#F5F4F2]/60 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Icon className="w-[18px] h-[18px] text-[#525252]" strokeWidth={1.75} />
                  <span className="text-[15px] font-semibold text-[#1A1A1A]">
                    {item.label}
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-[#8A8A8A]" />
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Preview Profile Vaul Sheet */}
      <VaulSheet
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        title="Profile preview"
        description="See how your profile looks to others."
        maxHeight="max-h-[92dvh]"
      >
        <div className="px-4 pb-3 border-b border-[#EAE7E2] flex items-center justify-between shrink-0">
          <h2 className="font-serif text-[22px] font-semibold text-[#1A1A1A]">
            {profile.name}&apos;s Preview
          </h2>
          <button
            type="button"
            onClick={() => setPreviewOpen(false)}
            className="w-9 h-9 rounded-full hover:bg-[#F5F4F2] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-3.5 bg-[#F5F4F2]">
          <ProfileCardView profile={profile} />
        </div>
      </VaulSheet>

      {/* Voice Prompt Vaul Sheet */}
      <VaulSheet
        open={voiceOpen}
        onOpenChange={setVoiceOpen}
        title="Add Voice Prompt"
        description="Choose a voice prompt and upload an audio clip."
      >
        <div className="px-5 pb-6 pt-2 space-y-4 overflow-y-auto">
          <h2 className="font-serif text-[22px] font-semibold text-[#1A1A1A]">
            Choose a Voice Prompt
          </h2>
          {voiceError && (
            <div className="p-3 rounded-[12px] bg-[#F3EDF5] text-[#D45847] text-[13px]">
              {voiceError}
            </div>
          )}
          <div className="space-y-2">
            {VOICE_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => setVoiceQuestion(q)}
                className={`w-full text-left px-4 py-3 rounded-[12px] border text-[14px] font-medium cursor-pointer ${
                  voiceQuestion === q
                    ? 'border-[#1A1A1A] bg-[#F5F4F2] text-[#1A1A1A]'
                    : 'border-[#EAE7E2] bg-[#FFFFFF] text-[#525252]'
                }`}
              >
                {q}
              </button>
            ))}
          </div>

          <label className="w-full py-3 px-4 rounded-[12px] border border-dashed border-[#8A8A8A] bg-[#F5F4F2] flex items-center justify-between text-[13px] font-semibold text-[#525252] cursor-pointer">
            <span>
              {uploadingAudio
                ? 'Uploading audio to Cloudinary...'
                : voiceAudioUrl
                  ? 'Audio uploaded (tap to replace)'
                  : 'Upload audio clip (mp3, m4a, wav)'}
            </span>
            <Mic className="w-4 h-4 text-[#67295F]" />
            <input
              type="file"
              accept="audio/*"
              disabled={uploadingAudio}
              onChange={handleAudioUpload}
              className="hidden"
            />
          </label>

          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            transition={SPRING_SNAPPY}
            onClick={handleSaveVoicePrompt}
            disabled={savingVoice || uploadingAudio}
            className="w-full h-[48px] rounded-full bg-[#67295F] hover:bg-[#511E4A] text-[#FFFFFF] text-[15px] font-semibold cursor-pointer disabled:opacity-50"
          >
            {savingVoice ? 'Saving...' : 'Save Voice Prompt'}
          </motion.button>
        </div>
      </VaulSheet>

      {prefsOpen && (
        <PreferencesDrawer
          open={prefsOpen}
          profile={profile}
          onClose={() => setPrefsOpen(false)}
          onSaved={(preferences, feedFilters) =>
            onProfileUpdate({ ...profile, preferences, feedFilters })
          }
        />
      )}
    </div>
  );
}
