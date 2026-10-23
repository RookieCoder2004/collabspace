import { NextResponse } from 'next/server';

export function middleware() {
  // Auth is checked after client session hydration in the route layouts. Avoid
  // cookie-presence redirects here so expired cookies can recover via refresh.
  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|api).*)'],
};
