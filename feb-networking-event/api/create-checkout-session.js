const Stripe = require('stripe');

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: '2026-03-25.dahlia' });
    const session = await stripe.checkout.sessions.create({
      ui_mode: 'form',
      mode: 'payment',
      billing_address_collection: 'auto',
      phone_number_collection: { enabled: false },
      automatic_tax: { enabled: false },
      submit_type: 'book',
      tax_id_collection: { enabled: true, required: 'never' },
      name_collection: {
        individual: { enabled: true },
        business: { enabled: true },
      },
      integration_identifier: 'custom_embedded_web_0003',
      return_url: `${process.env.DOMAIN}/return.html?session_id={CHECKOUT_SESSION_ID}`,
      line_items: [{ price: process.env.STRIPE_PRICE_ID, quantity: 1 }],
    });

    return res.status(200).json({
      client_secret: session.client_secret,
      publishable_key: process.env.STRIPE_PUBLISHABLE_KEY,
    });
  } catch (error) {
    console.error('Could not create checkout session:', error);
    return res.status(500).json({ error: 'Could not start checkout' });
  }
};
