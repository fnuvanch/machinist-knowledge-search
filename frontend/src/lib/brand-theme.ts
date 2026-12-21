import { useCallback, useEffect, useState } from "react";

export type BrandPresetId = "acme-aerospace" | "current-tools" | "granite-flow";

export interface BrandPreset {
  id: BrandPresetId;
  name: string;
  initials: string;
  erp: string;
  plantLabel: string;
  brand: string;
  brandHover: string;
  brandSoft: string;
  brandBorder: string;
  brandText: string;
}

export const BRAND_PRESETS: readonly BrandPreset[] = [
  {
    id: "acme-aerospace",
    name: "Acme Aerospace",
    initials: "AA",
    erp: "Teamcenter + Epicor",
    plantLabel: "Plant 02 · Precision CNC",
    brand: "#0F5A73",
    brandHover: "#0A4357",
    brandSoft: "#E6F2F6",
    brandBorder: "#B7D9E4",
    brandText: "#0B465A",
  },
  {
    id: "current-tools",
    name: "Current Tools",
    initials: "CT",
    erp: "SAP PP + Windchill",
    plantLabel: "Plant 04 · Mill-Turn",
    brand: "#B45309",
    brandHover: "#92400E",
    brandSoft: "#FEF3C7",
    brandBorder: "#FDE68A",
    brandText: "#92400E",
  },
  {
    id: "granite-flow",
    name: "Granite Flow Controls",
    initials: "GF",
    erp: "Arena PLM + JobBOSS",
    plantLabel: "Plant 01 · Valve & Manifold",
    brand: "#B91C1C",
    brandHover: "#991B1B",
    brandSoft: "#FEE2E2",
    brandBorder: "#FECACA",
    brandText: "#991B1B",
  },
] as const;

const STORAGE_KEY = "en101:brand-preset";

export function getBrandPreset(id?: string | null): BrandPreset {
  return BRAND_PRESETS.find((p) => p.id === id) ?? BRAND_PRESETS[0];
}

export function applyBrandPreset(preset: BrandPreset): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.style.setProperty("--brand", preset.brand);
  root.style.setProperty("--brand-hover", preset.brandHover);
  root.style.setProperty("--brand-soft", preset.brandSoft);
  root.style.setProperty("--brand-border", preset.brandBorder);
  root.style.setProperty("--brand-text", preset.brandText);
}

export function useBrandTheme() {
  const [presetId, setPresetId] = useState<BrandPresetId>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      return getBrandPreset(saved).id;
    } catch {
      return "acme-aerospace";
    }
  });

  useEffect(() => {
    applyBrandPreset(getBrandPreset(presetId));
  }, [presetId]);

  const setBrandPreset = useCallback((nextId: BrandPresetId) => {
    const resolved = getBrandPreset(nextId);
    setPresetId(resolved.id);
    applyBrandPreset(resolved);
    try {
      window.localStorage.setItem(STORAGE_KEY, resolved.id);
    } catch {
      // ignore storage errors
    }
  }, []);

  return {
    preset: getBrandPreset(presetId),
    presetId,
    setBrandPreset,
    presets: BRAND_PRESETS,
  };
}
