
module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({
      success: false,
      message: "Method not allowed"
    });
  }

  try {
    const { reference } = req.body || {};

    if (!reference) {
      return res.status(400).json({
        success: false,
        message: "Payment reference is required."
      });
    }

    const paystackKey = process.env.PAYSTACK_SECRET_KEY;
    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!paystackKey) {
      return res.status(503).json({
        success: false,
        message: "Online payment is not available yet."
      });
    }

    if (!supabaseUrl || !supabaseKey) {
      return res.status(500).json({
        success: false,
        message: "Database connection is not configured."
      });
    }

    const paymentResponse = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      {
        headers: {
          Authorization: `Bearer ${paystackKey}`
        }
      }
    );

    const paymentResult = await paymentResponse.json();

    if (
      !paymentResponse.ok ||
      !paymentResult.status ||
      paymentResult.data?.status !== "success" ||
      paymentResult.data?.amount !== 3000000 ||
      paymentResult.data?.currency !== "NGN"
    ) {
      return res.status(400).json({
        success: false,
        message: "Payment could not be verified."
      });
    }

    const updateResponse = await fetch(
      `${supabaseUrl}/rest/v1/registrations?payment_reference=eq.${encodeURIComponent(reference)}&payment_status=eq.pending`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "apikey": supabaseKey,
          "Authorization": `Bearer ${supabaseKey}`,
          "Prefer": "return=representation"
        },
        body: JSON.stringify({
          payment_status: "paid",
          paystack_transaction_id: String(paymentResult.data.id),
          paid_at: new Date().toISOString()
        })
      }
    );

    const updated = await updateResponse.json();

    if (!updateResponse.ok || !Array.isArray(updated) || updated.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Registration could not be confirmed."
      });
    }

    return res.status(200).json({
      success: true,
      message: "Payment verified successfully.",
      registration: updated[0]
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Payment verification failed."
    });
  }
};
