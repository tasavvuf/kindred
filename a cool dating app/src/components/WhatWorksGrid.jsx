import { useState } from 'react';
import { Camera, HeartHandshake, MessageSquare, Sparkles } from 'lucide-react';

const GUIDE_CARDS = [
  {
    title: 'Show the real you',
    subtitle: 'Clear portraits and candid hobbies get 3x more thoughtful likes.',
    img: '/assets/illus-guide-photos.png',
    fallback: Camera,
  },
  {
    title: 'Give them a hook',
    subtitle: 'Specific, playful prompt answers make starting a chat effortless.',
    img: '/assets/illus-guide-prompts.png',
    fallback: Sparkles,
  },
  {
    title: 'Match with intent',
    subtitle: 'Use free dealbreakers so every match shares your real-life goals.',
    img: '/assets/illus-guide-matching.png',
    fallback: HeartHandshake,
  },
  {
    title: 'Lead with curiosity',
    subtitle: 'Comment on a photo or prompt rather than sending a plain hello.',
    img: '/assets/illus-guide-convo.png',
    fallback: MessageSquare,
  },
];

function GuideCard({ item }) {
  const [imgErr, setImgErr] = useState(false);
  const FallbackIcon = item.fallback;

  return (
    <div className="bg-[#F7F7F7] rounded-[14px] p-4 border border-[#EAE7E2] flex flex-col justify-between min-h-[210px]">
      <div>
        <h3 className="text-[15px] font-bold text-[#1A1A1A] leading-[1.25]">
          {item.title}
        </h3>
        <p className="text-[12px] text-[#525252] mt-1.5 leading-[1.4] line-clamp-2">
          {item.subtitle}
        </p>
      </div>

      <div className="mt-3 h-24 flex items-end justify-center">
        {!imgErr ? (
          <img
            src={item.img}
            alt={item.title}
            onError={() => setImgErr(true)}
            className="max-h-24 w-auto object-contain mix-blend-multiply"
          />
        ) : (
          <div className="w-12 h-12 rounded-full bg-[#F3EDF5] flex items-center justify-center text-[#67295F]">
            <FallbackIcon className="w-5 h-5" strokeWidth={1.75} />
          </div>
        )}
      </div>
    </div>
  );
}

export default function WhatWorksGrid() {
  return (
    <div className="grid grid-cols-2 gap-3">
      {GUIDE_CARDS.map((item) => (
        <GuideCard key={item.title} item={item} />
      ))}
    </div>
  );
}
