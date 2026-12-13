import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Bath,
  BedDouble,
  Building2,
  Check,
  Compass,
  FileCheck2,
  Layers,
  MapPin,
  Maximize2,
  Palette,
  Sofa,
  Trees,
} from "lucide-react";
import type {
  CondoTheme,
  CondoUnit,
  LandParcel,
  ListingStatus,
} from "../../types/realEstate";
import { formatPHP } from "../../lib/format";

export type SelectedExplorerItem =
  | { kind: "condo"; unit: CondoUnit; theme: CondoTheme }
  | { kind: "land"; parcel: LandParcel };

interface PropertyExplorerProps {
  themes: CondoTheme[];
  condoUnits: CondoUnit[];
  landParcels: LandParcel[];
  initialTab?: "condos" | "land";
  onReserveItem: (item: SelectedExplorerItem) => void;
}

function getEditorialStatusBadge(status: ListingStatus): string {
  switch (status) {
    case "Available":
      return "bg-emerald-50 text-emerald-800 border border-emerald-200";
    case "Pending Verification":
      return "bg-amber-50 text-amber-800 border border-amber-200";
    case "Reserved":
      return "bg-rose-50 text-[#C86D8A] border border-[#E5E0D8]";
  }
}

export function PropertyExplorer({
  themes,
  condoUnits,
  landParcels,
  initialTab = "condos",
  onReserveItem,
}: PropertyExplorerProps) {
  const [activeTab, setActiveTab] = useState<"condos" | "land">(initialTab);
  const [selectedThemeId, setSelectedThemeId] = useState<string>(
    themes[0]?.id || ""
  );
  const [spaceTab, setSpaceTab] = useState<"living" | "bedroom">("living");

  const activeTheme =
    themes.find((t) => t.id === selectedThemeId) || themes[0];
  const themeUnits = condoUnits.filter((u) => u.themeId === activeTheme?.id);

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#1F1D1C] py-10 px-4 sm:px-6">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Editorial Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[#E5E0D8] pb-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#C86D8A]">
              AM Residences Architectural Portfolio
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#1F1D1C] mt-1.5">
              Condominium Theme Explorer & Land Portfolio
            </h1>
            <p className="text-sm text-[#1F1D1C]/70 mt-2 max-w-2xl">
              Explore eight curated interior design themes—each with distinct
              non-monochromatic color palettes—or inspect titled residential,
              commercial, and ridge estate land parcels.
            </p>
          </div>

          {/* Top Category Tabs */}
          <div
            role="tablist"
            aria-label="Portfolio Categories"
            className="inline-flex rounded-full bg-white p-1.5 border border-[#E5E0D8] shadow-sm self-start"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "condos"}
              onClick={() => setActiveTab("condos")}
              className={`px-5 py-2.5 rounded-full text-xs font-semibold tracking-wide transition-all inline-flex items-center gap-2 ${
                activeTab === "condos"
                  ? "bg-[#C86D8A] text-white shadow-sm"
                  : "text-[#1F1D1C]/75 hover:text-[#1F1D1C]"
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              Condominium Themes ({themes.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "land"}
              onClick={() => setActiveTab("land")}
              className={`px-5 py-2.5 rounded-full text-xs font-semibold tracking-wide transition-all inline-flex items-center gap-2 ${
                activeTab === "land"
                  ? "bg-[#C86D8A] text-white shadow-sm"
                  : "text-[#1F1D1C]/75 hover:text-[#1F1D1C]"
              }`}
            >
              <Trees className="w-3.5 h-3.5" />
              Prime Land Parcels ({landParcels.length})
            </button>
          </div>
        </div>

        {/* CONDOMINIUM THEMES VIEW */}
        {activeTab === "condos" && activeTheme && (
          <div className="space-y-8">
            {/* Horizontal Scrolling Theme Selector */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#1F1D1C]/70 inline-flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5 text-[#C86D8A]" />
                  Select Interior Theme
                </span>
                <span className="text-xs text-[#1F1D1C]/60">
                  Scroll to inspect all 8 themes
                </span>
              </div>

              <div className="flex gap-3.5 overflow-x-auto pb-3 snap-x">
                {themes.map((theme) => {
                  const selected = theme.id === activeTheme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => setSelectedThemeId(theme.id)}
                      className={`snap-start shrink-0 w-64 text-left rounded-2xl p-4 bg-white border transition-all ${
                        selected
                          ? "border-[#C86D8A] ring-2 ring-[#C86D8A]/20 shadow-md"
                          : "border-[#E5E0D8] hover:border-[#C86D8A]/60"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <div className="flex items-center gap-1.5">
                          {theme.paletteSwatches.map((hex) => (
                            <span
                              key={hex}
                              title={hex}
                              className="w-4 h-4 rounded-full border border-black/10"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </div>
                        {selected && (
                          <span className="w-5 h-5 rounded-full bg-[#C86D8A] text-white flex items-center justify-center">
                            <Check className="w-3 h-3" />
                          </span>
                        )}
                      </div>
                      <p className="font-display text-base font-semibold text-[#1F1D1C] leading-snug">
                        {theme.name}
                      </p>
                      <p className="text-[11px] text-[#1F1D1C]/65 mt-1 line-clamp-2">
                        {theme.tagline}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Interactive Showcase Card (Living Room / Bedroom Framer Motion Crossfade) */}
            <div className="bg-white rounded-3xl border border-[#E5E0D8] shadow-sm overflow-hidden">
              <div className="grid grid-cols-1 lg:grid-cols-12">
                {/* Media Showcase */}
                <div className="lg:col-span-7 relative bg-[#1F1D1C] min-h-[340px] sm:min-h-[440px]">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={`${activeTheme.id}-${spaceTab}`}
                      initial={{ opacity: 0, scale: 1.015 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.35, ease: "easeOut" }}
                      className="absolute inset-0"
                    >
                      <img
                        src={
                          spaceTab === "living"
                            ? activeTheme.livingRoomImage
                            : activeTheme.bedroomImage
                        }
                        alt={`${activeTheme.name} — ${
                          spaceTab === "living" ? "Living Room" : "Bedroom"
                        }`}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />
                    </motion.div>
                  </AnimatePresence>

                  {/* Space Toggle Controls */}
                  <div className="absolute top-4 left-4 z-10 inline-flex rounded-full bg-white/95 backdrop-blur-md p-1 border border-[#E5E0D8] shadow-md">
                    <button
                      type="button"
                      onClick={() => setSpaceTab("living")}
                      className={`px-4 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                        spaceTab === "living"
                          ? "bg-[#1F1D1C] text-white"
                          : "text-[#1F1D1C]/80 hover:text-[#1F1D1C]"
                      }`}
                    >
                      <Sofa className="w-3.5 h-3.5" />
                      Living Room
                    </button>
                    <button
                      type="button"
                      onClick={() => setSpaceTab("bedroom")}
                      className={`px-4 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                        spaceTab === "bedroom"
                          ? "bg-[#1F1D1C] text-white"
                          : "text-[#1F1D1C]/80 hover:text-[#1F1D1C]"
                      }`}
                    >
                      <BedDouble className="w-3.5 h-3.5" />
                      Bedroom
                    </button>
                  </div>

                  {/* Theme Caption Overlay */}
                  <div className="absolute bottom-4 left-4 right-4 z-10 flex flex-wrap items-end justify-between gap-3 text-white">
                    <div>
                      <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/80">
                        {spaceTab === "living"
                          ? "Living Room Specification"
                          : "Primary Bedroom Specification"}
                      </span>
                      <h2 className="font-display text-2xl sm:text-3xl font-semibold">
                        {activeTheme.name}
                      </h2>
                    </div>
                    <div className="flex gap-1.5">
                      {activeTheme.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2.5 py-1 rounded-full bg-white/20 backdrop-blur-md text-[11px] font-medium"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Theme Details & Specs */}
                <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between space-y-6">
                  <div className="space-y-5">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#C86D8A]">
                        Authentic Color Palette
                      </p>
                      <div className="mt-2.5 grid grid-cols-4 gap-2">
                        {activeTheme.paletteSwatches.map((hex) => (
                          <div
                            key={hex}
                            className="rounded-xl border border-[#E5E0D8] p-1.5 bg-[#FAF8F5]"
                          >
                            <div
                              className="h-8 rounded-lg border border-black/10"
                              style={{ backgroundColor: hex }}
                            />
                            <p className="text-[10px] font-mono text-center text-[#1F1D1C]/75 mt-1">
                              {hex}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#C86D8A]">
                        Architectural Vibe
                      </p>
                      <p className="text-sm text-[#1F1D1C]/80 mt-1 leading-relaxed">
                        {activeTheme.vibe}
                      </p>
                    </div>

                    <AnimatePresence mode="wait">
                      <motion.div
                        key={`specs-${activeTheme.id}-${spaceTab}`}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.25 }}
                      >
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#C86D8A] mb-2">
                          {spaceTab === "living"
                            ? "Living Room Curated Finishes"
                            : "Bedroom Curated Finishes"}
                        </p>
                        <ul className="space-y-2">
                          {(spaceTab === "living"
                            ? activeTheme.livingRoomSpecs
                            : activeTheme.bedroomSpecs
                          ).map((spec) => (
                            <li
                              key={spec}
                              className="flex items-start gap-2 text-xs text-[#1F1D1C]"
                            >
                              <span
                                className="w-2 h-2 rounded-full mt-1.5 shrink-0"
                                style={{
                                  backgroundColor: activeTheme.primaryColor,
                                }}
                              />
                              <span>{spec}</span>
                            </li>
                          ))}
                        </ul>
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </div>
              </div>
            </div>

            {/* Available Units for Selected Theme */}
            <div>
              <h3 className="font-display text-2xl font-semibold text-[#1F1D1C] mb-4">
                Available Units — {activeTheme.name}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {themeUnits.map((unit) => {
                  const isAvailable = unit.status === "Available";
                  return (
                    <div
                      key={unit.unitNumber}
                      className="bg-white rounded-2xl border border-[#E5E0D8] p-5 shadow-sm flex flex-col justify-between space-y-4"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-[11px] uppercase tracking-wider text-[#1F1D1C]/60">
                              {unit.tower} · Floor {unit.floor}
                            </p>
                            <h4 className="font-display text-2xl font-semibold text-[#1F1D1C]">
                              Unit {unit.unitNumber}
                            </h4>
                          </div>
                          <span
                            className={`px-3 py-1 rounded-full text-[11px] font-semibold ${getEditorialStatusBadge(
                              unit.status
                            )}`}
                          >
                            {unit.status}
                          </span>
                        </div>

                        <div className="grid grid-cols-3 gap-2 py-3 border-y border-[#E5E0D8]/70 text-xs">
                          <div className="flex items-center gap-1.5 text-[#1F1D1C]/80">
                            <Maximize2 className="w-3.5 h-3.5 text-[#C86D8A]" />
                            <span>{unit.floorAreaSqm} sqm</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-[#1F1D1C]/80">
                            <BedDouble className="w-3.5 h-3.5 text-[#C86D8A]" />
                            <span>{unit.bedrooms} BR</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-[#1F1D1C]/80">
                            <Bath className="w-3.5 h-3.5 text-[#C86D8A]" />
                            <span>{unit.bathrooms} BA</span>
                          </div>
                        </div>

                        <div className="space-y-1 text-xs">
                          <div className="flex justify-between">
                            <span className="text-[#1F1D1C]/65">
                              Total Contract Price
                            </span>
                            <span className="font-bold text-sm text-[#1F1D1C]">
                              {formatPHP(unit.tcp)}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#1F1D1C]/65">
                              Reservation Fee
                            </span>
                            <span className="font-semibold text-[#C86D8A]">
                              {formatPHP(unit.reservationFee)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={!isAvailable}
                        onClick={() =>
                          onReserveItem({
                            kind: "condo",
                            unit,
                            theme: activeTheme,
                          })
                        }
                        className="w-full py-3 rounded-full bg-[#C86D8A] hover:bg-[#b55a77] disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-semibold tracking-wide inline-flex items-center justify-center gap-2 transition-colors"
                      >
                        {isAvailable
                          ? "Reserve Condominium Unit"
                          : `Status: ${unit.status}`}
                        {isAvailable && <ArrowRight className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* PRIME LAND PARCELS VIEW */}
        {activeTab === "land" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {landParcels.map((parcel) => {
              const isAvailable = parcel.status === "Available";
              return (
                <div
                  key={parcel.id}
                  className="bg-white rounded-3xl border border-[#E5E0D8] shadow-sm overflow-hidden flex flex-col"
                >
                  <div className="relative h-52 bg-[#E5E0D8]">
                    <img
                      src={parcel.image}
                      alt={parcel.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                    <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-white/95 text-[#1F1D1C] text-[11px] font-semibold border border-[#E5E0D8]">
                      {parcel.zoning}
                    </span>
                    <span
                      className={`absolute top-3 right-3 px-3 py-1 rounded-full text-[11px] font-semibold ${getEditorialStatusBadge(
                        parcel.status
                      )}`}
                    >
                      {parcel.status}
                    </span>
                  </div>

                  <div className="p-6 flex-1 flex flex-col justify-between space-y-5">
                    <div className="space-y-4">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#C86D8A]">
                          {parcel.category}
                        </p>
                        <h3 className="font-display text-2xl font-semibold text-[#1F1D1C] mt-0.5">
                          {parcel.title}
                        </h3>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5 text-xs bg-[#FAF8F5] rounded-2xl p-3.5 border border-[#E5E0D8]">
                        <div>
                          <span className="text-[#1F1D1C]/60 block">
                            Lot Area
                          </span>
                          <span className="font-semibold text-[#1F1D1C] inline-flex items-center gap-1 mt-0.5">
                            <Maximize2 className="w-3.5 h-3.5 text-[#C86D8A]" />
                            {parcel.lotAreaSqm} sqm
                          </span>
                        </div>
                        <div>
                          <span className="text-[#1F1D1C]/60 block">
                            Price / sqm
                          </span>
                          <span className="font-semibold text-[#1F1D1C] mt-0.5 block">
                            {formatPHP(parcel.pricePerSqm)}
                          </span>
                        </div>
                        <div>
                          <span className="text-[#1F1D1C]/60 block">
                            Frontage
                          </span>
                          <span className="font-semibold text-[#1F1D1C] inline-flex items-center gap-1 mt-0.5">
                            <Compass className="w-3.5 h-3.5 text-[#C86D8A]" />
                            {parcel.frontageMeters} m
                          </span>
                        </div>
                        <div>
                          <span className="text-[#1F1D1C]/60 block">
                            Title Status
                          </span>
                          <span className="font-semibold text-emerald-800 inline-flex items-center gap-1 mt-0.5">
                            <FileCheck2 className="w-3.5 h-3.5" />
                            {parcel.titleStatus}
                          </span>
                        </div>
                      </div>

                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#1F1D1C]/65 mb-2">
                          Utilities & Access
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {parcel.utilities.map((u) => (
                            <span
                              key={u}
                              className="px-2.5 py-1 rounded-full bg-[#FAF8F5] border border-[#E5E0D8] text-[11px] text-[#1F1D1C]/85"
                            >
                              {u}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#1F1D1C]/65 mb-1.5">
                          Terrain & Highlights
                        </p>
                        <ul className="space-y-1 text-xs text-[#1F1D1C]/80">
                          {parcel.terrainFeatures.map((t) => (
                            <li key={t} className="flex items-center gap-1.5">
                              <Layers className="w-3.5 h-3.5 text-[#C86D8A] shrink-0" />
                              <span>{t}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-[#E5E0D8] space-y-3">
                      <div className="flex items-baseline justify-between">
                        <span className="text-xs text-[#1F1D1C]/65">
                          Total Contract Price
                        </span>
                        <span className="font-display text-2xl font-bold text-[#1F1D1C]">
                          {formatPHP(parcel.tcp)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[#1F1D1C]/65 flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#C86D8A]" />
                          Reservation Fee
                        </span>
                        <span className="font-semibold text-[#C86D8A]">
                          {formatPHP(parcel.reservationFee)}
                        </span>
                      </div>
                      <button
                        type="button"
                        disabled={!isAvailable}
                        onClick={() =>
                          onReserveItem({ kind: "land", parcel })
                        }
                        className="w-full py-3 rounded-full bg-[#C86D8A] hover:bg-[#b55a77] disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-semibold tracking-wide inline-flex items-center justify-center gap-2 transition-colors"
                      >
                        {isAvailable
                          ? "Reserve Land Parcel"
                          : `Status: ${parcel.status}`}
                        {isAvailable && <ArrowRight className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
