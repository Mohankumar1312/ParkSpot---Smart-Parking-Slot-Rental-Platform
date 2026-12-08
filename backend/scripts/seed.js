/**
 * ParkSpot — Database Seed Script
 * ─────────────────────────────────
 * Populates MongoDB with sample data for development and demo.
 *
 * Usage:
 *   cd backend
 *   node scripts/seed.js
 *
 * Safe to re-run: checks existing records instead of wiping data.
 */

const mongoose = require('mongoose');
const dotenv   = require('dotenv');
dotenv.config();

const User        = require('../models/User');
const ParkingSlot = require('../models/ParkingSlot');
const Booking     = require('../models/Booking');

const upsertUser = async (userData) => {
  const existing = await User.findOne({ email: userData.email });
  if (existing) {
    console.log(`• User already exist: ${userData.email}`);
    return existing;
  }
  const created = await User.create(userData);
  console.log(`✓ Created user: ${userData.email}`);
  return created;
};

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB...\n');
    console.log('Preserving existing database records...\n');

    // ── Users ─────────────────────────────────────────────────
    const admin = await upsertUser({
      name: 'Platform Admin', email: 'admin@parkspot.com',
      password: 'Admin@1234', role: 'admin', phone: '9000000001',
    });

    const owner1 = await upsertUser({
      name: 'Ramesh Kumar', email: 'owner1@parkspot.com',
      password: 'Owner@1234', role: 'owner', phone: '9876543210',
    });

    const owner2 = await upsertUser({
      name: 'Sunita Patel', email: 'owner2@parkspot.com',
      password: 'Owner@1234', role: 'owner', phone: '9876543211',
    });

    const owner3 = await upsertUser({
      name: 'Vijay Reddy', email: 'owner3@parkspot.com',
      password: 'Owner@1234', role: 'owner', phone: '9876543212',
    });

    const driver1 = await upsertUser({
      name: 'Priya Sharma', email: 'driver1@parkspot.com',
      password: 'Driver@1234', role: 'driver', phone: '9123456780',
      vehicles: [{ type: '4-wheeler', licensePlate: 'KA01AB1234' }],
    });

    const driver2 = await upsertUser({
      name: 'Arjun Nair', email: 'driver2@parkspot.com',
      password: 'Driver@1234', role: 'driver', phone: '9123456781',
      vehicles: [{ type: '2-wheeler', licensePlate: 'KA05CD5678' }],
    });

    // ── Additional 100 Users ──────────────────────────────────
    const firstNames = [
      'Aarav', 'Aditi', 'Akash', 'Ananya', 'Anil', 'Anjali', 'Arjun', 'Bhavana', 'Chetan', 'Deepa',
      'Deepak', 'Divya', 'Gaurav', 'Harish', 'Ishaan', 'Kavya', 'Kiran', 'Manish', 'Meera', 'Neha',
      'Nikhil', 'Pooja', 'Pranav', 'Prashant', 'Preeti', 'Rahul', 'Rajesh', 'Ritu', 'Rohan', 'Sneha',
      'Suresh', 'Swati', 'Varun', 'Vikram', 'Vivek', 'Yash', 'Nandini', 'Karan', 'Shruti', 'Siddharth',
    ];
    const lastNames = [
      'Sharma', 'Verma', 'Reddy', 'Nair', 'Patel', 'Rao', 'Iyer', 'Menon', 'Kulkarni', 'Joshi',
      'Desai', 'Mehta', 'Gupta', 'Singh', 'Kumar', 'Bhat', 'Shetty', 'Hegde', 'Das', 'Chatterjee',
    ];
    const rtoCodes = ['KA01', 'KA02', 'KA03', 'KA04', 'KA05', 'KA51', 'KA53'];
    const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

    const extraUsersData = Array.from({ length: 100 }, (_, idx) => {
      const num = idx + 3; // starts at 3 so driver1, driver2 stay untouched
      const firstName = firstNames[idx % firstNames.length];
      const lastName = lastNames[Math.floor(idx / firstNames.length) % lastNames.length];
      const isOwner = idx % 10 === 9; // 10 additional owners, 90 additional drivers
      const role = isOwner ? 'owner' : 'driver';
      const vehicleType = idx % 2 === 0 ? '4-wheeler' : '2-wheeler';
      const rto = rtoCodes[idx % rtoCodes.length];
      const l1 = letters[idx % letters.length];
      const l2 = letters[(idx * 3) % letters.length];
      const plateNum = String(1000 + ((idx * 73) % 9000));

      return {
        name: `${firstName} ${lastName}`,
        email: role === 'owner' ? `owner${num}@parkspot.com` : `driver${num}@parkspot.com`,
        password: role === 'owner' ? 'Owner@1234' : 'Driver@1234',
        role,
        phone: `92${String(10000000 + idx).slice(0, 8)}`,
        ...(role === 'driver'
          ? { vehicles: [{ type: vehicleType, licensePlate: `${rto}${l1}${l2}${plateNum}` }] }
          : {}),
      };
    });

    const extraUsers = [];
    for (const userData of extraUsersData) {
      const userDoc = await upsertUser(userData);
      extraUsers.push(userDoc);
    }

    const newOwners = extraUsers.filter((u) => u.role === 'owner');
    const allOwners = [owner1, owner2, owner3, ...newOwners];

    console.log(`\n✓ Processed ${6 + extraUsers.length} users (1 admin, ${allOwners.length} owners, ${2 + (extraUsers.length - newOwners.length)} drivers)`);

    // ── Horamavu (560043) 10 km Radius Generator (50 Slots) ──
    const horamavuZones = [
      { area: 'Horamavu Main Road', lng: 77.6584, lat: 13.0272, postal: '560043', hourly: 20, daily: 130, monthly: 1900 },
      { area: 'Horamavu Agara', lng: 77.6521, lat: 13.0389, postal: '560043', hourly: 15, daily: 110, monthly: 1600 },
      { area: 'Kalkere Main Road', lng: 77.6712, lat: 13.0348, postal: '560043', hourly: 15, daily: 100, monthly: 1500 },
      { area: 'Banaswadi ORR', lng: 77.6515, lat: 13.0124, postal: '560043', hourly: 25, daily: 160, monthly: 2300 },
      { area: 'Kalyan Nagar HRBR', lng: 77.6388, lat: 13.0218, postal: '560043', hourly: 25, daily: 170, monthly: 2500 },
      { area: 'Kammanahalli', lng: 77.6352, lat: 13.0156, postal: '560084', hourly: 25, daily: 160, monthly: 2400 },
      { area: 'Ramamurthy Nagar', lng: 77.6768, lat: 13.0145, postal: '560016', hourly: 15, daily: 100, monthly: 1500 },
      { area: 'Kasturi Nagar', lng: 77.6612, lat: 13.0018, postal: '560043', hourly: 20, daily: 140, monthly: 2000 },
      { area: 'Hennur Cross ORR', lng: 77.6345, lat: 13.0354, postal: '560043', hourly: 20, daily: 130, monthly: 1900 },
      { area: 'Hennur Bagalur Rd', lng: 77.6462, lat: 13.0585, postal: '560077', hourly: 15, daily: 110, monthly: 1600 },
      { area: 'Nagavara Manyata', lng: 77.6208, lat: 13.0442, postal: '560045', hourly: 25, daily: 150, monthly: 2200 },
      { area: 'KR Puram', lng: 77.6952, lat: 13.0012, postal: '560036', hourly: 20, daily: 120, monthly: 1800 },
      { area: 'Baiyappanahalli', lng: 77.6524, lat: 12.9908, postal: '560038', hourly: 20, daily: 140, monthly: 2100 },
      { area: 'TC Palya Main Rd', lng: 77.6948, lat: 13.0246, postal: '560036', hourly: 10, daily: 60, monthly: 850 },
      { area: 'Maruthi Sevanagar', lng: 77.6285, lat: 13.0042, postal: '560033', hourly: 20, daily: 130, monthly: 1900 },
      { area: 'Chelekere', lng: 77.6445, lat: 13.0298, postal: '560043', hourly: 15, daily: 105, monthly: 1550 },
      { area: 'Channasandra Horamavu', lng: 77.6658, lat: 13.0412, postal: '560043', hourly: 15, daily: 100, monthly: 1500 },
      { area: 'Babusapalya', lng: 77.6489, lat: 13.0315, postal: '560043', hourly: 15, daily: 100, monthly: 1500 },
      { area: 'Kothanur', lng: 77.6438, lat: 13.0635, postal: '560077', hourly: 15, daily: 95, monthly: 1450 },
      { area: 'CV Raman Nagar', lng: 77.6625, lat: 12.9855, postal: '560093', hourly: 20, daily: 135, monthly: 2000 },
    ];

    const slotStyles = [
      'Covered Parking',
      'Open Parking',
      'Apartment Parking',
      'Commercial Parking',
      'Basement Parking',
    ];

    const horamavuRadiusSlots = Array.from({ length: 50 }, (_, idx) => {
      const zone = horamavuZones[idx % horamavuZones.length];
      const style = slotStyles[idx % slotStyles.length];
      const ownerDoc = allOwners[idx % allOwners.length];

      // Small deterministic offset (~0.1 km to ~1.2 km from zone anchor) so all stay well inside 10 km of Horamavu 560043
      const angle = idx * 1.15;
      const radiusDeg = 0.0015 + ((idx % 7) * 0.0012);
      const lng = Number((zone.lng + Math.cos(angle) * radiusDeg).toFixed(4));
      const lat = Number((zone.lat + Math.sin(angle) * radiusDeg).toFixed(4));

      const onlyTwoWheeler = idx % 6 === 5;
      const onlyFourWheeler = idx % 5 === 4;
      const vehicleTypes = onlyTwoWheeler
        ? ['2-wheeler']
        : onlyFourWheeler
          ? ['4-wheeler']
          : ['2-wheeler', '4-wheeler'];

      const rateBump = (idx % 3) * 5;

      return {
        owner: ownerDoc._id,
        title: `${style} — ${zone.area} #${idx + 1}`,
        description: `${style} near ${zone.area} within 10 km of Horamavu (560043). Convenient access and regular monitoring.`,
        address: `${(idx % 12) + 1}th Cross, ${zone.area}, Bengaluru - ${zone.postal}`,
        location: { type: 'Point', coordinates: [lng, lat] },
        totalSlots: 6 + ((idx * 3) % 22),
        vehicleTypes,
        pricing: {
          hourly: zone.hourly + rateBump,
          daily: zone.daily + rateBump * 4,
          monthly: zone.monthly + rateBump * 50,
        },
        availabilitySchedule: {
          openTime: idx % 4 === 0 ? '00:00' : '06:00',
          closeTime: idx % 4 === 0 ? '23:59' : '22:30',
          daysOpen: idx % 7 === 0
            ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']
            : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        },
        autoApprove: idx % 5 !== 0,
        isVerified: true,
        isActive: true,
      };
    });

    // ── Parking Slots — Across Bengaluru ──────────────────────
    const slots = await ParkingSlot.insertMany([

      // ── Indiranagar ──────────────────────────────────────────
      {
        owner: owner1._id,
        title: 'Covered Parking — Indiranagar Metro Exit 2',
        description: 'Safe covered parking near metro exit 2. CCTV monitored 24/7. Easy access from 100 Feet Road.',
        address: '12th Main Rd, Indiranagar, Bengaluru - 560038',
        location: { type: 'Point', coordinates: [77.6408, 12.9784] },
        totalSlots: 5,
        vehicleTypes: ['2-wheeler', '4-wheeler'],
        pricing: { hourly: 30, daily: 200, monthly: 3000 },
        availabilitySchedule: { openTime: '06:00', closeTime: '22:00', daysOpen: ['Mon','Tue','Wed','Thu','Fri','Sat'] },
        autoApprove: true, isVerified: true, isActive: true,
      },
      {
        owner: owner2._id,
        title: 'Open Parking — Indiranagar 5th Cross',
        description: 'Open air parking near CMH Road. Easy entry from both sides.',
        address: '5th Cross Rd, Indiranagar, Bengaluru - 560038',
        location: { type: 'Point', coordinates: [77.6383, 12.9756] },
        totalSlots: 8,
        vehicleTypes: ['4-wheeler'],
        pricing: { hourly: 25, daily: 180, monthly: 2500 },
        availabilitySchedule: { openTime: '07:00', closeTime: '21:00', daysOpen: ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'] },
        autoApprove: true, isVerified: true, isActive: true,
      },

      // ── Koramangala ───────────────────────────────────────────
      {
        owner: owner1._id,
        title: 'Open Parking — Koramangala 5th Block',
        description: 'Open air parking space near food street. Easy entry/exit. Close to Forum Mall.',
        address: '5th Block, Koramangala, Bengaluru - 560034',
        location: { type: 'Point', coordinates: [77.6245, 12.9352] },
        totalSlots: 10,
        vehicleTypes: ['4-wheeler'],
        pricing: { hourly: 20, daily: 150, monthly: 2500 },
        availabilitySchedule: { openTime: '00:00', closeTime: '23:59', daysOpen: ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'] },
        autoApprove: true, isVerified: true, isActive: true,
      },
      {
        owner: owner3._id,
        title: 'Basement Parking — Koramangala 7th Block',
        description: 'Secure basement parking in residential complex. 24/7 security guard.',
        address: '7th Block, Koramangala, Bengaluru - 560095',
        location: { type: 'Point', coordinates: [77.6189, 12.9279] },
        totalSlots: 4,
        vehicleTypes: ['2-wheeler', '4-wheeler'],
        pricing: { hourly: 25, daily: 170, monthly: 2800 },
        availabilitySchedule: { openTime: '05:00', closeTime: '23:00', daysOpen: ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'] },
        autoApprove: false, isVerified: true, isActive: true,
      },

      // ── MG Road / Brigade Road ────────────────────────────────
      {
        owner: owner2._id,
        title: 'Basement Parking — MG Road',
        description: 'Secure basement parking in commercial complex. 24/7 security. Near Trinity Metro.',
        address: 'MG Road, Bengaluru - 560001',
        location: { type: 'Point', coordinates: [77.6072, 12.9752] },
        totalSlots: 3,
        vehicleTypes: ['2-wheeler', '4-wheeler'],
        pricing: { hourly: 40, daily: 250, monthly: 4000 },
        availabilitySchedule: { openTime: '08:00', closeTime: '20:00', daysOpen: ['Mon','Tue','Wed','Thu','Fri'] },
        autoApprove: false, isVerified: true, isActive: true,
      },
      {
        owner: owner1._id,
        title: 'Multi-level Parking — Brigade Road',
        description: 'Multi-level parking near UB City. Perfect for shoppers and office-goers.',
        address: 'Brigade Road, Bengaluru - 560001',
        location: { type: 'Point', coordinates: [77.6076, 12.9719] },
        totalSlots: 15,
        vehicleTypes: ['4-wheeler'],
        pricing: { hourly: 50, daily: 300 },
        availabilitySchedule: { openTime: '09:00', closeTime: '21:00', daysOpen: ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'] },
        autoApprove: true, isVerified: true, isActive: true,
      },

      // ── HSR Layout ────────────────────────────────────────────
      {
        owner: owner2._id,
        title: 'Two-Wheeler Parking — HSR Layout Sector 1',
        description: 'Dedicated two-wheeler parking near HSR BDA complex. Secure and covered.',
        address: 'Sector 1, HSR Layout, Bengaluru - 560102',
        location: { type: 'Point', coordinates: [77.6472, 12.9121] },
        totalSlots: 20,
        vehicleTypes: ['2-wheeler'],
        pricing: { hourly: 10, daily: 60, monthly: 800 },
        availabilitySchedule: { openTime: '06:00', closeTime: '21:00', daysOpen: ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'] },
        autoApprove: true, isVerified: true, isActive: true,
      },
      {
        owner: owner3._id,
        title: 'Apartment Parking — HSR Layout Sector 6',
        description: 'Extra slots from residential apartment. Covered parking, CCTV.',
        address: 'Sector 6, HSR Layout, Bengaluru - 560102',
        location: { type: 'Point', coordinates: [77.6398, 12.9089] },
        totalSlots: 6,
        vehicleTypes: ['2-wheeler', '4-wheeler'],
        pricing: { hourly: 15, daily: 100, monthly: 1500 },
        availabilitySchedule: { openTime: '00:00', closeTime: '23:59', daysOpen: ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'] },
        autoApprove: true, isVerified: true, isActive: true,
      },

      // ── Whitefield ────────────────────────────────────────────
      {
        owner: owner1._id,
        title: 'IT Park Parking — Whitefield ITPL',
        description: 'Parking near ITPL tech park. Perfect for IT employees. Monthly plans available.',
        address: 'ITPL Main Rd, Whitefield, Bengaluru - 560066',
        location: { type: 'Point', coordinates: [77.7480, 12.9865] },
        totalSlots: 25,
        vehicleTypes: ['2-wheeler', '4-wheeler'],
        pricing: { hourly: 20, daily: 120, monthly: 2000 },
        availabilitySchedule: { openTime: '07:00', closeTime: '20:00', daysOpen: ['Mon','Tue','Wed','Thu','Fri'] },
        autoApprove: true, isVerified: true, isActive: true,
      },
      {
        owner: owner3._id,
        title: 'Covered Parking — Whitefield Main Road',
        description: 'Covered parking near Phoenix Marketcity. Weekend rates available.',
        address: 'Whitefield Main Rd, Bengaluru - 560066',
        location: { type: 'Point', coordinates: [77.7504, 12.9958] },
        totalSlots: 12,
        vehicleTypes: ['4-wheeler'],
        pricing: { hourly: 25, daily: 150, monthly: 2200 },
        availabilitySchedule: { openTime: '08:00', closeTime: '22:00', daysOpen: ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'] },
        autoApprove: true, isVerified: true, isActive: true,
      },

      // ── Electronic City ───────────────────────────────────────
      {
        owner: owner2._id,
        title: 'Office Parking — Electronic City Phase 1',
        description: 'Spacious parking near Infosys campus. Monthly passes available for IT employees.',
        address: 'Phase 1, Electronic City, Bengaluru - 560100',
        location: { type: 'Point', coordinates: [77.6603, 12.8458] },
        totalSlots: 30,
        vehicleTypes: ['2-wheeler', '4-wheeler'],
        pricing: { hourly: 15, daily: 100, monthly: 1500 },
        availabilitySchedule: { openTime: '06:00', closeTime: '22:00', daysOpen: ['Mon','Tue','Wed','Thu','Fri'] },
        autoApprove: true, isVerified: true, isActive: true,
      },

      // ── Jayanagar ─────────────────────────────────────────────
      {
        owner: owner3._id,
        title: 'Basement Parking — Jayanagar 4th Block',
        description: 'Basement parking in commercial complex near Jayanagar shopping complex.',
        address: '4th Block, Jayanagar, Bengaluru - 560011',
        location: { type: 'Point', coordinates: [77.5849, 12.9299] },
        totalSlots: 7,
        vehicleTypes: ['2-wheeler', '4-wheeler'],
        pricing: { hourly: 20, daily: 140, monthly: 2000 },
        availabilitySchedule: { openTime: '08:00', closeTime: '21:00', daysOpen: ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'] },
        autoApprove: true, isVerified: true, isActive: true,
      },

      // ── Marathahalli ─────────────────────────────────────────
      {
        owner: owner1._id,
        title: 'Open Parking — Marathahalli Bridge',
        description: 'Open parking near Marathahalli bridge. Easy access from ORR.',
        address: 'Marathahalli Bridge, Bengaluru - 560037',
        location: { type: 'Point', coordinates: [77.6974, 12.9566] },
        totalSlots: 18,
        vehicleTypes: ['2-wheeler', '4-wheeler'],
        pricing: { hourly: 15, daily: 100, monthly: 1800 },
        availabilitySchedule: { openTime: '00:00', closeTime: '23:59', daysOpen: ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'] },
        autoApprove: true, isVerified: true, isActive: true,
      },

      // ── Rajajinagar ───────────────────────────────────────────
      {
        owner: owner2._id,
        title: 'Covered Parking — Rajajinagar Metro',
        description: 'Covered parking near Rajajinagar metro station. 2 mins walk to station.',
        address: 'Rajajinagar, Bengaluru - 560010',
        location: { type: 'Point', coordinates: [77.5551, 12.9918] },
        totalSlots: 10,
        vehicleTypes: ['2-wheeler', '4-wheeler'],
        pricing: { hourly: 20, daily: 130, monthly: 2000 },
        availabilitySchedule: { openTime: '05:30', closeTime: '23:00', daysOpen: ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'] },
        autoApprove: true, isVerified: true, isActive: true,
      },

      // ── Bannerghatta Road ─────────────────────────────────────
      {
        owner: owner3._id,
        title: 'Apartment Parking — Bannerghatta Road',
        description: 'Extra parking slots from gated community. Near JP Nagar metro.',
        address: 'Bannerghatta Road, JP Nagar, Bengaluru - 560076',
        location: { type: 'Point', coordinates: [77.5969, 12.9007] },
        totalSlots: 9,
        vehicleTypes: ['2-wheeler', '4-wheeler'],
        pricing: { hourly: 20, daily: 120, monthly: 1800 },
        availabilitySchedule: { openTime: '06:00', closeTime: '22:00', daysOpen: ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'] },
        autoApprove: true, isVerified: true, isActive: true,
      },

      // ── Hebbal ────────────────────────────────────────────────
      {
        owner: newOwners[0]._id,
        title: 'Highway Parking — Hebbal Flyover Service Road',
        description: 'Convenient parking along Bellary Road near Hebbal junction. Easy airport express access.',
        address: 'Hebbal Service Rd, Bengaluru - 560024',
        location: { type: 'Point', coordinates: [77.5912, 13.0358] },
        totalSlots: 16,
        vehicleTypes: ['2-wheeler', '4-wheeler'],
        pricing: { hourly: 25, daily: 160, monthly: 2400 },
        availabilitySchedule: { openTime: '00:00', closeTime: '23:59', daysOpen: ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'] },
        autoApprove: true, isVerified: true, isActive: true,
      },
      {
        owner: newOwners[1]._id,
        title: 'Commercial Parking — Hebbal Manyata Gate',
        description: 'Well-lit parking space near tech corridor entrance. Ideal for commuters.',
        address: 'Hebbal Kempapura, Bengaluru - 560024',
        location: { type: 'Point', coordinates: [77.5986, 13.0419] },
        totalSlots: 14,
        vehicleTypes: ['4-wheeler'],
        pricing: { hourly: 30, daily: 180, monthly: 2700 },
        availabilitySchedule: { openTime: '06:30', closeTime: '22:30', daysOpen: ['Mon','Tue','Wed','Thu','Fri','Sat'] },
        autoApprove: true, isVerified: true, isActive: true,
      },

      // ── Yelahanka ─────────────────────────────────────────────
      {
        owner: newOwners[2]._id,
        title: 'Open Parking — Yelahanka New Town',
        description: 'Spacious open lot near Yelahanka New Town market and bus stand.',
        address: 'Yelahanka New Town, Bengaluru - 560064',
        location: { type: 'Point', coordinates: [77.5796, 13.1007] },
        totalSlots: 22,
        vehicleTypes: ['2-wheeler', '4-wheeler'],
        pricing: { hourly: 15, daily: 90, monthly: 1400 },
        availabilitySchedule: { openTime: '06:00', closeTime: '22:00', daysOpen: ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'] },
        autoApprove: true, isVerified: true, isActive: true,
      },
      {
        owner: newOwners[3]._id,
        title: 'Covered Parking — Yelahanka Old Town',
        description: 'Covered residential and commercial parking close to Yelahanka station.',
        address: 'Yelahanka Old Town, Bengaluru - 560064',
        location: { type: 'Point', coordinates: [77.5963, 13.1005] },
        totalSlots: 10,
        vehicleTypes: ['2-wheeler'],
        pricing: { hourly: 10, daily: 50, monthly: 750 },
        availabilitySchedule: { openTime: '05:30', closeTime: '21:30', daysOpen: ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'] },
        autoApprove: false, isVerified: true, isActive: true,
      },

      // ── Bellandur ─────────────────────────────────────────────
      {
        owner: newOwners[4]._id,
        title: 'ORR Parking — Bellandur Ecospace',
        description: 'High-demand parking along Outer Ring Road near Bellandur lake and office hubs.',
        address: 'Bellandur Main Rd, Bengaluru - 560103',
        location: { type: 'Point', coordinates: [77.6784, 12.9259] },
        totalSlots: 24,
        vehicleTypes: ['2-wheeler', '4-wheeler'],
        pricing: { hourly: 25, daily: 150, monthly: 2300 },
        availabilitySchedule: { openTime: '06:00', closeTime: '23:00', daysOpen: ['Mon','Tue','Wed','Thu','Fri'] },
        autoApprove: true, isVerified: true, isActive: true,
      },
      {
        owner: newOwners[5]._id,
        title: 'Apartment Parking — Bellandur Green Glen Layout',
        description: 'Gated community slots with CCTV monitoring and easy ORR access.',
        address: 'Green Glen Layout, Bellandur, Bengaluru - 560103',
        location: { type: 'Point', coordinates: [77.6741, 12.9212] },
        totalSlots: 8,
        vehicleTypes: ['4-wheeler'],
        pricing: { hourly: 20, daily: 130, monthly: 2000 },
        availabilitySchedule: { openTime: '00:00', closeTime: '23:59', daysOpen: ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'] },
        autoApprove: true, isVerified: true, isActive: true,
      },

      // ── Malleshwaram ──────────────────────────────────────────
      {
        owner: newOwners[6]._id,
        title: 'Heritage Market Parking — Malleshwaram 8th Cross',
        description: 'Convenient parking near Malleshwaram 8th Cross shopping street and metro.',
        address: '8th Cross Rd, Malleshwaram, Bengaluru - 560003',
        location: { type: 'Point', coordinates: [77.5706, 13.0031] },
        totalSlots: 11,
        vehicleTypes: ['2-wheeler', '4-wheeler'],
        pricing: { hourly: 25, daily: 160, monthly: 2400 },
        availabilitySchedule: { openTime: '07:00', closeTime: '21:30', daysOpen: ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'] },
        autoApprove: true, isVerified: true, isActive: true,
      },
      {
        owner: newOwners[7]._id,
        title: 'Basement Parking — Malleshwaram Sampige Road',
        description: 'Secure basement slots near Sampige Road and Mantri Square.',
        address: 'Sampige Rd, Malleshwaram, Bengaluru - 560003',
        location: { type: 'Point', coordinates: [77.5685, 12.9989] },
        totalSlots: 9,
        vehicleTypes: ['4-wheeler'],
        pricing: { hourly: 30, daily: 190, monthly: 2800 },
        availabilitySchedule: { openTime: '08:00', closeTime: '22:00', daysOpen: ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'] },
        autoApprove: false, isVerified: true, isActive: true,
      },

      // ── Banashankari ──────────────────────────────────────────
      {
        owner: newOwners[8]._id,
        title: 'Metro Parking — Banashankari 2nd Stage',
        description: 'Easy parking near Banashankari BDA complex and Green Line metro.',
        address: '2nd Stage, Banashankari, Bengaluru - 560070',
        location: { type: 'Point', coordinates: [77.5536, 12.9255] },
        totalSlots: 14,
        vehicleTypes: ['2-wheeler', '4-wheeler'],
        pricing: { hourly: 15, daily: 100, monthly: 1600 },
        availabilitySchedule: { openTime: '05:30', closeTime: '22:30', daysOpen: ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'] },
        autoApprove: true, isVerified: true, isActive: true,
      },
      {
        owner: newOwners[9]._id,
        title: 'Residential Parking — Banashankari 3rd Stage',
        description: 'Quiet covered and semi-covered slots in Banashankari 3rd Stage.',
        address: '3rd Stage, Banashankari, Bengaluru - 560085',
        location: { type: 'Point', coordinates: [77.5432, 12.9261] },
        totalSlots: 8,
        vehicleTypes: ['2-wheeler', '4-wheeler'],
        pricing: { hourly: 15, daily: 95, monthly: 1500 },
        availabilitySchedule: { openTime: '06:00', closeTime: '22:00', daysOpen: ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'] },
        autoApprove: true, isVerified: true, isActive: true,
      },

      // ── 50 Slots Within 10 km of Horamavu (560043) ───────────
      ...horamavuRadiusSlots,
    ]);

    console.log(`✓ Created ${slots.length} parking slots across Bengaluru (${horamavuRadiusSlots.length} added within 10km of Horamavu 560043)`);

    // ── Bookings ──────────────────────────────────────────────
    await Booking.insertMany([
      {
        user: driver1._id, slot: slots[0]._id,
        vehicle: { type: '4-wheeler', licensePlate: 'KA01AB1234' },
        startTime: new Date('2026-12-01T09:00:00'),
        endTime:   new Date('2026-12-01T18:00:00'),
        pricingType: 'hourly', totalAmount: 270, status: 'confirmed',
      },
      {
        user: driver1._id, slot: slots[2]._id,
        vehicle: { type: '4-wheeler', licensePlate: 'KA01AB1234' },
        startTime: new Date('2026-11-25T10:00:00'),
        endTime:   new Date('2026-11-25T16:00:00'),
        pricingType: 'hourly', totalAmount: 120, status: 'completed',
      },
      {
        user: driver2._id, slot: slots[6]._id,
        vehicle: { type: '2-wheeler', licensePlate: 'KA05CD5678' },
        startTime: new Date('2026-12-02T08:00:00'),
        endTime:   new Date('2026-12-02T20:00:00'),
        pricingType: 'daily', totalAmount: 60, status: 'confirmed',
      },
      {
        user: driver2._id, slot: slots[4]._id,
        vehicle: { type: '2-wheeler', licensePlate: 'KA05CD5678' },
        startTime: new Date('2026-12-05T09:00:00'),
        endTime:   new Date('2026-12-05T11:00:00'),
        pricingType: 'hourly', totalAmount: 80, status: 'pending',
      },
      {
        user: driver1._id, slot: slots[8]._id,
        vehicle: { type: '4-wheeler', licensePlate: 'KA01AB1234' },
        startTime: new Date('2026-12-10T09:00:00'),
        endTime:   new Date('2026-12-10T18:00:00'),
        pricingType: 'daily', totalAmount: 120, status: 'confirmed',
      },
      {
        user: driver2._id, slot: slots[11]._id,
        vehicle: { type: '2-wheeler', licensePlate: 'KA05CD5678' },
        startTime: new Date('2026-12-12T07:00:00'),
        endTime:   new Date('2026-12-12T19:00:00'),
        pricingType: 'hourly', totalAmount: 140, status: 'completed',
      },
    ]);

    console.log('✓ Created 6 bookings\n');

    // ── Summary ───────────────────────────────────────────────
    console.log('═══════════════════════════════════════════════════════');
    console.log('  SEED COMPLETE');
    console.log('═══════════════════════════════════════════════════════');
    console.log('  ADMIN');
    console.log('  Email:    admin@parkspot.com');
    console.log('  Password: Admin@1234');
    console.log('───────────────────────────────────────────────────────');
    console.log('  OWNERS');
    console.log('  owner1@parkspot.com / Owner@1234');
    console.log('  owner2@parkspot.com / Owner@1234');
    console.log(`  owner3@parkspot.com / Owner@1234 + ${newOwners.length} new owners`);
    console.log('───────────────────────────────────────────────────────');
    console.log('  DRIVERS');
    console.log('  driver1@parkspot.com / Driver@1234');
    console.log(`  driver2@parkspot.com / Driver@1234 + ${extraUsers.length - newOwners.length} more drivers`);
    console.log('═══════════════════════════════════════════════════════');
    console.log(`  PARKING SLOTS — ${slots.length} total (${horamavuRadiusSlots.length} added within 10km of Horamavu 560043)`);
    console.log('═══════════════════════════════════════════════════════\n');

    process.exit(0);
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exit(1);
  }
};

seed();