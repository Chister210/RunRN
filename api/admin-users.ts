import { get, list } from '@vercel/blob';
import { timingSafeEqual } from 'node:crypto';

interface StoredUserRecord {
  email: string;
  displayName: string;
  firstSeenAt: string;
  lastSeenAt: string;
  loginCount: number;
}

const ADMIN_EMAIL = 'chestergreg14@gmail.com';

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export async function GET(request: Request): Promise<Response> {
  const expectedSecret = process.env.ADMIN_SECRET;
  if (!expectedSecret) {
    return Response.json({ error: 'Admin secret is not configured on the server.' }, { status: 500 });
  }

  const providedEmail = (request.headers.get('x-admin-email') ?? '').trim().toLowerCase();
  const providedSecret = request.headers.get('x-admin-secret') ?? '';

  if (providedEmail !== ADMIN_EMAIL || !providedSecret || !safeEqual(providedSecret, expectedSecret)) {
    return Response.json({ error: 'Unauthorized: invalid admin email or passcode.' }, { status: 401 });
  }

  try {
    const blobs: Array<{ url: string; pathname: string }> = [];
    let cursor: string | undefined;

    do {
      const page = await list({ prefix: 'users/', cursor, limit: 1000 });
      for (const b of page.blobs) {
        if (b.pathname.endsWith('.json')) {
          blobs.push({ url: b.url, pathname: b.pathname });
        }
      }
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);

    const records = await Promise.all(
      blobs.map(async (b): Promise<StoredUserRecord | null> => {
        try {
          const res = await get(b.url, { access: 'private' });
          if (!res || res.statusCode !== 200 || !res.stream) return null;
          const text = await new Response(res.stream).text();
          return JSON.parse(text) as StoredUserRecord;
        } catch (err) {
          console.error('[api/admin-users] failed reading blob:', b.pathname, err);
          return null;
        }
      })
    );

    // Deduplicate by email in case both old percent-encoded and new base64url blobs exist
    const byEmail = new Map<string, StoredUserRecord>();
    for (const r of records) {
      if (!r) continue;
      const existing = byEmail.get(r.email);
      if (!existing) {
        byEmail.set(r.email, r);
      } else {
        byEmail.set(r.email, {
          email: r.email,
          displayName: r.lastSeenAt >= existing.lastSeenAt ? r.displayName : existing.displayName,
          firstSeenAt: r.firstSeenAt < existing.firstSeenAt ? r.firstSeenAt : existing.firstSeenAt,
          lastSeenAt: r.lastSeenAt > existing.lastSeenAt ? r.lastSeenAt : existing.lastSeenAt,
          loginCount: (existing.loginCount || 1) + (r.loginCount || 1),
        });
      }
    }

    const users = Array.from(byEmail.values()).sort(
      (a, b) => new Date(b.lastSeenAt).getTime() - new Date(a.lastSeenAt).getTime()
    );

    const totalLogins = users.reduce((sum, u) => sum + (u.loginCount || 1), 0);

    return Response.json(
      {
        totalUsers: users.length,
        totalLogins,
        users,
      },
      {
        headers: {
          'Cache-Control': 'no-store',
        },
      }
    );
  } catch (err) {
    console.error('[api/admin-users] failed:', err);
    return Response.json({ error: 'Failed to load student directory.' }, { status: 500 });
  }
}
