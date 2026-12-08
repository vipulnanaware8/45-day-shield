import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

const ROUTES = [
  "",
  "/dashboard",
  "/plan",
  "/forecast",
  "/letters",
  "/report",
  "/import",
  "/settings",
  "/accessibility",
];

export default function sitemap(): MetadataRoute.Sitemap {
  return ROUTES.map((r) => ({ url: `${SITE_URL}${r}` }));
}
