import fs from 'node:fs';
import path from 'node:path';
import { connectAndLoadMongoDatabase, queueMongoSync } from '../config/database.js';
import { env } from '../config/env.js';
import type { DatabaseSchema, UserRecord } from '../types/index.js';

const AVATAR_ANANYA =
  'https://lh3.googleusercontent.com/aida/ALJJyrCw3QJTpzhaqNKCAg7FCvvgGr9wABRdYT7iufjv9G99K6hMmBKM-ttcVX9ZLCfwPySaBE6EhURppsruhy_sOI5BjY00RglcY-BdXrQuT2fJ-g_XAM_T8C6RJrVCKEHEu9Bks0lE5Y931ZOeCugdbT7Ukt4b1N2Ps5PCmEBp01SNbMZxOtHKhvet0akcUi_tsxph_9v67Mh9r1oKdlzszhtUl3KDbJb-SIVppOsn8rGKL7lNFAy8';
const AVATAR_ROHAN =
  'https://lh3.googleusercontent.com/aida/ALJJyrCs7RgoZjo2AXC9N4K3Qvi_PXSH73EE8Xh4ZWPXRWdMwg1TyTp2nQqYrIdh3_KxFuaDxWKTBIXf-4vo8omxUIay-CYCYEnINsfas-G6l9PiDRwIRnSoJlPTq_aVoMs7t8tROSjHYXRayoUG6tqXpTU64MeKnfQyi6RRNOoep2MT0V7CNzDFOdvjMOR9gRrN4hId2Q24JPX5qu2V_kRpWE6_8jIAGiYL3vwPPi7TvSdddHyC9A';
const AVATAR_SIDDHARTH =
  'https://lh3.googleusercontent.com/aida/ALJJyrChHw0yUQU94aDHLtxx9LbIxirCXRbbZ6DwAu9tIz4Wlj3RZGhjI11MD5y5LSG3BgBKHZsbhaMX3c_4yobHbeSgUtv_TjbtJqp3KgT5Qzq8o4YgerHEvAvvPfMs4h7GhFTRvBIRh75VXI3_yLDIpZHqYtpFaiwoaoCvWU2Dk3mySl6XpvZa9Djbsom_FurD_NtDHC2WemmdsL_Xj1N3-vge4zq6ub2yG9RwSuKssCLOl-xGY7qu3pI2dQ';
const AVATAR_MEERA =
  'https://lh3.googleusercontent.com/aida/ALJJyrB9DndYObLxr7dp0F2eAs1HxVm7297l2LgoBWQqJ-e5zEVvghRJxNYYKtQK8MITCQG4WyiS9hdxhY07nu7mikkhh7e-vPS5WhO2hwpFam3x6uiZfiN52uGBpITOSDwy1cHqE9j0VuMGM0OcU8RAZTPD7Z1FKx6GfetiVdjdD3vyoCrHRYLz4_SM3Se7uZoilOJaZlOoqvsqM9jPPhRIPruizTZkb7HzNF6jB1cPztj16u5sDA';

const IMG_HOUSING_FLAT =
  'https://lh3.googleusercontent.com/aida/ALJJyrBUYx_hoS_qLT6Gkfp0n4opKtrqf73GWUeumenGDs8th4ykCy2DTn5ea5UD1MqGX4So-jWrDmrlGBzmV54KdBb7p9CVn-XP5N0LwZcHMi0ShQCjWq0uZKbdxUkKtUsLP7xv3yIQmPP3KTZUAKR_ttrZi_mbPafStSgphmRBMwZCyVpG1m8xqvxSHqmB60Cl8_aqXERnEURjJkX3acTeyeKdDil1qm5IlScX6i_EKNVZkD3DJCI';
const IMG_HOUSING_PG =
  'https://lh3.googleusercontent.com/aida/ALJJyrAL_8N8Lpvqf8vUbCO5llfLTw70BEXiUCGuHP1Dc-AEREnewxAQAc33dKz5270AgfZ-ZfrrM5AR8KiMtPy8RtYLgia94BsKiblDYh5WzGShWKLb8p5fXu-eog_7PEm8IVEArFF1JS2fQYMGdabTITzy2H9CWHZ0x0EmPJQg2uz5s0Q4WKsMv3SZ4ZLt9o36u17Yej444z0JaRtoffoss_cOBndzDZyUkAbiXfK_wCly5Vr3';
const IMG_HOUSING_HOSTEL =
  'https://lh3.googleusercontent.com/aida/ALJJyrBVeLtpnRiAvh5KwlQ8Xr3F-pkNus6L08s-xtned4Jt0jgfUkiIzLVuX633vvjGYBdVT2mgE-KtL_LX4kz5kdsLpPqbU9Ec_AZGjKQdXsGRfQVpqDGeu3lK1tkSGljNNVKNJ6uoODyPipwb_rvoJM9HFVGkCo8TjUm9I4dUcqCkOzjaghU1u0xVz3mLz3J61GQ5lazwC_EM4S2GDdHMnaC8s8VNCZKK9MfjwxOLKDeTVwtbk2dnpQ';

export const DATA_DIR = path.resolve(process.cwd(), '.data');
export const DB_PATH = path.resolve(DATA_DIR, 'campus-connect-db.json');
export const PRIVATE_UPLOAD_DIR = path.resolve(process.cwd(), '.private-uploads');

export function createSeedDatabase(): DatabaseSchema {
  const now = Date.now();
  return {
    users: [
      {
        id: 'usr-aarav',
        mobile: '+919876544812',
        role: 'student',
        trustLevel: 'L2',
        accountStatus: 'active',
        sessionVersion: 1,
        displayName: 'Aarav Mehta',
        initials: 'AM',
        l2ApprovedDate: '28 Nov 2026',
        createdAt: '2026-11-25T10:00:00.000Z',
      },
      {
        id: 'usr-kabir',
        mobile: '+919876540001',
        role: 'student',
        trustLevel: 'L1',
        accountStatus: 'active',
        sessionVersion: 1,
        displayName: 'Kabir Sharma',
        initials: 'KS',
        createdAt: '2026-11-29T09:00:00.000Z',
      },
      {
        id: 'usr-neha',
        mobile: '+919876540002',
        role: 'student',
        trustLevel: 'L1',
        accountStatus: 'active',
        sessionVersion: 1,
        displayName: 'Neha Verma',
        initials: 'NV',
        createdAt: '2026-11-29T11:30:00.000Z',
      },
      {
        id: 'usr-ananya',
        mobile: '+919822011101',
        role: 'student',
        trustLevel: 'L3',
        accountStatus: 'active',
        sessionVersion: 1,
        displayName: 'Ananya Kulkarni',
        initials: 'AK',
        collegeEmail: 'ananya.kulkarni@mitwpu.edu.in',
        l2ApprovedDate: '24 Nov 2026',
        createdAt: '2026-11-20T09:00:00.000Z',
      },
      {
        id: 'usr-rohan',
        mobile: '+919822011102',
        role: 'student',
        trustLevel: 'L2',
        accountStatus: 'active',
        sessionVersion: 1,
        displayName: 'Rohan Deshmukh',
        initials: 'RD',
        l2ApprovedDate: '25 Nov 2026',
        createdAt: '2026-11-21T09:00:00.000Z',
      },
      {
        id: 'usr-siddharth',
        mobile: '+919822011103',
        role: 'student',
        trustLevel: 'L3',
        accountStatus: 'active',
        sessionVersion: 1,
        displayName: 'Siddharth Nair',
        initials: 'SN',
        collegeEmail: 'siddharth.nair@unipune.ac.in',
        l2ApprovedDate: '22 Nov 2026',
        createdAt: '2026-11-21T12:00:00.000Z',
      },
      {
        id: 'usr-meera',
        mobile: '+919822011104',
        role: 'student',
        trustLevel: 'L2',
        accountStatus: 'active',
        sessionVersion: 1,
        displayName: 'Meera Joshi',
        initials: 'MJ',
        l2ApprovedDate: '27 Nov 2026',
        createdAt: '2026-11-22T14:00:00.000Z',
      },
      {
        id: 'usr-8921',
        mobile: '+919822098921',
        role: 'student',
        trustLevel: 'L1',
        accountStatus: 'suspended',
        sessionVersion: 4,
        displayName: 'Account #USR-8921',
        initials: 'U8',
        createdAt: '2026-11-18T08:00:00.000Z',
      },
      {
        id: 'usr-rajesh',
        mobile: '+919811122233',
        role: 'owner',
        trustLevel: 'L2',
        accountStatus: 'active',
        sessionVersion: 1,
        displayName: 'Rajesh Kulkarni',
        initials: 'RK',
        ownerVerified: true,
        createdAt: '2026-11-15T10:00:00.000Z',
      },
      {
        id: 'usr-admin',
        mobile: '+919800000001',
        role: 'admin',
        trustLevel: 'L3',
        accountStatus: 'active',
        sessionVersion: 1,
        displayName: 'Moderator ADM-01',
        initials: 'AD',
        createdAt: '2026-11-01T08:00:00.000Z',
      },
    ],
    studentProfiles: [
      {
        userId: 'usr-aarav',
        displayName: 'Aarav Mehta',
        college: 'MIT-WPU Pune',
        branch: 'MCA',
        year: 'Year 1 (Incoming)',
        preferredCity: 'Pune',
        preferredArea: 'Kothrud / Karve Nagar',
        budgetMin: 8000,
        budgetMax: 12000,
        sleepSchedule: 'Early sleeper (10:30 PM)',
        foodPreference: 'Vegetarian',
        bio: 'Incoming MCA student looking for a calm 2BHK or PG near Kothrud.',
        avatar: '',
        verificationLevel: 'L2',
        highlights: [],
        tags: ['city', 'mca', 'budget', 'early', 'veg'],
      },
      {
        userId: 'usr-kabir',
        displayName: 'Kabir Sharma',
        college: 'MIT-WPU Pune',
        branch: 'MCA',
        year: 'Year 1',
        preferredCity: 'Pune',
        preferredArea: 'Kothrud, Pune',
        budgetMin: 8500,
        budgetMax: 11500,
        sleepSchedule: 'Flexible',
        foodPreference: 'Vegetarian',
        bio: 'Joining MCA Year 1. Submitted admission letter and awaiting Level 2 moderator approval.',
        avatar: AVATAR_ROHAN,
        verificationLevel: 'L1',
        highlights: [
          { icon: 'location_on', label: 'Same city & area' },
          { icon: 'school', label: 'Same MCA cohort' },
        ],
        tags: ['city', 'mca', 'budget', 'veg'],
      },
      {
        userId: 'usr-ananya',
        displayName: 'Ananya Kulkarni',
        college: 'MIT-WPU Pune',
        branch: 'MCA',
        year: 'Year 1',
        preferredCity: 'Pune',
        preferredArea: 'Kothrud, Pune',
        budgetMin: 9000,
        budgetMax: 12000,
        sleepSchedule: 'Early sleeper (10:30 PM)',
        foodPreference: 'Vegetarian',
        bio: 'Incoming MCA student relocating from Nagpur. Looking for a quiet, well-lit 2BHK near Kothrud or Paud Road with a vegetarian kitchen and respectful study hours.',
        avatar: AVATAR_ANANYA,
        verificationLevel: 'L3',
        highlights: [
          { icon: 'location_on', label: 'Same city & area' },
          { icon: 'payments', label: 'Budget overlap' },
          { icon: 'wb_twilight', label: 'Early sleeper' },
        ],
        tags: ['city', 'mca', 'budget', 'early', 'veg'],
      },
      {
        userId: 'usr-rohan',
        displayName: 'Rohan Deshmukh',
        college: 'MIT-WPU Pune',
        branch: 'B.Tech Computer Science',
        year: 'Year 2',
        preferredCity: 'Pune',
        preferredArea: 'Karve Nagar',
        budgetMin: 8000,
        budgetMax: 10500,
        sleepSchedule: 'Early sleeper (10:30 PM)',
        foodPreference: 'No preference',
        bio: 'Second-year CS student moving closer to campus. Early riser who enjoys weekend cycling, keeps shared rooms tidy, and prefers quiet weeknights.',
        avatar: AVATAR_ROHAN,
        verificationLevel: 'L2',
        highlights: [
          { icon: 'school', label: 'Related branch' },
          { icon: 'payments', label: 'Budget overlap' },
          { icon: 'menu_book', label: 'Quiet study hours' },
        ],
        tags: ['city', 'mca', 'budget', 'early'],
      },
      {
        userId: 'usr-siddharth',
        displayName: 'Siddharth Nair',
        college: 'Pune University',
        branch: 'M.Sc Data Science',
        year: 'Year 1',
        preferredCity: 'Pune',
        preferredArea: 'Shivajinagar',
        budgetMin: 10000,
        budgetMax: 13500,
        sleepSchedule: 'Flexible',
        foodPreference: 'Vegetarian',
        bio: 'Data Science postgrad from Kochi. Cooks vegetarian meals, flexible on flatmates’ study schedules, and looking for a 2BHK or 3BHK with metro access.',
        avatar: AVATAR_SIDDHARTH,
        verificationLevel: 'L3',
        highlights: [
          { icon: 'restaurant', label: 'Vegetarian kitchen' },
          { icon: 'cleaning_services', label: 'Tidy shared spaces' },
        ],
        tags: ['city', 'budget', 'veg'],
      },
      {
        userId: 'usr-meera',
        displayName: 'Meera Joshi',
        college: 'MIT-WPU Pune',
        branch: 'MCA',
        year: 'Year 1',
        preferredCity: 'Pune',
        preferredArea: 'Kothrud, Pune',
        budgetMin: 7500,
        budgetMax: 10000,
        sleepSchedule: 'Early sleeper (10:30 PM)',
        foodPreference: 'Vegetarian',
        bio: 'Joining MCA this fall. Prefers a calm shared apartment within walking distance of bus stops, early bedtime around 10:30 PM, and shared grocery splits.',
        avatar: AVATAR_MEERA,
        verificationLevel: 'L2',
        highlights: [
          { icon: 'school', label: 'Same MCA cohort' },
          { icon: 'wb_twilight', label: 'Early sleeper' },
        ],
        tags: ['city', 'mca', 'early', 'veg'],
      },
    ],
    verificationCases: [
      {
        id: 'ver-aarav-adm',
        userId: 'usr-aarav',
        studentName: 'Aarav Mehta · MCA Year 1',
        courseLabel: 'MCA Year 1',
        docType: 'admission',
        originalLabel: 'Admission_Offer_2026.pdf',
        storedObjectName: 'seed-aarav-admission.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 412000,
        duplicateIdFlag: false,
        status: 'approved',
        reviewedBy: 'ADM-01',
        reviewedAt: '2026-11-28T14:20:00.000Z',
        createdAt: '2026-11-27T10:00:00.000Z',
      },
      {
        id: 'ver-aarav-id',
        userId: 'usr-aarav',
        studentName: 'Aarav Mehta · MCA Year 1',
        courseLabel: 'MCA Year 1',
        docType: 'gov_id',
        originalLabel: 'Government_ID_Masked.jpg',
        storedObjectName: 'seed-aarav-govid.jpg',
        mimeType: 'image/jpeg',
        sizeBytes: 280000,
        duplicateIdFlag: false,
        status: 'private',
        createdAt: '2026-11-25T10:15:00.000Z',
      },
      {
        id: 'adm-doc-1',
        userId: 'usr-kabir',
        studentName: 'Kabir Sharma · MCA Year 1',
        courseLabel: 'MCA Year 1',
        docType: 'admission',
        originalLabel: 'MITWPU_Admission_2026.pdf',
        storedObjectName: 'seed-kabir-admission.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 540000,
        duplicateIdFlag: false,
        status: 'pending',
        createdAt: '2026-12-01T09:00:00.000Z',
      },
      {
        id: 'adm-doc-2',
        userId: 'usr-neha',
        studentName: 'Neha Verma · B.Tech IT',
        courseLabel: 'B.Tech IT',
        docType: 'admission',
        originalLabel: 'Fee_Receipt_Nov26.png',
        storedObjectName: 'seed-neha-fee.png',
        mimeType: 'image/png',
        sizeBytes: 390000,
        duplicateIdFlag: false,
        status: 'pending',
        createdAt: '2026-12-01T11:30:00.000Z',
      },
    ],
    otpChallenges: [],
    roommateRequests: [
      {
        id: 'req-ananya-aarav',
        senderId: 'usr-ananya',
        recipientId: 'usr-aarav',
        status: 'accepted',
        createdAt: '2026-11-30T10:00:00.000Z',
        updatedAt: '2026-11-30T11:00:00.000Z',
      },
      {
        id: 'req-aarav-rohan',
        senderId: 'usr-aarav',
        recipientId: 'usr-rohan',
        status: 'accepted',
        createdAt: '2026-11-30T12:00:00.000Z',
        updatedAt: '2026-11-30T14:00:00.000Z',
      },
    ],
    conversations: [
      {
        id: 'thread-ananya',
        participantIds: ['usr-aarav', 'usr-ananya'],
        subtitle: 'Roommate request accepted · Encrypted session',
        createdAt: '2026-11-30T11:00:00.000Z',
        updatedAt: '2026-12-03T10:42:00.000Z',
      },
      {
        id: 'thread-rohan',
        participantIds: ['usr-aarav', 'usr-rohan'],
        subtitle: 'Roommate request accepted · Encrypted session',
        createdAt: '2026-11-30T14:00:00.000Z',
        updatedAt: '2026-12-02T17:15:00.000Z',
      },
    ],
    messages: [
      {
        id: 'm-1',
        conversationId: 'thread-ananya',
        senderId: 'usr-ananya',
        text: 'Hi Aarav! Thanks for accepting the roommate request. Are you looking around Kothrud or Karve Nagar?',
        idempotencyKey: 'seed-m-1',
        timestamp: '10:38 AM',
        createdAtMs: now - 3600000,
        status: 'Delivered',
      },
      {
        id: 'm-2',
        conversationId: 'thread-ananya',
        senderId: 'usr-aarav',
        text: 'Hey Ananya! Mostly Kothrud near Paud Road. I shortlisted an approved 2BHK at ₹10,500/mo.',
        idempotencyKey: 'seed-m-2',
        timestamp: '10:40 AM',
        createdAtMs: now - 3400000,
        status: 'Delivered',
      },
      {
        id: 'm-3',
        conversationId: 'thread-ananya',
        senderId: 'usr-ananya',
        text: 'Did you check the Paud Road 2BHK? The owner is verified too—we can send a joint enquiry.',
        idempotencyKey: 'seed-m-3',
        timestamp: '10:42 AM',
        createdAtMs: now - 3200000,
        status: 'Delivered',
      },
      {
        id: 'm-r1',
        conversationId: 'thread-rohan',
        senderId: 'usr-aarav',
        text: 'Hey Rohan, saw your profile — are you free to check out Sahyadri Student PG this weekend?',
        idempotencyKey: 'seed-m-r1',
        timestamp: 'Yesterday',
        createdAtMs: now - 86400000,
        status: 'Delivered',
      },
      {
        id: 'm-r2',
        conversationId: 'thread-rohan',
        senderId: 'usr-rohan',
        text: "Sounds good, let's visit Saturday.",
        idempotencyKey: 'seed-m-r2',
        timestamp: 'Yesterday',
        createdAtMs: now - 85400000,
        status: 'Delivered',
      },
    ],
    properties: [
      {
        id: 'paud-road-2bhk',
        ownerId: 'usr-rajesh',
        ownerName: 'Rajesh Kulkarni',
        ownerVerified: true,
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
        approvalStatus: 'approved',
        image: IMG_HOUSING_FLAT,
        imageAlt: 'Sunlit 2BHK student apartment near MIT-WPU',
        createdAt: '2026-11-20T10:00:00.000Z',
      },
      {
        id: 'sahyadri-student-pg',
        ownerId: 'usr-rajesh',
        ownerName: 'Rajesh Kulkarni',
        ownerVerified: true,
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
        approvalStatus: 'approved',
        image: IMG_HOUSING_PG,
        imageAlt: 'Twin-sharing student PG room in Karve Nagar',
        createdAt: '2026-11-22T10:00:00.000Z',
      },
      {
        id: 'deccan-scholars-hostel',
        ownerId: 'usr-suresh',
        ownerName: 'Suresh Patwardhan',
        ownerVerified: false,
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
        approvalStatus: 'approved',
        image: IMG_HOUSING_HOSTEL,
        imageAlt: 'Brick student hostel exterior near Shivajinagar',
        createdAt: '2026-11-23T10:00:00.000Z',
      },
      {
        id: 'vanaz-corner-studio',
        ownerId: 'usr-rajesh',
        ownerName: 'Rajesh Kulkarni',
        ownerVerified: true,
        title: 'Vanaz Corner Studio',
        type: 'Flat',
        area: 'Vanaz',
        city: 'Pune',
        summaryLine: 'Flat · Vanaz · Double occupancy · Near Vanaz Metro',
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
        approvalStatus: 'pending',
        image: IMG_HOUSING_FLAT,
        imageAlt: 'Studio apartment interior near Vanaz Metro',
        createdAt: '2026-12-01T14:00:00.000Z',
      },
    ],
    enquiries: [
      {
        id: 'enq-1',
        listingId: 'paud-road-2bhk',
        listingTitle: 'Paud Road 2BHK Flat',
        studentId: 'usr-ananya',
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
        studentId: 'usr-rohan',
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
        studentId: 'usr-meera',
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
        studentId: 'usr-siddharth',
        studentName: 'Siddharth Nair',
        studentTrust: 'L3 Verified',
        moveInDate: '2026-12-18',
        message: 'Does the ₹8,800 rent include both breakfast and dinner on Sundays?',
        createdAt: 'Yesterday, 11:20 AM',
        status: 'New',
      },
    ],
    reviews: [
      {
        id: 'rev-1',
        listingId: 'paud-road-2bhk',
        reviewerId: 'usr-rohan',
        reviewerName: 'Rohan Deshmukh',
        rating: 5,
        text: 'Walked through the apartment last week — bright rooms, reliable fiber internet, and clear lease terms.',
        createdAt: '30 Nov 2026',
      },
    ],
    reports: [
      {
        id: 'rep-seed-1',
        reporterId: 'usr-ananya',
        targetId: 'usr-8921',
        targetName: 'Account #USR-8921',
        targetType: 'Student',
        category: 'Advance cash solicitation',
        details: 'Asked for ₹5,000 booking token outside verified owner listings.',
        createdAt: '21:10',
        createdAtMs: now - 3 * 86400000,
        status: 'Auto-Suspended',
      },
      {
        id: 'rep-seed-2',
        reporterId: 'usr-rohan',
        targetId: 'usr-8921',
        targetName: 'Account #USR-8921',
        targetType: 'Student',
        category: 'Advance cash solicitation',
        details: 'Repeated unsolicited messages offering unverified flats.',
        createdAt: '21:25',
        createdAtMs: now - 2 * 86400000,
        status: 'Auto-Suspended',
      },
      {
        id: 'rep-seed-3',
        reporterId: 'usr-siddharth',
        targetId: 'usr-8921',
        targetName: 'Account #USR-8921',
        targetType: 'Student',
        category: 'Harassment / spam',
        details: '3rd distinct report within rolling 7-day threshold.',
        createdAt: '21:40',
        createdAtMs: now - 86400000,
        status: 'Auto-Suspended',
      },
    ],
    blocks: [],
    notifications: [
      {
        id: 'notif-1',
        recipientId: 'usr-aarav',
        type: 'verification',
        title: 'Level 2 verification approved',
        body: 'Your admission offer letter was approved on 28 Nov 2026. Roommate matching is unlocked.',
        read: true,
        createdAt: '28 Nov 2026',
      },
      {
        id: 'notif-2',
        recipientId: 'usr-aarav',
        type: 'message',
        title: 'New message from Ananya Kulkarni',
        body: 'Did you check the Paud Road 2BHK? The owner is verified too—we can send a joint enquiry.',
        read: false,
        createdAt: '10:42 AM',
      },
    ],
    adminAuditLogs: [
      {
        id: 'aud-1',
        adminId: 'ADM-02',
        action: 'APPROVE_LISTING',
        target: 'Listing #HST-104',
        reason: 'Ownership deed & safety checklist verified',
        time: '23:14',
        timestampIso: '2026-12-02T23:14:00.000Z',
      },
      {
        id: 'aud-2',
        adminId: 'ADM-01',
        action: 'ACCESS_PRIVATE_DOC',
        target: 'ID file for USR-4410',
        reason: 'Routine verification inspection',
        time: '22:50',
        timestampIso: '2026-12-02T22:50:00.000Z',
      },
    ],
  };
}

function ensureStorageDirs() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(PRIVATE_UPLOAD_DIR)) {
    fs.mkdirSync(PRIVATE_UPLOAD_DIR, { recursive: true });
  }
}

export async function initDatabase(): Promise<DatabaseSchema> {
  ensureStorageDirs();
  if (env.mongodbUri) {
    return connectAndLoadMongoDatabase(env.mongodbUri, createSeedDatabase);
  }
  return loadDatabase();
}

export function loadDatabase(): DatabaseSchema {
  ensureStorageDirs();
  if (!fs.existsSync(DB_PATH)) {
    const seeded = createSeedDatabase();
    fs.writeFileSync(DB_PATH, JSON.stringify(seeded, null, 2), 'utf8');
    return seeded;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    return JSON.parse(raw) as DatabaseSchema;
  } catch {
    const seeded = createSeedDatabase();
    fs.writeFileSync(DB_PATH, JSON.stringify(seeded, null, 2), 'utf8');
    return seeded;
  }
}

export function saveDatabase(db: DatabaseSchema): void {
  if (env.mongodbUri) {
    queueMongoSync(db);
    return;
  }
  ensureStorageDirs();
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpPath, DB_PATH);
}

export function normalizeIndianMobile(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`;
  return null;
}

export function maskMobile(normalized: string): string {
  const tail = normalized.slice(-4);
  return `+91 ••••••${tail}`;
}

export function isBlockedBetween(db: DatabaseSchema, a: string, b: string): boolean {
  return db.blocks.some(
    (blk) =>
      (blk.blockerId === a && blk.blockedId === b) ||
      (blk.blockerId === b && blk.blockedId === a)
  );
}

export function formatTimeNow(): string {
  const now = new Date();
  return now.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export function formatClock12h(): string {
  return new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function computeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'CC';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function findUserById(db: DatabaseSchema, id: string): UserRecord | undefined {
  return db.users.find((u) => u.id === id);
}
