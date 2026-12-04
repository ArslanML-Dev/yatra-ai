import { squareBrandIcon } from "@/lib/brand/square-icon";

/** PWA install icons (app/manifest.ts): /pwa-icon/192 and /pwa-icon/512, prerendered. */
const SIZES = ["192", "512"] as const;

export function generateStaticParams() {
  return SIZES.map((size) => ({ size }));
}

export async function GET(_req: Request, ctx: RouteContext<"/pwa-icon/[size]">) {
  const { size } = await ctx.params;
  if (!(SIZES as readonly string[]).includes(size)) return new Response("Not found", { status: 404 });
  return squareBrandIcon(Number(size));
}
