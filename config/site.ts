/** Digits with the country code, such as 919876543210. The WhatsApp buttons appear once this is set in Vercel. */
export const WHATSAPP_NUMBER = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "").replace(/\D/g, "");
