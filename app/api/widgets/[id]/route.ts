import { NextRequest, NextResponse } from 'next/server';
import { authenticateRequest } from '@/lib/auth';
import { widgetsService } from '@/services/widgets.service';

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: RouteParams) {
  const tenant = await authenticateRequest(req);
  if (!tenant) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;
  const widget = await widgetsService.getWidget(id, tenant.id);
  if (!widget) {
    return NextResponse.json({ error: 'Widget not found' }, { status: 404 });
  }

  return NextResponse.json(widget);
}

export async function PATCH(req: NextRequest, { params }: RouteParams) {
  const tenant = await authenticateRequest(req);
  if (!tenant) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;

  try {
    const body = await req.json();
    const widget = await widgetsService.updateWidget(id, tenant.id, body);
    if (!widget) {
      return NextResponse.json({ error: 'Widget not found' }, { status: 404 });
    }
    return NextResponse.json(widget);
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Bad request';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest, { params }: RouteParams) {
  const tenant = await authenticateRequest(req);
  if (!tenant) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;
  const deleted = await widgetsService.deleteWidget(id, tenant.id);
  if (!deleted) {
    return NextResponse.json({ error: 'Widget not found' }, { status: 404 });
  }

  return NextResponse.json({ message: 'Widget deleted' });
}
