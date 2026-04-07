// Agritrust 360/src/lib/constants.js

// Agritrust 360/src/lib/constants.js
// ... keep everything the same, just ADD this at the bottom:

// Maps Supabase role → mock data ID so dashboards show demo data
export const ROLE_MOCK_IDS = {
  farmer:   { id: 'user.id', name: 'Rajan Patel' },
  trader:   { id: 'T001', name: 'Arjun Mehta' },
  logistics: { id: 'M001', name: 'Priya Sharma' },
}

export const ROLES = {
  FARMER:   'farmer',
  TRADER:   'trader',
  logistics: 'logistics',
}

export const LISTING_STATUS = {
  DRAFT:     'draft',
  ACTIVE:    'active',
  BIDDING:   'bidding',
  SOLD:      'sold',
  CANCELLED: 'cancelled',
}

export const TRANSACTION_STATUS = {
  PENDING_DEPOSIT:   'pending_deposit',
  DEPOSIT_PAID:      'deposit_paid',
  logistics_ASSIGNED: 'logistics_assigned',
  IN_TRANSIT:        'in_transit',
  DELIVERED:         'delivered',
  SETTLED:           'settled',
}

export const BID_STATUS = {
  ACTIVE:    'active',
  LEADING:   'leading',
  OUTBID:    'outbid',
  WON:       'won',
  CANCELLED: 'cancelled',
}

export const PAYMENT_SPLITS = {
  FARMER:   0.85,   // 85 %
  logistics: 0.05,   // 5 %
  PLATFORM: 0.10,   // 10 % (deposit)
  DEPOSIT:  0.10,   // 10 % paid up-front by trader
}

export const QUALITY_GRADES = [
  'Grade A+',
  'Grade A',
  'Grade B',
  'Grade C',
  'Premium Export',
  'Standard',
]

export const UNITS = ['kg', 'quintal', 'ton', 'dozen', 'piece', 'litre']

export const SOIL_TYPES = [
  'Alluvial', 'Black Cotton', 'Red Laterite', 'Laterite Loam',
  'Sandy Loam', 'Clay Loam', 'Saline', 'Peaty',
]

export const WATER_SOURCES = [
  'Drip Irrigation', 'Borewell', 'Canal Irrigation',
  'Rainwater', 'Tank', 'River/Stream', 'Sprinkler',
]

/* ── Demo mock users (used when Supabase is not configured) ── */
export const MOCK_USERS = {
  'farmer@demo.com':   { password: 'demo123', role: ROLES.FARMER,   name: 'Rajan Patel',  id: 'user.id' },
  'trader@demo.com':   { password: 'demo123', role: ROLES.TRADER,   name: 'Arjun Mehta',  id: 'T001' },
  'logistics@demo.com': { password: 'demo123', role: ROLES.logistics, name: 'Priya Sharma', id: 'M001' },
}

export const MOCK_LISTINGS = [
  {
    id: 1, farmerId: 'user.id', farmerName: 'Rajan Patel',
    crop: 'Organic Tomatoes', quantity: '500', unit: 'kg',
    pricePerUnit: 45, location: 'Nashik, Maharashtra',
    quality: 'Grade A', harvest: '2025-02-20',
    chemicals: ['None – 100% Organic'],
    pesticides: ['Neem Oil (bio-based)'],
    fertilizers: ['Vermicompost', 'Cow Dung Manure'],
    water: 'Drip Irrigation – Borewell', soilType: 'Red Laterite',
    certifications: ['Organic India'],
    status: 'bidding', minBid: 45, currentBid: 58, bidCount: 7,
    image: 'https://images.unsplash.com/photo-1546094096-0df4bcaaa337?w=600&q=80',
    farmImage: 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?w=600&q=80',
    description: 'Sun-ripened tomatoes grown in mineral-rich volcanic soil with zero chemical intervention.',
    createdAt: '2025-02-01',
  },
  {
    id: 2, farmerId: 'F002', farmerName: 'Sunita Devi',
    crop: 'Basmati Rice', quantity: '2000', unit: 'kg',
    pricePerUnit: 70, location: 'Karnal, Haryana',
    quality: 'Grade A+', harvest: '2025-01-15',
    chemicals: ['None'],
    pesticides: ['Trichoderma (bio-fungicide)'],
    fertilizers: ['DAP (limited)', 'Potash'],
    water: 'Canal Irrigation', soilType: 'Alluvial Clay',
    certifications: ['APEDA Registered'],
    status: 'active', minBid: 70, currentBid: 85, bidCount: 12,
    image: 'https://images.unsplash.com/photo-1516684732162-798a0062be99?w=600&q=80',
    farmImage: 'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=600&q=80',
    description: 'Long-grain aromatic basmati from the Terai belt, aged 6 months post-harvest.',
    createdAt: '2025-01-10',
  },
  {
    id: 3, farmerId: 'F003', farmerName: 'Vikram Singh',
    crop: 'Alphonso Mango', quantity: '300', unit: 'kg',
    pricePerUnit: 180, location: 'Ratnagiri, Maharashtra',
    quality: 'Premium Export', harvest: '2025-04-10',
    chemicals: ['Calcium Carbide – NOT USED'],
    pesticides: ['Bordeaux Mixture (copper-based)'],
    fertilizers: ['NPK 19:19:19', 'Micronutrient Spray'],
    water: 'Rainwater + Tank', soilType: 'Laterite Loam',
    certifications: ['GI Tag – Alphonso'],
    status: 'upcoming', minBid: 180, currentBid: 0, bidCount: 0,
    image: 'https://images.unsplash.com/photo-1553279768-865429fa0078?w=600&q=80',
    farmImage: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&q=80',
    description: 'Genuine GI-tagged Alphonso from Devgad. Hand-picked at perfect maturity. No artificial ripening.',
    createdAt: '2025-03-01',
  },
]

export const MOCK_BIDS = [
  { id: 1, listingId: 1, traderId: 'T001', traderName: 'Arjun Mehta', amount: 58, time: '10:42 AM', status: 'leading' },
  { id: 2, listingId: 1, traderId: 'T002', traderName: 'Mohan Gupta', amount: 55, time: '10:38 AM', status: 'outbid'  },
  { id: 3, listingId: 2, traderId: 'T001', traderName: 'Arjun Mehta', amount: 85, time: '09:15 AM', status: 'leading' },
]

export const MOCK_TRANSACTIONS = [
  {
    id: 1, listingId: 1, crop: 'Organic Tomatoes',
    farmerName: 'Rajan Patel', traderName: 'Arjun Mehta', logisticsName: 'Priya Sharma',
    farmerId: 'user.id', traderId: 'T001', logisticsId: 'M001',
    amount: 29000, deposit: 2900,
    status: 'in_transit',
    timeline: [
      { event: 'Bid Won',          date: 'Feb 10', done: true  },
      { event: '10% Deposit Paid', date: 'Feb 11', done: true  },
      { event: 'logistics Assigned',date: 'Feb 11', done: true  },
      { event: 'Pickup In Progress',date: 'Feb 13',done: false },
      { event: 'Delivery Confirmed',date: '—',     done: false },
      { event: 'Final Payment',    date: '—',      done: false },
    ],
  },
  {
    id: 2, listingId: 2, crop: 'Basmati Rice',
    farmerName: 'Sunita Devi', traderName: 'Arjun Mehta', logisticsName: 'Priya Sharma',
    farmerId: 'F002', traderId: 'T001', logisticsId: 'M001',
    amount: 170000, deposit: 17000,
    status: 'pending',
    timeline: [
      { event: 'Bid Won', date: 'Mar 02', done: true },
      { event: '10% Deposit Paid', date: 'Mar 03', done: false },
      { event: 'Logistics Assigned', date: '—', done: false },
      { event: 'Pickup In Progress', date: '—', done: false },
      { event: 'Delivery Confirmed', date: '—', done: false },
      { event: 'Final Payment', date: '—', done: false },
    ],
  },
]
