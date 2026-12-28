const { createClient } = require('@supabase/supabase-js');
const crypto = require('crypto');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({error:'Method not allowed'});
  try {
    const {fullName,gender,email,phone,state,course,experience=''} = req.body || {};
    if (![fullName,gender,email,phone,state,course].every(v => typeof v === 'string' && v.trim())) {
      return res.status(400).json({error:'Please complete all required fields.'});
    }
    const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
    const reference = 'EDS' + crypto.randomUUID().replace(/-/g,'').toUpperCase();
    const { error: insertError } = await supabase.from('registrations').insert({
      full_name:fullName.trim(), gender:gender.trim(), email:email.trim().toLowerCase(), phone:phone.trim(),
      state:state.trim(), course:course.trim(), experience:experience.trim(),
      payment_reference:reference, payment_status:'pending', amount_kobo:3000000, cohort:'Cohort 001'
    });
    if (insertError) throw insertError;
    const response = await fetch('https://api.paystack.co/transaction/initialize', {
      method:'POST',
      headers:{Authorization:`Bearer ${process.env.PAYSTACK_SECRET_KEY}`,'Content-Type':'application/json'},
      body:JSON.stringify({
        email:email.trim().toLowerCase(), amount:3000000, currency:'NGN',
        reference, callback_url:`${process.env.SITE_URL}/success.html`,
        metadata:{custom_fields:[{display_name:'Student',variable_name:'student_name',value:fullName.trim()},{display_name:'Course',variable_name:'course',value:course.trim()}]}
      })
    });
    const payment = await response.json();
    if (!response.ok || !payment.status) throw new Error(payment.message || 'Paystack could not initialize payment.');
    return res.status(200).json({authorization_url:payment.data.authorization_url,reference});
  } catch(e) {
    console.error(e);
    return res.status(500).json({error:'Registration could not be started. Please try again.'});
  }
};
