/**
 * Side effect service — fires email/webhook after submission.
 * Non-blocking: failures are logged but never propagated.
 */
import nodemailer from 'nodemailer';

interface SideEffectConfig {
  email?: string;
  webhookUrl?: string;
}

async function sendEmail(to: string, submission: Record<string, unknown>) {
  const host = process.env.SMTP_HOST;
  if (!host) {
    console.log('[SideEffect] SMTP not configured, skipping email');
    return;
  }

  const transporter = nodemailer.createTransport({
    host,
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  await transporter.sendMail({
    from: process.env.SMTP_USER || 'noreply@widget-platform.local',
    to,
    subject: 'New Widget Submission',
    text: `New submission received:\n\n${JSON.stringify(submission, null, 2)}`,
  });

  console.log(`[SideEffect] Email sent to ${to}`);
}

async function fireWebhook(url: string, payload: Record<string, unknown>) {
  const resp = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(5000),
  });

  if (!resp.ok) {
    throw new Error(`Webhook returned ${resp.status}`);
  }

  console.log(`[SideEffect] Webhook fired to ${url}`);
}

/**
 * Fire side effects for a submission. Never throws.
 */
export async function fireSideEffects(
  config: SideEffectConfig,
  submissionData: Record<string, unknown>
): Promise<void> {
  const tasks: Promise<void>[] = [];

  if (config.email) {
    tasks.push(
      sendEmail(config.email, submissionData).catch((err) => {
        console.error('[SideEffect] Email failed:', err instanceof Error ? err.message : err);
      })
    );
  }

  if (config.webhookUrl) {
    tasks.push(
      fireWebhook(config.webhookUrl, submissionData).catch((err) => {
        console.error('[SideEffect] Webhook failed:', err instanceof Error ? err.message : err);
      })
    );
  }

  // Fire all side effects concurrently, don't await in the request path
  // We do await here but since each task has its own catch, this never throws
  await Promise.allSettled(tasks);
}
