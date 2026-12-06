import { useState } from 'react';

export default function LikeBottomSheet({ candidate, itemType, item, onCancel, onSend }) {
  const [comment, setComment] = useState('');
  const [sending, setSending] = useState(false);

  if (!item) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      await onSend(comment);
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-[430px] bg-[#FFFEFD] rounded-t-[24px] p-6 pb-8 transition-transform duration-200 ease-out"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="text-[13px] font-semibold text-[#7A7A7A] mb-3">
          Like {candidate.name}&apos;s {itemType === 'PROMPT' ? 'prompt' : 'photo'}
        </p>

        {/* Preview of exact photo or prompt card tapped */}
        {itemType === 'PROMPT' ? (
          <div className="p-4 rounded-[14px] bg-[#F7F5F2] border border-[#E6E2DC] mb-4">
            <p className="text-[12px] font-semibold text-[#484848]">{item.question}</p>
            <p className="font-serif text-[20px] leading-[1.28] text-[#1A1A1A] mt-1.5">
              {item.answer}
            </p>
          </div>
        ) : (
          <div className="mb-4 rounded-[14px] overflow-hidden border border-[#E6E2DC] max-h-[220px]">
            <img src={item.url} alt="Liked item" className="w-full h-[200px] object-cover" />
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="text"
            maxLength={300}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Add a comment..."
            autoFocus
            className="w-full px-4 py-3 rounded-[12px] bg-[#F7F5F2] border border-[#E6E2DC] focus:border-[#1A1A1A] focus:outline-none text-[15px] text-[#1A1A1A] placeholder:text-[#7A7A7A]"
          />

          <button
            type="submit"
            disabled={sending}
            className="w-full h-[48px] rounded-full bg-[#67295F] hover:bg-[#521F4B] active:scale-[0.99] text-[#FFFEFD] text-[15px] font-semibold transition duration-150 cursor-pointer disabled:opacity-50"
          >
            {sending ? 'Sending...' : 'Send Like'}
          </button>

          <button
            type="button"
            onClick={onCancel}
            className="w-full py-2 text-[14px] font-medium text-[#7A7A7A] hover:text-[#1A1A1A] cursor-pointer"
          >
            Cancel
          </button>
        </form>
      </div>
    </div>
  );
}
