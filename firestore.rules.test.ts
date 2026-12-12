/**
 * Phase 0 Payload-First Security Test Suite Specification ("Dirty Dozen")
 * Verifies that all 12 adversarial payloads fail against firestore.rules constraints.
 */

export const DIRTY_DOZEN_PAYLOADS = [
  {
    name: '1. Shadow Field Injection (isVerified) on Profile Create',
    path: '/profiles/fan-uid-1',
    operation: 'create',
    payload: {
      uid: 'fan-uid-1',
      displayName: 'Fake Star',
      username: 'fakestar',
      bio: 'Hello',
      photoUrl: '',
      isOwner: false,
      isArtist: false,
      isVerified: true, // shadow ghost field rejected by keys().hasOnly()
      followersCount: 0,
      followingCount: 0,
      monthlyListeners: 0,
      totalPlays: 0,
      songsCount: 0,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '2. Follower Stat Forgery (>= 1000) on Profile Create',
    path: '/profiles/fan-uid-1',
    operation: 'create',
    payload: {
      uid: 'fan-uid-1',
      displayName: 'Stat Spoofer',
      username: 'statspoofer',
      bio: '',
      photoUrl: '',
      isOwner: false,
      isArtist: false,
      followersCount: 1500, // rejected: must start at 0
      followingCount: 0,
      monthlyListeners: 0,
      totalPlays: 0,
      songsCount: 0,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '3. Bio Overflow (> 256 characters)',
    path: '/profiles/fan-uid-1',
    operation: 'update',
    payload: {
      bio: 'a'.repeat(257), // rejected: bio.size() <= 256
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '4. Self-Inflation of Followers on Profile Update',
    path: '/profiles/fan-uid-1',
    operation: 'update',
    payload: {
      followersCount: 1000, // rejected: lacks existsAfter(/followers/...)
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '5. Cross-User Profile Modification',
    path: '/profiles/aybullo-owner',
    operation: 'update',
    actorUid: 'attacker-uid',
    payload: {
      displayName: 'Hacked Account',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '6. Unverified Email Spoof of Owner Account',
    path: '/profiles/aybullo-owner',
    operation: 'update',
    auth: {uid: 'attacker-uid', token: {email: 'lusibanjabulo45@gmail.com', email_verified: false}},
    payload: {
      bio: 'Spoofed bio',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '7. Cross-User Private PII Read Attempt',
    path: '/usersPrivate/victim-uid',
    operation: 'get',
    actorUid: 'attacker-uid',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '8. Orphan Follow Edge Without Atomic Following Doc',
    path: '/profiles/aybullo-owner/followers/attacker-uid',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '9. Self-Follow Attack',
    path: '/profiles/fan-uid-1/followers/fan-uid-1',
    operation: 'create',
    actorUid: 'fan-uid-1',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Comment Author Impersonation',
    path: '/songs/bablusiba-imali/comments/c1',
    operation: 'create',
    actorUid: 'attacker-uid',
    payload: {
      authorUid: 'aybullo-owner',
      text: 'Impersonated comment',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. Client-Side Timestamp Forgery',
    path: '/songs/bablusiba-imali/comments/c2',
    operation: 'create',
    payload: {
      createdAt: '2020-01-01T00:00:00Z', // rejected: createdAt == request.time
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. Document ID Poisoning',
    path: '/profiles/invalid..id..with$chars',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
] as const;
