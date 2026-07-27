import prisma from '@/lib/prisma';

export interface CreateWidgetData {
  tenantId: string;
  type: string;
  name: string;
  config: Record<string, unknown>;
  targetingRules?: Record<string, unknown> | null;
}

export interface UpdateWidgetData {
  type?: string;
  name?: string;
  config?: Record<string, unknown>;
  targetingRules?: Record<string, unknown> | null;
}

export const widgetsRepository = {
  async create(data: CreateWidgetData) {
    return prisma.widget.create({
      data: {
        tenantId: data.tenantId,
        type: data.type,
        name: data.name,
        config: JSON.stringify(data.config),
        targetingRules: data.targetingRules ? JSON.stringify(data.targetingRules) : null,
      },
    });
  },

  async findById(id: string) {
    return prisma.widget.findUnique({ where: { id } });
  },

  async findByIdAndTenant(id: string, tenantId: string) {
    return prisma.widget.findFirst({
      where: { id, tenantId },
    });
  },

  async findByTenantId(tenantId: string) {
    return prisma.widget.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
    });
  },

  async update(id: string, tenantId: string, data: UpdateWidgetData) {
    // Build update object, only include fields that are provided
    const updateData: Record<string, unknown> = {};
    if (data.type !== undefined) updateData.type = data.type;
    if (data.name !== undefined) updateData.name = data.name;
    if (data.config !== undefined) updateData.config = JSON.stringify(data.config);
    if (data.targetingRules !== undefined) {
      updateData.targetingRules = data.targetingRules
        ? JSON.stringify(data.targetingRules)
        : null;
    }
    // Bump version on any update for cache busting
    updateData.version = { increment: 1 };

    return prisma.widget.update({
      where: { id, tenantId },
      data: updateData,
    });
  },

  async delete(id: string, tenantId: string) {
    return prisma.widget.delete({
      where: { id, tenantId },
    });
  },
};
