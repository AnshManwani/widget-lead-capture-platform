import { widgetsRepository } from '@/repositories/widgets.repository';
import { submissionsRepository } from '@/repositories/submissions.repository';
import { enrichIP } from './enrichment.service';
import { checkRateLimit } from './rateLimit.service';
import { analyzeSpam } from './spamFilter.service';
import { fireSideEffects } from './sideEffect.service';

const MAX_PAYLOAD_SIZE = 10 * 1024; // 10KB

interface SubmissionInput {
  widgetId: string;
  fields: Record<string, unknown>;
  ip: string;
  timestamp?: number;
}

interface SubmissionResult {
  success: boolean;
  status: number;
  data?: Record<string, unknown>;
  error?: string;
}

export const submissionsService = {
  async processSubmission(input: SubmissionInput): Promise<SubmissionResult> {
    const { widgetId, fields, ip, timestamp } = input;

    // 1. Validate widgetId
    if (!widgetId) {
      return { success: false, status: 400, error: 'widgetId is required' };
    }

    // 2. Check payload size
    const payloadSize = JSON.stringify(fields).length;
    if (payloadSize > MAX_PAYLOAD_SIZE) {
      return { success: false, status: 413, error: 'Payload too large (max 10KB)' };
    }

    // 3. Look up widget
    const widget = await widgetsRepository.findById(widgetId);
    if (!widget) {
      return { success: false, status: 404, error: 'Widget not found' };
    }

    // 4. Validate required fields from widget config
    let widgetConfig: Record<string, unknown> = {};
    try {
      widgetConfig = JSON.parse(widget.config);
    } catch { /* use empty config */ }

    if (!fields.email || String(fields.email).trim() === '') {
      return {
        success: false,
        status: 400,
        error: 'Missing required field: email',
      };
    }

    const requiredFields = (widgetConfig.fields as Array<{ name: string; required?: boolean }>) || [];
    for (const field of requiredFields) {
      if (field.name === 'email') continue;
      if (field.required && (!fields[field.name] || String(fields[field.name]).trim() === '')) {
        return {
          success: false,
          status: 400,
          error: `Missing required field: ${field.name}`,
        };
      }
    }

    // 5. Rate limit
    const rateCheck = checkRateLimit(ip, widgetId);
    if (!rateCheck.allowed) {
      return {
        success: false,
        status: 429,
        error: 'Too many requests. Please try again later.',
      };
    }

    // 6. Spam filter
    const spamResult = analyzeSpam(fields, timestamp);

    // 7. Enrich IP
    const geo = await enrichIP(ip);

    // 8. Store submission
    const submission = await submissionsRepository.create({
      widgetId: widget.id,
      tenantId: widget.tenantId,
      fields,
      ipAddress: ip,
      geo,
      status: spamResult.isSpam ? 'spam' : 'new',
      spamScore: spamResult.score,
    });

    // 9. Fire side effects (non-blocking)
    const notifications = widgetConfig.notifications as { email?: string; webhookUrl?: string } | undefined;
    if (notifications) {
      // Don't await — fire and forget
      fireSideEffects(notifications, {
        submissionId: submission.id,
        widgetId: widget.id,
        fields,
        geo,
        createdAt: submission.createdAt,
      });
    }

    return {
      success: true,
      status: 201,
      data: {
        id: submission.id,
        status: submission.status,
        message: spamResult.isSpam
          ? 'Submission received (flagged for review)'
          : 'Submission received successfully',
      },
    };
  },
};
