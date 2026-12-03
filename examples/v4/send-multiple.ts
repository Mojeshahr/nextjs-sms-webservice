/**
 * send-multiple - V4 route handler example.
 *
 * Copy this file to app/api/sms/send-multiple/route.ts.
 */

// docs:start
import { requireUser } from '@/lib/session';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Envelope<T> =
  | { success: true; errorCode: null; error: null; moreInfo: unknown; result: T }
  | { success: false; errorCode: number; error: string; moreInfo: unknown; result: null };

function isEnvelope(value: unknown): value is Envelope<unknown> {
  if (typeof value !== 'object' || value === null) return false;
  const item = value as Record<string, unknown>;
  return typeof item.success === 'boolean'
    && 'errorCode' in item && 'error' in item && 'moreInfo' in item && 'result' in item;
}

export async function POST(request: Request) {
  const user = await requireUser(request);
  if (!user) return Response.json({ error: 'unauthorized' }, { status: 401 });

  const apiKey = process.env.PAYAM_RESAN_API_KEY;
  if (!apiKey) return Response.json({ error: 'کلید تنظیم نشده است' }, { status: 500 });

  const answer = await fetch('https://www.payam-resan.com/uapi/v4/SendMultiple', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'source-app': 'fsc-nextjs',
    },
    body: JSON.stringify({
      apiKey,
      recipients: [
        { sender: Number(process.env.PAYAM_RESAN_SENDER), destination: 9121112222, text: 'آقای محمدی، سفارش شما ارسال شد.', userTraceId: '1001' },
        { sender: Number(process.env.PAYAM_RESAN_SENDER), destination: 9121113333, text: 'خانم رضایی، سفارش شما ارسال شد.', userTraceId: '1002' },
      ],
    }),
    signal: AbortSignal.timeout(30_000),
  });

  let value: unknown;
  try {
    value = await answer.json();
  } catch {
    return Response.json({ error: 'پاسخ وب‌سرویس معتبر نیست' }, { status: 502 });
  }
  if (!isEnvelope(value)) {
    return Response.json({ error: 'پاسخ وب‌سرویس معتبر نیست' }, { status: 502 });
  }
  const response = value;
  if (!answer.ok || !response.success) {
    return Response.json(
      { error: response.success ? 'خطای HTTP از وب‌سرویس' : response.error, code: response.success ? answer.status : response.errorCode, moreInfo: response.moreInfo },
      { status: 502 },
    );
  }
  return Response.json({ result: response.result });
}
// docs:end

