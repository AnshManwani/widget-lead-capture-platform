import { NextRequest, NextResponse } from 'next/server';
import { authenticateRequest } from '@/lib/auth';
import { widgetsService } from '@/services/widgets.service';

export async function POST(req: NextRequest) {
  const tenant = await authenticateRequest(req);
  if (!tenant) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { type, name, config, targetingRules } = body;

    if (!type || !name || !config) {
      return NextResponse.json(
        { error: 'type, name, and config are required' },
        { status: 400 }
      );
    }

    const widget = await widgetsService.createWidget({
      tenantId: tenant.id,
      type,
      name,
      config,
      targetingRules: targetingRules || null,
    });

    return NextResponse.json(widget, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function GET(req: NextRequest) {
  const tenant = await authenticateRequest(req);
  if (!tenant) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const widgets = await widgetsService.listWidgets(tenant.id);
    return NextResponse.json({ widgets });
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
