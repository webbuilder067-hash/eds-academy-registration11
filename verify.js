const { createClient } = require('@supabase/supabase-js');

module.exports = async (req,res) => {
  if (req.method !== 'GET') return res.status(405).json({error:'Method not allowed'});
  const reference = String(req.query.reference || '');
  if (!/^EDS[A-F0-9]{32}$/.test(reference)) return res.status(400).json({error:'Invalid registration reference.'});
  try {
    const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
    const {data:registration,error} = await supabase.from('registrations').select('*').eq('payment_reference',reference).single();
    if (error || !registration) return res.status(404).json({error:'Registration record not found.'});
    if (registration.payment_status !== 'paid') {
      const verifyRes = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
        headers:{Authorization:`Bearer ${process.env.PAYSTACK_SECRET_KEY}`}
      });
      const result = await verifyRes.json();
      if (!verifyRes.ok || !result.status || result.data.status !== 'success' ||
          Number(result.data.amount) !== 3000000 || result.data.currency !== 'NGN') {
        return res.status(402).json({error:'Payment has not been successfully verified.'});
      }
      const {error:updateError} = await supabase.from('registrations').update({
        payment_status:'paid', paid_at:new Date().toISOString(), paystack_transaction_id:String(result.data.id)
      }).eq('payment_reference',reference);
      if (updateError) throw updateError;
      registration.payment_status = 'paid';
      registration.paid_at = new Date().toISOString();
    }
    if (registration.payment_status !== 'paid') return res.status(402).json({error:'Payment is not confirmed.'});
    return res.status(200).json({registration:{
      full_name:registration.full_name,gender:registration.gender,email:registration.email,phone:registration.phone,
      state:registration.state,course:registration.course,cohort:registration.cohort,
      payment_reference:registration.payment_reference,payment_status:'paid',
      group_link:process.env.STUDENT_GROUP_LINK
    }});
  } catch(e) {
    console.error(e);
    return res.status(500).json({error:'Could not verify payment right now.'});
  }
};
