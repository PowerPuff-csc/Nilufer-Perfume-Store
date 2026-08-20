import { useEffect, useState } from "react";
import { getViralPerfumes } from "../api/viralPerfumes";
import { popularPerfumes } from "../data/popularPerfumes";
import { mergeViralCatalog } from "../lib/popularPerfumes";

export default function useViralCatalog() {
  const [catalog, setCatalog] = useState(popularPerfumes);

  useEffect(() => {
    let active = true;
    getViralPerfumes()
      .then((remote) => {
        if (active) {
          setCatalog(mergeViralCatalog(remote));
        }
      })
      .catch(() => {
        if (active) {
          setCatalog(popularPerfumes);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  return catalog;
}
