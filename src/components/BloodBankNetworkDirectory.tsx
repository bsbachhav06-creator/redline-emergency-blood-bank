import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Building2,
  Check,
  ChevronDown,
  Clock,
  Droplets,
  ExternalLink,
  LocateFixed,
  MapPin,
  Navigation,
  Phone,
  PhoneCall,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  formatDistanceKm,
  getBankCoordinates,
  getBankDirectionsUrl,
  getBankMapEmbedUrl,
  haversineDistanceKm,
  type GeoCoords,
} from '../data/bankLocations';
import { createSeedDatabase } from '../data/mockDatabase';
import { BLOOD_GROUPS, type BloodBank, type BloodStock } from '../types/schema';
import { FadeInView } from './ui/MotionPrimitives';

interface NetworkCenterView {
  bank: BloodBank;
  image: string;
  stocks: BloodStock[];
  availableGroups: string[];
  totalUnits: number;
}

const BANK_PHOTO_MAP: Record<number, string> = {
  1: '/images/banks/hospital-1-bombay.jpg',
  2: '/images/banks/hospital-2-sassoon.jpg',
  3: '/images/banks/hospital-3-nanavati.jpg',
  4: '/images/banks/hospital-4-jehangir.jpg',
  5: '/images/banks/hospital-5-fortis.jpg',
  6: '/images/banks/hospital-6-hinduja.jpg',
  7: '/images/banks/hospital-7-cmc.jpg',
  8: '/images/banks/hospital-8-rubyhall.jpg',
  9: '/images/banks/hospital-9-tata.jpg',
  10: '/images/banks/hospital-10-lilavati.jpg',
};

const CITY_FILTERS = ['All Cities', 'Thane', 'Mumbai', 'Pune', 'Kolhapur', 'Nagpur', 'Nashik'] as const;

export function BloodBankNetworkDirectory() {
  const prefersReducedMotion = useReducedMotion();
  const [selectedCity, setSelectedCity] = useState<string>('All Cities');
  const [selectedGroup, setSelectedGroup] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAll, setShowAll] = useState(false);
  const [activeCenter, setActiveCenter] = useState<NetworkCenterView | null>(null);
  const [copiedPhone, setCopiedPhone] = useState<string | null>(null);
  const [userCoords, setUserCoords] = useState<GeoCoords | null>(null);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  const centers = useMemo<NetworkCenterView[]>(() => {
    const db = createSeedDatabase();
    return [...db.bloodBanks]
      .sort((a, b) => a.bank_name.localeCompare(b.bank_name))
      .map((bank) => {
        const stocks = db.bloodStock.filter(
          (s) => s.bank_id === bank.bank_id && s.units_available > 0,
        );
        const availableGroups = Array.from(new Set(stocks.map((s) => s.blood_group)));
        const totalUnits = stocks.reduce((sum, s) => sum + s.units_available, 0);
        return {
          bank,
          image: BANK_PHOTO_MAP[bank.bank_id] ?? '/images/capabilities/hospitals-doctors.jpg',
          stocks,
          availableGroups,
          totalUnits,
        };
      });
  }, []);

  const filteredCenters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return centers.filter((center) => {
      if (selectedCity !== 'All Cities' && center.bank.city !== selectedCity) {
        return false;
      }
      if (
        selectedGroup !== 'ALL' &&
        !center.availableGroups.includes(selectedGroup)
      ) {
        return false;
      }
      if (q) {
        const hay = `${center.bank.bank_name} ${center.bank.address} ${center.bank.city} ${center.bank.state} ${center.availableGroups.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [centers, selectedCity, selectedGroup, searchQuery]);

  const hasActiveFilter =
    selectedCity !== 'All Cities' || selectedGroup !== 'ALL' || searchQuery.trim().length > 0;
  const visibleCenters =
    showAll || hasActiveFilter ? filteredCenters : filteredCenters.slice(0, 6);

  useEffect(() => {
    if (!activeCenter) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveCenter(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeCenter]);

  const handleCallCenter = (phone: string) => {
    setCopiedPhone(phone);
    window.setTimeout(() => {
      setCopiedPhone((curr) => (curr === phone ? null : curr));
    }, 2400);
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(phone).catch(() => {});
    }
  };

  const handleLocateUser = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoError('Live GPS is not supported in this browser. Open Google Maps for directions.');
      return;
    }
    setLocating(true);
    setGeoError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setLocating(false);
      },
      () => {
        setLocating(false);
        setGeoError('Location permission denied. You can still use the live map and Get Directions.');
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 },
    );
  };

  return (
    <section id="network" className="mx-auto max-w-7xl px-4 py-9 sm:px-6 sm:py-12">
      <div className="relative isolate overflow-hidden rounded-2xl border border-red-200/70 bg-gradient-to-br from-white via-rose-50/30 to-[#faf9f6] p-5 shadow-xs sm:p-8 dark:border-neutral-800 dark:from-[#17090d] dark:via-[#110a0c] dark:to-[#090909]">
        {/* Header Row + Search & Blood Group Filter */}
        <FadeInView className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-xl">
            <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl lg:text-[26px] dark:text-neutral-100">
              Hospitals and Blood Banks Working Together ({centers.length})
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-neutral-400">
              Find a verified blood bank near you to donate or check stock. Filter by city or blood
              group and call any center directly.
            </p>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative flex-1 sm:w-64">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-neutral-500"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search center, address, city..."
                aria-label="Search blood banks by center, address, or city"
                className="w-full rounded-full border border-slate-300 bg-white py-2 pr-4 pl-9 text-xs text-slate-900 transition-colors placeholder:text-slate-400 focus:border-red-700 focus:ring-2 focus:ring-red-100 focus:outline-none dark:border-neutral-700 dark:bg-neutral-900/90 dark:text-neutral-100 dark:placeholder:text-neutral-500 dark:focus:border-rose-500 dark:focus:ring-rose-950/60"
              />
            </div>

            <div className="relative">
              <select
                value={selectedGroup}
                onChange={(e) => setSelectedGroup(e.target.value)}
                aria-label="Filter centers by available blood group"
                className="w-full appearance-none rounded-full border border-red-200 bg-white py-2 pr-9 pl-4 text-xs font-semibold text-slate-800 transition-colors hover:border-red-300 focus:border-red-700 focus:ring-2 focus:ring-red-100 focus:outline-none sm:w-44 dark:border-rose-500/45 dark:bg-[#190d11] dark:text-neutral-100 dark:hover:border-rose-400 dark:focus:border-rose-400 dark:focus:ring-rose-950/60"
              >
                <option value="ALL" className="bg-white text-slate-900 dark:bg-neutral-900 dark:text-neutral-100">
                  All Blood Groups
                </option>
                {BLOOD_GROUPS.map((group) => (
                  <option
                    key={group}
                    value={group}
                    className="bg-white text-slate-900 dark:bg-neutral-900 dark:text-neutral-100"
                  >
                    Has {group} Stock
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute top-1/2 right-3.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-500 dark:text-neutral-300"
                aria-hidden="true"
              />
            </div>
          </div>
        </FadeInView>

        {/* City Filter Pills */}
        <div className="mt-5 flex flex-wrap items-center gap-2" role="group" aria-label="Filter by city">
          {CITY_FILTERS.map((city) => {
            const active = selectedCity === city;
            return (
              <button
                key={city}
                type="button"
                onClick={() => setSelectedCity(city)}
                aria-pressed={active}
                className={`rounded-full border px-3.5 py-1 text-xs font-semibold transition-all ${
                  active
                    ? 'border-red-700 bg-red-700 text-white shadow-xs dark:border-rose-500 dark:bg-rose-600'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-red-200 hover:text-red-800 dark:border-neutral-800 dark:bg-neutral-900/75 dark:text-neutral-300 dark:hover:border-rose-500/40 dark:hover:text-rose-300'
                }`}
              >
                {city}
              </button>
            );
          })}
        </div>

        {/* Blood Bank Cards Grid */}
        {visibleCenters.length === 0 ? (
          <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-white/70 p-8 text-center dark:border-neutral-800 dark:bg-neutral-950/60">
            <p className="text-sm font-semibold text-slate-800 dark:text-neutral-200">
              No partner blood banks matched your current filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCity('All Cities');
                setSelectedGroup('ALL');
                setSearchQuery('');
              }}
              className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-4 py-1.5 text-xs font-semibold text-red-800 hover:bg-red-100 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {visibleCenters.map((center) => (
              <motion.article
                key={center.bank.bank_id}
                layout={!prefersReducedMotion}
                whileHover={prefersReducedMotion ? undefined : { y: -3 }}
                transition={{ duration: 0.18 }}
                className="group flex flex-col overflow-hidden rounded-xl border border-slate-200/95 bg-white shadow-xs transition-colors hover:border-red-300 dark:border-neutral-800 dark:bg-[#140d0f]/95 dark:hover:border-rose-500/50"
              >
                {/* Photo Header */}
                <div className="relative h-36 w-full overflow-hidden bg-neutral-900">
                  <img
                    src={center.image}
                    alt={`${center.bank.bank_name} in ${center.bank.city}`}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/35"
                  />

                  <div className="absolute top-3 right-3 left-3 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-black/65 px-2.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur-xs">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                      Network Partner
                    </span>
                    <span className="rounded-full bg-red-800/90 px-2.5 py-0.5 text-[10px] font-semibold text-white">
                      {center.bank.city}
                    </span>
                  </div>

                  <div className="absolute right-3 bottom-2.5 left-3">
                    <h3 className="truncate text-sm font-bold text-white">{center.bank.bank_name}</h3>
                    <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-neutral-200/90">
                      <MapPin className="h-3 w-3 shrink-0 text-rose-300" aria-hidden="true" />
                      <span className="truncate">
                        {center.bank.address}, {center.bank.city}, {center.bank.state}
                      </span>
                    </p>
                  </div>
                </div>

                {/* Card Body */}
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="inline-flex items-center gap-1.5 font-medium text-slate-500 dark:text-neutral-400">
                        <Droplets className="h-3.5 w-3.5 text-red-700 dark:text-rose-400" aria-hidden="true" />
                        Available Blood Groups
                      </span>
                      <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                        {center.totalUnits} units
                      </span>
                    </div>

                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {center.availableGroups.map((group) => (
                        <span
                          key={group}
                          className="rounded-md border border-red-200/90 bg-red-50 px-2 py-0.5 text-[11px] font-bold text-red-800 dark:border-rose-500/35 dark:bg-rose-950/60 dark:text-rose-200"
                        >
                          {group}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 space-y-3 border-t border-slate-100 pt-3 dark:border-neutral-800/80">
                    <div className="flex items-center justify-between text-xs">
                      <a
                        href={`tel:${center.bank.phone}`}
                        className="inline-flex items-center gap-1.5 font-semibold text-slate-800 transition-colors hover:text-red-700 dark:text-neutral-200 dark:hover:text-rose-300"
                      >
                        <Phone className="h-3.5 w-3.5 text-red-700 dark:text-rose-400" aria-hidden="true" />
                        {center.bank.phone}
                      </a>
                      <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 dark:text-neutral-500">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        Call for hours
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setActiveCenter(center)}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 py-2 text-xs font-semibold text-slate-800 transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-900 dark:border-neutral-800 dark:bg-neutral-900/85 dark:text-neutral-200 dark:hover:border-rose-500/50 dark:hover:bg-rose-950/40 dark:hover:text-white"
                    >
                      View Details
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        )}

        {/* View All / Show Fewer Toggle */}
        {!hasActiveFilter && filteredCenters.length > 6 && (
          <div className="mt-6 flex justify-center">
            <button
              type="button"
              onClick={() => setShowAll((prev) => !prev)}
              className="inline-flex items-center gap-2 rounded-full border border-red-200 bg-white px-5 py-2 text-xs font-semibold text-red-800 shadow-xs transition-all hover:border-red-300 hover:bg-red-50 dark:border-rose-500/35 dark:bg-neutral-900/90 dark:text-rose-200 dark:hover:border-rose-400 dark:hover:bg-rose-950/50"
            >
              <Building2 className="h-3.5 w-3.5 text-red-700 dark:text-rose-400" aria-hidden="true" />
              {showAll
                ? 'Show Fewer Blood Banks'
                : `View All Blood Banks (${filteredCenters.length})`}
            </button>
          </div>
        )}
      </div>

      {/* Center Detail Modal */}
      <AnimatePresence>
        {activeCenter && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="center-detail-title"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="fixed inset-0 bg-slate-900/55 backdrop-blur-xs dark:bg-black/75"
              onClick={() => setActiveCenter(null)}
            />

            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-neutral-800 dark:bg-[#190b10]"
            >
              {/* Modal Hero Banner */}
              <div className="relative h-48 w-full overflow-hidden bg-neutral-900 sm:h-52">
                <img
                  src={activeCenter.image}
                  alt={activeCenter.bank.bank_name}
                  className="h-full w-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#190b10] via-black/40 to-black/25"
                />

                <button
                  type="button"
                  onClick={() => setActiveCenter(null)}
                  aria-label="Close center details"
                  className="absolute top-3.5 right-3.5 flex h-9 w-9 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-xs transition-colors hover:bg-black/80"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>

                <div className="absolute right-5 bottom-4 left-5">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-red-700 px-3 py-1 text-[11px] font-semibold text-white shadow-xs dark:bg-rose-600">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    Registered Network Center
                  </span>
                  <h3
                    id="center-detail-title"
                    className="mt-2 text-xl font-bold tracking-tight text-white sm:text-2xl"
                  >
                    {activeCenter.bank.bank_name}
                  </h3>
                </div>
              </div>

              {/* Modal Body */}
              <div className="max-h-[70vh] space-y-5 overflow-y-auto p-5 sm:p-6">
                <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-slate-50/75 dark:divide-neutral-800 dark:border-neutral-800 dark:bg-black/30">
                  <div className="flex flex-wrap items-start justify-between gap-3 p-4">
                    <div className="flex items-start gap-3">
                      <MapPin
                        className="mt-0.5 h-4 w-4 shrink-0 text-red-700 dark:text-rose-400"
                        aria-hidden="true"
                      />
                      <div>
                        <p className="text-xs font-semibold text-slate-900 dark:text-neutral-100">
                          Location &amp; Address
                        </p>
                        <p className="mt-0.5 text-xs text-slate-600 dark:text-neutral-400">
                          {activeCenter.bank.address}, {activeCenter.bank.city},{' '}
                          {activeCenter.bank.state}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleLocateUser}
                      disabled={locating}
                      className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-white px-3 py-1 text-[11px] font-semibold text-red-800 transition-colors hover:bg-red-50 disabled:opacity-60 dark:border-rose-500/40 dark:bg-neutral-900 dark:text-rose-300 dark:hover:bg-rose-950/60"
                    >
                      <LocateFixed
                        className={`h-3 w-3 ${locating ? 'animate-spin' : ''}`}
                        aria-hidden="true"
                      />
                      {locating
                        ? 'Locating...'
                        : userCoords
                          ? formatDistanceKm(
                              haversineDistanceKm(
                                userCoords,
                                getBankCoordinates(activeCenter.bank),
                              ),
                            )
                          : 'Distance from Me'}
                    </button>
                  </div>

                  <div className="flex items-start gap-3 p-4">
                    <Phone
                      className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-xs font-semibold text-slate-900 dark:text-neutral-100">
                        Direct Contact
                      </p>
                      <p className="mt-0.5 text-xs font-medium text-slate-700 dark:text-neutral-300">
                        {activeCenter.bank.phone}
                        {activeCenter.bank.email ? ` • ${activeCenter.bank.email}` : ''}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Live Interactive Map Preview */}
                <div>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-slate-500 uppercase dark:text-neutral-400">
                      <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" aria-hidden="true" />
                      Live Hospital Map ({getBankCoordinates(activeCenter.bank).lat.toFixed(4)}° N,{' '}
                      {getBankCoordinates(activeCenter.bank).lng.toFixed(4)}° E)
                    </p>
                    <a
                      href={getBankDirectionsUrl(activeCenter.bank, userCoords)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-700 hover:underline dark:text-rose-400"
                    >
                      Open in Google Maps
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </div>

                  {geoError && (
                    <p className="mb-2 text-[11px] text-amber-700 dark:text-amber-300">
                      {geoError}
                    </p>
                  )}

                  <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-neutral-800 dark:bg-neutral-900">
                    <iframe
                      title={`${activeCenter.bank.bank_name} live map location`}
                      src={getBankMapEmbedUrl(activeCenter.bank)}
                      className="h-44 w-full border-0 sm:h-48"
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                    />
                  </div>
                </div>

                <div>
                  <p className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase dark:text-neutral-400">
                    In-Stock Blood Groups ({activeCenter.totalUnits} Total Units)
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {activeCenter.stocks.map((stock) => (
                      <div
                        key={stock.stock_id}
                        className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-800 dark:border-rose-500/35 dark:bg-rose-950/60 dark:text-rose-200"
                      >
                        <span>{stock.blood_group}</span>
                        <span className="font-normal text-red-700/80 dark:text-rose-300/80">
                          {stock.component_type} • {stock.units_available}u
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-200 pt-4 dark:border-neutral-800">
                  <button
                    type="button"
                    onClick={() => setActiveCenter(null)}
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
                  >
                    Close
                  </button>

                  <a
                    href={getBankDirectionsUrl(activeCenter.bank, userCoords)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-800 transition-colors hover:bg-red-100 dark:border-rose-500/40 dark:bg-rose-950/50 dark:text-rose-200 dark:hover:bg-rose-950"
                  >
                    <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                    Get Live Directions
                  </a>

                  <a
                    href={`tel:${activeCenter.bank.phone}`}
                    onClick={() => handleCallCenter(activeCenter.bank.phone)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-red-700 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-red-800 dark:bg-rose-600 dark:hover:bg-rose-500"
                  >
                    {copiedPhone === activeCenter.bank.phone ? (
                      <>
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        Number Copied ({activeCenter.bank.phone})
                      </>
                    ) : (
                      <>
                        <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
                        Call Center
                      </>
                    )}
                  </a>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
