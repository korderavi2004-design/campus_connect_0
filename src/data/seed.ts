import {
  AdminDocQueueItem,
  AuditEvent,
  AutoSuspendedAccount,
  ChatThread,
  HousingEnquiry,
  HousingListing,
  RoommateCandidate,
  SafetyReport,
  ScoreBar,
  StudentProfile,
  VerificationDocument,
} from '../types';

export const AVATAR_ANANYA =
  'https://lh3.googleusercontent.com/aida/ALJJyrCw3QJTpzhaqNKCAg7FCvvgGr9wABRdYT7iufjv9G99K6hMmBKM-ttcVX9ZLCfwPySaBE6EhURppsruhy_sOI5BjY00RglcY-BdXrQuT2fJ-g_XAM_T8C6RJrVCKEHEu9Bks0lE5Y931ZOeCugdbT7Ukt4b1N2Ps5PCmEBp01SNbMZxOtHKhvet0akcUi_tsxph_9v67Mh9r1oKdlzszhtUl3KDbJb-SIVppOsn8rGKL7lNFAy8';
export const AVATAR_ROHAN =
  'https://lh3.googleusercontent.com/aida/ALJJyrCs7RgoZjo2AXC9N4K3Qvi_PXSH73EE8Xh4ZWPXRWdMwg1TyTp2nQqYrIdh3_KxFuaDxWKTBIXf-4vo8omxUIay-CYCYEnINsfas-G6l9PiDRwIRnSoJlPTq_aVoMs7t8tROSjHYXRayoUG6tqXpTU64MeKnfQyi6RRNOoep2MT0V7CNzDFOdvjMOR9gRrN4hId2Q24JPX5qu2V_kRpWE6_8jIAGiYL3vwPPi7TvSdddHyC9A';
export const AVATAR_SIDDHARTH =
  'https://lh3.googleusercontent.com/aida/ALJJyrChHw0yUQU94aDHLtxx9LbIxirCXRbbZ6DwAu9tIz4Wlj3RZGhjI11MD5y5LSG3BgBKHZsbhaMX3c_4yobHbeSgUtv_TjbtJqp3KgT5Qzq8o4YgerHEvAvvPfMs4h7GhFTRvBIRh75VXI3_yLDIpZHqYtpFaiwoaoCvWU2Dk3mySl6XpvZa9Djbsom_FurD_NtDHC2WemmdsL_Xj1N3-vge4zq6ub2yG9RwSuKssCLOl-xGY7qu3pI2dQ';
export const AVATAR_MEERA =
  'https://lh3.googleusercontent.com/aida/ALJJyrB9DndYObLxr7dp0F2eAs1HxVm7297l2LgoBWQqJ-e5zEVvghRJxNYYKtQK8MITCQG4WyiS9hdxhY07nu7mikkhh7e-vPS5WhO2hwpFam3x6uiZfiN52uGBpITOSDwy1cHqE9j0VuMGM0OcU8RAZTPD7Z1FKx6GfetiVdjdD3vyoCrHRYLz4_SM3Se7uZoilOJaZlOoqvsqM9jPPhRIPruizTZkb7HzNF6jB1cPztj16u5sDA';

export const IMG_HOUSING_FLAT =
  'https://lh3.googleusercontent.com/aida/ALJJyrBUYx_hoS_qLT6Gkfp0n4opKtrqf73GWUeumenGDs8th4ykCy2DTn5ea5UD1MqGX4So-jWrDmrlGBzmV54KdBb7p9CVn-XP5N0LwZcHMi0ShQCjWq0uZKbdxUkKtUsLP7xv3yIQmPP3KTZUAKR_ttrZi_mbPafStSgphmRBMwZCyVpG1m8xqvxSHqmB60Cl8_aqXERnEURjJkX3acTeyeKdDil1qm5IlScX6i_EKNVZkD3DJCI';
export const IMG_HOUSING_PG =
  'https://lh3.googleusercontent.com/aida/ALJJyrAL_8N8Lpvqf8vUbCO5llfLTw70BEXiUCGuHP1Dc-AEREnewxAQAc33dKz5270AgfZ-ZfrrM5AR8KiMtPy8RtYLgia94BsKiblDYh5WzGShWKLb8p5fXu-eog_7PEm8IVEArFF1JS2fQYMGdabTITzy2H9CWHZ0x0EmPJQg2uz5s0Q4WKsMv3SZ4ZLt9o36u17Yej444z0JaRtoffoss_cOBndzDZyUkAbiXfK_wCly5Vr3';
export const IMG_HOUSING_HOSTEL =
  'https://lh3.googleusercontent.com/aida/ALJJyrBVeLtpnRiAvh5KwlQ8Xr3F-pkNus6L08s-xtned4Jt0jgfUkiIzLVuX633vvjGYBdVT2mgE-KtL_LX4kz5kdsLpPqbU9Ec_AZGjKQdXsGRfQVpqDGeu3lK1tkSGljNNVKNJ6uoODyPipwb_rvoJM9HFVGkCo8TjUm9I4dUcqCkOzjaghU1u0xVz3mLz3J61GQ5lazwC_EM4S2GDdHMnaC8s8VNCZKK9MfjwxOLKDeTVwtbk2dnpQ';

export const INITIAL_STUDENT_PROFILE: StudentProfile = {
  displayName: 'Aarav Mehta',
  initials: 'AM',
  phoneMasked: '+91 ••••••4812',
  college: 'MIT-WPU Pune',
  branch: 'MCA',
  year: 'Year 1 (Incoming)',
  preferredCity: 'Pune',
  preferredArea: 'Kothrud / Karve Nagar',
  budgetMin: 8000,
  budgetMax: 12000,
  sleepSchedule: 'Early sleeper (10:30 PM)',
  foodPreference: 'Vegetarian',
  trustLevel: 'L2',
  l2ApprovedDate: '28 Nov 2026',
};

export const INITIAL_CANDIDATES: RoommateCandidate[] = [
  {
    id: 'ananya',
    name: 'Ananya Kulkarni',
    verificationLevel: 'L3',
    branch: 'MCA',
    year: 'Year 1',
    college: 'MIT-WPU Pune',
    area: 'Kothrud, Pune',
    city: 'Pune',
    budgetMin: 9000,
    budgetMax: 12000,
    budgetLabel: '₹9,000–₹12,000/mo',
    sleepSchedule: 'Early sleeper',
    foodPreference: 'Vegetarian',
    avatar: AVATAR_ANANYA,
    bio: 'Incoming MCA student relocating from Nagpur. Looking for a quiet, well-lit 2BHK near Kothrud or Paud Road with a vegetarian kitchen and respectful study hours.',
    highlights: [
      { icon: 'location_on', label: 'Same city & area' },
      { icon: 'payments', label: 'Budget overlap' },
      { icon: 'wb_twilight', label: 'Early sleeper' },
    ],
    tags: ['city', 'mca', 'budget', 'early', 'veg'],
    baseScore: 88,
    baseBars: [
      { label: 'City & preferred area', score: 24, max: 25, valueLabel: '24 / 25' },
      { label: 'Budget compatibility (₹9k–₹12k)', score: 22, max: 25, valueLabel: '22 / 25' },
      { label: 'Branch & cohort', score: 20, max: 20, valueLabel: '20 / 20' },
      { label: 'Lifestyle & food habits', score: 16, max: 20, valueLabel: '16 / 20' },
      { label: 'Sleep & cleanliness', score: 6, max: 10, valueLabel: '6 / 10' },
    ],
  },
  {
    id: 'rohan',
    name: 'Rohan Deshmukh',
    verificationLevel: 'L2',
    branch: 'B.Tech Computer Science',
    year: 'Year 2',
    college: 'MIT-WPU Pune',
    area: 'Karve Nagar',
    city: 'Pune',
    budgetMin: 8000,
    budgetMax: 10500,
    budgetLabel: '₹8,000–₹10,500/mo',
    sleepSchedule: 'Early sleeper',
    foodPreference: 'No preference',
    avatar: AVATAR_ROHAN,
    bio: 'Second-year CS student moving closer to campus. Early riser who enjoys weekend cycling, keeps shared rooms tidy, and prefers quiet weeknights.',
    highlights: [
      { icon: 'school', label: 'Related branch' },
      { icon: 'payments', label: 'Budget overlap' },
      { icon: 'menu_book', label: 'Quiet study hours' },
    ],
    tags: ['city', 'mca', 'budget', 'early'],
    baseScore: 84,
    baseBars: [
      { label: 'City & preferred area', score: 23, max: 25, valueLabel: '23 / 25' },
      { label: 'Budget compatibility (₹8k–₹10.5k)', score: 24, max: 25, valueLabel: '24 / 25' },
      { label: 'Branch & cohort', score: 15, max: 20, valueLabel: '15 / 20' },
      { label: 'Lifestyle & food habits', score: 14, max: 20, valueLabel: '14 / 20' },
      { label: 'Sleep & cleanliness', score: 8, max: 10, valueLabel: '8 / 10' },
    ],
  },
  {
    id: 'siddharth',
    name: 'Siddharth Nair',
    verificationLevel: 'L3',
    branch: 'M.Sc Data Science',
    year: 'Year 1',
    college: 'Pune University',
    area: 'Shivajinagar',
    city: 'Pune',
    budgetMin: 10000,
    budgetMax: 13500,
    budgetLabel: '₹10,000–₹13,500/mo',
    sleepSchedule: 'Flexible',
    foodPreference: 'Vegetarian',
    avatar: AVATAR_SIDDHARTH,
    bio: 'Data Science postgrad from Kochi. Cooks vegetarian meals, flexible on flatmates’ study schedules, and looking for a 2BHK or 3BHK with metro access.',
    highlights: [
      { icon: 'restaurant', label: 'Vegetarian kitchen' },
      { icon: 'cleaning_services', label: 'Tidy shared spaces' },
    ],
    tags: ['city', 'budget', 'veg'],
    baseScore: 79,
    baseBars: [
      { label: 'City & preferred area', score: 20, max: 25, valueLabel: '20 / 25' },
      { label: 'Budget compatibility (₹10k–₹13.5k)', score: 19, max: 25, valueLabel: '19 / 25' },
      { label: 'Branch & cohort', score: 16, max: 20, valueLabel: '16 / 20' },
      { label: 'Lifestyle & food habits', score: 17, max: 20, valueLabel: '17 / 20' },
      { label: 'Sleep & cleanliness', score: 7, max: 10, valueLabel: '7 / 10' },
    ],
  },
  {
    id: 'meera',
    name: 'Meera Joshi',
    verificationLevel: 'L2',
    branch: 'MCA',
    year: 'Year 1',
    college: 'MIT-WPU Pune',
    area: 'Kothrud, Pune',
    city: 'Pune',
    budgetMin: 7500,
    budgetMax: 10000,
    budgetLabel: '₹7,500–₹10,000/mo',
    sleepSchedule: 'Early sleeper',
    foodPreference: 'Vegetarian',
    avatar: AVATAR_MEERA,
    bio: 'Joining MCA this fall. Prefers a calm shared apartment within walking distance of bus stops, early bedtime around 10:30 PM, and shared grocery splits.',
    highlights: [
      { icon: 'school', label: 'Same MCA cohort' },
      { icon: 'wb_twilight', label: 'Early sleeper' },
    ],
    tags: ['city', 'mca', 'early', 'veg'],
    baseScore: 76,
    baseBars: [
      { label: 'City & preferred area', score: 24, max: 25, valueLabel: '24 / 25' },
      { label: 'Budget compatibility (₹7.5k–₹10k)', score: 18, max: 25, valueLabel: '18 / 25' },
      { label: 'Branch & cohort', score: 20, max: 20, valueLabel: '20 / 20' },
      { label: 'Lifestyle & food habits', score: 8, max: 20, valueLabel: '8 / 20' },
      { label: 'Sleep & cleanliness', score: 6, max: 10, valueLabel: '6 / 10' },
    ],
  },
];

export function computeCompatibility(
  candidate: RoommateCandidate,
  profile: StudentProfile
): { score: number; bars: ScoreBar[] } {
  const isDefaultProfile =
    profile.preferredCity.trim().toLowerCase() === 'pune' &&
    profile.preferredArea.toLowerCase().includes('kothrud') &&
    profile.branch.trim().toUpperCase() === 'MCA' &&
    profile.budgetMin === 8000 &&
    profile.budgetMax === 12000 &&
    profile.sleepSchedule === 'Early sleeper (10:30 PM)' &&
    profile.foodPreference === 'Vegetarian';

  if (isDefaultProfile) {
    return { score: candidate.baseScore, bars: candidate.baseBars };
  }

  const cityMatch =
    candidate.city.toLowerCase() === profile.preferredCity.trim().toLowerCase();
  const areaTokens = profile.preferredArea
    .toLowerCase()
    .split(/[/,]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const areaMatch = areaTokens.some((tok) =>
    candidate.area.toLowerCase().includes(tok)
  );
  const locScore = cityMatch ? (areaMatch ? 24 : 18) : 8;

  const overlapMin = Math.max(profile.budgetMin, candidate.budgetMin);
  const overlapMax = Math.min(profile.budgetMax, candidate.budgetMax);
  const overlap = Math.max(0, overlapMax - overlapMin);
  const span = Math.max(1000, profile.budgetMax - profile.budgetMin);
  const budgetRatio = Math.min(1, overlap / span);
  const budgetScore = Math.round(10 + budgetRatio * 15);

  const branchLower = profile.branch.trim().toLowerCase();
  const candBranchLower = candidate.branch.toLowerCase();
  const branchScore =
    candBranchLower === branchLower
      ? 20
      : candBranchLower.includes('cs') ||
          candBranchLower.includes('computer') ||
          candBranchLower.includes('data')
        ? 16
        : 12;

  const foodMatch =
    profile.foodPreference === 'No preference' ||
    candidate.foodPreference === profile.foodPreference ||
    candidate.foodPreference === 'No preference';
  const lifestyleScore = foodMatch ? 17 : 10;

  const profileSleepShort = profile.sleepSchedule.startsWith('Early')
    ? 'Early sleeper'
    : profile.sleepSchedule;
  const sleepMatch =
    profileSleepShort === 'Flexible' ||
    candidate.sleepSchedule === 'Flexible' ||
    candidate.sleepSchedule === profileSleepShort;
  const sleepScore = sleepMatch ? 8 : 4;

  const total = Math.min(
    99,
    locScore + budgetScore + branchScore + lifestyleScore + sleepScore
  );

  const minK = (candidate.budgetMin / 1000).toFixed(
    candidate.budgetMin % 1000 === 0 ? 0 : 1
  );
  const maxK = (candidate.budgetMax / 1000).toFixed(
    candidate.budgetMax % 1000 === 0 ? 0 : 1
  );

  return {
    score: total,
    bars: [
      {
        label: 'City & preferred area',
        score: locScore,
        max: 25,
        valueLabel: `${locScore} / 25`,
      },
      {
        label: `Budget compatibility (₹${minK}k–₹${maxK}k)`,
        score: budgetScore,
        max: 25,
        valueLabel: `${budgetScore} / 25`,
      },
      {
        label: 'Branch & cohort',
        score: branchScore,
        max: 20,
        valueLabel: `${branchScore} / 20`,
      },
      {
        label: 'Lifestyle & food habits',
        score: lifestyleScore,
        max: 20,
        valueLabel: `${lifestyleScore} / 20`,
      },
      {
        label: 'Sleep & cleanliness',
        score: sleepScore,
        max: 10,
        valueLabel: `${sleepScore} / 10`,
      },
    ],
  };
}

export const INITIAL_LISTINGS: HousingListing[] = [
  {
    id: 'paud-road-2bhk',
    title: 'Paud Road 2BHK Flat',
    type: 'Flat',
    area: 'Kothrud',
    city: 'Pune',
    summaryLine: 'Flat · Kothrud, 600m from MIT-WPU · Double occupancy',
    detailSubtitle: 'Kothrud, Pune · 600m walk to MIT-WPU · Double occupancy per room',
    rent: 10500,
    deposit: 20000,
    occupancy: 'Double',
    houseRules: 'No smoking',
    amenitiesText:
      'Includes 100 Mbps fiber Wi-Fi, study desks, washing machine, RO drinking water, and covered two-wheeler parking.',
    hasWifiAndMeals: false,
    isPgOrSharedFlat: true,
    isKothrudArea: true,
    ownerName: 'Rajesh Kulkarni',
    ownerVerified: true,
    approvalStatus: 'approved',
    image: IMG_HOUSING_FLAT,
    imageAlt: 'Sunlit 2BHK student apartment near MIT-WPU',
  },
  {
    id: 'sahyadri-student-pg',
    title: 'Sahyadri Student PG',
    type: 'PG',
    area: 'Karve Nagar',
    city: 'Pune',
    summaryLine: 'PG · Karve Nagar · Twin sharing · Wi-Fi & 2 meals',
    detailSubtitle: 'Karve Nagar, Pune · 1.1km from MIT-WPU · Twin sharing rooms',
    rent: 8800,
    deposit: 10000,
    occupancy: 'Twin sharing',
    houseRules: 'Quiet after 11 PM',
    amenitiesText:
      'Includes home-cooked vegetarian breakfast & dinner, high-speed Wi-Fi, daily housekeeping, biometric gate access, and backup power.',
    hasWifiAndMeals: true,
    isPgOrSharedFlat: true,
    isKothrudArea: true,
    ownerName: 'Rajesh Kulkarni',
    ownerVerified: true,
    approvalStatus: 'approved',
    image: IMG_HOUSING_PG,
    imageAlt: 'Twin-sharing student PG room in Karve Nagar',
  },
  {
    id: 'deccan-scholars-hostel',
    title: 'Deccan Scholars Hostel',
    type: 'Hostel',
    area: 'Shivajinagar',
    city: 'Pune',
    summaryLine: 'Hostel · Shivajinagar · Triple sharing · Study hall',
    detailSubtitle: 'Shivajinagar, Pune · Near Metro Station · Triple sharing',
    rent: 7500,
    deposit: 12000,
    occupancy: 'Triple sharing',
    houseRules: '10:30 PM gate curfew',
    amenitiesText:
      'Includes 24/7 air-cooled reading hall, Wi-Fi, individual lockers, laundry room, and warden supervision.',
    hasWifiAndMeals: true,
    isPgOrSharedFlat: false,
    isKothrudArea: false,
    ownerName: 'Suresh Patwardhan',
    ownerVerified: false,
    approvalStatus: 'approved',
    image: IMG_HOUSING_HOSTEL,
    imageAlt: 'Brick student hostel exterior near Shivajinagar',
  },
  {
    id: 'vanaz-corner-studio',
    title: 'Vanaz Corner Studio',
    type: 'Flat',
    area: 'Vanaz',
    city: 'Pune',
    summaryLine: 'Flat · Vanaz · Single or double · Near Vanaz Metro',
    detailSubtitle: 'Vanaz, Pune · 400m from Vanaz Metro · Private balcony',
    rent: 11200,
    deposit: 18000,
    occupancy: 'Double',
    houseRules: 'No loud music',
    amenitiesText:
      'Includes modular kitchenette, fiber Wi-Fi, inverter backup, study table, and gated two-wheeler parking.',
    hasWifiAndMeals: false,
    isPgOrSharedFlat: true,
    isKothrudArea: true,
    ownerName: 'Rajesh Kulkarni',
    ownerVerified: true,
    approvalStatus: 'pending',
    image: IMG_HOUSING_FLAT,
    imageAlt: 'Studio apartment interior near Vanaz Metro',
  },
];

export const INITIAL_THREADS: ChatThread[] = [
  {
    id: 'thread-ananya',
    participantName: 'Ananya Kulkarni',
    participantAvatar: AVATAR_ANANYA,
    verificationBadge: 'L3 Verified',
    subtitle: 'Roommate request accepted · Encrypted session',
    lastTimestamp: '10:42 AM',
    unreadCount: 2,
    blocked: false,
    messages: [
      {
        id: 'm-1',
        sender: 'them',
        text: 'Hi Aarav! Thanks for accepting the roommate request. Are you looking around Kothrud or Karve Nagar?',
        timestamp: '10:38 AM',
      },
      {
        id: 'm-2',
        sender: 'me',
        text: 'Hey Ananya! Mostly Kothrud near Paud Road. I shortlisted an approved 2BHK at ₹10,500/mo.',
        timestamp: '10:40 AM',
        status: 'Delivered',
      },
      {
        id: 'm-3',
        sender: 'them',
        text: 'Did you check the Paud Road 2BHK? The owner is verified too—we can send a joint enquiry.',
        timestamp: '10:42 AM',
      },
    ],
  },
  {
    id: 'thread-rohan',
    participantName: 'Rohan Deshmukh',
    participantAvatar: AVATAR_ROHAN,
    verificationBadge: 'L2 Approved',
    subtitle: 'Roommate request accepted · Encrypted session',
    lastTimestamp: 'Yesterday',
    unreadCount: 0,
    blocked: false,
    messages: [
      {
        id: 'm-r1',
        sender: 'me',
        text: 'Hey Rohan, saw your profile — are you free to check out Sahyadri Student PG this weekend?',
        timestamp: 'Yesterday',
        status: 'Delivered',
      },
      {
        id: 'm-r2',
        sender: 'them',
        text: "Sounds good, let's visit Saturday.",
        timestamp: 'Yesterday',
      },
    ],
  },
];

export const INITIAL_DOCUMENTS: VerificationDocument[] = [
  {
    id: 'doc-1',
    fileName: 'Admission_Offer_2026.pdf',
    status: 'Approved',
    icon: 'description',
  },
  {
    id: 'doc-2',
    fileName: 'Government_ID_Masked.jpg',
    status: 'Private',
    icon: 'badge',
  },
];

export const INITIAL_ENQUIRIES: HousingEnquiry[] = [
  {
    id: 'enq-1',
    listingId: 'paud-road-2bhk',
    listingTitle: 'Paud Road 2BHK Flat',
    studentName: 'Ananya Kulkarni',
    studentTrust: 'L3 Verified',
    moveInDate: '2026-12-15',
    message: 'Looking for a quiet 2BHK near MIT-WPU for MCA Year 1. Available to visit this Saturday morning.',
    createdAt: 'Today, 09:15 AM',
    status: 'New',
  },
  {
    id: 'enq-2',
    listingId: 'paud-road-2bhk',
    listingTitle: 'Paud Road 2BHK Flat',
    studentName: 'Rohan Deshmukh',
    studentTrust: 'L2 Approved',
    moveInDate: '2026-12-20',
    message: 'Checking availability for 2 beds with covered parking.',
    createdAt: 'Yesterday, 05:30 PM',
    status: 'Replied',
    ownerReply: 'Yes, 2 beds are available. You can visit between 10 AM and 5 PM.',
  },
  {
    id: 'enq-3',
    listingId: 'paud-road-2bhk',
    listingTitle: 'Paud Road 2BHK Flat',
    studentName: 'Meera Joshi',
    studentTrust: 'L2 Approved',
    moveInDate: '2027-01-02',
    message: 'Is the kitchen strictly vegetarian or shared?',
    createdAt: '2 days ago',
    status: 'New',
  },
  {
    id: 'enq-4',
    listingId: 'sahyadri-student-pg',
    listingTitle: 'Sahyadri Student PG',
    studentName: 'Siddharth Nair',
    studentTrust: 'L3 Verified',
    moveInDate: '2026-12-18',
    message: 'Does the ₹8,800 rent include both breakfast and dinner on Sundays?',
    createdAt: 'Yesterday, 11:20 AM',
    status: 'New',
  },
];

export const INITIAL_ADMIN_DOC_QUEUE: AdminDocQueueItem[] = [
  {
    id: 'adm-doc-1',
    studentName: 'Kabir Sharma · MCA Year 1',
    courseLabel: 'MCA Year 1',
    documentName: 'MITWPU_Admission_2026.pdf',
    idCheckNote: 'Uploaded: MITWPU_Admission_2026.pdf · Gov ID unique check passed',
    status: 'pending',
  },
  {
    id: 'adm-doc-2',
    studentName: 'Neha Verma · B.Tech IT',
    courseLabel: 'B.Tech IT',
    documentName: 'Fee_Receipt_Nov26.png',
    idCheckNote: 'Uploaded: Fee_Receipt_Nov26.png · Duplicate ID flag: None',
    status: 'pending',
  },
];

export const INITIAL_SUSPENDED_ACCOUNTS: AutoSuspendedAccount[] = [
  {
    id: 'susp-1',
    accountCode: 'Account #USR-8921',
    reportRatio: '3 / 3 reports',
    note: 'Sessions invalidated automatically. Pending moderator review.',
    status: 'Suspended',
  },
];

export const INITIAL_SAFETY_REPORTS: SafetyReport[] = [
  {
    id: 'rep-1',
    targetName: 'Account #USR-8921',
    targetType: 'Student',
    reason: 'Soliciting advance cash outside platform',
    details: '3 distinct student reporters filed within 7 days.',
    reportedBy: '3 verified students',
    createdAt: '21:40',
    status: 'Auto-Suspended',
  },
];

export const INITIAL_AUDIT_EVENTS: AuditEvent[] = [
  { id: 'aud-1', time: '23:14', summary: 'ADM-02 approved Listing #HST-104' },
  { id: 'aud-2', time: '22:50', summary: 'ADM-01 viewed ID file for USR-4410' },
];
