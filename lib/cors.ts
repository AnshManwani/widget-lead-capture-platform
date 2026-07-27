import { NextResponse } from 'next/server';

/** CORS headers for public endpoints — intentionally permissive */
export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-Widget-Id, X-Submission-Timestamp',
  'Access-Control-Max-Age': '86400',
};

/** Handle OPTIONS preflight requests */
export function handleCorsOptions(): NextResponse {
  return new NextResponse(null, {
    status: 204,
    headers: corsHeaders,
  });
}

/** Add CORS headers to any response */
export function withCors(response: NextResponse): NextResponse {
  Object.entries(corsHeaders).forEach(([key, value]) => {
    response.headers.set(key, value);
  });
  return response;
}

/** Create a JSON response with CORS headers */
export function corsJson(data: unknown, status = 200): NextResponse {
  const response = NextResponse.json(data, { status });
  return withCors(response);
}
