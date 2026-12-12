import {Camera, Loader2, User, X} from 'lucide-react';
import {type ChangeEvent, type FormEvent, useEffect, useState} from 'react';
import {
  OWNER_PROFILE_ID,
  compressAvatarFile,
  formatCompactCount,
  isProfileVerified,
} from '../data/socialSeed';
import type {FollowEdge, SocialProfile} from '../types/music';
import {VerifiedBadge} from './VerifiedBadge';

interface EditProfileModalProps {
  isOpen: boolean;
  profile: SocialProfile | null;
  onClose: () => void;
  onSave: (updates: {
    displayName: string;
    username: string;
    bio: string;
    photoUrl: string;
  }) => Promise<void>;
}

export function EditProfileModal({isOpen, profile, onClose, onSave}: EditProfileModalProps) {
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && profile) {
      setDisplayName(profile.displayName);
      setUsername(profile.username);
      setBio(profile.bio.slice(0, 256));
      setPhotoUrl(profile.photoUrl);
      setError(null);
    }
  }, [isOpen, profile]);

  if (!isOpen || !profile) return null;

  const isOwner = profile.uid === OWNER_PROFILE_ID || profile.isOwner;

  const handlePhotoSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressAvatarFile(file);
      setPhotoUrl(compressed);
      setError(null);
    } catch {
      setError('Could not load selected image. Try another JPG or PNG.');
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      setError('Display name cannot be empty.');
      return;
    }
    if (bio.length > 256) {
      setError('Bio cannot exceed 256 characters.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSave({
        displayName: displayName.trim().slice(0, 60),
        username: isOwner ? 'aybullo' : username.trim(),
        bio: bio.slice(0, 256),
        photoUrl,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/85 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Edit Profile"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-3xl border border-[#F5BE3F]/60 bg-[#0D0D0D] p-5 text-white gold-glow sm:rounded-2xl"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold tracking-wide text-white">EDIT PROFILE</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close edit profile"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-white/75 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Profile Pic Upload */}
          <div className="flex flex-col items-center">
            <label className="group relative cursor-pointer">
              <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-2 border-[#F5BE3F] bg-black">
                {photoUrl ? (
                  <img src={photoUrl} alt="Profile preview" className="h-full w-full object-cover object-top" />
                ) : (
                  <User className="h-10 w-10 text-[#F5BE3F]" />
                )}
              </div>
              <span className="absolute right-0 bottom-0 flex h-8 w-8 items-center justify-center rounded-full border border-black bg-[#F5BE3F] text-black shadow-md">
                <Camera className="h-4 w-4" />
              </span>
              <input type="file" accept="image/*" onChange={handlePhotoSelect} className="sr-only" />
            </label>
            <span className="mt-2 text-xs font-semibold text-[#F5BE3F]">
              Tap photo to upload / change
            </span>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-white/65">
              Display Name
            </label>
            <input
              type="text"
              value={displayName}
              maxLength={60}
              onChange={(e) => setDisplayName(e.target.value)}
              className="min-h-[42px] w-full rounded-xl border border-white/15 bg-black px-3 text-sm text-white focus:border-[#F5BE3F] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-white/65">
              Username {isOwner ? '(Fixed for Owner)' : ''}
            </label>
            <div className="flex items-center gap-1 rounded-xl border border-white/15 bg-black px-3">
              <span className="text-sm font-bold text-[#F5BE3F]">@</span>
              <input
                type="text"
                value={username}
                disabled={isOwner}
                maxLength={28}
                onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_.]/g, ''))}
                className="min-h-[42px] w-full bg-transparent text-sm text-white disabled:opacity-60 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-[11px] font-bold uppercase tracking-wider text-white/65">
                Bio
              </label>
              <span
                className={`font-mono-tabular text-[11px] font-bold ${
                  bio.length >= 256 ? 'text-[#FF2E4D]' : 'text-[#F5BE3F]'
                }`}
              >
                {bio.length}/256
              </span>
            </div>
            <textarea
              value={bio}
              rows={3}
              maxLength={256}
              onChange={(e) => {
                const next = e.target.value;
                if (next.length <= 256) {
                  setBio(next);
                } else {
                  setBio(next.slice(0, 256));
                }
              }}
              placeholder="Write something about yourself (max 256 characters)..."
              className="w-full rounded-xl border border-white/15 bg-black p-3 text-sm text-white placeholder-white/40 focus:border-[#F5BE3F] focus:outline-none"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs font-semibold text-[#FF7A8F]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#F5BE3F] px-4 py-2.5 text-xs font-extrabold tracking-wider text-black gold-btn-glow disabled:opacity-50"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{saving ? 'SAVING...' : 'SAVE PROFILE'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}

interface FollowListModalProps {
  isOpen: boolean;
  title: string;
  targetProfile: SocialProfile | null;
  kind: 'followers' | 'following';
  items: FollowEdge[];
  loading: boolean;
  onClose: () => void;
  onSelectProfile: (profileId: string) => void;
}

export function FollowListModal({
  isOpen,
  title,
  targetProfile,
  kind,
  items,
  loading,
  onClose,
  onSelectProfile,
}: FollowListModalProps) {
  if (!isOpen || !targetProfile) return null;

  const totalCount =
    kind === 'followers' ? targetProfile.followersCount : targetProfile.followingCount;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/85 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[80vh] w-full max-w-md flex-col rounded-t-3xl border border-[#F5BE3F]/60 bg-[#0D0D0D] p-5 text-white gold-glow sm:rounded-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <h2 className="text-base font-extrabold tracking-wide text-white">
              {title} ({formatCompactCount(totalCount)})
            </h2>
            <p className="text-xs text-white/60">@{targetProfile.username}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close list"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-white/75 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3 flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-8 text-xs font-semibold text-[#F5BE3F]">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Loading {kind}...</span>
            </div>
          ) : items.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm font-bold text-white/80">
                {targetProfile.isOwner && totalCount > 0
                  ? `${formatCompactCount(totalCount)} ${kind} on AYBULLO`
                  : `No ${kind} yet.`}
              </p>
              <p className="mt-1 text-xs text-white/50">
                {kind === 'followers'
                  ? 'Fans who follow this account will appear here.'
                  : 'Accounts followed by this profile will appear here.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.08]">
              {items.map((edge) => {
                const targetId = kind === 'followers' ? edge.actorUid : edge.targetUid;
                const verified = isProfileVerified({
                  uid: targetId,
                  isOwner: edge.isOwner,
                  followersCount: edge.followersCount,
                });
                return (
                  <button
                    key={`${targetId}-${edge.username}`}
                    type="button"
                    onClick={() => {
                      onClose();
                      onSelectProfile(targetId);
                    }}
                    className="flex w-full items-center gap-3 py-3 text-left transition hover:bg-white/[0.04]"
                  >
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#F5BE3F]/40 bg-black">
                      {edge.photoUrl ? (
                        <img
                          src={edge.photoUrl}
                          alt={edge.displayName}
                          className="h-full w-full object-cover object-top"
                        />
                      ) : (
                        <User className="h-5 w-5 text-[#F5BE3F]" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-1.5 truncate text-sm font-bold text-white">
                        <span className="truncate">{edge.displayName}</span>
                        {verified && <VerifiedBadge size="xs" />}
                      </p>
                      <p className="truncate text-xs text-white/60">@{edge.username}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
