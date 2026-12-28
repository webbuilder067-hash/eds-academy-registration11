
module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({
      success: false,
      message: "Method not allowed"
    });
  }

  try {
    const {
      full_name,
      gender,
      email,
      phone,
      state,
      course,
      experience
    } = req.body || {};

    if (
      !full_name ||
      !gender ||
      !email ||
      !phone ||
      !state ||
      !course
    ) {
      return res.status(400).json({
        success: false,
        message: "Please complete all required fields."
      });
    }

    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseKey) {
      return res.status(500).json({
        success: false,
        message: "Database connection is not configured."
      });
    }

    const reference =
      "EDS-" + Date.now() + "-" +
      Math.random().toString(36).slice(2, 8).toUpperCase();

    const response = await fetch(
      `${supabaseUrl}/rest/v1/registrations`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "apikey": supabaseKey,
          "Authorization": `Bearer ${supabaseKey}`,
          "Prefer": "return=representation"
        },
        body: JSON.stringify({
          full_name,
          gender,
          email,
          phone,
          state,
          course,
          experience: experience || "",
          cohort: "001",
          amount_kobo: 3000000,
          payment_reference: reference,
          payment_status: "pending"
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(400).json({
        success: false,
        message: "Could not save registration.",
        error: data
      });
    }

    return res.status(201).json({
      success: true,
      message: "Registration details saved.",
      registration: data[0],
      reference
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Server error. Please try again."
    });
  }
};
