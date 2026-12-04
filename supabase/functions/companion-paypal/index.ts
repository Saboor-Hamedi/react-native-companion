// Supabase Edge Function: companion-paypal
// Required secrets in Supabase Dashboard -> Edge Functions -> Secrets:
//   PAYPAL_CLIENT_ID     = your PayPal REST App Client ID
//   PAYPAL_CLIENT_SECRET = your PayPal REST App Secret
//   PAYPAL_MODE          = "live" (or "sandbox" for testing)

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function getPayPalBaseUrl(): string {
  // @ts-ignore Deno global in Supabase Edge Runtime
  const mode = (Deno.env.get('PAYPAL_MODE') || 'live').toLowerCase();
  return mode === 'sandbox'
    ? 'https://api-m.sandbox.paypal.com'
    : 'https://api-m.paypal.com';
}

async function getAccessToken(): Promise<string> {
  // @ts-ignore Deno global
  const clientId = (Deno.env.get('PAYPAL_CLIENT_ID') || '').trim();
  // @ts-ignore Deno global
  const clientSecret = (Deno.env.get('PAYPAL_CLIENT_SECRET') || '').trim();

  if (!clientId || !clientSecret) {
    throw new Error(
      'PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET must be set in Supabase Edge Function Secrets.'
    );
  }

  const auth = btoa(`${clientId}:${clientSecret}`);
  const res = await fetch(`${getPayPalBaseUrl()}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`PayPal OAuth failed (${res.status}): ${errText.slice(0, 160)}`);
  }

  const data = await res.json();
  return data.access_token;
}

// @ts-ignore Deno global
Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  // HTTPS landing page after PayPal redirects back (works on all phones with valid SSL)
  if (req.method === 'GET') {
    const url = new URL(req.url);
    const status = url.searchParams.get('status') || 'success';
    const isCancel = status === 'cancel';
    const title = isCancel ? 'Payment Cancelled' : 'Payment Approved';
    const accent = isCancel ? '#E5484D' : '#059669';
    const msg = isCancel
      ? 'No charge was made. You can close this tab and return to Companion.'
      : 'Your PayPal payment was approved! Return to the Companion app and tap "Verify PayPal Payment & Unlock".';

    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${title} — Companion</title>
  <style>
    body { margin:0; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif; background:#F5F5F3; color:#141413; display:flex; align-items:center; justify-content:center; min-height:100vh; padding:20px; box-sizing:border-box; }
    .card { background:#fff; border:1px solid #E6E5E1; border-radius:5px; max-width:400px; width:100%; padding:28px; text-align:center; }
    .badge { width:56px; height:56px; border-radius:5px; background:${accent}18; color:${accent}; display:flex; align-items:center; justify-content:center; font-size:26px; font-weight:700; margin:0 auto 16px; }
    h1 { font-family:Georgia,serif; font-size:22px; margin:0 0 8px; }
    p { font-size:14px; line-height:1.55; color:#6E6D6A; margin:0 0 22px; }
    .btn { display:inline-block; width:100%; box-sizing:border-box; background:${accent}; color:#fff; text-decoration:none; font-weight:700; font-size:15px; padding:13px 18px; border-radius:5px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">${isCancel ? '✕' : '✓'}</div>
    <h1>${title}</h1>
    <p>${msg}</p>
    <a class="btn" href="companion://">Open Companion App</a>
  </div>
</body>
</html>`;

    return new Response(html, {
      status: 200,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  }

  try {
    const body = await req.json();
    const action = String(body.action || '').toLowerCase();
    const accessToken = await getAccessToken();
    const baseUrl = getPayPalBaseUrl();

    if (action === 'create') {
      const amount = Number(body.amount);
      const currency = String(body.currency || 'USD').toUpperCase();
      const description = String(body.description || 'Companion Premium Post').slice(0, 127);
      const referenceId = String(body.referenceId || 'companion').slice(0, 127);
      const returnUrl = String(body.returnUrl || 'https://companion.app/payment/success');
      const cancelUrl = String(body.cancelUrl || 'https://companion.app/payment/cancel');

      if (!Number.isFinite(amount) || amount <= 0) {
        return new Response(JSON.stringify({ error: 'Valid positive amount is required.' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const res = await fetch(`${baseUrl}/v2/checkout/orders`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          intent: 'CAPTURE',
          purchase_units: [
            {
              reference_id: referenceId,
              description,
              amount: {
                currency_code: currency,
                value: amount.toFixed(2),
              },
            },
          ],
          application_context: {
            brand_name: 'Companion',
            landing_page: 'LOGIN',
            user_action: 'PAY_NOW',
            return_url: returnUrl,
            cancel_url: cancelUrl,
          },
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        return new Response(
          JSON.stringify({
            error: data?.message || data?.details?.[0]?.description || 'Failed to create PayPal order.',
            details: data,
          }),
          { status: res.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const approvalUrl =
        data.links?.find((l: any) => l.rel === 'approve')?.href || null;

      return new Response(
        JSON.stringify({
          orderId: data.id,
          status: data.status,
          approvalUrl,
          raw: data,
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (action === 'capture') {
      const orderId = String(body.orderId || '').trim();
      const expectedAmount = Number(body.expectedAmount || 0);

      if (!orderId) {
        return new Response(JSON.stringify({ error: 'orderId is required.' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const res = await fetch(
        `${baseUrl}/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      );

      const data = await res.json();

      if (!res.ok) {
        const issue = data?.details?.[0]?.issue;
        const friendly =
          issue === 'ORDER_NOT_APPROVED'
            ? 'Payment has not been approved on PayPal yet. Please finish paying on PayPal first.'
            : data?.details?.[0]?.description || data?.message || 'PayPal payment not completed.';

        return new Response(
          JSON.stringify({ verified: false, error: friendly, issue, raw: data }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const capture = data?.purchase_units?.[0]?.payments?.captures?.[0];
      const capturedValue = parseFloat(capture?.amount?.value || '0');
      const isCompleted = data?.status === 'COMPLETED' && capture?.status === 'COMPLETED';
      const amountMatches =
        expectedAmount <= 0 || Math.abs(capturedValue - expectedAmount) < 0.02;

      if (!isCompleted || !amountMatches) {
        return new Response(
          JSON.stringify({
            verified: false,
            error: !isCompleted
              ? `PayPal payment status is ${data?.status || 'INCOMPLETE'}.`
              : 'Captured amount does not match post price.',
            raw: data,
          }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      return new Response(
        JSON.stringify({
          verified: true,
          status: 'COMPLETED',
          orderId: data.id,
          captureId: capture?.id || null,
          amount: capturedValue,
          currency: capture?.amount?.currency_code || 'USD',
          payerEmail: data?.payer?.email_address || null,
          payerName: [data?.payer?.name?.given_name, data?.payer?.name?.surname]
            .filter(Boolean)
            .join(' '),
          raw: data,
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(JSON.stringify({ error: 'Invalid action. Use "create" or "capture".' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err: any) {
    return new Response(
      JSON.stringify({ error: err?.message || 'PayPal Edge Function error.' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
