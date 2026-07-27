import prisma from '@/lib/prisma';

export interface CreateSubmissionData {
  widgetId: string;
  tenantId: string;
  fields: Record<string, unknown>;
  ipAddress?: string | null;
  geo?: Record<string, unknown> | null;
  status?: string;
  spamScore?: number;
}

export const submissionsRepository = {
  async create(data: CreateSubmissionData) {
    return prisma.submission.create({
      data: {
        widgetId: data.widgetId,
        tenantId: data.tenantId,
        fields: JSON.stringify(data.fields),
        ipAddress: data.ipAddress || null,
        geo: data.geo ? JSON.stringify(data.geo) : null,
        status: data.status || 'new',
        spamScore: data.spamScore || 0,
      },
    });
  },

  async findByTenantId(tenantId: string, options?: {
    widgetId?: string;
    page?: number;
    limit?: number;
    from?: string;
    to?: string;
  }) {
    const page = options?.page || 1;
    const limit = options?.limit || 50;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = { tenantId };
    if (options?.widgetId) where.widgetId = options.widgetId;
    if (options?.from || options?.to) {
      const createdAt: Record<string, Date> = {};
      if (options?.from) createdAt.gte = new Date(options.from);
      if (options?.to) createdAt.lte = new Date(options.to);
      where.createdAt = createdAt;
    }

    const [submissions, total] = await Promise.all([
      prisma.submission.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: { widget: { select: { name: true, type: true } } },
      }),
      prisma.submission.count({ where }),
    ]);

    return { submissions, total, page, limit };
  },

  async getStatsByTenantId(tenantId: string) {
    const [total, today, byWidget, recent] = await Promise.all([
      // Total count
      prisma.submission.count({ where: { tenantId } }),

      // Today's count
      prisma.submission.count({
        where: {
          tenantId,
          createdAt: { gte: new Date(new Date().setHours(0, 0, 0, 0)) },
        },
      }),

      // Count by widget
      prisma.submission.groupBy({
        by: ['widgetId'],
        where: { tenantId },
        _count: true,
      }),

      // Recent 30 days of submissions for time series
      prisma.submission.findMany({
        where: {
          tenantId,
          createdAt: {
            gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
          },
        },
        select: {
          createdAt: true,
          geo: true,
          status: true,
        },
      }),
    ]);

    // Compute geo stats from recent submissions
    const countryCounts: Record<string, number> = {};
    let spamCount = 0;
    const dailyCounts: Record<string, number> = {};

    for (const sub of recent) {
      // Country stats
      if (sub.geo) {
        try {
          const geo = JSON.parse(sub.geo);
          if (geo.country) {
            countryCounts[geo.country] = (countryCounts[geo.country] || 0) + 1;
          }
        } catch { /* ignore parse errors */ }
      }
      // Spam stats
      if (sub.status === 'spam') spamCount++;
      // Daily stats
      const day = sub.createdAt.toISOString().split('T')[0];
      dailyCounts[day] = (dailyCounts[day] || 0) + 1;
    }

    return {
      total,
      today,
      spamCount,
      byWidget,
      topCountries: Object.entries(countryCounts)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 10)
        .map(([country, count]) => ({ country, count })),
      dailyCounts,
    };
  },
};
