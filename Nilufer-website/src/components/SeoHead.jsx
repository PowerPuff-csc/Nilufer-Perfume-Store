import { useEffect } from "react";

export default function SeoHead({
  title,
  description,
  path = "",
  image,
}) {
  useEffect(() => {
    const nextTitle = title
      ? `${title} · NİLÜFER`
      : "NİLÜFER — Lebanese Fragrance House";
    document.title = nextTitle;

    const setMeta = (selector, attr, value) => {
      if (!value) {
        return;
      }
      let node = document.head.querySelector(selector);
      if (!node) {
        node = document.createElement("meta");
        if (selector.includes("property=")) {
          node.setAttribute("property", attr);
        } else {
          node.setAttribute("name", attr);
        }
        document.head.appendChild(node);
      }
      node.setAttribute("content", value);
    };

    setMeta('meta[name="description"]', "description", description);
    setMeta('meta[property="og:title"]', "og:title", nextTitle);
    setMeta('meta[property="og:description"]', "og:description", description);
    setMeta('meta[property="og:type"]', "og:type", "website");
    const ogImage = image || `${window.location.origin}/images/bella-donna.png`;
    setMeta('meta[property="og:image"]', "og:image", ogImage);
    setMeta('meta[name="twitter:card"]', "twitter:card", "summary_large_image");
    setMeta('meta[name="twitter:title"]', "twitter:title", nextTitle);
    setMeta('meta[name="twitter:description"]', "twitter:description", description);
    if (path) {
      const url = `${window.location.origin}${path}`;
      let link = document.head.querySelector('link[rel="canonical"]');
      if (!link) {
        link = document.createElement("link");
        link.setAttribute("rel", "canonical");
        document.head.appendChild(link);
      }
      link.setAttribute("href", url);
    }
  }, [title, description, path, image]);

  return null;
}
