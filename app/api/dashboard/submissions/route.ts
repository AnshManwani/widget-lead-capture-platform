import { NextRequest, NextResponse } from 'next/server';
import { authenticateRequest } from '@/lib/auth';
import { submissionsRepository } from '@/repositories/submissions.repository';

export async function GET(req: NextRequest) {
  const tenant = await authenticateRequest(req);
  if (!tenant) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const url = new URL(req.url);
  const widgetId = url.searchParams.get('widgetId') || undefined;
  const page = parseInt(url.searchParams.get('page') || '1', 10);
  const limit = parseInt(url.searchParams.get('limit') || '50', 10);
  const from = url.searchParams.get('from') || undefined;
  const to = url.searchParams.get('to') || undefined;

  try {
    const [data, stats] = await Promise.all([
      submissionsRepository.findByTenantId(tenant.id, {
        widgetId, page, limit, from, to,
      }),
      submissionsRepository.getStatsByTenantId(tenant.id),
    ]);

    // Parse JSON fields for response
    const submissions = data.submissions.map((s) => ({
      ...s,
      fields: safeJsonParse(s.fields),
      geo: safeJsonParse(s.geo),
    }));

    return NextResponse.json({
      submissions,
      pagination: {
        total: data.total,
        page: data.page,
        limit: data.limit,
        totalPages: Math.ceil(data.total / data.limit),
      },
      stats,
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

function safeJsonParse(raw: string | null): unknown {
  if (!raw) return null;
  try { return JSON.parse(raw); } catch { return raw; }
}
