import { supabase } from '@/services/supabase';
import { invokeEdgeFunction } from '@/services/supabaseEdge';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { postId, userId, payerEmail, payerName, note } = body;

    if (!postId || !userId) {
      return Response.json({ error: 'postId and userId are required' }, { status: 400 });
    }

    const { data: post, error: postErr } = await supabase
      .from('posts')
      .select('id, title, price')
      .eq('id', postId)
      .maybeSingle();

    if (postErr) throw postErr;
    if (!post) {
      return Response.json({ error: 'Post not found' }, { status: 404 });
    }

    const amount = parseFloat(String(post.price || '0'));
    if (amount <= 0) {
      return Response.json(
        { error: 'This post is free and does not require payment' },
        { status: 400 }
      );
    }

    const supabaseUrl = (process.env.EXPO_PUBLIC_SUPABASE_URL || '').replace(/\/+$/, '');
    const returnUrl = `${supabaseUrl}/functions/v1/companion-paypal?status=success`;
    const cancelUrl = `${supabaseUrl}/functions/v1/companion-paypal?status=cancel`;

    // Create a real, server-verified PayPal Checkout order via Supabase Edge Function
    const { data: ppData, error: fnErr, status: fnStatus } = await invokeEdgeFunction(
      'companion-paypal',
      {
        action: 'create',
        amount,
        currency: 'USD',
        description: `Companion Post: ${post.title}`,
        referenceId: `${postId}:${userId}`.slice(0, 127),
        returnUrl,
        cancelUrl,
      }
    );

    if (fnErr || !ppData?.orderId || !ppData?.approvalUrl) {
      return Response.json(
        { error: fnErr || 'PayPal checkout did not return an approval URL.' },
        { status: fnStatus >= 400 ? fnStatus : 502 }
      );
    }

    const orderId = String(ppData.orderId);
    const approvalUrl = String(ppData.approvalUrl);

    const { data: purchase } = await supabase
      .from('purchases')
      .upsert(
        {
          user_id: userId,
          post_id: postId,
          amount_paid: amount,
          currency: 'USD',
          payment_provider: 'paypal',
          payment_status: 'pending',
          paypal_order_id: orderId,
          payer_email: payerEmail || null,
          payer_name: payerName || null,
          note: note || null,
        },
        { onConflict: 'user_id,post_id' }
      )
      .select('id')
      .maybeSingle();

    await supabase.from('payment_transactions').insert({
      purchase_id: purchase?.id || null,
      user_id: userId,
      post_id: postId,
      provider: 'paypal',
      paypal_order_id: orderId,
      payer_email: payerEmail || null,
      payer_name: payerName || null,
      amount,
      currency: 'USD',
      status: 'pending',
      raw_payload: ppData.raw || ppData,
    });

    return Response.json({
      success: true,
      orderId,
      approvalUrl,
      mode: 'paypal',
      amount,
      currency: 'USD',
    });
  } catch (error: any) {
    console.error('API Error POST /api/payments/paypal/create-order:', error);
    return Response.json(
      { error: error?.message || 'Failed to create PayPal order' },
      { status: 500 }
    );
  }
}
