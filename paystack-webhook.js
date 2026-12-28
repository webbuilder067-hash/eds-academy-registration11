const crypto = require('crypto');
const { createClient } = require('@supabase/supabase-js');
module.exports.config = { api: { bodyParser: false } };

async function rawBody(req) {
  const chunks=[];
  for await (const chunk of req) chunks.push(chunk);
  return Buffer.concat(chunks);
}
module.exports = async (req,res) => {
  if (req.method !== 'POST') return res.status(405).send('Method not allowed');
  try {
    const body = await rawBody(req);
    const signature = req.headers['paystack-signature'] || req.headers['x-paystack-signature'];
    const signingSecret = process.env.PAYSTACK_WEBHOOK_SECRET || process.env.PAYSTACK_SECRET_KEY;
    const expected = crypto.createHmac('sha512',signingSecret).update(body).digest('hex');
    if (!signature || signature.length !== expected.length ||
        !crypto.timingSafeEqual(Buffer.from(signature),Buffer.from(expected))) {
      return res.status(401).send('Invalid signature');
    }
    const event = JSON.parse(body.toString('utf8'));
    if (event.event === 'charge.success' && event.data && event.data.reference &&
        Number(event.data.amount) === 3000000 && event.data.currency === 'NGN') {
      const supabase = createClient(process.env.SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY);
      await supabase.from('registrations').update({
        payment_status:'paid',paid_at:new Date().toISOString(),
        paystack_transaction_id:String(event.data.id)
      }).eq('payment_reference',event.data.reference);
    }
    return res.status(200).send('OK');
  } catch(e) {
    console.error(e);
    return res.status(400).send('Webhook error');
  }
};
