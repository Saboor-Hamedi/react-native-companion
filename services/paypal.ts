/**
 * Server-side PayPal REST API v2 helper.
 * Set PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET, and PAYPAL_MODE ('sandbox' | 'live')
 * in your environment to enable live PayPal checkout redirects.
 * Without keys configured, Companion uses the built-in PayPal checkout form flow.
 */

const PAYPAL_BASE_URL =
  process.env.PAYPAL_MODE === 'live'
    ? 'https://api-m.paypal.com'
    : 'https://api-m.sandbox.paypal.com';

export const PAYPAL_ME_HANDLE = 'saboor10';

export function buildPayPalMeUrl(amount: number, currency: string = 'USD'): string {
  const formatted = Math.max(0.01, amount).toFixed(2);
  return `https://paypal.me/${PAYPAL_ME_HANDLE}/${formatted}${currency}`;
}

export function isPayPalConfigured(): boolean {
  return Boolean(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET);
}

async function getPayPalAccessToken(): Promise<string> {
  const clientId = process.env.PAYPAL_CLIENT_ID;
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error('PayPal credentials are not configured.');
  }

  const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  const res = await fetch(`${PAYPAL_BASE_URL}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${credentials}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`PayPal auth failed (${res.status}): ${text}`);
  }

  const data = await res.json();
  return data.access_token;
}

export async function createPayPalOrder(params: {
  amount: number;
  currency?: string;
  description: string;
  referenceId: string;
  returnUrl?: string;
  cancelUrl?: string;
}): Promise<{ orderId: string; approvalUrl: string | null; raw: any }> {
  const accessToken = await getPayPalAccessToken();
  const currency = params.currency || 'USD';

  const res = await fetch(`${PAYPAL_BASE_URL}/v2/checkout/orders`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      intent: 'CAPTURE',
      purchase_units: [
        {
          reference_id: params.referenceId,
          description: params.description.slice(0, 127),
          amount: {
            currency_code: currency,
            value: params.amount.toFixed(2),
          },
        },
      ],
      application_context: {
        brand_name: 'Companion',
        user_action: 'PAY_NOW',
        ...(params.returnUrl ? { return_url: params.returnUrl } : {}),
        ...(params.cancelUrl ? { cancel_url: params.cancelUrl } : {}),
      },
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || `PayPal create order failed (${res.status})`);
  }

  const approveLink = Array.isArray(data.links)
    ? data.links.find((l: any) => l.rel === 'approve')?.href ?? null
    : null;

  return { orderId: data.id, approvalUrl: approveLink, raw: data };
}

export async function capturePayPalOrder(orderId: string): Promise<{
  captureId: string | null;
  status: string;
  payerEmail?: string;
  payerName?: string;
  raw: any;
}> {
  const accessToken = await getPayPalAccessToken();

  const res = await fetch(`${PAYPAL_BASE_URL}/v2/checkout/orders/${orderId}/capture`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || `PayPal capture failed (${res.status})`);
  }

  const capture = data.purchase_units?.[0]?.payments?.captures?.[0];
  const payerName = data.payer?.name
    ? `${data.payer.name.given_name || ''} ${data.payer.name.surname || ''}`.trim()
    : undefined;

  return {
    captureId: capture?.id ?? null,
    status: data.status || 'COMPLETED',
    payerEmail: data.payer?.email_address,
    payerName,
    raw: data,
  };
}
