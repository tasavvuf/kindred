import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  Baby,
  Briefcase,
  Cigarette,
  Globe,
  GraduationCap,
  Heart,
  HeartHandshake,
  Home,
  Pause,
  Play,
  Sparkles,
  Wine,
} from "lucide-react";
import { SPRING_BOUNCY, SPRING_SNAPPY } from "../lib/motion";
import {
  formatEducation,
  formatFamilyPlans,
  formatGender,
  formatHabit,
  formatHeight,
  formatIntention,
  formatWork,
  getAgeFromDob,
} from "../utils/formatters";

function HeartFab({ onClick, label }) {
  const [popped, setPopped] = useState(false);
  if (!onClick) return null;

  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.93 }}
      animate={popped ? { scale: [1, 1.22, 1] } : { scale: 1 }}
      transition={popped ? SPRING_BOUNCY : SPRING_SNAPPY}
      onClick={() => {
        setPopped(true);
        setTimeout(() => setPopped(false), 320);
        onClick();
      }}
      aria-label={label || "Like item"}
      className="absolute bottom-3 right-3 w-[44px] h-[44px] rounded-full bg-[#FFFFFF] border border-[#EAE7E2] shadow-[0_2px_10px_rgba(0,0,0,0.08)] flex items-center justify-center cursor-pointer"
    >
      <Heart
        className={`w-5 h-5 transition-colors ${
          popped ? "text-[#67295F] fill-[#67295F]" : "text-[#8E7478]"
        }`}
        strokeWidth={1.75}
      />
    </motion.button>
  );
}

function PhotoCard({ photo, onLike }) {
  if (!photo) return null;
  return (
    <div className="relative rounded-[12px] overflow-hidden border border-[#EAE7E2] bg-[#EAE7E2]">
      <img
        src={photo.url}
        alt="Profile"
        className="w-full aspect-[4/5] object-cover block"
      />
      <HeartFab
        onClick={onLike ? () => onLike("MEDIA", photo) : null}
        label="Like photo"
      />
    </div>
  );
}

function PromptCard({ prompt, onLike }) {
  if (!prompt) return null;
  return (
    <div className="relative bg-[#FFFFFF] p-6 pb-14 rounded-[12px] border border-[#EAE7E2]">
      <p className="text-[13px] font-semibold text-[#3A3A3A]">
        {prompt.question}
      </p>
      <p className="font-serif text-[25px] sm:text-[27px] font-semibold leading-[1.22] tracking-[-0.02em] text-[#1A1A1A] mt-3">
        {prompt.answer}
      </p>
      <HeartFab
        onClick={onLike ? () => onLike("PROMPT", prompt) : null}
        label="Like prompt"
      />
    </div>
  );
}

const WAVE_BARS = [
  14, 24, 18, 30, 22, 28, 16, 26, 20, 32, 18, 24, 14, 22, 16, 28, 18, 12,
];

function VoicePromptCard({ voicePrompt, onLike }) {
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef(null);

  useEffect(() => {
    if (!playing) {
      audioRef.current?.pause();
      return;
    }
    if (voicePrompt?.audioUrl && audioRef.current) {
      audioRef.current.play().catch(() => {});
      return;
    }
    const timer = setTimeout(() => setPlaying(false), 6000);
    return () => clearTimeout(timer);
  }, [playing, voicePrompt?.audioUrl]);

  if (!voicePrompt?.question) return null;

  return (
    <div className="relative bg-[#FFFFFF] p-6 pb-14 rounded-[12px] border border-[#EAE7E2]">
      <p className="text-[13px] font-semibold text-[#3A3A3A]">
        {voicePrompt.question}
      </p>

      {voicePrompt.audioUrl && (
        <audio
          ref={audioRef}
          src={voicePrompt.audioUrl}
          onEnded={() => setPlaying(false)}
          className="hidden"
        />
      )}

      <div className="mt-4 flex items-center gap-3.5 bg-[#F3EDF5] rounded-[12px] px-3.5 py-3">
        <motion.button
          type="button"
          whileTap={{ scale: 0.93 }}
          transition={SPRING_SNAPPY}
          onClick={() => setPlaying((p) => !p)}
          aria-label={playing ? "Pause voice prompt" : "Play voice prompt"}
          className="w-[44px] h-[44px] rounded-full bg-[#67295F] hover:bg-[#511E4A] text-[#FFFFFF] flex items-center justify-center shrink-0 cursor-pointer"
        >
          {playing ? (
            <Pause className="w-4 h-4" strokeWidth={2} />
          ) : (
            <Play className="w-4 h-4 ml-0.5" strokeWidth={2} />
          )}
        </motion.button>

        <div className="flex items-center gap-[3px] flex-1 h-9 overflow-hidden">
          {WAVE_BARS.map((height, idx) => (
            <motion.span
              key={idx}
              animate={
                playing
                  ? {
                      height: [
                        height * 0.5,
                        height,
                        height * 0.4,
                        height * 0.85,
                      ],
                    }
                  : { height }
              }
              transition={
                playing
                  ? {
                      repeat: Infinity,
                      duration: 0.7 + (idx % 4) * 0.12,
                      ease: "easeInOut",
                    }
                  : { duration: 0.2 }
              }
              className="w-[3px] rounded-full bg-[#67295F]"
              style={{ height }}
            />
          ))}
        </div>

        <span className="text-[12px] font-semibold text-[#67295F] tabular-nums shrink-0">
          0:{String(voicePrompt.durationSec || 18).padStart(2, "0")}
        </span>
      </div>

      <HeartFab
        onClick={
          onLike
            ? () =>
                onLike("VOICE_PROMPT", {
                  _id: undefined,
                  question: voicePrompt.question,
                  answer: "Voice note",
                })
            : null
        }
        label="Like voice prompt"
      />
    </div>
  );
}

export default function ProfileCardView({ profile, onLikeItem }) {
  if (!profile) return null;

  const age = getAgeFromDob(profile.dob);
  const photos = profile.media || [];
  const prompts = profile.prompts || [];
  const vitals = profile.vitals || {};
  const hidden = new Set(profile.hiddenFields || []);

  const topStripItems = [
    age ? `${age}` : null,
    formatGender(profile.gender),
    !hidden.has("heightCm") ? formatHeight(vitals.heightCm) : null,
    profile.location?.displayName ||
      profile.location?.city ||
      (profile.distanceKm != null ? `${profile.distanceKm} km away` : null),
  ].filter(Boolean);

  const beliefsValue = [
    !hidden.has("religion") ? vitals.religion : null,
    !hidden.has("politics") ? vitals.politics : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const workLabel = !hidden.has("work") ? formatWork(profile.work) : null;
  const educationLabel = !hidden.has("education")
    ? formatEducation(profile.education)
    : null;

  const stackedVitals = [
    {
      key: "work",
      icon: Briefcase,
      value: workLabel,
    },
    {
      key: "education",
      icon: GraduationCap,
      value: educationLabel,
    },
    { key: "beliefs", icon: Sparkles, value: beliefsValue || null },
    {
      key: "hometown",
      icon: Home,
      value: !hidden.has("hometown") ? vitals.hometown : null,
    },
    {
      key: "datingIntention",
      icon: HeartHandshake,
      value: !hidden.has("datingIntention")
        ? formatIntention(vitals.datingIntention)
        : null,
    },
    {
      key: "familyPlans",
      icon: Baby,
      value: !hidden.has("familyPlans")
        ? formatFamilyPlans(vitals.familyPlans)
        : null,
    },
    {
      key: "drinking",
      icon: Wine,
      value:
        !hidden.has("drinking") && vitals.drinking
          ? `Drinks: ${formatHabit(vitals.drinking)}`
          : null,
    },
    {
      key: "smoking",
      icon: Cigarette,
      value:
        !hidden.has("smoking") && vitals.smoking
          ? `Smokes: ${formatHabit(vitals.smoking)}`
          : null,
    },
    {
      key: "ethnicity",
      icon: Globe,
      value: !hidden.has("ethnicity") ? vitals.ethnicity : null,
    },
  ].filter((row) => row.value);

  return (
    <div className="space-y-3.5">
      {/* Photo 1 */}
      <PhotoCard photo={photos[0]} onLike={onLikeItem} />

      {/* Vitals Strip Card */}
      {(topStripItems.length > 0 || stackedVitals.length > 0) && (
        <div className="bg-[#FFFFFF] rounded-[12px] border border-[#EAE7E2] overflow-hidden">
          {topStripItems.length > 0 && (
            <div className="flex items-center overflow-x-auto scrollbar-none px-4 py-3.5 border-b border-[#F0EDE8]">
              {topStripItems.map((item, idx) => (
                <div
                  key={idx}
                  className={`shrink-0 text-[14px] font-medium text-[#1A1A1A] ${
                    idx > 0 ? "pl-3 ml-3 border-l border-[#EAE7E2]" : ""
                  }`}
                >
                  {item}
                </div>
              ))}
            </div>
          )}

          {stackedVitals.map((row, idx) => {
            const Icon = row.icon;
            return (
              <div
                key={row.key}
                className={`flex items-center gap-3 px-4 py-3 text-[14px] font-medium text-[#525252] ${
                  idx > 0 ? "border-t border-[#F0EDE8]" : ""
                }`}
              >
                <Icon
                  className="w-4 h-4 text-[#525252] shrink-0"
                  strokeWidth={1.75}
                />
                <span>{row.value}</span>
              </div>
            );
          })}
        </div>
      )}

      {/* Optional Voice Prompt */}
      <VoicePromptCard voicePrompt={profile.voicePrompt} onLike={onLikeItem} />

      {/* Alternating Rhythm */}
      <PromptCard prompt={prompts[0]} onLike={onLikeItem} />
      <PhotoCard photo={photos[1]} onLike={onLikeItem} />
      <PromptCard prompt={prompts[1]} onLike={onLikeItem} />
      <PhotoCard photo={photos[2]} onLike={onLikeItem} />
      <PhotoCard photo={photos[3]} onLike={onLikeItem} />
      <PromptCard prompt={prompts[2]} onLike={onLikeItem} />
      <PhotoCard photo={photos[4]} onLike={onLikeItem} />
      <PhotoCard photo={photos[5]} onLike={onLikeItem} />
    </div>
  );
}
