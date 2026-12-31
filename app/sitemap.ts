import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/pricing"].map((path) => ({ url: `https://prism.benmaltimouaad.com${path}` }));
}
