import Stripe from 'stripe';

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || 'sk_placeholder', {
  apiVersion: '2023-10-16' as any,
});

export const PLANS = {
  free: { name: 'Free', monitors: 3, interval: 300, price: 0 },
  starter: { name: 'Starter', monitors: 10, interval: 60, price: 9, priceId: process.env.STRIPE_STARTER_PRICE_ID },
  pro: { name: 'Pro', monitors: 999, interval: 60, price: 29, priceId: process.env.STRIPE_PRO_PRICE_ID },
} as const;
