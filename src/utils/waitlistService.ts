export interface WaitlistState {
  counts: Record<string, number>;
  notifiedIds: Set<string>;
}

export async function fetchWaitlistState(uid: string | null | undefined): Promise<WaitlistState> {
  const query = uid ? `?uid=${encodeURIComponent(uid)}` : '';
  const res = await fetch(`/api/upcoming/waitlist${query}`, {cache: 'no-store'});
  if (!res.ok) {
    throw new Error('Could not load waitlist');
  }
  const data = (await res.json()) as {
    counts?: Record<string, number>;
    notifiedIds?: string[];
  };
  return {
    counts: data.counts && typeof data.counts === 'object' ? data.counts : {},
    notifiedIds: new Set(Array.isArray(data.notifiedIds) ? data.notifiedIds : []),
  };
}

export async function toggleWaitlistNotify(
  itemId: string,
  uid: string,
): Promise<{itemId: string; count: number; notified: boolean}> {
  const res = await fetch('/api/upcoming/notify', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({itemId, uid}),
  });
  if (!res.ok) {
    throw new Error('Could not update notification reminder');
  }
  return (await res.json()) as {itemId: string; count: number; notified: boolean};
}
