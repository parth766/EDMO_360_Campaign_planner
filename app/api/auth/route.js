import { NextResponse } from 'next/server';
import { getSessionUser, getUserById, SESSION_COOKIE_NAME } from '@/lib/auth';
import { USERS } from '@/lib/constants';
import { getActiveProviderName } from '@/lib/generator';

export async function GET(request) {
  const currentUser = getSessionUser(request, { allowDefault: true });
  const response = NextResponse.json({
    user: currentUser,
    users: USERS,
    generatorProvider: getActiveProviderName(),
  });

  // Ensure the demo cookie is set on first visit so subsequent API calls are authenticated.
  if (!request.headers.get('cookie')?.includes(`${SESSION_COOKIE_NAME}=`) && currentUser) {
    response.cookies.set(SESSION_COOKIE_NAME, currentUser.id, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });
  }

  return response;
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const user = getUserById(body?.userId);
  if (!user) {
    return NextResponse.json({ error: 'Unknown demo user selected.' }, { status: 400 });
  }

  const response = NextResponse.json({
    user,
    generatorProvider: getActiveProviderName(),
  });
  response.cookies.set(SESSION_COOKIE_NAME, user.id, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
  return response;
}
