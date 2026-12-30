import { FIT_TRIBE_ADDRESS, FIT_TRIBE_MAP_URL } from '../data/fitTribeLocation';
import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Zap,
  Award,
  Users,
  Clock,
  MapPin,
  Phone,
  Mail,
  ArrowRight,
  CheckCircle2,
  Lock,
  Sparkles,
  Flame,
  Menu,
  Calendar,
  ExternalLink,
  Navigation,
  ChevronRight,
  TrendingUp,
  Star,
  Dumbbell,
  Receipt,
  Upload,
  Check,
  X,
  Instagram,
  Facebook,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Logo } from './Logo';
import { submitMemberBill, fetchPublicTrainers, fetchPublicSettings, fetchPublicTransformations } from '../api/client';
import { Trainer, Transformation } from '../types';
import gymBg from '../assets/images/fit-tribe-background.webp';
import fitnessFlyer from '../assets/images/fit-tribe-mens-fitness.jpeg';
import ladiesFitnessFlyer from '../assets/images/fit-tribe-ladies-fitness.jpeg';

import { DEFAULT_PLANS, FAMILY_PACKAGES, TRAINING_FEES, FIT_TRIBE_CONTACT, FIT_TRIBE_WHATSAPP } from '../data/fitTribePricing';
import type { PlanItem } from '../data/fitTribePricing';
export type { PlanItem } from '../data/fitTribePricing';

interface PortfolioProps {
  onGoToAdmin: () => void;
}

export const Portfolio: React.FC<PortfolioProps> = ({ onGoToAdmin }) => {
  const [selectedOffer, setSelectedOffer] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [trialName, setTrialName] = useState('');
  const [trialPhone, setTrialPhone] = useState('');
  const [trialSlot, setTrialSlot] = useState('Morning (7 AM - 10 AM)');
  const [trialGoal, setTrialGoal] = useState('Weight Loss & Fat Shred');
  const [activeTransformationTab, setActiveTransformationTab] = useState<'all' | 'fatloss' | 'muscle' | 'recomp' | 'strength'>('all');
  const [activeTrainerModal, setActiveTrainerModal] = useState<any | null>(null);
  const [liveTrainers, setLiveTrainers] = useState<Trainer[]>([]);
  const [liveTransformations, setLiveTransformations] = useState<Transformation[]>([]);

  // ── Dynamic site settings fetched from the admin portal ──────────────────
  const [siteSettings, setSiteSettings] = useState<Record<string, string>>({
    gymName:            'Fit Tribe Health & Fitness',
    gymPhone:           FIT_TRIBE_CONTACT,
    gymAddress:         FIT_TRIBE_ADDRESS,
    gymMapsUrl:         FIT_TRIBE_MAP_URL,
    gymInstagramUrl:    'https://www.instagram.com/p/CWTOqdbIXqD/',
    gymFacebookUrl:     'https://www.facebook.com/p/ArmStrong-gym-100064082887275/',
    gymWhatsappBooking: FIT_TRIBE_WHATSAPP,
    gymTimingsWeekday:  'Mon – Sat: 6:00 AM – 11:00 PM',
    gymTimingsSunday:   'Sunday: 8:00 AM – 8:00 PM',
    statMembers:        '500+',
    statCoaches:        '10+',
    statFloorSize:      '5,000',
    statSuccessRate:    '98%',
    heroTagline:        "Karachi's hardcore fitness sanctuary built for heavy lifters, fat loss seekers, and athletic transformations.",
    plansJson:          '[]',
  });

  const [plans, setPlans] = useState<PlanItem[]>(DEFAULT_PLANS);

  useEffect(() => {
    fetchPublicSettings()
      .then((data: Record<string, string>) => {
        setSiteSettings(prev => ({ ...prev, ...data }));
        try {
          const parsed: PlanItem[] = JSON.parse(data.plansJson || '[]');
          if (Array.isArray(parsed) && parsed.length > 0) setPlans(parsed);
        } catch { /* keep defaults */ }
      })
      .catch(() => { /* keep defaults */ });
  }, []);

  // ── Structured data (JSON-LD) for local SEO ──────────────────────────────
  useEffect(() => {
    const schemas = [
      // 1. LocalBusiness + GymOrSportsActivityLocation
      {
        '@context': 'https://schema.org',
        '@type': ['LocalBusiness', 'GymOrSportsActivityLocation'],
        '@id': 'https://armstrong-gym.vercel.app/#gym',
        name: 'Fit Tribe Health & Fitness',
        description:
          'Fit Tribe Health and Fitness in Karachi. Heavy lifting equipment, certified coaches, QR attendance, and personalised nutrition plans.',
        url: 'https://armstrong-gym.vercel.app/',
        telephone: '+923128898198',
        email: 'info@armstronggym.pk',
        image: 'https://armstrong-gym.vercel.app/og-image.jpg',
        logo: 'https://armstrong-gym.vercel.app/logo.jpg',
        priceRange: '₨₨',
        currenciesAccepted: 'PKR',
        paymentAccepted: 'Cash, JazzCash, EasyPaisa, Bank Transfer',
        address: {
          '@type': 'PostalAddress',
          streetAddress: siteSettings.gymAddress,
          addressLocality: 'Karachi',
          addressRegion: 'Sindh',
          addressCountry: 'PK',
        },
        hasMap: siteSettings.gymMapsUrl,
        amenityFeature: [
          { '@type': 'LocationFeatureSpecification', name: 'Olympic Barbells', value: true },
          { '@type': 'LocationFeatureSpecification', name: 'Power Cages',      value: true },
          { '@type': 'LocationFeatureSpecification', name: 'Steam Sauna',      value: true },
          { '@type': 'LocationFeatureSpecification', name: 'Locker Rooms',     value: true },
          { '@type': 'LocationFeatureSpecification', name: 'Free Wi-Fi',       value: true },
          { '@type': 'LocationFeatureSpecification', name: 'QR Code Attendance', value: true },
          { '@type': 'LocationFeatureSpecification', name: 'Personal Training', value: true },
        ],
        sameAs: [
          siteSettings.gymMapsUrl,
          'https://www.instagram.com/p/CWTOqdbIXqD/',
          'https://www.facebook.com/p/ArmStrong-gym-100064082887275/',
        ],
      },
      // 2. FAQ — common membership questions for Google rich results
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: [
          {
            '@type': 'Question',
            name: 'What are the membership plans at Fit Tribe?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Registration is Rs. 5,000. Memberships cost Rs. 5,000 monthly, Rs. 15,000 quarterly, Rs. 25,000 half-yearly and Rs. 50,000 yearly. Registration is free for quarterly and longer plans. Half-yearly includes one free month and yearly includes two free months.',
            },
          },
          {
            '@type': 'Question',
            name: 'Where is Fit Tribe located?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: `Fit Tribe is located at ${siteSettings.gymAddress}. Google Maps: ${siteSettings.gymMapsUrl}`,
            },
          },
          {
            '@type': 'Question',
            name: 'What are Fit Tribe\'s opening hours?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: `${siteSettings.gymTimingsWeekday}. ${siteSettings.gymTimingsSunday}.`,
            },
          },
          {
            '@type': 'Question',
            name: 'Does Fit Tribe offer personal training?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Yes. Fit Tribe has certified master coaches specialising in powerlifting, bodybuilding, HIIT, fat loss, and sports nutrition. Book a 1-on-1 session via WhatsApp.',
            },
          },

        ],
      },
    ];

    // Inject one <script type="application/ld+json"> per schema
    const scriptTags: HTMLScriptElement[] = schemas.map((schema, i) => {
      const el = document.createElement('script');
      el.type = 'application/ld+json';
      el.id   = `ld-json-${i}`;
      el.text = JSON.stringify(schema);
      document.head.appendChild(el);
      return el;
    });

    // Clean up when Portfolio unmounts (e.g. user navigates to admin)
    return () => {
      scriptTags.forEach((el) => {
        if (el.parentNode) el.parentNode.removeChild(el);
      });
    };
  }, [siteSettings]);

  // Fetch live trainers from the backend on mount
  useEffect(() => {
    fetchPublicTrainers()
      .then((data) => setLiveTrainers(data))
      .catch(() => { /* silently fall back to static data */ });
  }, []);

  // Fetch live published transformations
  useEffect(() => {
    fetchPublicTransformations()
      .then((data) => setLiveTransformations(data))
      .catch(() => { /* keep empty — shows "Coming Soon" state */ });
  }, []);

  // Client Payment Bill Submission Modal state
  const [showBillModal, setShowBillModal] = useState(false);
  const [billMemberQuery, setBillMemberQuery] = useState('');
  const [billAmount, setBillAmount] = useState<number>(0);
  const [billMethod, setBillMethod] = useState('UPI');
  const [billTxnId, setBillTxnId] = useState('');
  const [billUrl, setBillUrl] = useState('');
  const [billNotes, setBillNotes] = useState('');
  const [isSubmittingBill, setIsSubmittingBill] = useState(false);

  const handleImageFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file (PNG, JPG, WEBP)');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      toast.error('Image size should be under 8MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        setBillUrl(event.target.result as string);
        toast.success('Bill image attached successfully!');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleBillSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!billMemberQuery) {
      toast.error('Please enter your Member Name or Phone Number');
      return;
    }
    if (!billAmount || billAmount <= 0) {
      toast.error('Please enter a valid paid amount');
      return;
    }

    setIsSubmittingBill(true);
    try {
      const res = await submitMemberBill({
        memberQuery: billMemberQuery,
        amount: Number(billAmount),
        paymentMethod: billMethod,
        transactionId: billTxnId,
        billUrl: billUrl,
        notes: billNotes,
      });

      toast.success('Transaction bill submitted successfully! Sent to Gym Admin for portal verification.');
      setShowBillModal(false);
      setBillMemberQuery('');
      setBillAmount(0);
      setBillTxnId('');
      setBillUrl('');
      setBillNotes('');
    } catch (err: any) {
      toast.error(err.message || 'Error submitting payment bill');
    } finally {
      setIsSubmittingBill(false);
    }
  };

  const handleTrialSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!trialName || !trialPhone) {
      toast.error('Please fill in your name and phone number');
      return;
    }
    const waNum = siteSettings.gymWhatsappBooking || FIT_TRIBE_WHATSAPP;
    const msg = encodeURIComponent(`Hi! I would like to inquire about ${selectedOffer || 'Fit Tribe membership'}. Name: ${trialName}, Phone: ${trialPhone}, Preferred time: ${trialSlot}, Goal: ${trialGoal}`);
    window.open(`https://wa.me/${waNum}?text=${msg}`, '_blank');
    toast.success('WhatsApp inquiry opened. Please send the message to the gym.');
    setTrialName('');
    setTrialPhone('');
    setSelectedOffer('');
  };

  const openWhatsAppCoach = (coachName: string) => {
    const num  = siteSettings.gymWhatsappBooking || FIT_TRIBE_WHATSAPP;
    const text = encodeURIComponent(`Hi! I want to book a 1-on-1 personal coaching session with ${coachName} at Fit Tribe.`);
    window.open(`https://wa.me/${num}?text=${text}`, '_blank');
  };

  // Plans are loaded dynamically from admin settings (see siteSettings.plansJson)


  // Trainers are loaded live from the DB — admin manages them in the Trainers module.
  // The Trainer DB table has role, experience, clientsCount, shiftTiming, bio, photoUrl
  // columns that display directly here with no static fallback needed.
  const trainers = liveTrainers
    .filter((t) => t.status === 'Active')
    .map((t) => ({
      id:   t.id,
      name: t.name,
      role: t.role || t.specialty || 'Fitness Coach',
      specialty:           t.specialty || '',
      experience:          t.experience || '',
      shift:               t.shiftTiming || (t.shift ? `${t.shift} Shift` : ''),
      transformationsCount: t.clientsCount || '',
      image: t.photoUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(t.name)}&background=1a1a1a&color=D6AC50&size=300`,
      bio:   t.bio || t.specialty || '',
    }));

  // Transformations shown here come from real client data.
  // Transformations come live from the DB (admin manages via Transformations tab)
  const filteredTransformations = liveTransformations.filter(
    (t) => activeTransformationTab === 'all' || t.category === activeTransformationTab
  );

  return (
    <div className="fit-tribe-site min-h-screen bg-[#101110] text-[#f0eee8] font-sans selection:bg-[#D6AC50] selection:text-[#17120A]">
      <nav className="sticky top-0 z-50 bg-[#141513] border-b border-white/10" aria-label="Main navigation">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 min-h-20 flex items-center justify-between gap-6">
          <a href="#" aria-label="Fit Tribe home" onClick={() => setMenuOpen(false)}>
            <Logo size="md" showText={true} />
          </a>
          <div className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#d0cec6]">
            {[
              ['About', '#about'], ['Memberships', '#packages'], ['Ladies fitness', '#ladies-fitness'],
              ['Trainers', '#trainers'], ['Transformations', '#transformations'], ['Location', '#location'],
            ].map(([label, href]) => <a key={href} href={href} className="hover:text-[#D6AC50] transition-colors">{label}</a>)}
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => setShowBillModal(true)} className="hidden sm:inline-flex items-center gap-2 text-sm font-medium text-[#d0cec6] hover:text-white transition-colors">
              <Receipt size={16} strokeWidth={1.5} /> Submit bill
            </button>
            <button onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen} aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              className="lg:hidden p-2 rounded-lg border border-white/15 text-white">
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
        {menuOpen && <div className="lg:hidden border-t border-white/10 px-4 py-4 grid gap-1 bg-[#141513]">
          {[
            ['About', '#about'], ['Memberships', '#packages'], ['Ladies fitness', '#ladies-fitness'],
            ['Trainers', '#trainers'], ['Transformations', '#transformations'], ['Location', '#location'], ['Contact', '#trial'],
          ].map(([label, href]) => <a key={href} href={href} onClick={() => setMenuOpen(false)} className="px-3 py-2 rounded-lg text-sm text-[#d0cec6] hover:bg-white/5">{label}</a>)}
          <button onClick={() => { setMenuOpen(false); setShowBillModal(true); }} className="sm:hidden text-left px-3 py-2 text-sm text-[#d0cec6]">Submit bill</button>
        </div>}
      </nav>

      <section className="relative overflow-hidden border-b border-white/10 bg-[#101110]">
        <div className="absolute inset-y-0 right-0 w-full lg:w-[65%] bg-cover bg-[position:60%_center] pointer-events-none"
          aria-hidden="true" style={{ backgroundImage: `url(${gymBg})` }} />
        <div className="absolute inset-0 pointer-events-none bg-black/45 lg:bg-transparent" aria-hidden="true" />
        <div className="absolute inset-y-0 right-0 w-full lg:w-[65%] pointer-events-none hidden lg:block"
          aria-hidden="true" style={{ background: 'linear-gradient(90deg, #101110 0%, rgba(16,17,16,.88) 12%, rgba(16,17,16,.18) 42%, transparent 70%)' }} />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-8 min-h-[520px] lg:min-h-[600px] flex items-center py-16 lg:py-24">
          <div className="max-w-xl space-y-6">
            <p className="text-sm font-semibold text-[#D6AC50] flex items-center gap-3">
              <span className="w-8 h-px bg-[#D6AC50]" /> Fit Tribe · Karachi
            </p>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-semibold text-[#f7f4ed] leading-[1.08]">
              Strength training at Fit Tribe
            </h1>
            <p className="text-base sm:text-lg leading-relaxed text-[#dedbd3] max-w-lg">
              Explore gym memberships, personal coaching and fitness programmes in Karachi.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <a href="#trial" className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#D6AC50] hover:bg-[#e5bc62] text-[#17120A] text-sm font-semibold transition-colors">
                Enquire about membership <ArrowRight size={16} strokeWidth={1.8} />
              </a>
              <a href="#packages" className="inline-flex items-center gap-2 px-4 py-3 rounded-lg border border-white/25 text-white text-sm font-medium hover:bg-white/10 transition-colors">
                View packages
              </a>
            </div>
            <a href={siteSettings.gymMapsUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm text-[#dedbd3] hover:text-[#D6AC50] transition-colors">
              <MapPin size={16} strokeWidth={1.5} /> {siteSettings.gymAddress}
            </a>
          </div>
        </div>
      </section>

      {/* Facilities & Features */}
      <section id="about" className="py-16 sm:py-24 px-4 sm:px-8 scroll-mt-20">
        <div className="max-w-7xl mx-auto space-y-10">
          <div className="space-y-3">
            <p className="ft-kicker">About the gym</p>
            <h2 className="ft-heading">Training at Fit Tribe</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { icon: Dumbbell, title: 'Modern equipment' },
              { icon: Award, title: 'Expert trainers' },
              { icon: ShieldCheck, title: 'Personalized guidance' },
              { icon: Users, title: 'Supportive community' },
            ].map(({ icon: Icon, title }) => (
              <div key={title} className="ft-panel p-6 space-y-4">
                <Icon size={24} strokeWidth={1.5} className="text-[#D6AC50]" />
                <h3 className="text-base font-semibold text-[#f0eee8]">{title}</h3>
              </div>
            ))}
          </div>
          <div className="ft-panel overflow-hidden grid md:grid-cols-[1fr_1.4fr] items-center">
            <div className="p-6 sm:p-8 space-y-4">
              <p className="ft-kicker">Fitness programme</p>
              <h3 className="text-2xl font-semibold">Men’s fitness programme</h3>
              <p className="text-[#c1bfb7] leading-relaxed">Strength training, functional fitness and body transformation with Ghulam Qadir Burfat.</p>
              <a href="#trial" onClick={() => setSelectedOffer('Men’s Fitness Program')} className="inline-flex items-center gap-2 text-sm font-semibold text-[#D6AC50] hover:text-[#e5bc62]">
                Enquire about the programme <ArrowRight size={16} />
              </a>
            </div>
            <img src={fitnessFlyer} alt="Fit Tribe men's fitness programme with coach Ghulam Qadir Burfat" loading="lazy" className="w-full h-auto" />
          </div>
        </div>
      </section>

      {/* Membership Packages Section */}
      <section id="packages" className="py-16 sm:py-24 px-4 sm:px-8">
        <div className="max-w-7xl mx-auto space-y-12">
          <div className="space-y-3">
            <p className="ft-kicker">
              Memberships
            </p>
            <h2 className="ft-heading">Membership packages</h2>
            <p className="text-sm text-[#c1bfb7]">
              Compare membership options and registration details below.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {plans.filter(p => !p.group || p.group === 'membership').map((plan, i) => (
              <div
                key={i}
                className={`rounded-xl p-7 flex flex-col justify-between relative transition-colors ${
                  plan.popular
                    ? 'ft-panel border-2 border-[#D6AC50] '
                    : 'ft-panel border border-white/10 hover:border-white/20'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className={`text-xs font-semibold px-3 py-1 rounded-lg border ${plan.badgeColor}`}>
                      {plan.badge}
                    </span>
                  </div>

                  <h3 className="text-xl font-semibold text-white">{plan.name}</h3>
                  <div className="flex items-baseline gap-1.5 my-3">
                    <span className="stat-val text-2xl sm:text-4xl text-[#D6AC50]">{plan.price}</span>
                    <span className="text-xs text-[#aaa79e] font-mono">{plan.period}</span>
                  </div>
                  <p className="text-sm text-[#c1bfb7] leading-relaxed mb-6">{plan.description}</p>

                  <div className="pt-4 border-t border-white/10 space-y-3">
                    {plan.features.map((feat, idx) => (
                      <div key={idx} className="flex items-start gap-2.5 text-xs text-white/80 font-medium">
                        <CheckCircle2 className="w-4 h-4 text-[#D6AC50] shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-8">
                  <a
                    href="#trial"
                    onClick={() => setSelectedOffer(plan.name)}
                    className={`w-full py-3.5 rounded-lg font-semibold text-xs text-center block transition-colors ${
                      plan.popular
                        ? 'bg-[#D6AC50] hover:bg-[#E8C875] text-[#17120A] '
                        : 'bg-white/5 hover:bg-white/10 text-white border border-white/20'
                    }`}
                  >
                    Select {plan.name}
                  </a>
                </div>
              </div>
            ))}
          </div>
          {[
            { title: 'Family Package', subtitle: 'For members of the same family.', items: plans.some(p => p.group) ? plans.filter(p => p.group === 'family') : FAMILY_PACKAGES },
            { title: 'Training Fees', subtitle: 'Choose the training option that fits your goals.', items: plans.some(p => p.group) ? plans.filter(p => p.group === 'training') : TRAINING_FEES },
          ].filter(group => group.items.length > 0).map(group => (
            <div key={group.title} className="space-y-5">
              <div>
                <h3 className="text-2xl font-semibold text-white">{group.title}</h3>
                <p className="text-sm text-[#c1bfb7] mt-1">{group.subtitle}</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {group.items.map(item => (
                  <a key={item.name} href="#trial" onClick={() => setSelectedOffer(item.name)}
                    className="ft-panel rounded-xl border border-white/10 hover:border-[#D6AC50]/60 p-5 transition-colors">
                    <p className="text-sm font-bold text-white">{item.name}</p>
                    <p className="stat-val text-2xl text-[#D6AC50] mt-2">{item.price}</p>
                    <span className="text-xs text-[#c1bfb7] mt-3 inline-block">Enquire via WhatsApp →</span>
                  </a>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Ladies Fitness Program */}
      <section id="ladies-fitness" className="py-16 sm:py-24 px-4 sm:px-8 border-t border-white/10 scroll-mt-20">
        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8 sm:gap-12 items-center">
          <div className="space-y-5">
            <p className="ft-kicker">
              Strong · Healthy · Confident
            </p>
            <h2 className="text-3xl sm:text-5xl font-semibold text-white">
              Ladies Fitness Program
            </h2>
            <p className="text-base text-white/75 leading-relaxed">
              Explore the ladies fitness programme at Fit Tribe.
            </p>
            <p className="text-sm text-[#c1bfb7]"></p>
            <a href="#trial" onClick={() => setSelectedOffer('Ladies Fitness Program')}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#D6AC50] hover:bg-[#E8C875] text-[#17120A] text-sm font-semibold transition-colors">
              Enquire About the Program <ArrowRight className="w-4 h-4" />
            </a>
          </div>
          <div className="rounded-xl border border-[#D6AC50]/30 bg-[#111111] p-2 overflow-hidden">
            <img src={ladiesFitnessFlyer} alt="Fit Tribe Ladies Fitness Program — train hard, feel better, live healthier"
              loading="lazy" className="w-full max-h-[640px] object-contain rounded-xl" />
          </div>
        </div>
      </section>

      {/* Trainers Showcase Section */}
      <section id="trainers" className="py-16 sm:py-24 px-4 sm:px-8 border-t border-white/10 bg-white/[0.01]">
        <div className="max-w-7xl mx-auto space-y-12">
          <div className="space-y-3">
            <p className="ft-kicker">
              Coaching
            </p>
            <h2 className="ft-heading">Fit Tribe trainers</h2>
            <p className="text-sm text-[#c1bfb7]">
              Meet the coaches listed by Fit Tribe.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {trainers.length === 0 && (
              <div className="col-span-full ft-panel border border-white/10 rounded-xl p-10 text-center space-y-3">
                <div className="w-14 h-14 rounded-xl bg-[#D6AC50]/10 text-[#D6AC50] flex items-center justify-center mx-auto">
                  <Dumbbell className="w-7 h-7" aria-hidden="true" />
                </div>
                <h3 className="text-sm font-semibold text-white">No trainers listed yet</h3>
                <p className="text-xs text-[#aaa79e] max-w-sm mx-auto">
                  The gym admin will add certified coaches soon. Check back shortly!
                </p>
              </div>
            )}
            {trainers.map((t) => (
              <div
                key={t.id}
                className="ft-panel border border-white/10 rounded-xl p-6 flex flex-col sm:flex-row items-center sm:items-start gap-6 group hover:border-white/20 transition-colors relative overflow-hidden"
              >
                <img
                  src={t.image}
                  alt={t.name}
                  className="w-36 h-44 rounded-xl object-cover shrink-0 group-hover:scale-105 transition-transform"
                />

                <div className="space-y-3 text-center sm:text-left flex-1">
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                    <span className="text-[9px] font-semibold font-mono px-2.5 py-0.5 rounded-lg bg-[#D6AC50]/20 text-[#D6AC50] border border-[#D6AC50]/30">
                      {t.experience}
                    </span>
                    <span className="text-[9px] font-semibold font-mono px-2.5 py-0.5 rounded-lg bg-white/10 text-white/80 border border-white/10">
                      {t.transformationsCount}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-xl font-semibold text-white">{t.name}</h3>
                    <p className="text-xs text-[#D6AC50] font-bold">{t.role}</p>
                  </div>

                  <p className="text-xs text-white/70 font-medium leading-relaxed">{t.specialty}</p>

                  <div className="pt-2 text-[11px] text-[#aaa79e] space-y-1 font-mono">
                    <p className="flex items-center gap-1.5 justify-center sm:justify-start">
                      <Clock className="w-3.5 h-3.5 text-[#D6AC50]" />
                      <span>{t.shift}</span>
                    </p>
                  </div>

                  <div className="pt-3 flex items-center gap-3 justify-center sm:justify-start">
                    <button
                      onClick={() => openWhatsAppCoach(t.name)}
                      className="px-5 py-2 rounded-lg bg-[#D6AC50] hover:bg-[#E8C875] text-[#17120A] text-sm font-semibold transition-colors flex items-center gap-1.5"
                    >
                      <span>Book PT with {t.name.split(' ')[0]}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Client Progress / Transformations (Before & After) Section */}
      <section id="transformations" className="py-16 sm:py-24 px-4 sm:px-8 border-t border-white/10 relative">
        <div className="max-w-7xl mx-auto space-y-12">
          <div className="space-y-3">
            <p className="ft-kicker">
              Member progress
            </p>
            <h2 className="ft-heading">Client Transformations</h2>
            <p className="text-sm text-[#c1bfb7]">
              Real Fit Tribe members who crushed their weight loss & muscle gain goals.
            </p>

            {/* Filter Tabs */}
            <div className="flex items-center justify-center gap-2 pt-4 flex-wrap">
              {(['all', 'fatloss', 'muscle', 'recomp', 'strength'] as const).map((tab) => (
                <button key={tab}
                  onClick={() => setActiveTransformationTab(tab === 'all' ? 'all' : tab)}
                  className={`px-5 py-2 rounded-lg text-sm font-semibold transition-colors ${
                    activeTransformationTab === tab
                      ? 'bg-[#D6AC50] text-[#17120A] '
                      : 'ft-panel text-[#c1bfb7] hover:text-white'
                  }`}
                >
                  {tab === 'all' ? 'All Transformations'
                    : tab === 'fatloss' ? 'Fat Loss'
                    : tab === 'muscle' ? 'Muscle Gain'
                    : tab === 'recomp' ? 'Body Recomp'
                    : 'Strength'}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {filteredTransformations.length === 0 && (
              <div className="col-span-full ft-panel border border-white/10 rounded-xl p-12 text-center space-y-4">
                <div className="w-16 h-16 rounded-xl bg-[#D6AC50]/10 text-[#D6AC50] flex items-center justify-center mx-auto">
                  <Sparkles className="w-8 h-8" />
                </div>
                <h3 className="text-base font-semibold text-white">
                  Transformations Coming Soon
                </h3>
                <p className="text-xs text-[#aaa79e] max-w-md mx-auto">
                  Real client before &amp; after results will be posted here by the gym admin. Check back soon!
                </p>
                <a href="#trial"
                  className="inline-block mt-2 px-6 py-2.5 rounded-lg bg-[#D6AC50] hover:bg-[#E8C875] text-[#17120A] text-sm font-semibold transition-colors">
                  Start Your Transformation
                </a>
              </div>
            )}
            {filteredTransformations.map((t) => (
              <div
                key={t.id}
                className="ft-panel border border-white/15 rounded-xl p-6 space-y-6 hover:border-white/25 transition-colors"
              >
                {/* Client Header & Stats */}
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <div>
                    <h3 className="text-lg font-semibold text-white">
                      {t.clientName} <span className="text-xs text-[#aaa79e] font-normal">({t.age} yrs)</span>
                    </h3>
                    <p className="text-xs text-[#aaa79e] font-mono mt-0.5">
                      Coach: <strong className="text-white">{t.trainerName}</strong>
                    </p>
                  </div>

                  <div className="text-right">
                    <span className="text-xs font-semibold text-[#D6AC50] px-3 py-1 rounded-lg bg-[#D6AC50]/20 border border-[#D6AC50]/30 block">
                      {t.statPrimary}
                    </span>
                    <span className="text-[10px] text-[#aaa79e] font-mono block mt-1">
                      Timeframe: {t.duration}
                    </span>
                  </div>
                </div>

                {/* Side by Side Transformation Photos */}
                <div className="grid grid-cols-2 gap-3 relative group">
                  <div className="relative rounded-xl overflow-hidden border border-white/10">
                    <img
                      src={t.beforeImg}
                      alt={`${t.clientName} Before`}
                      className="w-full h-56 object-cover filter contrast-110 grayscale"
                    />
                    <div className="absolute top-2 left-2 px-2.5 py-0.5 rounded-lg bg-black/80 backdrop-blur-md text-white/80 font-semibold text-[9px] border border-white/20">
                      BEFORE
                    </div>
                  </div>

                  <div className="relative rounded-xl overflow-hidden border border-[#D6AC50]/40">
                    <img
                      src={t.afterImg}
                      alt={`${t.clientName} After`}
                      className="w-full h-56 object-cover"
                    />
                    <div className="absolute top-2 left-2 px-2.5 py-0.5 rounded-lg bg-[#D6AC50] text-[#17120A] font-semibold text-[9px]">
                      AFTER
                    </div>
                  </div>
                </div>

                {/* Result Pill & Testimonial Quote */}
                <div className="space-y-3 pt-2">
                  <div className="flex items-center justify-between text-xs font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3.5 py-1.5 rounded-xl">
                    <span>Key Milestone: {t.statSecondary}</span>
                    <Sparkles className="w-4 h-4" />
                  </div>

                  <p className="text-xs text-white/70 italic leading-relaxed font-medium bg-white/5 p-3.5 rounded-xl border border-white/10">
"{t.quote}"
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Location / Google Maps Navigation Section */}
      <section id="location" className="py-16 sm:py-24 px-4 sm:px-8 border-t border-white/10">
        <div className="max-w-7xl mx-auto space-y-12">
          <div className="space-y-3">
            <p className="ft-kicker">
              Location
            </p>
            <h2 className="ft-heading">Visit Fit Tribe</h2>
            <p className="text-sm text-[#c1bfb7]">
              Visit us at {siteSettings.gymAddress}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-stretch">
            {/* Location Details Card */}
            <div className="ft-panel border border-white/15 rounded-xl p-8 space-y-6 flex flex-col justify-between">
              <div className="space-y-6">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-[#D6AC50] text-[#17120A] flex items-center justify-center">
                    <Navigation className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-white">Fit Tribe HQ</h3>
                    <p className="text-xs text-[#aaa79e] font-mono">Membership enquiries</p>
                  </div>
                </div>

                <div className="space-y-4 text-xs font-medium text-white/80">
                  <div className="flex items-start gap-3">
                    <MapPin className="w-4 h-4 text-[#D6AC50] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-white">Address</p>
                      <p className="text-[#c1bfb7] leading-relaxed mt-0.5">
                        {siteSettings.gymAddress}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Phone className="w-4 h-4 text-[#D6AC50] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-white">Contact · Ghulam Qadir Burfat</p>
                      <p className="text-[#c1bfb7] font-mono mt-0.5"><a href={`tel:${siteSettings.gymPhone.replace(/\s/g, '')}`}>{siteSettings.gymPhone}</a></p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Clock className="w-4 h-4 text-[#D6AC50] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-white">Facility Timings</p>
                      <p className="text-[#c1bfb7] font-mono mt-0.5">{siteSettings.gymTimingsWeekday}</p>
                      <p className="text-[#c1bfb7] font-mono">{siteSettings.gymTimingsSunday}</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-6 border-t border-white/10 space-y-3">
                <a
                  href={siteSettings.gymMapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-4 rounded-lg bg-[#D6AC50] hover:bg-[#E8C875] text-[#17120A] font-semibold text-xs text-center transition-colors flex items-center justify-center gap-2 group"
                >
                  <MapPin className="w-4 h-4 group-hover:scale-110 transition-transform" />
                  <span>Open Route in Google Maps</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>

                <p className="text-[10px] text-center text-[#aaa79e] font-mono">
                  Direct Link: {siteSettings.gymMapsUrl}
                </p>
              </div>
            </div>

            {/* Google Map Interactive Iframe Container */}
            <div className="lg:col-span-2 ft-panel border border-white/15 rounded-xl p-2.5 overflow-hidden min-h-[400px] flex flex-col relative group">
              <iframe
                title="Fit Tribe Location Map"
                src={'https://maps.google.com/maps?q=' + encodeURIComponent(siteSettings.gymAddress) + '&output=embed'}
                className="w-full h-full min-h-[250px] sm:min-h-[380px] rounded-xl border-0 filter contrast-125 brightness-90"
                allowFullScreen={true}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />

              {/* Floating Overlay Badge */}
              <div className="absolute top-6 left-6 p-4 rounded-xl ft-panel border border-white/20 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#D6AC50] text-[#17120A] flex items-center justify-center font-bold">
                  <Dumbbell className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-white">Fit Tribe Health & Fitness</p>
                  <a
                    href={siteSettings.gymMapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[10px] text-[#D6AC50] font-bold hover:underline flex items-center gap-1 mt-0.5"
                  >
                    <span>{siteSettings.gymMapsUrl.replace("https://","")}</span>
                    <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Membership enquiry form */}
      <section id="trial" className="py-16 sm:py-24 px-4 sm:px-8 relative">
        <div className="max-w-3xl mx-auto ft-panel border border-white/20 rounded-xl p-5 sm:p-12 relative overflow-hidden">
          <div className="space-y-3 mb-8">
            <span className="ft-kicker">
              Contact
            </span>
            <h2 className="ft-heading">Enquire about membership</h2>
            <p className="text-sm text-[#c1bfb7]">
              Send your membership or training enquiry to Fit Tribe on WhatsApp.
            </p>
          </div>

          {selectedOffer && <p className="text-sm text-[#D6AC50] mb-4">Enquiry: {selectedOffer}</p>}
          <form onSubmit={handleTrialSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-white/70 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="E.G. TARIQ MAHMOOD"
                  value={trialName}
                  onChange={(e) => setTrialName(e.target.value)}
                  className="w-full px-4 py-3.5 text-xs bg-white/5 text-white rounded-xl border border-white/10 focus:outline-none focus:border-[#D6AC50] font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-white/70 mb-1">
                  WhatsApp / Phone Number
                </label>
                <input
                  type="tel"
                  required
                  placeholder="0312 8898198"
                  value={trialPhone}
                  onChange={(e) => setTrialPhone(e.target.value)}
                  className="w-full px-4 py-3.5 text-xs bg-white/5 text-white rounded-xl border border-white/10 focus:outline-none focus:border-[#D6AC50] font-bold"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-white/70 mb-1">
                  Primary Fitness Goal
                </label>
                <select
                  value={trialGoal}
                  onChange={(e) => setTrialGoal(e.target.value)}
                  className="w-full px-4 py-3.5 text-xs bg-[#0A0A0A] text-white rounded-xl border border-white/10 focus:outline-none focus:border-[#D6AC50] font-bold"
                >
                  <option value="Weight Loss & Fat Shred">Weight Loss & Fat Shred</option>
                  <option value="Muscle Gain & Bodybuilding">Muscle Gain & Bodybuilding</option>
                  <option value="Powerlifting & Strength">Powerlifting & Strength</option>
                  <option value="General Fitness & Stamina">General Fitness & Stamina</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-white/70 mb-1">
                  Preferred Time Slot
                </label>
                <select
                  value={trialSlot}
                  onChange={(e) => setTrialSlot(e.target.value)}
                  className="w-full px-4 py-3.5 text-xs bg-[#0A0A0A] text-white rounded-xl border border-white/10 focus:outline-none focus:border-[#D6AC50] font-bold"
                >
                  <option value="Morning (7 AM - 10 AM)">Morning (7 AM - 10 AM)</option>
                  <option value="Afternoon (12 PM - 4 PM)">Afternoon (12 PM - 4 PM)</option>
                  <option value="Evening (5 PM - 9 PM)">Evening (5 PM - 9 PM)</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-4 rounded-lg bg-[#D6AC50] hover:bg-[#E8C875] text-[#17120A] font-semibold text-sm transition-colors"
            >
              Send Inquiry via WhatsApp
            </button>
          </form>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 py-8 sm:py-12 px-4 sm:px-6 text-center text-xs text-[#aaa79e] space-y-6">
        <div className="flex justify-center items-center">
          <Logo size="md" showText={true} />
        </div>
        <p className="max-w-md mx-auto text-[#aaa79e] leading-relaxed font-medium">
          Fit Tribe Health &amp; Fitness • {siteSettings.gymAddress}.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-4">
          <a href={`tel:${siteSettings.gymPhone}`} className="text-[#c1bfb7] hover:text-[#D6AC50] transition-colors font-mono">
            {siteSettings.gymPhone}
          </a>
          <span className="text-white/20" aria-hidden="true">•</span>
          <a href={siteSettings.gymInstagramUrl} target="_blank" rel="noreferrer"
            className="text-[#c1bfb7] hover:text-[#D6AC50] transition-colors font-bold text-[10px]">
            Instagram
          </a>
          <span className="text-white/20" aria-hidden="true">•</span>
          <a href={siteSettings.gymFacebookUrl} target="_blank" rel="noreferrer"
            className="text-[#c1bfb7] hover:text-[#D6AC50] transition-colors font-bold text-[10px]">
            Facebook
          </a>
          <span className="text-white/20" aria-hidden="true">•</span>
          <a href={siteSettings.gymMapsUrl} target="_blank" rel="noreferrer"
            className="text-[#c1bfb7] hover:text-[#D6AC50] transition-colors font-bold text-[10px]">
            Google Maps
          </a>
        </div>
        <p>© {new Date().getFullYear()} Fit Tribe Health &amp; Fitness. All Rights Reserved.</p>
      </footer>

      {/* Client Submit Payment Bill Modal */}
      {showBillModal && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#121212] border border-white/15 rounded-3xl w-full max-w-lg p-6 space-y-6 shadow-2xl relative">
            <button
              onClick={() => setShowBillModal(false)}
              className="absolute top-5 right-5 text-white/50 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-1">
              <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest flex items-center gap-1">
                <Receipt className="w-3 h-3" />
                <span>MEMBER PORTAL VERIFICATION</span>
              </span>
              <h2 className="text-xl font-black text-white uppercase tracking-wide">
                Submit Payment Bill & Receipt
              </h2>
              <p className="text-xs text-white/60">
                Paid your fee via GPay/UPI/Cash? Upload transaction details so gym admin can verify and update your portal balance.
              </p>
            </div>

            <form onSubmit={handleBillSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-white/80 mb-1">
                  Your Full Name or Member Phone *
                </label>
                <input
                  type="text"
                  required
                  placeholder="E.g. Tariq Mahmood or +92 300 1234567"
                  value={billMemberQuery}
                  onChange={(e) => setBillMemberQuery(e.target.value)}
                  className="w-full px-4 py-2.5 text-xs bg-white/5 text-white rounded-xl border border-white/10 focus:outline-none focus:border-emerald-500 font-medium"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-white/80 mb-1">
                    Amount Paid (Rs.) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    placeholder="E.g. 2500"
                    value={billAmount || ''}
                    onChange={(e) => setBillAmount(Number(e.target.value))}
                    className="w-full px-4 py-2.5 text-xs bg-white/5 text-emerald-400 font-mono font-bold rounded-xl border border-white/10 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-white/80 mb-1">
                    Payment Mode
                  </label>
                  <select
                    value={billMethod}
                    onChange={(e) => setBillMethod(e.target.value)}
                    className="w-full px-4 py-2.5 text-xs bg-[#1A1A1A] text-white rounded-xl border border-white/10 focus:outline-none focus:border-emerald-500"
                  >
                    <option value="UPI">UPI (GPay / PhonePe / Paytm)</option>
                    <option value="Cash">Cash at Counter</option>
                    <option value="Card">Debit / Credit Card</option>
                    <option value="Net Banking">Net Banking</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-white/80 mb-1">
                  UPI UTR / Transaction Reference ID
                </label>
                <input
                  type="text"
                  placeholder="E.g. UTR-9821389012"
                  value={billTxnId}
                  onChange={(e) => setBillTxnId(e.target.value)}
                  className="w-full px-4 py-2.5 text-xs bg-white/5 text-cyan-400 font-mono rounded-xl border border-white/10 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-white/80 mb-1.5">
                  Attach Payment Receipt / Bill Image *
                </label>
                
                <input
                  type="file"
                  id="client-bill-file-upload"
                  accept="image/*"
                  onChange={handleImageFileUpload}
                  className="hidden"
                />

                {!billUrl ? (
                  <label
                    htmlFor="client-bill-file-upload"
                    className="flex flex-col items-center justify-center p-4 bg-white/5 hover:bg-white/10 border-2 border-dashed border-white/20 hover:border-[#D6AC50] rounded-2xl cursor-pointer transition-all group text-center space-y-2"
                  >
                    <div className="w-10 h-10 rounded-full bg-[#D6AC50]/20 text-[#D6AC50] flex items-center justify-center group-hover:scale-110 transition-transform">
                      <Upload className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs font-extrabold text-white group-hover:text-[#D6AC50] transition-colors">
                        Click to Upload Bill Image
                      </p>
                      <p className="text-[10px] text-white/50">
                        Supports PNG, JPG, JPEG, WEBP (Max 8MB)
                      </p>
                    </div>
                  </label>
                ) : (
                  <div className="relative rounded-2xl overflow-hidden border border-emerald-500/40 bg-black/80 p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-emerald-400 flex items-center gap-1.5 font-mono">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Image Attached Ready
                      </span>
                      <button
                        type="button"
                        onClick={() => setBillUrl('')}
                        className="px-2 py-1 rounded-lg bg-rose-500/20 text-rose-400 hover:bg-rose-500/30 text-[10px] font-bold flex items-center gap-1 transition-colors"
                      >
                        <X className="w-3 h-3" /> Remove Image
                      </button>
                    </div>
                    {billUrl.startsWith('data:image') || billUrl.startsWith('http') ? (
                      <div className="h-32 w-full rounded-xl overflow-hidden border border-white/10 bg-black flex items-center justify-center">
                        <img
                          src={billUrl}
                          alt="Uploaded Bill Receipt"
                          className="h-full w-full object-contain"
                        />
                      </div>
                    ) : null}
                  </div>
                )}

                {/* Optional Image URL Fallback */}
                <div className="mt-2 text-right">
                  <details className="text-[10px] text-white/40 cursor-pointer">
                    <summary className="hover:text-white/70">Or paste image URL instead</summary>
                    <input
                      type="url"
                      placeholder="https://... image link"
                      value={billUrl.startsWith('data:') ? '' : billUrl}
                      onChange={(e) => setBillUrl(e.target.value)}
                      className="w-full mt-1 px-3 py-1.5 text-xs bg-white/5 text-white font-mono rounded-lg border border-white/10 focus:outline-none focus:border-[#D6AC50]"
                    />
                  </details>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-white/80 mb-1">
                  Additional Notes
                </label>
                <input
                  type="text"
                  placeholder="E.g. Paid via PhonePe at 2 PM today"
                  value={billNotes}
                  onChange={(e) => setBillNotes(e.target.value)}
                  className="w-full px-4 py-2.5 text-xs bg-white/5 text-white rounded-xl border border-white/10 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setShowBillModal(false)}
                  className="px-4 py-2.5 rounded-xl bg-white/10 text-white text-xs font-bold"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isSubmittingBill}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 text-xs font-black uppercase tracking-wider transition-all shadow-lg shadow-emerald-500/20"
                >
                  {isSubmittingBill ? 'Submitting...' : 'Submit Receipt for Verification'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
