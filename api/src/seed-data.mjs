import { newToken } from './core/ids.mjs';

const hoursAgo = (now, h) => new Date(now.getTime() - h * 3_600_000).toISOString();
const hoursAhead = (now, h) => new Date(now.getTime() + h * 3_600_000).toISOString();

/**
 * Demo data for the local board. Shaped exactly like a stored post, so it goes
 * through the same filters, ranking and expiry logic as anything created live.
 */
export function seedPosts(now = new Date()) {
  const rows = [
    {
      id: 'p_seed_thermals_req',
      kind: 'request',
      item: 'thermals',
      zoneId: 'hostel-b',
      displayName: 'Aditya',
      description: 'Need thermals, size M, for the 7 AM lab. Can return them after the week.',
      contact: 'aditya.m@campus.chat',
      createdAt: hoursAgo(now, 0.35),
      expiresIn: 48
    },
    {
      id: 'p_seed_blanket_offer',
      kind: 'offer',
      item: 'blanket',
      zoneId: 'hostel-a',
      displayName: 'Rohit',
      description: 'Two spare quilts from home, both washed. Can hand one over at the Hostel A gate tonight.',
      contact: '@rohit.214 on campus chat',
      createdAt: hoursAgo(now, 2),
      expiresIn: 70
    },
    {
      id: 'p_seed_heater_offer',
      kind: 'offer',
      item: 'room-heater',
      zoneId: 'hostel-g',
      displayName: 'Sneha',
      description: 'Spare 800W room heater. Works fine, only noisy on the second setting.',
      contact: 'sneha.g@campus.chat',
      createdAt: hoursAgo(now, 5),
      expiresIn: 67
    },
    {
      id: 'p_seed_heater_req',
      kind: 'request',
      item: 'room-heater',
      zoneId: 'hostel-a',
      displayName: 'Kabir',
      description: 'Room 214 heater stopped working. Anyone with a spare for a week?',
      contact: '@kabir.room214',
      createdAt: hoursAgo(now, 1.5),
      expiresIn: 46.5
    },
    {
      id: 'p_seed_jacket_offer',
      kind: 'offer',
      item: 'jacket',
      zoneId: 'canteen',
      displayName: 'Meera',
      description: 'Winter jacket, size L, a bit big for me. Pick it up near the canteen after 6.',
      contact: 'meera.r@campus.chat',
      createdAt: hoursAgo(now, 9),
      expiresIn: 63
    },
    {
      id: 'p_seed_gloves_offer',
      kind: 'offer',
      item: 'gloves',
      zoneId: 'library',
      displayName: 'Isha',
      description: 'Two pairs of wool gloves, one black one grey. Left at the library help desk.',
      contact: '@isha.desk',
      createdAt: hoursAgo(now, 3),
      expiresIn: 69
    },
    {
      id: 'p_seed_gloves_req',
      kind: 'request',
      item: 'gloves',
      zoneId: 'main-gate',
      displayName: 'Vikram',
      description: 'Lost one glove walking in from the main gate. Need a spare pair for morning classes.',
      contact: 'vikram@campus.chat',
      createdAt: hoursAgo(now, 6),
      expiresIn: 42
    },
    {
      id: 'p_seed_socks_offer',
      kind: 'offer',
      item: 'socks',
      zoneId: 'hostel-a',
      displayName: 'Anonymous',
      description: 'Three pairs of wool socks, unopened, size 8-10. Taking them at the Hostel A noticeboard.',
      contact: 'leave a note at Hostel A noticeboard',
      createdAt: hoursAgo(now, 30),
      expiresIn: 42
    },
    {
      id: 'p_seed_jacket_req',
      kind: 'request',
      item: 'jacket',
      zoneId: 'ground',
      displayName: 'Dev',
      description: 'At the ground for 6 AM practice and the cold is brutal. Need a jacket to borrow.',
      contact: 'dev.p@campus.chat',
      createdAt: hoursAgo(now, 4),
      expiresIn: 44
    },
    {
      id: 'p_seed_hwb_offer',
      kind: 'offer',
      item: 'hot-water-bag',
      zoneId: 'hostel-b',
      displayName: 'Ananya',
      description: 'Electric hot water bag, 1L, works fine. Free to whoever needs it first.',
      contact: '@ananya.b12',
      createdAt: hoursAgo(now, 12),
      expiresIn: 60
    },
    {
      id: 'p_seed_hwb_req',
      kind: 'request',
      item: 'hot-water-bag',
      zoneId: 'hostel-g',
      displayName: 'Priya',
      description: 'Bad cramps at night, looking to borrow a hot water bag for a few days.',
      contact: 'priya.s@campus.chat',
      createdAt: hoursAgo(now, 1),
      expiresIn: 47
    },
    {
      id: 'p_seed_blanket_old',
      kind: 'offer',
      item: 'blanket',
      zoneId: 'hostel-b',
      displayName: 'Sameer',
      description: 'Extra blanket, old but still warm. Third floor, Hostel B.',
      contact: '@sameer.b3',
      createdAt: hoursAgo(now, 70),
      expiresIn: 2
    },
    {
      id: 'p_seed_blanket_req2',
      kind: 'request',
      item: 'blanket',
      zoneId: 'hostel-b',
      displayName: 'Naina',
      description: 'Two of us sharing one thin blanket and it is not enough. Need a spare for a week.',
      contact: 'naina.b7@campus.chat',
      createdAt: hoursAgo(now, 0.6),
      expiresIn: 47
    },
    {
      id: 'p_seed_expired',
      kind: 'request',
      item: 'blanket',
      zoneId: 'academic',
      displayName: 'Nikhil',
      description: 'Freezing in the 8 AM lecture hall, need a blanket to keep in the classroom.',
      contact: 'nikhil@campus.chat',
      createdAt: hoursAgo(now, 50),
      expiresIn: -2
    },
    {
      id: 'p_seed_claimed',
      kind: 'offer',
      item: 'room-heater',
      zoneId: 'hostel-b',
      displayName: 'Farah',
      description: 'Small fan heater, 600W, safe for hostel wiring.',
      contact: 'farah.n@campus.chat',
      createdAt: hoursAgo(now, 20),
      expiresIn: 52
    }
  ];

  return rows.map((row) => {
    const { expiresIn, ...rest } = row;
    const post = {
      ...rest,
      status: 'open',
      expiresAt: hoursAhead(now, expiresIn),
      ownerToken: newToken()
    };
    if (row.id === 'p_seed_claimed') {
      post.status = 'claimed';
      post.claimedBy = {
        displayName: 'Tanya',
        contact: 'tanya.k@campus.chat',
        at: hoursAgo(now, 3)
      };
    }
    return post;
  });
}
