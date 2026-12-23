import {Camera, Loader2, User, X} from 'lucide-react';
import {type ChangeEvent, type FormEvent, useEffect, useRef, useState} from 'react';
import {OWNER_PROFILE_ID, formatCompactCount} from '../data/socialSeed';
import type {FollowEdge, SocialProfile} from '../types/music';
import {AudiomackCropModal, type CropConfirmResult} from './AudiomackCropModal';

interface EditProfileModalProps {
  isOpen: boolean;
  profile: SocialProfile | null;
  bannerUrl?: string;
  hdAvatarUrl?: string | null;
  hdBannerUrl?: string | null;
  onClose: () => void;
  onSave: (updates: {
    displayName: string;
    username: string;
    bio: string;
    photoUrl: string;
    bannerUrl?: string;
    hdAvatarBlob?: Blob | null;
    hdBannerBlob?: Blob | null;
  }) => Promise<void>;
}

export function EditProfileModal({
  isOpen,
  profile,
  bannerUrl: initialBannerUrl = '',
  hdAvatarUrl = null,
  hdBannerUrl = null,
  onClose,
  onSave,
}: EditProfileModalProps) {
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState('');
  const [bannerUrl, setBannerUrl] = useState('');
  const [pendingAvatarBlob, setPendingAvatarBlob] = useState<Blob | null>(null);
  const [pendingBannerBlob, setPendingBannerBlob] = useState<Blob | null>(null);
  const tempPreviewUrlsRef = useRef<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cropState, setCropState] = useState<{
    file: File;
    shape: 'circle' | 'banner';
  } | null>(null);

  useEffect(() => {
    if (isOpen && profile) {
      setDisplayName(profile.displayName);
      setUsername(profile.username);
      setBio(profile.bio.slice(0, 256));
      setPhotoUrl(profile.photoUrl);
      setPhotoPreviewUrl(hdAvatarUrl || profile.photoUrl);
      setBannerUrl(hdBannerUrl || initialBannerUrl);
      setPendingAvatarBlob(null);
      setPendingBannerBlob(null);
      setError(null);
      setCropState(null);
    }
    if (!isOpen && tempPreviewUrlsRef.current.length > 0) {
      for (const u of tempPreviewUrlsRef.current) {
        URL.revokeObjectURL(u);
      }
      tempPreviewUrlsRef.current = [];
    }
  }, [hdAvatarUrl, hdBannerUrl, initialBannerUrl, isOpen, profile]);

  if (!isOpen || !profile) return null;

  const isOwner = profile.uid === OWNER_PROFILE_ID || profile.isOwner;

  const openCropForFile = (file: File, shape: 'circle' | 'banner') => {
    setCropState({file, shape});
    setError(null);
  };

  const handlePhotoSelect = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    openCropForFile(file, 'circle');
  };

  const handleBannerSelect = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    openCropForFile(file, 'banner');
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
        bannerUrl: pendingBannerBlob ? undefined : bannerUrl,
        hdAvatarBlob: pendingAvatarBlob,
        hdBannerBlob: pendingBannerBlob,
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
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Edit Profile"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-[24px] bg-black p-5 text-white sm:rounded-[24px]"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-[20px] font-black uppercase tracking-wide text-white">
            EDIT PROFILE
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close edit profile"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1C1C1E] text-white transition hover:bg-[#2C2C2E] active:scale-95"
          >
            <X className="h-[18px] w-[18px]" strokeWidth={2.4} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          {/* Banner Photo Upload Row */}
          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-[14px] border border-[#2A2A2A] bg-[#1A1A1A] p-3">
            <div className="min-w-0 flex-1">
              <p className="text-[12px] font-bold uppercase tracking-wider text-[#8E8E93]">
                Banner Photo
              </p>
              <p className="mt-0.5 text-[13px] font-medium text-white">
                {bannerUrl ? 'Tap to change banner' : 'Tap to upload banner'}
              </p>
            </div>
            <div className="relative h-12 w-24 shrink-0 overflow-hidden rounded-[10px] bg-gradient-to-b from-[#2A2008] to-black">
              {bannerUrl && (
                <img src={bannerUrl} alt="Banner preview" className="h-full w-full object-cover" />
              )}
              <span className="absolute right-1 bottom-1 flex h-6 w-6 items-center justify-center rounded-full bg-[#FFC107] text-black">
                <Camera className="h-3.5 w-3.5" strokeWidth={2.4} />
              </span>
            </div>
            <input type="file" accept="image/*" onChange={handleBannerSelect} className="sr-only" />
          </label>

          {/* Profile Photo Upload Row */}
          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-[14px] border border-[#2A2A2A] bg-[#1A1A1A] p-3">
            <div className="min-w-0 flex-1">
              <p className="text-[12px] font-bold uppercase tracking-wider text-[#8E8E93]">
                Profile Photo
              </p>
              <p className="mt-0.5 text-[13px] font-medium text-white">
                {photoUrl ? 'Tap to change photo' : 'Tap to upload photo'}
              </p>
            </div>
            <div className="relative h-12 w-12 shrink-0">
              <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full border-2 border-[#FFC107] bg-black">
                {photoPreviewUrl ? (
                  <img
                    src={photoPreviewUrl}
                    alt="Profile preview"
                    className="h-full w-full object-cover object-top"
                  />
                ) : (
                  <User className="h-6 w-6 text-[#8E8E93]" />
                )}
              </div>
              <span className="absolute -right-0.5 -bottom-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#FFC107] text-black">
                <Camera className="h-3 w-3" strokeWidth={2.4} />
              </span>
            </div>
            <input type="file" accept="image/*" onChange={handlePhotoSelect} className="sr-only" />
          </label>

          <div>
            <label className="mb-1.5 block text-[12px] font-bold uppercase tracking-wider text-[#8E8E93]">
              Display Name
            </label>
            <input
              type="text"
              value={displayName}
              maxLength={60}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-[14px] border border-[#2A2A2A] bg-[#1A1A1A] p-4 text-[15px] text-white placeholder-[#71717A] focus:border-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[12px] font-bold uppercase tracking-wider text-[#8E8E93]">
              Username {isOwner ? '(Fixed)' : ''}
            </label>
            <div className="flex items-center rounded-[14px] border border-[#2A2A2A] bg-[#1A1A1A] px-4">
              <span className="text-[15px] font-semibold text-[#FFC107]">@</span>
              <input
                type="text"
                value={username}
                disabled={isOwner}
                maxLength={28}
                onChange={(e) =>
                  setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_.]/g, ''))
                }
                className="w-full bg-transparent py-4 pl-1 text-[15px] text-white disabled:opacity-60 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-[12px] font-bold uppercase tracking-wider text-[#8E8E93]">
                Bio
              </label>
              <span
                className={`font-mono-tabular text-[12px] font-semibold ${
                  bio.length >= 256 ? 'text-[#FF4D4F]' : 'text-[#8E8E93]'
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
                setBio(next.length <= 256 ? next : next.slice(0, 256));
              }}
              placeholder="Write something about yourself..."
              className="w-full rounded-[14px] border border-[#2A2A2A] bg-[#1A1A1A] p-4 text-[15px] text-white placeholder-[#71717A] focus:border-white focus:outline-none"
            />
          </div>

          {error && (
            <p role="alert" className="text-[13px] font-semibold text-[#FF4D4F]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[14px] bg-white px-4 py-3 text-[14px] font-black uppercase tracking-wider text-black transition hover:bg-white/90 active:scale-[0.99] disabled:opacity-50"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{saving ? 'SAVING...' : 'SAVE PROFILE'}</span>
          </button>
        </form>
      </div>

      <AudiomackCropModal
        isOpen={Boolean(cropState)}
        file={cropState?.file ?? null}
        shape={cropState?.shape ?? 'circle'}
        onCancel={() => setCropState(null)}
        onConfirm={(result: CropConfirmResult) => {
          tempPreviewUrlsRef.current.push(result.hdObjectUrl);
          if (cropState?.shape === 'banner') {
            setBannerUrl(result.hdObjectUrl);
            setPendingBannerBlob(result.hdBlob);
          } else {
            setPhotoPreviewUrl(result.hdObjectUrl);
            setPhotoUrl(result.syncDataUrl);
            setPendingAvatarBlob(result.hdBlob);
          }
          setCropState(null);
        }}
      />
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
  myFollowingIds?: Set<string>;
  myFollowerIds?: Set<string>;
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
  myFollowingIds,
  myFollowerIds,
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
                  ? `${formatCompactCount(totalCount)} ${kind} on SibaTune`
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
                const isFollowingTarget = Boolean(myFollowingIds?.has(targetId));
                const followsMe = Boolean(myFollowerIds?.has(targetId));
                const statusBadge =
                  isFollowingTarget && followsMe
                    ? 'FRIENDS ✓'
                    : followsMe
                      ? 'Follows You'
                      : isFollowingTarget
                        ? 'FOLLOWING'
                        : null;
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
                      </p>
                      <p className="truncate text-xs text-white/60">@{edge.username}</p>
                    </div>
                    {statusBadge && (
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          isFollowingTarget && followsMe
                            ? 'border border-[#FFD700]/60 bg-black text-[#FFD700]'
                            : followsMe
                              ? 'bg-[#FFD700]/15 text-[#FFD700] border border-[#FFD700]/40'
                              : 'border border-white/20 text-white/70'
                        }`}
                      >
                        {statusBadge}
                      </span>
                    )}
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
