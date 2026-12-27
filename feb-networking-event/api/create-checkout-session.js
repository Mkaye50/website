const Stripe = require('stripe');

const clean = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');

// Saves who signed up as a Stripe customer, then starts a card payment.
// A saved sign-up is not proof of payment.
module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const body = req.body || {};
  const name = clean(body.name, 100);
  const email = clean(body.email, 200);
  const phone = clean(body.phone, 20);
  // "website" is hidden from people, so only bots fill it in.
  if (
    body.website ||
    !name ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    !/^[\d+()\s-]{7,20}$/.test(phone)
  ) {
    return res.status(400).json({ error: 'Check the details' });
  }

  try {
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: '2026-03-25.dahlia' });
    const metadata = { event: 'networking-2027-02-07', attendee: name, phone };
    const customer = await stripe.customers.create({
      name,
      email,
      phone,
      description: `Feb 7 networking: ${name}`,
      metadata,
    });

    const session = await stripe.checkout.sessions.create({
      ui_mode: 'form',
      mode: 'payment',
      customer: customer.id,
      // Stripe requires this when tax ID collection is on for an existing customer.
      customer_update: { name: 'auto', address: 'auto' },
      billing_address_collection: 'auto',
      phone_number_collection: { enabled: false },
      automatic_tax: { enabled: false },
      submit_type: 'book',
      tax_id_collection: { enabled: true },
      name_collection: { business: { enabled: true, optional: false } },
      integration_identifier: 'custom_embedded_web_0003',
      return_url: `${process.env.DOMAIN}/return.html?session_id={CHECKOUT_SESSION_ID}`,
      line_items: [{ price: process.env.STRIPE_PRICE_ID, quantity: 1 }],
      metadata,
      payment_intent_data: { metadata },
    });

    return res.status(200).json({
      client_secret: session.client_secret,
      publishable_key: process.env.STRIPE_PUBLISHABLE_KEY,
    });
  } catch (error) {
    console.error('Could not save sign-up or start checkout:', error);
    return res.status(500).json({ error: 'Could not start checkout' });
  }
};
