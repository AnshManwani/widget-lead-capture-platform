import { widgetsRepository, type CreateWidgetData, type UpdateWidgetData } from '@/repositories/widgets.repository';

const VALID_TYPES = ['popover', 'signup', 'cta'];
const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';

function parseJsonField(raw: string | null): Record<string, unknown> | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export const widgetsService = {
  async createWidget(data: CreateWidgetData) {
    // Validate type
    if (!VALID_TYPES.includes(data.type)) {
      throw new Error(`Invalid widget type. Must be one of: ${VALID_TYPES.join(', ')}`);
    }

    // Validate config structure
    if (!data.config || typeof data.config !== 'object') {
      throw new Error('Widget config must be a valid object');
    }

    const widget = await widgetsRepository.create(data);

    return {
      ...widget,
      config: parseJsonField(widget.config),
      targetingRules: parseJsonField(widget.targetingRules),
      embedSnippet: this.generateEmbedSnippet(widget.id),
    };
  },

  async getWidget(id: string, tenantId: string) {
    const widget = await widgetsRepository.findByIdAndTenant(id, tenantId);
    if (!widget) return null;

    return {
      ...widget,
      config: parseJsonField(widget.config),
      targetingRules: parseJsonField(widget.targetingRules),
      embedSnippet: this.generateEmbedSnippet(widget.id),
    };
  },

  async listWidgets(tenantId: string) {
    const widgets = await widgetsRepository.findByTenantId(tenantId);
    return widgets.map((w) => ({
      ...w,
      config: parseJsonField(w.config),
      targetingRules: parseJsonField(w.targetingRules),
      embedSnippet: this.generateEmbedSnippet(w.id),
    }));
  },

  async updateWidget(id: string, tenantId: string, data: UpdateWidgetData) {
    if (data.type && !VALID_TYPES.includes(data.type)) {
      throw new Error(`Invalid widget type. Must be one of: ${VALID_TYPES.join(', ')}`);
    }

    try {
      const widget = await widgetsRepository.update(id, tenantId, data);
      return {
        ...widget,
        config: parseJsonField(widget.config),
        targetingRules: parseJsonField(widget.targetingRules),
        embedSnippet: this.generateEmbedSnippet(widget.id),
      };
    } catch {
      return null;
    }
  },

  async deleteWidget(id: string, tenantId: string) {
    try {
      await widgetsRepository.delete(id, tenantId);
      return true;
    } catch {
      return false;
    }
  },

  /** Get public config for rendering — strips internal fields */
  async getPublicConfig(id: string) {
    const widget = await widgetsRepository.findById(id);
    if (!widget) return null;

    return {
      id: widget.id,
      type: widget.type,
      config: parseJsonField(widget.config),
      targetingRules: parseJsonField(widget.targetingRules),
      version: widget.version,
    };
  },

  generateEmbedSnippet(widgetId: string): string {
    return `<script src="${BASE_URL}/widget.js" data-widget-id="${widgetId}" async></script>`;
  },
};
