export interface FollowRelation {
  isFollowing: boolean;
  followsMe: boolean;
  isMutual: boolean;
  label: 'FOLLOW' | 'FOLLOWING' | 'FOLLOW BACK' | 'FRIENDS ✓';
  showFollowsYouBadge: boolean;
}

export function getFollowRelation(
  targetUid: string,
  myFollowingIds: Set<string>,
  myFollowerIds: Set<string>,
): FollowRelation {
  const isFollowing = myFollowingIds.has(targetUid);
  const followsMe = myFollowerIds.has(targetUid);
  const isMutual = isFollowing && followsMe;

  if (isMutual) {
    return {
      isFollowing: true,
      followsMe: true,
      isMutual: true,
      label: 'FRIENDS ✓',
      showFollowsYouBadge: true,
    };
  }
  if (isFollowing) {
    return {
      isFollowing: true,
      followsMe: false,
      isMutual: false,
      label: 'FOLLOWING',
      showFollowsYouBadge: false,
    };
  }
  if (followsMe) {
    return {
      isFollowing: false,
      followsMe: true,
      isMutual: false,
      label: 'FOLLOW BACK',
      showFollowsYouBadge: true,
    };
  }
  return {
    isFollowing: false,
    followsMe: false,
    isMutual: false,
    label: 'FOLLOW',
    showFollowsYouBadge: false,
  };
}
