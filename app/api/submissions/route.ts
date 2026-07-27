import { NextRequest } from 'next/server';
import { submissionsService } from '@/services/submissions.service';
import { corsJson, handleCorsOptions } from '@/lib/cors';

export async function OPTIONS() {
  return handleCorsOptions();
}

export async function POST(req: NextRequest) {
  try {
    // Check content length
    const contentLength = req.headers.get('content-length');
    if (contentLength && parseInt(contentLength, 10) > 10240) {
      return corsJson({ error: 'Payload too large (max 10KB)' }, 413);
    }

    let body: Record<string, unknown>;
    try {
      body = await req.json();
    } catch {
      return corsJson({ error: 'Invalid JSON body' }, 400);
    }

    const { widgetId, fields, _timestamp } = body as {
      widgetId?: string;
      fields?: Record<string, unknown>;
      _timestamp?: number;
    };

    if (!widgetId || !fields || typeof fields !== 'object') {
      return corsJson(
        { error: 'widgetId and fields are required' },
        400
      );
    }

    // Extract client IP
    const forwarded = req.headers.get('x-forwarded-for');
    const ip = forwarded?.split(',')[0]?.trim() || '127.0.0.1';

    const result = await submissionsService.processSubmission({
      widgetId,
      fields,
      ip,
      timestamp: typeof _timestamp === 'number' ? _timestamp : undefined,
    });

    return corsJson(
      result.success ? result.data : { error: result.error },
      result.status
    );
  } catch (error) {
    console.error('Submission error:', error);
    return corsJson({ error: 'Internal server error' }, 500);
  }
}
