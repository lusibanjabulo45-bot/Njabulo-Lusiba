import {Loader2, MessageCircle, Send, Trash2, User, X} from 'lucide-react';
import {type FormEvent, useEffect, useState} from 'react';
import {isProfileVerified} from '../data/socialSeed';
import type {SocialProfile, Song, SongComment} from '../types/music';
import {deleteSongComment, fetchSongComments, postSongComment} from '../utils/socialService';
import {VerifiedBadge} from './VerifiedBadge';

interface CommentsDrawerProps {
  isOpen: boolean;
  song: Song | null;
  currentUserId: string | null;
  currentProfile: SocialProfile | null;
  isOwnerLoggedIn: boolean;
  onRequireLogin: (reason: string) => void;
  onOpenProfile: (profileId: string) => void;
  onClose: () => void;
}

export function CommentsDrawer({
  isOpen,
  song,
  currentUserId,
  currentProfile,
  isOwnerLoggedIn,
  onRequireLogin,
  onOpenProfile,
  onClose,
}: CommentsDrawerProps) {
  const [comments, setComments] = useState<SongComment[]>([]);
  const [loading, setLoading] = useState(false);
  const [posting, setPosting] = useState(false);
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !song) return;
    setLoading(true);
    setError(null);
    fetchSongComments(song.id)
      .then((list) => setComments(list))
      .catch(() => setError('Could not load comments right now.'))
      .finally(() => setLoading(false));
  }, [isOpen, song]);

  if (!isOpen || !song) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!currentUserId || !currentProfile) {
      onRequireLogin('Please login or sign up to comment on songs.');
      return;
    }
    const clean = text.trim();
    if (!clean) return;
    if (clean.length > 256) return;

    setPosting(true);
    setError(null);
    try {
      const created = await postSongComment(song.id, currentUserId, currentProfile, clean);
      setComments((prev) => [created, ...prev]);
      setText('');
    } catch {
      setError('Could not post comment. Please try again.');
    } finally {
      setPosting(false);
    }
  };

  const handleDelete = async (commentId: string) => {
    try {
      await deleteSongComment(song.id, commentId);
      setComments((prev) => prev.filter((c) => c.commentId !== commentId));
    } catch {
      setError('Could not delete comment.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/85 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Comments for ${song.title}`}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[84vh] w-full max-w-md flex-col rounded-t-3xl border border-[#F5BE3F]/60 bg-[#0D0D0D] p-5 text-white gold-glow sm:rounded-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="min-w-0 flex-1 pr-2">
            <h2 className="flex items-center gap-1.5 text-base font-extrabold text-white">
              <MessageCircle className="h-4 w-4 text-[#F5BE3F]" />
              <span>COMMENTS ({comments.length})</span>
            </h2>
            <p className="truncate text-xs text-[#F5BE3F]">{song.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close comments"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 text-white/75 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Comments List */}
        <div className="my-3 flex-1 space-y-3 overflow-y-auto pr-1">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-8 text-xs font-semibold text-[#F5BE3F]">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Loading comments...</span>
            </div>
          ) : comments.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm font-bold text-white/80">No comments yet</p>
              <p className="mt-1 text-xs text-white/50">Be the first fan to drop a comment.</p>
            </div>
          ) : (
            comments.map((comment) => {
              const verified = isProfileVerified({
                isOwner: comment.authorIsOwner,
                followersCount: comment.authorFollowersCount,
                uid: comment.authorUid,
              });
              const canDelete =
                currentUserId === comment.authorUid || isOwnerLoggedIn;
              const targetProfileId = comment.authorIsOwner ? 'aybullo-owner' : comment.authorUid;

              return (
                <div
                  key={comment.commentId}
                  className="flex items-start gap-3 rounded-xl border border-white/10 bg-black/70 p-3"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenProfile(targetProfileId);
                    }}
                    className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#F5BE3F]/40 bg-black"
                  >
                    {comment.authorPhotoUrl ? (
                      <img
                        src={comment.authorPhotoUrl}
                        alt={comment.authorName}
                        className="h-full w-full object-cover object-top"
                      />
                    ) : (
                      <User className="h-4 w-4 text-[#F5BE3F]" />
                    )}
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenProfile(targetProfileId);
                        }}
                        className="flex min-w-0 items-center gap-1 text-left"
                      >
                        <span className="truncate text-xs font-extrabold text-white">
                          {comment.authorName}
                        </span>
                        {verified && <VerifiedBadge size="xs" />}
                        <span className="truncate text-[11px] text-white/50">
                          @{comment.authorUsername}
                        </span>
                      </button>

                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => handleDelete(comment.commentId)}
                          aria-label="Delete comment"
                          className="shrink-0 text-white/40 hover:text-[#FF2E4D]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    <p className="mt-1 break-words text-sm text-white/85">{comment.text}</p>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Post Form */}
        {currentUserId ? (
          <form onSubmit={handleSubmit} className="border-t border-white/10 pt-3">
            <div className="mb-1 flex items-center justify-between text-[11px]">
              <span className="font-semibold text-white/55">
                Commenting as @{currentProfile?.username ?? 'fan'}
              </span>
              <span
                className={`font-mono-tabular font-bold ${
                  text.length >= 256 ? 'text-[#FF2E4D]' : 'text-[#F5BE3F]'
                }`}
              >
                {text.length}/256
              </span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={text}
                maxLength={256}
                onChange={(e) => {
                  const val = e.target.value;
                  setText(val.length <= 256 ? val : val.slice(0, 256));
                }}
                placeholder="Write a comment..."
                className="min-h-[42px] flex-1 rounded-xl border border-white/15 bg-black px-3 text-sm text-white placeholder-white/40 focus:border-[#F5BE3F] focus:outline-none"
              />
              <button
                type="submit"
                disabled={posting || !text.trim()}
                aria-label="Send comment"
                className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl bg-[#F5BE3F] text-black disabled:opacity-45"
              >
                {posting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </button>
            </div>
            {error && <p className="mt-1.5 text-xs text-[#FF7A8F]">{error}</p>}
          </form>
        ) : (
          <button
            type="button"
            onClick={() => onRequireLogin('Login to post comments on AYBULLO songs.')}
            className="min-h-[44px] w-full rounded-xl bg-[#F5BE3F] px-4 py-2.5 text-xs font-extrabold tracking-wider text-black gold-btn-glow"
          >
            LOGIN TO COMMENT
          </button>
        )}
      </div>
    </div>
  );
}
