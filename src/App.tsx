import { useEffect, useRef, useState } from "react";
import {
  Bath,
  BedDouble,
  Building2,
  ChevronDown,
  Compass,
  Heart,
  Home,
  LayoutGrid,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  Menu,
  MessageSquare,
  Phone,
  Search,
  Send,
  Shield,
  Sparkles,
  Trees,
  UserCheck,
  X,
} from "lucide-react";
import type { User } from "@supabase/supabase-js";
import {
  supabase,
  type AgentRecord,
  type CustomerProfile,
  type PropertyRecord,
  type PropertyType,
  type ReservationSettings,
} from "./lib/supabase";
import {
  formatPHP,
  getPropertyStatusStyle,
  isPropertyReservable,
} from "./lib/format";
import { AuthModal } from "./components/AuthModal";
import { PropertyDetailView } from "./components/PropertyDetailView";
import { ReservationWizard } from "./components/ReservationWizard";
import { CustomerTrackingDashboard } from "./components/CustomerTrackingDashboard";
import { AgentChatModal } from "./components/AgentChatModal";

type Screen =
  | "landing"
  | "catalog"
  | "detail"
  | "contact"
  | "reservation"
  | "track"
  | "favorites";

function AgentAvatar({
  agent,
  size = 44,
}: {
  agent: AgentRecord;
  size?: number;
}) {
  if (agent.avatar) {
    return (
      <img
        src={agent.avatar}
        alt={agent.name}
        style={{ width: size, height: size }}
        className="rounded-full object-cover border border-[#E6B8C2] shrink-0"
      />
    );
  }
  return (
    <div
      style={{
        width: size,
        height: size,
        backgroundColor: agent.color || "#D87093",
      }}
      className="rounded-full flex items-center justify-center text-white font-semibold text-xs shrink-0"
    >
      {agent.initials}
    </div>
  );
}

function PropertyTypeIcon({ type }: { type: PropertyType }) {
  if (type === "House") return <Home className="w-3.5 h-3.5 text-[#D87093]" />;
  if (type === "Condo")
    return <Building2 className="w-3.5 h-3.5 text-[#D87093]" />;
  return <Trees className="w-3.5 h-3.5 text-[#D87093]" />;
}

function PropertyCard({
  p,
  isFav,
  hasActiveUserRes,
  onFav,
  onView,
  onReserve,
  onContact,
}: {
  p: PropertyRecord;
  isFav: boolean;
  hasActiveUserRes?: boolean;
  onFav: (id: number) => void;
  onView: () => void;
  onReserve: () => void;
  onContact: () => void;
}) {
  const reservable = isPropertyReservable(p.status) && !hasActiveUserRes;

  return (
    <div className="bg-white rounded-3xl overflow-hidden shadow-sm border border-[#E6B8C2] card-hover flex flex-col">
      <div className="relative bg-[#F9F6F0] h-60">
        <img
          src={p.image}
          alt={p.name}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/25 to-transparent" />
        {p.badge && (
          <span className="absolute top-3 left-3 px-3 py-1 rounded-full text-[11px] font-semibold bg-white/95 text-[#880E4F] border border-[#E6B8C2] shadow-sm">
            {p.badge}
          </span>
        )}
        <button
          type="button"
          onClick={() => onFav(p.property_id)}
          aria-label={isFav ? "Remove from saved" : "Save property"}
          className="absolute top-3 right-3 w-8 h-8 bg-white/95 rounded-full flex items-center justify-center shadow-sm hover:scale-105 transition-transform"
        >
          <Heart
            className={`w-4 h-4 ${
              isFav ? "fill-[#D87093] text-[#D87093]" : "text-[#8a7a7a]"
            }`}
          />
        </button>
        <span className="absolute bottom-3 left-3 bg-white/95 text-[#2D2427] text-xs font-semibold px-2.5 py-1 rounded-full inline-flex items-center gap-1.5">
          <PropertyTypeIcon type={p.type} />
          {p.type}
        </span>
      </div>

      <div className="p-4 flex flex-col flex-1">
        <div className="mb-2">
          <span
            className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${getPropertyStatusStyle(
              p.status
            )}`}
          >
            {p.status}
          </span>
        </div>
        <h3 className="font-display font-semibold text-lg text-[#2D2427] leading-snug mb-1">
          {p.name}
        </h3>
        <div className="flex items-start gap-1.5 text-[#8a7a7a] text-xs mb-2.5">
          <MapPin className="w-3.5 h-3.5 text-[#D87093] shrink-0 mt-0.5" />
          <span className="leading-relaxed line-clamp-2">{p.location}</span>
        </div>

        {p.type !== "Land" ? (
          <div className="flex flex-wrap gap-3 text-xs text-[#8a7a7a] mb-3">
            <span className="inline-flex items-center gap-1">
              <BedDouble className="w-3.5 h-3.5 text-[#D87093]" />
              {p.bedrooms ?? 0} bed
            </span>
            <span className="inline-flex items-center gap-1">
              <Bath className="w-3.5 h-3.5 text-[#D87093]" />
              {p.bathrooms ?? 0} bath
            </span>
            <span>{p.floor_area || p.sqm}</span>
          </div>
        ) : (
          <div className="text-xs text-[#8a7a7a] mb-3">
            {p.lot_area || p.sqm} lot area
          </div>
        )}

        <p className="font-display text-xl font-bold text-[#880E4F] mb-3">
          {formatPHP(p.price)}
        </p>

        <div className="mt-auto flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onView}
            className="btn-primary flex-1 min-w-[80px] text-xs py-2 px-3"
          >
            Details
          </button>
          <button
            type="button"
            disabled={!reservable}
            onClick={onReserve}
            className="btn-outline text-xs py-2 px-3 shrink-0"
          >
            Reserve
          </button>
          <button
            type="button"
            onClick={onContact}
            className="btn-outline text-xs py-2 px-3 shrink-0"
          >
            Chat
          </button>
        </div>
      </div>
    </div>
  );
}

function NavBar({
  screen,
  onNav,
  onNavTrack,
  favCount,
  user,
  onOpenAuth,
  onSignOut,
}: {
  screen: Screen;
  onNav: (to: Screen, filter?: PropertyType | "All") => void;
  onNavTrack: (tab: "reservations" | "viewings") => void;
  favCount: number;
  user: User | null;
  onOpenAuth: () => void;
  onSignOut: () => void;
}) {
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const transparent = screen === "landing";

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 border-b transition-all ${
        transparent
          ? "bg-[#2D2427]/35 backdrop-blur-md border-white/15"
          : "bg-[#FFF0F5]/95 backdrop-blur-md border-[#E6B8C2]"
      }`}
    >
      <div className="max-w-7xl mx-auto px-5 h-16 flex items-center justify-between">
        <button
          type="button"
          onClick={() => onNav("landing")}
          className={`font-display text-2xl font-bold tracking-tight ${
            transparent ? "text-white" : "text-[#2D2427]"
          }`}
        >
          AM <span className="text-[#D87093]">Residences</span>
        </button>

        {/* Desktop Nav */}
        <div className="hidden lg:flex items-center gap-1">
          <button
            type="button"
            onClick={() => onNav("landing")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-colors ${
              transparent
                ? "text-white/85 hover:text-white hover:bg-white/10"
                : "text-[#8a7a7a] hover:text-[#2D2427] hover:bg-white/70"
            }`}
          >
            Home
          </button>

          <div
            className="relative"
            onMouseEnter={() => setCatalogOpen(true)}
            onMouseLeave={() => setCatalogOpen(false)}
          >
            <button
              type="button"
              onClick={() => onNav("catalog", "All")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1 transition-colors ${
                transparent
                  ? "text-white/85 hover:text-white hover:bg-white/10"
                  : "text-[#8a7a7a] hover:text-[#2D2427] hover:bg-white/70"
              }`}
            >
              Properties <ChevronDown className="w-3.5 h-3.5" />
            </button>
            {catalogOpen && (
              <div className="absolute top-full left-0 mt-1 bg-white rounded-2xl shadow-xl border border-[#E6B8C2] overflow-hidden w-48 py-1.5">
                {(["All", "House", "Condo", "Land"] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => {
                      onNav("catalog", f);
                      setCatalogOpen(false);
                    }}
                    className="w-full text-left px-4 py-2.5 text-xs font-semibold text-[#2D2427] hover:bg-[#FFF0F5] hover:text-[#880E4F] flex items-center gap-2 transition-colors"
                  >
                    {f === "All" ? (
                      <LayoutGrid className="w-3.5 h-3.5 text-[#D87093]" />
                    ) : (
                      <PropertyTypeIcon type={f} />
                    )}
                    {f === "All" ? "All Properties" : f}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => onNav("contact")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-colors ${
              transparent
                ? "text-white/85 hover:text-white hover:bg-white/10"
                : "text-[#8a7a7a] hover:text-[#2D2427] hover:bg-white/70"
            }`}
          >
            Contact Agent
          </button>

          <button
            type="button"
            onClick={() => onNavTrack("reservations")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-colors ${
              transparent
                ? "text-white/85 hover:text-white hover:bg-white/10"
                : "text-[#8a7a7a] hover:text-[#2D2427] hover:bg-white/70"
            }`}
          >
            My Reservations
          </button>

          <button
            type="button"
            onClick={() => onNavTrack("viewings")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-colors ${
              transparent
                ? "text-white/85 hover:text-white hover:bg-white/10"
                : "text-[#8a7a7a] hover:text-[#2D2427] hover:bg-white/70"
            }`}
          >
            My Viewings
          </button>

          {favCount > 0 && (
            <button
              type="button"
              onClick={() => onNav("favorites")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-colors ${
                transparent
                  ? "text-white/85 hover:text-white hover:bg-white/10"
                  : "text-[#880E4F] hover:bg-white/70"
              }`}
            >
              <Heart className="w-3.5 h-3.5 fill-[#D87093] text-[#D87093]" />
              {favCount}
            </button>
          )}
        </div>

        {/* Auth & CTA */}
        <div className="hidden lg:flex items-center gap-2.5">
          {user ? (
            <div className="flex items-center gap-2">
              <span
                className={`text-xs font-medium ${
                  transparent ? "text-white/90" : "text-[#2D2427]"
                }`}
              >
                {user.email}
              </span>
              <button
                type="button"
                onClick={onSignOut}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                  transparent
                    ? "border-white/40 text-white hover:bg-white/15"
                    : "border-[#E6B8C2] text-[#880E4F] hover:bg-white"
                }`}
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold border transition-colors ${
                transparent
                  ? "border-white/40 text-white hover:bg-white/15"
                  : "border-[#E6B8C2] text-[#880E4F] hover:bg-white"
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              Sign In
            </button>
          )}
          <button
            type="button"
            onClick={() => onNav("catalog", "All")}
            className="btn-primary text-xs py-2 px-5"
          >
            Browse Properties
          </button>
        </div>

        {/* Mobile menu toggle */}
        <button
          type="button"
          className={`lg:hidden p-1.5 ${
            transparent ? "text-white" : "text-[#2D2427]"
          }`}
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? (
            <X className="w-6 h-6" />
          ) : (
            <Menu className="w-6 h-6" />
          )}
        </button>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="lg:hidden bg-white border-t border-[#E6B8C2] py-3 px-5 space-y-1">
          {[
            { label: "Home", to: "landing" as Screen },
            { label: "All Properties", to: "catalog" as Screen, filter: "All" as const },
            { label: "Houses", to: "catalog" as Screen, filter: "House" as PropertyType },
            { label: "Condominiums", to: "catalog" as Screen, filter: "Condo" as PropertyType },
            { label: "Land & Lots", to: "catalog" as Screen, filter: "Land" as PropertyType },
            { label: "Contact Agent", to: "contact" as Screen },
          ].map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => {
                onNav(item.to, item.filter ?? "All");
                setMobileOpen(false);
              }}
              className="w-full text-left px-3 py-2.5 rounded-xl text-xs font-semibold uppercase tracking-wider text-[#2D2427] hover:bg-[#FFF0F5]"
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              onNavTrack("reservations");
              setMobileOpen(false);
            }}
            className="w-full text-left px-3 py-2.5 rounded-xl text-xs font-semibold uppercase tracking-wider text-[#2D2427] hover:bg-[#FFF0F5]"
          >
            My Reservations
          </button>
          <button
            type="button"
            onClick={() => {
              onNavTrack("viewings");
              setMobileOpen(false);
            }}
            className="w-full text-left px-3 py-2.5 rounded-xl text-xs font-semibold uppercase tracking-wider text-[#2D2427] hover:bg-[#FFF0F5]"
          >
            My Viewings
          </button>
          <div className="pt-2 border-t border-[#E6B8C2]/50">
            {user ? (
              <button
                type="button"
                onClick={() => {
                  onSignOut();
                  setMobileOpen(false);
                }}
                className="w-full btn-outline text-xs py-2.5"
              >
                Sign Out ({user.email})
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onOpenAuth();
                  setMobileOpen(false);
                }}
                className="w-full btn-primary text-xs py-2.5"
              >
                Sign In / Register
              </button>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}

export default function App() {
  const [screen, setScreen] = useState<Screen>("landing");
  const [prevScreen, setPrevScreen] = useState<Screen>("landing");
  const [trackTab, setTrackTab] = useState<"reservations" | "viewings">(
    "reservations"
  );
  const [catalogFilter, setCatalogFilter] = useState<PropertyType | "All">(
    "All"
  );
  const [searchQuery, setSearchQuery] = useState("");

  const [properties, setProperties] = useState<PropertyRecord[]>([]);
  const [agents, setAgents] = useState<AgentRecord[]>([]);
  const [settings, setSettings] = useState<ReservationSettings | null>(null);
  const [dataLoading, setDataLoading] = useState(true);

  const [selectedProp, setSelectedProp] = useState<PropertyRecord | null>(null);
  const [favorites, setFavorites] = useState<number[]>([]);

  // Auth & Profile
  const [user, setUser] = useState<User | null>(null);
  const [customerProfile, setCustomerProfile] =
    useState<CustomerProfile | null>(null);
  const [userReservedPropIds, setUserReservedPropIds] = useState<number[]>([]);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authContextMsg, setAuthContextMsg] = useState<string | undefined>(
    undefined
  );
  const [pendingReserveProp, setPendingReserveProp] =
    useState<PropertyRecord | null>(null);
  const [pendingScreenAfterAuth, setPendingScreenAfterAuth] =
    useState<Screen | null>(null);

  // Contact inquiry state
  const [activeContactAgentId, setActiveContactAgentId] = useState<
    number | null
  >(null);
  const [inquirySenderName, setInquirySenderName] = useState("");
  const [inquirySenderEmail, setInquirySenderEmail] = useState("");
  const [inquirySenderPhone, setInquirySenderPhone] = useState("");
  const [inquiryMsg, setInquiryMsg] = useState("");
  const [inquirySentFor, setInquirySentFor] = useState<number | null>(null);

  // Live Agent Chat Modal state
  const [chatOpen, setChatOpen] = useState(false);
  const [chatAgent, setChatAgent] = useState<AgentRecord | null>(null);
  const [chatProperty, setChatProperty] = useState<PropertyRecord | null>(null);

  const openAgentChat = (
    prop: PropertyRecord | null,
    explicitAgent?: AgentRecord
  ) => {
    const targetAgent =
      explicitAgent ||
      (prop ? agents.find((a) => a.agent_id === prop.agent_id) : undefined) ||
      agents[0] ||
      null;
    setChatProperty(prop);
    setChatAgent(targetAgent);
    setChatOpen(true);
  };

  const scrollRef = useRef<HTMLDivElement>(null);

  const loadCatalogData = async () => {
    setDataLoading(true);
    try {
      const [{ data: propRows }, { data: agentRows }, { data: setRow }] =
        await Promise.all([
          supabase
            .from("properties")
            .select("*")
            .order("property_id", { ascending: true }),
          supabase
            .from("agents")
            .select("*")
            .order("agent_id", { ascending: true }),
          supabase
            .from("reservation_settings")
            .select("*")
            .eq("setting_key", "default")
            .maybeSingle(),
        ]);

      if (propRows) setProperties(propRows as PropertyRecord[]);
      if (agentRows) setAgents(agentRows as AgentRecord[]);
      if (setRow) setSettings(setRow as ReservationSettings);
    } finally {
      setDataLoading(false);
    }
  };

  const loadUserContext = async (u: User | null) => {
    if (!u) {
      setCustomerProfile(null);
      setUserReservedPropIds([]);
      setFavorites([]);
      return;
    }

    const [{ data: cust }, { data: favRows }, { data: activeRes }] =
      await Promise.all([
        supabase
          .from("customers")
          .select("*")
          .eq("user_id", u.id)
          .maybeSingle(),
        supabase
          .from("customer_favorites")
          .select("property_id")
          .eq("user_id", u.id),
        supabase
          .from("reservations")
          .select("property_id")
          .eq("user_id", u.id)
          .in("status", [
            "Pending",
            "Pending Payment",
            "Pending Verification",
            "Additional Requirements Needed",
            "Confirmed",
            "Processing",
            "Ready for Turnover",
          ]),
      ]);

    setUserReservedPropIds(
      (activeRes || []).map((r: { property_id: number }) => r.property_id)
    );

    if (cust) {
      setCustomerProfile(cust as CustomerProfile);
      setInquirySenderName((cust as CustomerProfile).full_name || "");
      setInquirySenderEmail((cust as CustomerProfile).email || u.email || "");
      setInquirySenderPhone((cust as CustomerProfile).contact_number || "");
    } else {
      setInquirySenderEmail(u.email || "");
    }
    if (favRows) {
      setFavorites(favRows.map((f: { property_id: number }) => f.property_id));
    }
  };

  useEffect(() => {
    loadCatalogData();

    supabase.auth.getSession().then(({ data }) => {
      const sessionUser = data.session?.user ?? null;
      setUser(sessionUser);
      loadUserContext(sessionUser);
    });

    const { data: authSub } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        const sessionUser = session?.user ?? null;
        setUser(sessionUser);
        loadUserContext(sessionUser);
      }
    );

    return () => {
      authSub.subscription.unsubscribe();
    };
  }, []);

  const go = (to: Screen, filter?: PropertyType | "All") => {
    setPrevScreen(screen);
    if (filter !== undefined) setCatalogFilter(filter);
    setScreen(to);
    scrollRef.current?.scrollTo(0, 0);
  };

  const navTo = (to: Screen, filter?: PropertyType | "All") => {
    if (to === "track" && !user) {
      setPendingScreenAfterAuth("track");
      setAuthContextMsg(
        "Please sign in to view your reservation status and viewings."
      );
      setAuthModalOpen(true);
      return;
    }
    go(to, filter);
  };

  const navToTrackTab = (tab: "reservations" | "viewings") => {
    setTrackTab(tab);
    navTo("track");
  };

  const toggleFav = async (propertyId: number) => {
    const exists = favorites.includes(propertyId);
    setFavorites((prev) =>
      exists ? prev.filter((id) => id !== propertyId) : [...prev, propertyId]
    );
    if (user) {
      if (exists) {
        await supabase
          .from("customer_favorites")
          .delete()
          .eq("user_id", user.id)
          .eq("property_id", propertyId);
      } else {
        await supabase
          .from("customer_favorites")
          .insert({ user_id: user.id, property_id: propertyId });
      }
    }
  };

  const handleStartReservation = (p: PropertyRecord) => {
    if (
      !isPropertyReservable(p.status) ||
      userReservedPropIds.includes(p.property_id)
    ) {
      setSelectedProp(p);
      go("detail");
      return;
    }
    setSelectedProp(p);
    if (!user) {
      setPendingReserveProp(p);
      setAuthContextMsg(
        `Sign in or create an account to reserve ${p.name}. You will be returned directly to the reservation process.`
      );
      setAuthModalOpen(true);
      return;
    }
    go("reservation");
  };

  const handleAuthenticated = () => {
    setAuthModalOpen(false);
    setAuthContextMsg(undefined);
    if (pendingReserveProp) {
      setSelectedProp(pendingReserveProp);
      setPendingReserveProp(null);
      go("reservation");
    } else if (pendingScreenAfterAuth) {
      const target = pendingScreenAfterAuth;
      setPendingScreenAfterAuth(null);
      go(target);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    if (screen === "reservation" || screen === "track") {
      go("landing");
    }
  };

  const handleSendInquiry = async (agentId: number) => {
    if (
      !inquirySenderName.trim() ||
      !inquirySenderEmail.trim() ||
      !inquiryMsg.trim()
    ) {
      return;
    }
    const { error } = await supabase.from("agent_inquiries").insert({
      user_id: user?.id ?? null,
      agent_id: agentId,
      property_id: selectedProp?.property_id ?? null,
      sender_name: inquirySenderName.trim(),
      sender_email: inquirySenderEmail.trim(),
      sender_phone: inquirySenderPhone.trim() || null,
      message: inquiryMsg.trim(),
    });
    if (!error) {
      setInquirySentFor(agentId);
    }
  };

  const FEATURED_IDS = [9, 14, 11]; // AM Haven Residence, AM Loft, AM Prism
  const featured = FEATURED_IDS.map((id) =>
    properties.find((p) => p.property_id === id)
  ).filter((p): p is PropertyRecord => Boolean(p));

  const ALL_ORDER = [1, 9, 6, 11, 13, 14];
  const HOUSE_ORDER = [1, 9, 8];
  const CONDO_ORDER = [13];

  const filteredCatalog = properties
    .filter((p) => {
      const typeMatch = catalogFilter === "All" || p.type === catalogFilter;
      const q = searchQuery.toLowerCase();
      const qMatch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.location.toLowerCase().includes(q);
      return typeMatch && qMatch;
    })
    .sort((a, b) => {
      const order =
        catalogFilter === "House"
          ? HOUSE_ORDER
          : catalogFilter === "Condo"
          ? CONDO_ORDER
          : catalogFilter === "All"
          ? ALL_ORDER
          : [];
      const ia = order.indexOf(a.property_id);
      const ib = order.indexOf(b.property_id);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.property_id - b.property_id;
    });

  return (
    <div ref={scrollRef} className="h-full overflow-y-auto bg-[#FFF0F5]">
      <NavBar
        screen={screen}
        onNav={navTo}
        onNavTrack={navToTrackTab}
        favCount={favorites.length}
        user={user}
        onOpenAuth={() => {
          setPendingReserveProp(null);
          setAuthContextMsg(undefined);
          setAuthModalOpen(true);
        }}
        onSignOut={handleSignOut}
      />

      <main className={screen === "landing" ? "" : "pt-16"}>
        {/* LANDING PAGE */}
        {screen === "landing" && (
          <div>
            <section className="relative min-h-screen flex items-center">
              <div
                className="absolute inset-0 bg-cover bg-center"
                style={{
                  backgroundImage:
                    "url(https://i.pinimg.com/736x/c2/c8/0a/c2c80a65e92723c24fff3a1aa24d59cb.jpg)",
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#2D2427]/85 via-[#2D2427]/50 to-transparent" />
              <div className="relative max-w-7xl mx-auto px-5 w-full pt-20">
                <div className="max-w-xl animate-fade-in">
                  <p className="text-[#f3d6e0] font-semibold tracking-[0.25em] text-xs uppercase mb-4">
                    AM Residences — Negros Occidental
                  </p>
                  <h1 className="font-display text-5xl md:text-7xl font-semibold text-white leading-tight mb-4">
                    Your Home,
                    <br />
                    <em className="text-[#f3d6e0]">Beautifully Found.</em>
                  </h1>
                  <p className="text-white/80 text-base mb-8 max-w-md leading-relaxed">
                    Discover curated houses, condominiums, and residential
                    estates with transparent pricing, financing estimates, and
                    secure online reservations.
                  </p>
                  <div className="flex flex-wrap gap-4">
                    <button
                      type="button"
                      onClick={() => go("catalog", "All")}
                      className="btn-primary text-sm py-3.5 px-8"
                    >
                      Browse Properties
                    </button>
                    <button
                      type="button"
                      onClick={() => navToTrackTab("reservations")}
                      className="bg-white/15 backdrop-blur-sm text-white border border-white/40 rounded-full px-7 py-3.5 font-semibold text-sm hover:bg-white/25 transition-colors"
                    >
                      Track Reservation
                    </button>
                    <button
                      type="button"
                      onClick={() => navToTrackTab("viewings")}
                      className="bg-white/15 backdrop-blur-sm text-white border border-white/40 rounded-full px-7 py-3.5 font-semibold text-sm hover:bg-white/25 transition-colors"
                    >
                      My Viewings
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* Category Cards */}
            <section className="max-w-7xl mx-auto px-5 py-16">
              <p className="text-[#D87093] text-xs font-semibold tracking-[0.2em] uppercase text-center mb-2">
                Browse by Category
              </p>
              <h2 className="font-display text-3xl md:text-4xl font-semibold text-[#2D2427] text-center mb-10">
                Curated Residential Portfolio
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {(
                  [
                    {
                      type: "House" as PropertyType,
                      title: "Houses",
                      sub: "Private family residences",
                      img: "https://i.pinimg.com/736x/e4/d1/fa/e4d1fa7e4fd936872fea66a4d164b700.jpg",
                    },
                    {
                      type: "Condo" as PropertyType,
                      title: "Condominiums",
                      sub: "Modern urban residences",
                      img: "https://i.pinimg.com/736x/d3/36/6b/d3366bd315a3641c538804e086190cc0.jpg",
                    },
                    {
                      type: "Land" as PropertyType,
                      title: "Land & Lots",
                      sub: "Prime residential estates",
                      img: "https://i.pinimg.com/736x/94/4b/b1/944bb13d353b4435c581a92cf06c5098.jpg",
                    },
                  ] as const
                ).map((cat) => (
                  <button
                    key={cat.type}
                    type="button"
                    onClick={() => go("catalog", cat.type)}
                    className="relative rounded-3xl overflow-hidden text-left group card-hover"
                    style={{ minHeight: 220 }}
                  >
                    <img
                      src={cat.img}
                      alt={cat.title}
                      className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#2D2427]/85 to-[#2D2427]/15" />
                    <div className="relative p-6 h-full flex flex-col justify-end">
                      <h3 className="font-display text-2xl font-semibold text-white">
                        {cat.title}
                      </h3>
                      <p className="text-white/75 text-xs mt-1">
                        {properties.filter((p) => p.type === cat.type).length}{" "}
                        listings · {cat.sub}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </section>

            {/* Featured Properties */}
            <section className="bg-[#F9F6F0] py-16">
              <div className="max-w-7xl mx-auto px-5">
                <div className="flex items-end justify-between mb-10">
                  <div>
                    <p className="text-[#D87093] text-xs font-semibold tracking-[0.2em] uppercase mb-2">
                      Featured Selection
                    </p>
                    <h2 className="font-display text-3xl md:text-4xl font-semibold text-[#2D2427]">
                      Featured Properties
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => go("catalog", "All")}
                    className="hidden md:block text-xs font-semibold uppercase tracking-wider text-[#880E4F] hover:text-[#D87093]"
                  >
                    View All Properties
                  </button>
                </div>

                {dataLoading ? (
                  <p className="text-sm text-[#8a7a7a] text-center py-10">
                    Loading featured properties...
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {featured.map((p) => (
                      <PropertyCard
                        key={p.property_id}
                        p={p}
                        isFav={favorites.includes(p.property_id)}
                        hasActiveUserRes={userReservedPropIds.includes(
                          p.property_id
                        )}
                        onFav={toggleFav}
                        onView={() => {
                          setSelectedProp(p);
                          go("detail");
                        }}
                        onReserve={() => handleStartReservation(p)}
                        onContact={() => openAgentChat(p)}
                      />
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* About Section */}
            <section id="about" className="py-16">
              <div className="max-w-7xl mx-auto px-5 grid grid-cols-1 md:grid-cols-2 gap-14 items-center">
                <div className="grid grid-cols-2 gap-3">
                  <img
                    src="https://i.pinimg.com/736x/b2/36/62/b236629fe7d3109e5293820ef7a4cc71.jpg"
                    alt="Interior"
                    className="rounded-3xl h-56 object-cover w-full"
                  />
                  <img
                    src="https://i.pinimg.com/1200x/29/48/84/294884e3dc8d55a058df01381e4b19a1.jpg"
                    alt="Exterior"
                    className="rounded-3xl h-56 object-cover w-full mt-8"
                  />
                  <img
                    src="https://i.pinimg.com/736x/3d/74/57/3d745718194412d8e42b721ef1349812.jpg"
                    alt="Living"
                    className="rounded-3xl h-36 object-cover w-full"
                  />
                  <img
                    src="https://i.pinimg.com/736x/f3/8c/5c/f38c5cee788406cf9a0410d25e33592c.jpg"
                    alt="Residence"
                    className="rounded-3xl h-36 object-cover w-full mt-8"
                  />
                </div>
                <div>
                  <p className="text-[#D87093] text-xs font-semibold tracking-[0.2em] uppercase mb-3">
                    About AM Residences
                  </p>
                  <h2 className="font-display text-3xl md:text-4xl font-semibold text-[#2D2427] mb-5 leading-tight">
                    A Refined Standard in Philippine Real Estate Reservations.
                  </h2>
                  <p className="text-sm text-[#8a7a7a] leading-relaxed mb-6">
                    AM Residences provides buyers with transparent contract
                    pricing, verified property availability, direct specialist
                    coordination, and secure document and payment verification.
                  </p>
                  <div className="grid grid-cols-2 gap-3 mb-8">
                    {[
                      {
                        icon: Compass,
                        label: "Verified Inventory",
                        desc: "Real-time unit availability",
                      },
                      {
                        icon: Sparkles,
                        label: "Financing Estimates",
                        desc: "Cash, Bank & Pag-IBIG options",
                      },
                      {
                        icon: UserCheck,
                        label: "Dedicated Specialists",
                        desc: "Licensed property advisors",
                      },
                      {
                        icon: Shield,
                        label: "Secure Transactions",
                        desc: "Encrypted document handling",
                      },
                    ].map((item) => {
                      const Icon = item.icon;
                      return (
                        <div
                          key={item.label}
                          className="bg-[#F9F6F0] rounded-2xl p-3.5 border border-[#E6B8C2]/70"
                        >
                          <Icon className="w-5 h-5 text-[#D87093] mb-2" />
                          <p className="font-semibold text-xs text-[#2D2427]">
                            {item.label}
                          </p>
                          <p className="text-[11px] text-[#8a7a7a] mt-0.5">
                            {item.desc}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => go("catalog", "All")}
                    className="btn-primary py-3 px-8"
                  >
                    Explore Available Units
                  </button>
                </div>
              </div>
            </section>

            {/* Agents Teaser */}
            <section className="bg-gradient-to-br from-[#f3d6e0] to-[#E6B8C2] py-16 px-5">
              <div className="max-w-4xl mx-auto text-center">
                <h2 className="font-display text-3xl font-semibold text-[#2D2427] mb-3">
                  Speak with an AM Residences Property Specialist
                </h2>
                <p className="text-sm text-[#2D2427]/75 mb-8">
                  Our licensed specialists are available for private site tours,
                  financing consultations, and reservation assistance.
                </p>
                <div className="flex flex-wrap justify-center gap-4 mb-8">
                  {agents.map((a) => (
                    <div
                      key={a.agent_id}
                      className="flex items-center gap-3 bg-white rounded-2xl px-4 py-3 border border-[#E6B8C2] shadow-sm"
                    >
                      <AgentAvatar agent={a} size={40} />
                      <div className="text-left">
                        <p className="font-semibold text-xs text-[#2D2427]">
                          {a.name}
                        </p>
                        <p className="text-[11px] text-emerald-700 font-semibold">
                          {a.status}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedProp(null);
                    go("contact");
                  }}
                  className="btn-primary py-3 px-8"
                >
                  Contact an Agent
                </button>
              </div>
            </section>

            <footer className="border-t border-[#E6B8C2] py-10 px-5 bg-[#FFF0F5]">
              <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
                <p className="font-display text-lg font-bold text-[#2D2427]">
                  AM <span className="text-[#D87093]">Residences</span>
                </p>
                <p className="text-[#8a7a7a] text-xs text-center">
                  2026 AM Residences Property Holdings Corp. Negros Occidental,
                  Philippines.
                </p>
                <div className="flex gap-5 text-xs text-[#8a7a7a]">
                  <button
                    type="button"
                    onClick={() => go("catalog", "All")}
                    className="hover:text-[#2D2427]"
                  >
                    Catalog
                  </button>
                  <button
                    type="button"
                    onClick={() => go("contact")}
                    className="hover:text-[#2D2427]"
                  >
                    Contact
                  </button>
                </div>
              </div>
            </footer>
          </div>
        )}

        {/* CATALOG PAGE */}
        {screen === "catalog" && (
          <div className="min-h-screen bg-[#FFF0F5] py-10 px-5">
            <div className="max-w-7xl mx-auto">
              <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D87093]">
                    Property Portfolio
                  </p>
                  <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#2D2427] mt-1">
                    {catalogFilter === "All"
                      ? "All Properties"
                      : `${catalogFilter} Listings`}
                  </h1>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="relative">
                    <Search className="w-4 h-4 text-[#8a7a7a] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search name or location..."
                      className="input-field pl-9 w-64"
                    />
                  </div>
                  <div className="flex gap-1.5">
                    {(["All", "House", "Condo", "Land"] as const).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setCatalogFilter(f)}
                        className={`px-3.5 py-2 rounded-full text-xs font-semibold border transition-colors ${
                          catalogFilter === f
                            ? "bg-[#D87093] text-white border-[#D87093]"
                            : "bg-white text-[#880E4F] border-[#E6B8C2]"
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {filteredCatalog.length === 0 ? (
                <div className="bg-white rounded-2xl border border-[#E6B8C2] p-12 text-center text-sm text-[#8a7a7a]">
                  No properties match your current filter.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredCatalog.map((p) => (
                    <PropertyCard
                      key={p.property_id}
                      p={p}
                      isFav={favorites.includes(p.property_id)}
                      hasActiveUserRes={userReservedPropIds.includes(
                        p.property_id
                      )}
                      onFav={toggleFav}
                      onView={() => {
                        setSelectedProp(p);
                        go("detail");
                      }}
                      onReserve={() => handleStartReservation(p)}
                      onContact={() => {
                        setSelectedProp(p);
                        go("contact");
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* FAVORITES PAGE */}
        {screen === "favorites" && (
          <div className="min-h-screen bg-[#FFF0F5] py-10 px-5">
            <div className="max-w-7xl mx-auto">
              <h1 className="font-display text-3xl font-semibold text-[#2D2427] mb-6">
                Saved Properties
              </h1>
              {favorites.length === 0 ? (
                <div className="bg-white rounded-2xl border border-[#E6B8C2] p-12 text-center space-y-4">
                  <p className="text-sm text-[#8a7a7a]">
                    You have not saved any properties yet.
                  </p>
                  <button
                    type="button"
                    onClick={() => go("catalog", "All")}
                    className="btn-primary"
                  >
                    Browse Properties
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {properties
                    .filter((p) => favorites.includes(p.property_id))
                    .map((p) => (
                      <PropertyCard
                        key={p.property_id}
                        p={p}
                        isFav={true}
                        onFav={toggleFav}
                        onView={() => {
                          setSelectedProp(p);
                          go("detail");
                        }}
                        onReserve={() => handleStartReservation(p)}
                        onContact={() => openAgentChat(p)}
                      />
                    ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* PROPERTY DETAIL VIEW */}
        {screen === "detail" && selectedProp && (
          <PropertyDetailView
            property={
              properties.find(
                (p) => p.property_id === selectedProp.property_id
              ) || selectedProp
            }
            agent={agents.find((a) => a.agent_id === selectedProp.agent_id)}
            agents={agents}
            isFavorite={favorites.includes(selectedProp.property_id)}
            onToggleFavorite={toggleFav}
            onBack={() =>
              go(prevScreen === "detail" ? "catalog" : prevScreen)
            }
            onStartReservation={handleStartReservation}
            onContactAgent={(prop) => openAgentChat(prop)}
            onGoToTracking={() => navToTrackTab("viewings")}
            hasActiveUserRes={userReservedPropIds.includes(
              selectedProp.property_id
            )}
            userId={user?.id}
            userEmail={user?.email}
            userName={customerProfile?.full_name}
          />
        )}

        {/* RESERVATION WIZARD */}
        {screen === "reservation" && selectedProp && user && (
          <ReservationWizard
            property={
              properties.find(
                (p) => p.property_id === selectedProp.property_id
              ) || selectedProp
            }
            agent={
              agents.find((a) => a.agent_id === selectedProp.agent_id) ||
              agents[0]
            }
            agents={agents}
            userId={user.id}
            userEmail={user.email || ""}
            userMeta={(user.user_metadata || {}) as Record<string, string>}
            customerProfile={customerProfile}
            settings={settings}
            onBackToProperty={() => go("detail")}
            onGoToTracking={() => navToTrackTab("reservations")}
            onReservationCompleted={() => {
              loadCatalogData();
              loadUserContext(user);
            }}
          />
        )}

        {/* CUSTOMER TRACKING DASHBOARD */}
        {screen === "track" && user && (
          <CustomerTrackingDashboard
            userId={user.id}
            properties={properties}
            agents={agents}
            initialTab={trackTab}
            onBrowseProperties={() => go("catalog", "All")}
            onContactAgent={(prop) => openAgentChat(prop)}
            onReserveProperty={(prop) => handleStartReservation(prop)}
            onReservationsChanged={() => {
              loadCatalogData();
              loadUserContext(user);
            }}
          />
        )}

        {/* CONTACT AGENT PAGE */}
        {screen === "contact" && (
          <div className="min-h-screen bg-[#FFF0F5] py-10 px-5">
            <div className="max-w-2xl mx-auto animate-slide-up">
              <div className="text-center mb-10">
                <p className="text-[#D87093] text-xs font-semibold tracking-[0.2em] uppercase mb-2">
                  Licensed Property Specialists
                </p>
                <h1 className="font-display text-3xl font-semibold text-[#2D2427]">
                  Contact an Agent
                </h1>
                <p className="text-[#8a7a7a] text-sm mt-2">
                  Connect directly with our property advisors for inquiries and
                  private viewings.
                </p>
              </div>

              <div className="space-y-5">
                {agents.map((agent) => (
                  <div
                    key={agent.agent_id}
                    className="bg-white rounded-3xl border border-[#E6B8C2] shadow-sm overflow-hidden"
                  >
                    <div className="p-5 flex items-center gap-4">
                      <AgentAvatar agent={agent} size={60} />
                      <div className="flex-1">
                        <h3 className="font-display font-semibold text-lg text-[#2D2427]">
                          {agent.name}
                        </h3>
                        <p className="text-xs text-[#8a7a7a]">{agent.title}</p>
                        <p className="text-xs text-emerald-700 font-semibold mt-0.5">
                          {agent.status}
                        </p>
                      </div>
                    </div>
                    <div className="border-t border-[#F9F6F0] px-5 py-3 flex flex-wrap gap-4 text-xs text-[#2D2427]">
                      <span className="inline-flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-[#D87093]" />
                        {agent.phone}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-[#D87093]" />
                        {agent.email}
                      </span>
                    </div>
                    <div className="border-t border-[#F9F6F0] px-5 py-4 flex gap-2">
                      <a
                        href={`tel:${agent.phone}`}
                        className="btn-outline flex-1 text-xs py-2.5 text-center inline-flex items-center justify-center gap-1.5"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        Call
                      </a>
                      <a
                        href={`mailto:${agent.email}`}
                        className="btn-outline flex-1 text-xs py-2.5 text-center inline-flex items-center justify-center gap-1.5"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        Email
                      </a>
                      <button
                        type="button"
                        onClick={() => openAgentChat(selectedProp, agent)}
                        className="flex-1 text-xs py-2.5 rounded-full font-semibold border border-[#E6B8C2] text-[#880E4F] hover:border-[#D87093] hover:bg-[#FFF0F5] transition-all inline-flex items-center justify-center gap-1.5"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        Chat Now
                      </button>
                    </div>

                    {activeContactAgentId === agent.agent_id && (
                      <div className="border-t border-[#F9F6F0] px-5 py-4 bg-[#FFF0F5]">
                        {inquirySentFor === agent.agent_id ? (
                          <div className="text-center py-4">
                            <p className="font-semibold text-[#2D2427] text-sm">
                              Inquiry sent successfully.
                            </p>
                            <p className="text-xs text-[#8a7a7a] mt-1">
                              {agent.name} will respond to you shortly.
                            </p>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <input
                                type="text"
                                value={inquirySenderName}
                                onChange={(e) =>
                                  setInquirySenderName(e.target.value)
                                }
                                placeholder="Your Full Name *"
                                className="input-field"
                              />
                              <input
                                type="email"
                                value={inquirySenderEmail}
                                onChange={(e) =>
                                  setInquirySenderEmail(e.target.value)
                                }
                                placeholder="Your Email *"
                                className="input-field"
                              />
                            </div>
                            <textarea
                              className="input-field resize-none text-xs"
                              rows={3}
                              value={inquiryMsg}
                              onChange={(e) => setInquiryMsg(e.target.value)}
                              placeholder="Write your inquiry..."
                            />
                            <button
                              type="button"
                              onClick={() => handleSendInquiry(agent.agent_id)}
                              className="btn-primary w-full inline-flex items-center justify-center gap-2 text-xs py-2.5"
                            >
                              <Send className="w-3.5 h-3.5" />
                              Send Inquiry
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={handleAuthenticated}
        contextMessage={authContextMsg}
      />

      <AgentChatModal
        isOpen={chatOpen}
        onClose={() => setChatOpen(false)}
        agent={chatAgent}
        property={chatProperty}
        userId={user?.id}
        userName={customerProfile?.full_name}
        userEmail={customerProfile?.email || user?.email}
      />
    </div>
  );
}
