const Stripe = require('stripe');

module.exports = async (req, res) => {
  const id = req.query.session_id;
  if (typeof id !== 'string' || !id.startsWith('cs_')) {
    return res.status(400).json({ error: 'Missing session' });
  }

  try {
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: '2026-03-25.dahlia' });
    const session = await stripe.checkout.sessions.retrieve(id);
    return res.status(200).json({ status: session.status, payment_status: session.payment_status });
  } catch (error) {
    console.error('Could not read checkout session:', error);
    return res.status(500).json({ error: 'Could not read payment status' });
  }
};
