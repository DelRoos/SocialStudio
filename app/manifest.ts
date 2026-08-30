import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return { name: "SocialStudio Local", short_name: "SocialStudio", description: "Studio local de création de contenus sociaux", start_url: "/", display: "standalone", background_color: "#0A0A0B", theme_color: "#0A0A0B", icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }] };
}
