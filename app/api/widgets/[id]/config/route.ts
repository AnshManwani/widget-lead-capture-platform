import { NextRequest } from 'next/server';
import { widgetsService } from '@/services/widgets.service';
import { corsJson, handleCorsOptions } from '@/lib/cors';

type RouteParams = { params: Promise<{ id: string }> };

export async function OPTIONS() {
  return handleCorsOptions();
}

export async function GET(req: NextRequest, { params }: RouteParams) {
  const { id } = await params;
  const config = await widgetsService.getPublicConfig(id);

  if (!config) {
    return corsJson({ error: 'Widget not found' }, 404);
  }

  const response = corsJson(config);
  // Cache headers — CDN-friendly
  response.headers.set('Cache-Control', 'public, max-age=300, s-maxage=600');
  response.headers.set('ETag', `"v${config.version}"`);

  // Check If-None-Match for conditional requests
  const ifNoneMatch = req.headers.get('if-none-match');
  if (ifNoneMatch === `"v${config.version}"`) {
    return new Response(null, {
      status: 304,
      headers: {
        'ETag': `"v${config.version}"`,
        'Cache-Control': 'public, max-age=300, s-maxage=600',
        'Access-Control-Allow-Origin': '*',
      },
    });
  }

  return response;
}
