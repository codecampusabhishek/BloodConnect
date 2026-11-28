/**
 * BloodConnect Demo Seed Data Script
 * Seeds realistic Indian humanitarian demo records:
 * - Admin, Recipients, Donors across all 8 blood groups with Indian coordinates
 * - Emergency SOS & standard blood requests
 * - Donation records, verification queue & audit trails
 */

const {
  User,
  DonorProfile,
  Hospital,
  BloodInventory,
  BloodRequest,
  Campaign,
  DonationRecord,
  VerificationRecord,
  AuditLog
} = require('../models');
const { hashPassword } = require('../services/authService');
const { clearAll } = require('../config/db');
const { VERIFIED_BLOOD_BANKS_INDIA } = require('../data/verifiedBloodBanksIndia');

async function seedDatabase() {
  console.log('[BloodConnect Seed] Clearing previous collections...');
  await clearAll();

  console.log('[BloodConnect Seed] Creating realistic Indian demo accounts...');

  // 1. Core Admin & Recipients
  const adminUser = await User.create({
    name: 'Abhishek Kumar',
    email: 'kmkumarak086@gmail.com',
    password: hashPassword('Abhix1@123'),
    role: 'admin',
    phone: '+919811001100',
    city: 'Mathura',
    location: { type: 'Point', coordinates: [77.6737, 27.4924] },
    isVerified: true,
    emailVerified: true,
    status: 'active'
  });

  const rajeshRecipient = await User.create({
    name: 'Rajesh Sharma',
    email: 'rajeshsharma01@gmail.com',
    password: hashPassword('Rajeshx1@123'),
    role: 'recipient',
    phone: '+919811001100',
    city: 'New Delhi',
    location: { type: 'Point', coordinates: [77.2090, 28.6139] },
    isVerified: true,
    emailVerified: true,
    status: 'active'
  });

  const recipientUser = await User.create({
    name: 'Suresh Verma',
    email: 'sureshverma09@gmail.com',
    password: hashPassword('Sureshx1@123'),
    role: 'recipient',
    phone: '+919811223344',
    city: 'Mathura',
    location: { type: 'Point', coordinates: [77.6512, 27.4841] },
    isVerified: true,
    emailVerified: true,
    status: 'active'
  });

  const recipientUser2 = await User.create({
    name: 'Kavita Nair',
    email: 'kavitanair24@gmail.com',
    password: hashPassword('Kavitax1@123'),
    role: 'recipient',
    phone: '+919820445566',
    city: 'Vrindavan',
    location: { type: 'Point', coordinates: [77.6720, 27.5720] },
    isVerified: true,
    emailVerified: true,
    status: 'active'
  });

  // 2. Realistic Voluntary Donors around Mathura (all 8 blood groups)
  const donorDefinitions = [
    {
      name: 'Ramesh Singh',
      email: 'rameshsingh090@gmail.com',
      password: 'Rameshx1@123',
      phone: '+919811345670',
      bloodGroup: 'O-',
      city: 'Mathura',
      addressApprox: 'Govardhan Chauraha, Mathura',
      coords: [77.6512, 27.4841],
      totalDonations: 12,
      rewardPoints: 1200,
      badges: [
        { id: 'first_drop', name: 'First Drop', threshold: 1, icon: '', desc: 'First voluntary donation' },
        { id: 'bronze_lifesaver', name: 'Bronze Benefactor', threshold: 3, icon: '', desc: 'Saved 9 lives' },
        { id: 'silver_guardian', name: 'Silver Guardian', threshold: 5, icon: '', desc: '5 donations milestone' },
        { id: 'gold_champion', name: 'Gold Champion', threshold: 10, icon: '', desc: '10 donations milestone' }
      ],
      isAvailable: true,
      isVerified: true,
      lastDonationDate: '2026-07-15T10:00:00Z',
      nextEligibleDate: '2026-09-09T10:00:00Z'
    },
    {
      name: 'Priya Sharma',
      email: 'priyasharma21@gmail.com',
      password: 'Priyax1@123',
      phone: '+919811456781',
      bloodGroup: 'A+',
      city: 'Vrindavan',
      addressApprox: 'Raman Reti, Vrindavan, Mathura',
      coords: [77.6720, 27.5720],
      totalDonations: 5,
      rewardPoints: 500,
      badges: [
        { id: 'first_drop', name: 'First Drop', threshold: 1, icon: '', desc: 'First voluntary donation' },
        { id: 'silver_guardian', name: 'Silver Guardian', threshold: 5, icon: '', desc: '5 donations milestone' }
      ],
      isAvailable: true,
      isVerified: true,
      lastDonationDate: '2026-07-01T10:00:00Z',
      nextEligibleDate: '2026-08-26T10:00:00Z'
    },
    {
      name: 'Ankit Yadav',
      email: 'ankityadav45@gmail.com',
      password: 'Ankitx1@123',
      phone: '+919811567892',
      bloodGroup: 'B+',
      city: 'Barsana',
      addressApprox: 'Barsana Road, Mathura',
      coords: [77.3765, 27.6494],
      totalDonations: 7,
      rewardPoints: 700,
      badges: [
        { id: 'first_drop', name: 'First Drop', threshold: 1, icon: '', desc: 'First voluntary donation' },
        { id: 'bronze_lifesaver', name: 'Bronze Benefactor', threshold: 3, icon: '', desc: 'Saved 9 lives' },
        { id: 'silver_guardian', name: 'Silver Guardian', threshold: 5, icon: '', desc: '5 donations milestone' }
      ],
      isAvailable: true,
      isVerified: true,
      lastDonationDate: '2026-06-10T10:00:00Z',
      nextEligibleDate: '2026-08-05T10:00:00Z'
    },
    {
      name: 'Sneha Deshmukh',
      email: 'snehadeshmukh18@gmail.com',
      password: 'Snehax1@123',
      phone: '+919820678903',
      bloodGroup: 'AB-',
      city: 'Mathura',
      addressApprox: 'Krishna Nagar, Mathura',
      coords: [77.6660, 27.4965],
      totalDonations: 4,
      rewardPoints: 400,
      badges: [
        { id: 'first_drop', name: 'First Drop', threshold: 1, icon: '', desc: 'First voluntary donation' },
        { id: 'bronze_lifesaver', name: 'Bronze Benefactor', threshold: 3, icon: '', desc: 'Saved 9 lives' }
      ],
      isAvailable: true,
      isVerified: true,
      lastDonationDate: '2026-05-12T10:00:00Z',
      nextEligibleDate: '2026-07-07T10:00:00Z'
    },
    {
      name: 'Deepak Tiwari',
      email: 'deepaktiwari77@gmail.com',
      password: 'Deepakx1@123',
      phone: '+919811789014',
      bloodGroup: 'O+',
      city: 'Mathura',
      addressApprox: 'Dampier Nagar, Mathura',
      coords: [77.6805, 27.4920],
      totalDonations: 8,
      rewardPoints: 800,
      badges: [
        { id: 'first_drop', name: 'First Drop', threshold: 1, icon: '', desc: 'First voluntary donation' },
        { id: 'silver_guardian', name: 'Silver Guardian', threshold: 5, icon: '', desc: '5 donations milestone' }
      ],
      isAvailable: false, // Currently resting
      isVerified: true,
      lastDonationDate: '2026-10-20T10:00:00Z',
      nextEligibleDate: '2026-12-15T10:00:00Z'
    },
    {
      name: 'Pooja Patel',
      email: 'poojapatel33@gmail.com',
      password: 'Poojax1@123',
      phone: '+919811890125',
      bloodGroup: 'A-',
      city: 'Mathura',
      addressApprox: 'Holi Gate, Mathura',
      coords: [77.6737, 27.4924],
      totalDonations: 3,
      rewardPoints: 300,
      badges: [
        { id: 'first_drop', name: 'First Drop', threshold: 1, icon: '', desc: 'First voluntary donation' },
        { id: 'bronze_lifesaver', name: 'Bronze Benefactor', threshold: 3, icon: '', desc: 'Saved 9 lives' }
      ],
      isAvailable: true,
      isVerified: true,
      lastDonationDate: '2026-04-05T10:00:00Z',
      nextEligibleDate: '2026-05-31T10:00:00Z'
    },
    {
      name: 'Rahul Verma',
      email: 'rahulverma88@gmail.com',
      password: 'Rahulx1@123',
      phone: '+919811901236',
      bloodGroup: 'O+',
      city: 'Govardhan',
      addressApprox: 'Govardhan Town, Mathura',
      coords: [77.4651, 27.4998],
      totalDonations: 8,
      rewardPoints: 800,
      badges: [
        { id: 'first_drop', name: 'First Drop', threshold: 1, icon: '', desc: 'First voluntary donation' },
        { id: 'bronze_lifesaver', name: 'Bronze Benefactor', threshold: 3, icon: '', desc: 'Saved 9 lives' },
        { id: 'silver_guardian', name: 'Silver Guardian', threshold: 5, icon: '', desc: '5 donations milestone' }
      ],
      isAvailable: true,
      isVerified: true,
      lastDonationDate: '2026-08-10T10:00:00Z',
      nextEligibleDate: '2026-10-05T10:00:00Z'
    },
    {
      name: 'Neha Gupta',
      email: 'nehagupta52@gmail.com',
      password: 'Nehax1@123',
      phone: '+919415012347',
      bloodGroup: 'O-',
      city: 'Mathura',
      addressApprox: 'Refinery Nagar, Mathura',
      coords: [77.6975, 27.4190],
      totalDonations: 5,
      rewardPoints: 500,
      badges: [
        { id: 'first_drop', name: 'First Drop', threshold: 1, icon: '', desc: 'First voluntary donation' },
        { id: 'silver_guardian', name: 'Silver Guardian', threshold: 5, icon: '', desc: '5 donations milestone' }
      ],
      isAvailable: true,
      isVerified: true,
      lastDonationDate: '2026-08-12T10:00:00Z',
      nextEligibleDate: '2026-10-07T10:00:00Z'
    },
    {
      name: 'Vikram Rathore',
      email: 'vikramrathore64@gmail.com',
      password: 'Vikramx1@123',
      phone: '+919829123458',
      bloodGroup: 'AB+',
      city: 'Gokul',
      addressApprox: 'Gokul Road, Mathura',
      coords: [77.7204, 27.4388],
      totalDonations: 3,
      rewardPoints: 300,
      badges: [
        { id: 'first_drop', name: 'First Drop', threshold: 1, icon: '', desc: 'First voluntary donation' }
      ],
      isAvailable: true,
      isVerified: true,
      lastDonationDate: '2026-08-05T10:00:00Z',
      nextEligibleDate: '2026-09-30T10:00:00Z'
    },
    {
      name: 'Ananya Iyer',
      email: 'ananyaiyer12@gmail.com',
      password: 'Ananyax1@123',
      phone: '+919845234569',
      bloodGroup: 'B+',
      city: 'Vrindavan',
      addressApprox: 'Chhatikara Road, Vrindavan, Mathura',
      coords: [77.6380, 27.5650],
      totalDonations: 6,
      rewardPoints: 600,
      badges: [
        { id: 'first_drop', name: 'First Drop', threshold: 1, icon: '', desc: 'First voluntary donation' },
        { id: 'silver_guardian', name: 'Silver Guardian', threshold: 5, icon: '', desc: '5 donations milestone' }
      ],
      isAvailable: true,
      isVerified: true,
      lastDonationDate: '2026-07-25T10:00:00Z',
      nextEligibleDate: '2026-09-19T10:00:00Z'
    },
    {
      name: 'Rohan Kulkarni',
      email: 'rohankulkarni07@gmail.com',
      password: 'Rohanx1@123',
      phone: '+919822345670',
      bloodGroup: 'A+',
      city: 'Chhata',
      addressApprox: 'NH-19 Chhata, Mathura',
      coords: [77.5042, 27.7219],
      totalDonations: 4,
      rewardPoints: 400,
      badges: [
        { id: 'first_drop', name: 'First Drop', threshold: 1, icon: '', desc: 'First voluntary donation' }
      ],
      isAvailable: true,
      isVerified: true,
      lastDonationDate: '2026-08-20T10:00:00Z',
      nextEligibleDate: '2026-10-15T10:00:00Z'
    },
    {
      name: 'Kiran Reddy',
      email: 'kiranreddy91@gmail.com',
      password: 'Kiranx1@123',
      phone: '+919849456781',
      bloodGroup: 'B-',
      city: 'Raya',
      addressApprox: 'Raya Road, Mathura',
      coords: [77.7885, 27.5568],
      totalDonations: 5,
      rewardPoints: 500,
      badges: [
        { id: 'first_drop', name: 'First Drop', threshold: 1, icon: '', desc: 'First voluntary donation' },
        { id: 'silver_guardian', name: 'Silver Guardian', threshold: 5, icon: '', desc: '5 donations milestone' }
      ],
      isAvailable: true,
      isVerified: true,
      lastDonationDate: '2026-07-18T10:00:00Z',
      nextEligibleDate: '2026-09-12T10:00:00Z'
    },
    {
      name: 'Manish Joshi',
      email: 'manishjoshi55@gmail.com',
      password: 'Manishx1@123',
      phone: '+919825567892',
      bloodGroup: 'O+',
      city: 'Baldeo',
      addressApprox: 'Baldeo, Mathura',
      coords: [77.8190, 27.4110],
      totalDonations: 2,
      rewardPoints: 200,
      badges: [
        { id: 'first_drop', name: 'First Drop', threshold: 1, icon: '', desc: 'First voluntary donation' }
      ],
      isAvailable: true,
      isVerified: true,
      lastDonationDate: '2026-08-01T10:00:00Z',
      nextEligibleDate: '2026-09-26T10:00:00Z'
    }
  ];

  const createdDonors = [];
  for (const d of donorDefinitions) {
    const user = await User.create({
      name: d.name,
      email: d.email,
      password: hashPassword(d.password),
      role: 'donor',
      phone: d.phone,
      city: d.city,
      location: { type: 'Point', coordinates: d.coords },
      isVerified: d.isVerified,
      emailVerified: true,
      status: 'active'
    });

    const profile = await DonorProfile.create({
      userId: user._id || user.id,
      name: d.name,
      bloodGroup: d.bloodGroup,
      isAvailable: d.isAvailable,
      lastDonationDate: d.lastDonationDate,
      nextEligibleDate: d.nextEligibleDate,
      totalDonations: d.totalDonations,
      rewardPoints: d.rewardPoints,
      badges: d.badges,
      city: d.city,
      addressApprox: d.addressApprox,
      location: { type: 'Point', coordinates: d.coords },
      responseRate: 0.96,
      isVerified: d.isVerified
    });
    createdDonors.push({ user, profile });
  }

  // 3. Verified Indian Hospitals (for DB integrity)
  const indianHospitalsFormatted = (VERIFIED_BLOOD_BANKS_INDIA || []).map(b => ({
    name: b.name,
    licenseNumber: b.licenseNumber,
    address: b.address,
    city: b.city,
    contactPhone: b.contactPhone,
    email: 'contact@' + b.name.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 15) + '.org',
    location: { type: 'Point', coordinates: b.coordinates || [77.6737, 27.4924] },
    isVerified: true,
    emailVerified: true,
    operatingHours: b.operatingHours,
    emergencyContact: b.emergencyContact,
    totalUnitsInReserve: b.totalUnitsInReserve,
    customStocks: b.stocks
  }));

  for (const h of indianHospitalsFormatted) {
    const hosp = await Hospital.create(h);
    const bloodGroups = ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'];
    for (const bg of bloodGroups) {
      let units = 12 + Math.floor(Math.random() * 25);
      if (h.customStocks && h.customStocks[bg]) {
        units = h.customStocks[bg].unitsAvailable;
      }
      let status = 'Available';
      if (units <= 4) status = 'Critical Shortage';
      else if (units <= 10) status = 'Low Stock';

      await BloodInventory.create({
        hospitalId: hosp._id || hosp.id,
        hospitalName: hosp.name,
        bloodGroup: bg,
        unitsAvailable: units,
        componentType: 'Packed Red Blood Cells',
        status,
        lastUpdated: new Date().toISOString(),
        shelfLifeDays: 42,
        storageTempCelsius: '2°C to 6°C'
      });
    }
  }

  // 4. Emergency SOS & Standard Blood Requests
  await BloodRequest.create({
    requesterId: recipientUser._id || recipientUser.id,
    requesterName: recipientUser.name,
    patientName: 'Suhani Verma (ICU Trauma)',
    bloodGroup: 'A-',
    unitsNeeded: 2,
    unitsFulfilled: 0,
    hospitalName: 'District Hospital & Blood Bank, Mathura',
    hospitalAddress: 'Govardhan Chauraha, Mathura',
    city: 'Mathura',
    location: { type: 'Point', coordinates: [77.6512, 27.4841] },
    urgencyLevel: 'Critical',
    requiredBy: new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString(),
    status: 'Matching',
    isEmergencySOS: true,
    notes: 'Urgent surgical transfusion. Compatible A- or O- donors needed on site.',
    donorResponses: [
      {
        donorId: createdDonors[0].user._id || createdDonors[0].user.id,
        donorName: createdDonors[0].user.name,
        bloodGroup: 'O-',
        etaMinutes: 20,
        status: 'Accepted',
        respondedAt: new Date(Date.now() - 15 * 60 * 1000).toISOString()
      }
    ],
    matchedDonors: [
      {
        donorId: createdDonors[5].user._id || createdDonors[5].user.id,
        name: 'Pooja Patel',
        bloodGroup: 'A-',
        distanceKm: 2.4,
        score: 96,
        reasons: ['Exact blood group match (A-)', 'Immediate vicinity (2.4 km away)', 'Verified donor identity', 'High emergency response rate (96%)']
      },
      {
        donorId: createdDonors[0].user._id || createdDonors[0].user.id,
        name: 'Ramesh Singh',
        bloodGroup: 'O-',
        distanceKm: 0.8,
        score: 91,
        reasons: ['Universal RBC Donor (O-)', 'Nearby community (0.8 km away)', 'Verified donor identity', 'High emergency response rate (96%)']
      }
    ]
  });

  await BloodRequest.create({
    requesterId: recipientUser._id || recipientUser.id,
    requesterName: recipientUser.name,
    patientName: 'Mahesh Gupta (Oncology Care)',
    bloodGroup: 'A+',
    unitsNeeded: 2,
    unitsFulfilled: 2,
    hospitalName: 'KD Medical College & Blood Center, Mathura',
    hospitalAddress: 'NH-19 Akbarpur, Mathura',
    city: 'Mathura',
    location: { type: 'Point', coordinates: [77.5920, 27.6030] },
    urgencyLevel: 'Normal',
    requiredBy: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    status: 'Fulfilled',
    isEmergencySOS: false,
    notes: 'Scheduled transfusion completed successfully.',
    donorResponses: []
  });

  // 5. Past Donation Records
  await DonationRecord.create({
    donorId: createdDonors[0].user._id || createdDonors[0].user.id,
    donorName: createdDonors[0].user.name,
    recipientId: recipientUser._id || recipientUser.id,
    hospitalName: 'District Hospital & Blood Bank, Mathura',
    unitsDonated: 1,
    donationDate: '2026-07-15T11:30:00Z',
    bloodGroup: 'O-',
    componentType: 'Whole Blood',
    verificationStatus: 'Verified',
    certificateNumber: 'BC-IN-2026-09418',
    rewardPointsEarned: 100
  });

  // 6. Verification Record in Queue
  await VerificationRecord.create({
    entityType: 'DONOR',
    entityId: createdDonors[1].user._id || createdDonors[1].user.id,
    entityName: createdDonors[1].user.name,
    requestedBy: createdDonors[1].user.email,
    documentType: 'Official Blood Donor Identification Card',
    documentUrl: 'https://bloodconnect.in/docs/donor_card_priya.pdf',
    status: 'PENDING',
    createdAt: new Date().toISOString()
  });

  // 7. Initial Audit Log
  await AuditLog.create({
    action: 'SYSTEM_INITIALIZATION',
    performedBy: adminUser._id || adminUser.id,
    performedByName: adminUser.name,
    targetEntity: 'Platform',
    entityId: 'global',
    details: { version: '2.5.0-editorial', status: 'Healthy' },
    timestamp: new Date().toISOString()
  });

  console.log('[BloodConnect Seed] Database successfully populated with realistic Indian profiles!');
}

if (require.main === module) {
  require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
  require('../config/db').connectDB()
    .then(() => seedDatabase())
    .then(() => process.exit(0)).catch(err => {
    console.error('[BloodConnect Seed Error]', err);
    process.exit(1);
  });
}

module.exports = seedDatabase;
