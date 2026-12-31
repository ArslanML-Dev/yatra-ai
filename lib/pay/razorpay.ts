// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import "server-only";

/** True once Arslan has put the Razorpay keys in Vercel. Until then nothing on the site asks for money. */
export const hasPayments = (): boolean => Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET && process.env.RAZORPAY_WEBHOOK_SECRET);
