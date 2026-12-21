import { get, put } from '@vercel/blob';

interface StoredUserRecord {
  email: string;
  displayName: string;
  firstSeenAt: string;
  lastSeenAt: string;
  loginCount: number;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function toBlobPathname(email: string): string {
  const safe = Buffer.from(email, 'utf8').toString('base64url');
  return `users/${safe}.json`;
}

export async function POST(request: Request): Promise<Response> {
  try {
    const body = (await request.json()) as { email?: string; displayName?: string };
    const email = (body.email ?? '').trim().toLowerCase();

    if (!EMAIL_REGEX.test(email)) {
      return Response.json({ error: 'Invalid email address' }, { status: 400 });
    }

    const displayName = (body.displayName ?? '').trim() || 'Reviewer';
    const pathname = toBlobPathname(email);
    const nowIso = new Date().toISOString();

    let existing: StoredUserRecord | null = null;
    try {
      const res = await get(pathname, { access: 'private' });
      if (res && res.statusCode === 200 && res.stream) {
        const text = await new Response(res.stream).text();
        existing = JSON.parse(text) as StoredUserRecord;
      }
    } catch {
      // First time this email is logging in
      existing = null;
    }

    const record: StoredUserRecord = {
      email,
      displayName,
      firstSeenAt: existing?.firstSeenAt ?? nowIso,
      lastSeenAt: nowIso,
      loginCount: (existing?.loginCount ?? 0) + 1,
    };

    await put(pathname, JSON.stringify(record), {
      access: 'private',
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: 'application/json',
    });

    return Response.json({ ok: true });
  } catch (err) {
    console.error('[api/login] failed:', err);
    return Response.json({ error: 'Unable to record login' }, { status: 500 });
  }
}
