export default function MatchCelebrationModal({ matchInfo, onClose, onGoToChat }) {
  if (!matchInfo) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 px-4">
      <div className="w-full max-w-[380px] bg-[#FFFEFD] rounded-[20px] border border-[#E6E2DC] p-7 text-center">
        <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#67295F]">
          Matched
        </p>
        <h2 className="font-serif text-[30px] leading-[1.2] text-[#1A1A1A] mt-2">
          It&apos;s a match with {matchInfo.name}
        </h2>

        {matchInfo.photoUrl && (
          <div className="w-24 h-24 rounded-full overflow-hidden border border-[#E6E2DC] mx-auto my-5">
            <img
              src={matchInfo.photoUrl}
              alt={matchInfo.name}
              className="w-full h-full object-cover"
            />
          </div>
        )}

        <p className="text-[14px] text-[#484848] mb-6">
          You both liked each other. Start the conversation while the moment is fresh.
        </p>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => onGoToChat(matchInfo.matchId)}
            className="w-full h-[48px] rounded-full bg-[#67295F] hover:bg-[#521F4B] text-[#FFFEFD] text-[15px] font-semibold transition cursor-pointer"
          >
            Send a message
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2 text-[14px] font-medium text-[#7A7A7A] hover:text-[#1A1A1A] cursor-pointer"
          >
            Keep browsing
          </button>
        </div>
      </div>
    </div>
  );
}
