import { supabase } from '@/services/supabase';
import { invokeEdgeFunction } from '@/services/supabaseEdge';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { orderId, postId, userId, payerEmail, payerName, note } = body;

    if (!orderId || !postId || !userId) {
      return Response.json(
        { error: 'orderId, postId, and userId are required' },
        { status: 400 }
      );
    }

    const { data: post, error: postErr } = await supabase
      .from('posts')
      .select('price')
      .eq('id', postId)
      .maybeSingle();

    if (postErr) throw postErr;
    if (!post) {
      return Response.json({ error: 'Post not found' }, { status: 404 });
    }
    const expectedAmount = parseFloat(String(post.price || '0'));

    // Strictly verify & capture the real PayPal order via Supabase Edge Function
    const { data: capData, error: fnErr, status: fnStatus } = await invokeEdgeFunction(
      'companion-paypal',
      {
        action: 'capture',
        orderId,
        expectedAmount,
      }
    );

    if (fnErr || !capData?.verified) {
      return Response.json(
        {
          success: false,
          error:
            fnErr ||
            'Payment has not been completed on PayPal yet. Please finish checkout on PayPal first.',
        },
        { status: fnStatus >= 400 ? fnStatus : 400 }
      );
    }

    const captureId = String(capData.captureId || '');
    const finalEmail = capData.payerEmail || payerEmail || null;
    const finalName = capData.payerName || payerName || null;

    const { data: purchase, error: upsertErr } = await supabase
      .from('purchases')
      .upsert(
        {
          user_id: userId,
          post_id: postId,
          amount_paid: expectedAmount,
          currency: capData.currency || 'USD',
          payment_provider: 'paypal',
          payment_status: 'completed',
          paypal_order_id: orderId,
          paypal_capture_id: captureId,
          payer_email: finalEmail,
          payer_name: finalName,
          note: note || null,
        },
        { onConflict: 'user_id,post_id' }
      )
      .select('id')
      .maybeSingle();

    if (upsertErr) throw upsertErr;

    await supabase.from('payment_transactions').insert({
      purchase_id: purchase?.id || null,
      user_id: userId,
      post_id: postId,
      provider: 'paypal',
      paypal_order_id: orderId,
      paypal_capture_id: captureId,
      payer_email: finalEmail,
      payer_name: finalName,
      amount: expectedAmount,
      currency: capData.currency || 'USD',
      status: 'completed',
      raw_payload: capData.raw || capData,
    });

    return Response.json({
      success: true,
      verified: true,
      orderId,
      captureId,
      status: 'completed',
    });
  } catch (error: any) {
    console.error('API Error POST /api/payments/paypal/capture-order:', error);
    return Response.json(
      { error: error?.message || 'Failed to verify PayPal payment' },
      { status: 500 }
    );
  }
}
