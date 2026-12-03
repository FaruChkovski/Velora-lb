/** Public social & contact links for Velora Eyewear. */
export const WHATSAPP_URL = "https://wa.me/9613263495";

export const LOCATION_URL = "https://maps.app.goo.gl/DWRmakczPh9n7muV6";

export const SOCIAL_LINKS = [
  {
    label: "Instagram",
    href: "https://www.instagram.com/velora.optic.lb/",
    icon: "instagram",
    color: "#E4405F",
  },
  {
    label: "Facebook",
    href: "https://www.facebook.com/people/Velora-Eyewear/61577009861435/",
    icon: "facebook",
    color: "#1877F2",
  },
  {
    label: "TikTok",
    href: "https://www.tiktok.com/@velora_eyewear",
    icon: "tiktok",
    color: "#010101",
  },
  {
    label: "WhatsApp",
    href: WHATSAPP_URL,
    icon: "whatsapp",
    color: "#25D366",
  },
] as const;

export type SocialIcon = (typeof SOCIAL_LINKS)[number]["icon"];