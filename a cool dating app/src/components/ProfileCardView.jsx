import {
  Baby,
  Cigarette,
  Globe,
  GraduationCap,
  Heart,
  HeartHandshake,
  Sparkles,
  Wine,
} from 'lucide-react';
import {
  formatFamilyPlans,
  formatGender,
  formatHabit,
  formatHeight,
  formatIntention,
  getAgeFromDob,
} from '../utils/formatters';

function HeartFab({ onClick, label }) {
  if (!onClick) return null;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label || 'Like item'}
      className="absolute bottom-3 right-3 w-[42px] h-[42px] rounded-full bg-[#FFFEFD] text-[#67295F] border border-[#E6E2DC] shadow-sm flex items-center justify-center hover:bg-[#F4ECF3] active:scale-95 transition duration-150 cursor-pointer"
    >
      <Heart className="w-5 h-5" strokeWidth={1.75} />
    </button>
  );
}

function PhotoCard({ photo, onLike }) {
  if (!photo) return null;
  return (
    <div className="relative rounded-[14px] overflow-hidden border border-[#E6E2DC] bg-[#EFECE8]">
      <img
        src={photo.url}
        alt="Profile"
        className="w-full aspect-[4/5] object-cover block"
      />
      <HeartFab onClick={onLike ? () => onLike('MEDIA', photo) : null} label="Like photo" />
    </div>
  );
}

function PromptCard({ prompt, onLike }) {
  if (!prompt) return null;
  return (
    <div className="relative bg-[#FFFEFD] p-6 pb-14 rounded-[14px] border border-[#E6E2DC]">
      <p className="text-[13px] font-semibold text-[#484848]">{prompt.question}</p>
      <p className="font-serif text-[24px] leading-[1.28] tracking-[-0.015em] text-[#1A1A1A] mt-3">
        {prompt.answer}
      </p>
      <HeartFab onClick={onLike ? () => onLike('PROMPT', prompt) : null} label="Like prompt" />
    </div>
  );
}

export default function ProfileCardView({ profile, onLikeItem }) {
  if (!profile) return null;

  const age = getAgeFromDob(profile.dob);
  const photos = profile.media || [];
  const prompts = profile.prompts || [];
  const vitals = profile.vitals || {};

  const topStripItems = [
    age ? `${age}` : null,
    formatHeight(vitals.heightCm),
    profile.location?.city || (profile.distanceKm != null ? `${profile.distanceKm} km away` : null),
    formatGender(profile.gender),
  ].filter(Boolean);

  const stackedVitals = [
    { icon: HeartHandshake, value: formatIntention(vitals.datingIntention) },
    { icon: Baby, value: formatFamilyPlans(vitals.familyPlans) },
    { icon: Wine, value: vitals.drinking ? `Drinks: ${formatHabit(vitals.drinking)}` : null },
    { icon: Cigarette, value: vitals.smoking ? `Smokes: ${formatHabit(vitals.smoking)}` : null },
    { icon: GraduationCap, value: vitals.education },
    { icon: Globe, value: vitals.ethnicity },
    { icon: Sparkles, value: vitals.religion },
  ].filter((row) => row.value);

  return (
    <div className="space-y-[14px]">
      {/* Photo 1 */}
      <PhotoCard photo={photos[0]} onLike={onLikeItem} />

      {/* Vitals Strip Card */}
      {(topStripItems.length > 0 || stackedVitals.length > 0) && (
        <div className="bg-[#FFFEFD] rounded-[14px] border border-[#E6E2DC] overflow-hidden">
          {topStripItems.length > 0 && (
            <div className="flex items-center overflow-x-auto no-scrollbar px-4 py-3.5 border-b border-[#E6E2DC]">
              {topStripItems.map((item, idx) => (
                <div
                  key={idx}
                  className={`shrink-0 text-[14px] font-medium text-[#1A1A1A] ${
                    idx > 0 ? 'pl-3 ml-3 border-l border-[#E6E2DC]' : ''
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
                key={idx}
                className={`flex items-center gap-3 px-4 py-3 text-[14px] font-medium text-[#484848] ${
                  idx > 0 ? 'border-t border-[#E6E2DC]' : ''
                }`}
              >
                <Icon className="w-4 h-4 text-[#484848] shrink-0" strokeWidth={1.75} />
                <span>{row.value}</span>
              </div>
            );
          })}
        </div>
      )}

      {/* Prompt 1 -> Photo 2 -> Prompt 2 -> Photo 3 -> Photo 4 -> Prompt 3 -> Photos 5-6 */}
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
