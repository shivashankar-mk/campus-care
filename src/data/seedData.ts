import type { CampusObservation, Complaint } from '../types.ts';

export const OBSERVATION_CATEGORIES = [
  'Infrastructure',
  'IT & Connectivity',
  'Classroom & Labs',
  'Transport',
  'Hygiene & Waste',
  'Campus Safety',
  'Student Amenities',
] as const;

export const COMPLAINT_STATUSES = [
  'Submitted',
  'Under Review',
  'In Progress',
  'Resolved',
] as const;

export const INITIAL_OBSERVATIONS: CampusObservation[] = [
  {
    id: 'obs-01',
    number: 1,
    title: 'Pipe Leakage',
    category: 'Infrastructure',
    description:
      'Water leakage observed along the ground-floor corridor near restroom utility lines, creating slippery floor patches during peak class hours.',
    suggestedImprovement:
      'Inspect and seal the damaged PVC/CPVC pipe joints, replace worn gaskets, and install a preventive drainage tray with anti-slip flooring.',
    icon: 'droplets',
    locationHint: 'Ground Floor Corridor & Utility Wing',
    updatedAt: '2026-09-02T09:00:00.000Z',
  },
  {
    id: 'obs-02',
    number: 2,
    title: 'Damaged Wallpapers',
    category: 'Infrastructure',
    description:
      'Torn and peeling decorative wall panels and wallpapers in common walkways and student lounge corners reduce campus visual upkeep.',
    suggestedImprovement:
      'Replace peeling sections with moisture-resistant wall cladding or washable matte acrylic paint with protective corner guards.',
    icon: 'wallpaper',
    locationHint: 'Academic Block Wallways & Lounge',
    updatedAt: '2026-09-02T09:00:00.000Z',
  },
  {
    id: 'obs-03',
    number: 3,
    title: 'Slow Wi-Fi',
    category: 'IT & Connectivity',
    description:
      'Slow internet connectivity and intermittent packet drops across lecture halls and study zones hinder access to LMS portals and lab resources.',
    suggestedImprovement:
      'Audit access point channel congestion, add dual-band Wi-Fi 6 repeaters on high-density floors, and configure student bandwidth QoS policies.',
    icon: 'wifi',
    locationHint: 'Lecture Halls & Library Zones',
    updatedAt: '2026-09-02T09:00:00.000Z',
  },
  {
    id: 'obs-04',
    number: 4,
    title: 'Playground Access',
    category: 'Student Amenities',
    description:
      'Students currently have limited access to the existing playground outside scheduled sports periods, restricting evening and break-time recreation.',
    suggestedImprovement:
      'Publish clear extended student access hours, introduce an ID-card entry log for open hours, and schedule regular turf upkeep.',
    icon: 'trophy',
    locationHint: 'Main Campus Sports Ground',
    updatedAt: '2026-09-02T09:00:00.000Z',
  },
  {
    id: 'obs-05',
    number: 5,
    title: 'Projector Problem',
    category: 'Classroom & Labs',
    description:
      'Classroom projectors in select lecture rooms fail to power on, display dim/yellowed output, or suffer from loose HDMI/VGA wall connectors.',
    suggestedImprovement:
      'Run weekly AV preventive checks, replace aging projector lamps with laser units, and standardize shielded HDMI wall-plate cabling.',
    icon: 'projector',
    locationHint: 'FET Classrooms (2nd & 3rd Floor)',
    updatedAt: '2026-09-02T09:00:00.000Z',
  },
  {
    id: 'obs-06',
    number: 6,
    title: 'Bus Suspension',
    category: 'Transport',
    description:
      'Rough ride quality and heavy jolts on speed breakers reported by daily commuters due to worn suspension components on select college buses.',
    suggestedImprovement:
      'Conduct mechanical suspension and shock-absorber inspections across the transport fleet and log monthly ride-comfort maintenance audits.',
    icon: 'bus',
    locationHint: 'Campus Bus Bay & Route Fleet',
    updatedAt: '2026-09-02T09:00:00.000Z',
  },
  {
    id: 'obs-07',
    number: 7,
    title: 'Waste Management',
    category: 'Hygiene & Waste',
    description:
      'Insufficient dustbins near the ground-floor parking area and frequent mixing of dry and wet waste lead to overflow and littering.',
    suggestedImprovement:
      'Install color-coded twin-bin stations (Blue for Dry, Green for Wet) at parking entry points and increase mid-day collection frequency.',
    icon: 'trash',
    locationHint: 'Ground-Floor Two-Wheeler & Car Parking',
    updatedAt: '2026-09-02T09:00:00.000Z',
  },
  {
    id: 'obs-08',
    number: 8,
    title: 'Used Plates Area',
    category: 'Hygiene & Waste',
    description:
      'The used-plate drop counter is positioned directly opposite the handwashing area, creating foot-traffic congestion and hygiene discomfort.',
    suggestedImprovement:
      'Relocate the used-plate collection rack to a dedicated side exit bay with clear directional signage and an enclosed splash screen.',
    icon: 'utensils',
    locationHint: 'Cafeteria Handwashing & Dish Return Zone',
    updatedAt: '2026-09-02T09:00:00.000Z',
  },
  {
    id: 'obs-09',
    number: 9,
    title: 'Honeybees',
    category: 'Campus Safety',
    description:
      'Active honeybees and honeycombs spotted near overhanging eaves and exterior ledges pose a sting hazard to students and staff.',
    suggestedImprovement:
      'Engage certified apiculturists for safe, humane hive relocation without harming pollinators and cordon off nearby walkways during removal.',
    icon: 'alert',
    locationHint: 'Outer Building Eaves & Courtyard Trees',
    updatedAt: '2026-09-02T09:00:00.000Z',
  },
  {
    id: 'obs-10',
    number: 10,
    title: 'Insufficient Benches',
    category: 'Student Amenities',
    description:
      'Not enough benches are available in shaded corridors, courtyard waiting spots, and transit zones between consecutive lectures.',
    suggestedImprovement:
      'Add weather-resistant steel-and-wood benches in high-footfall lobby alcoves and shaded courtyard walkways to ease student seating demand.',
    icon: 'armchair',
    locationHint: 'Ground Courtyard & Corridor Alcoves',
    updatedAt: '2026-09-02T09:00:00.000Z',
  },
];

export const INITIAL_COMPLAINTS: Complaint[] = [
  {
    id: 'cmp-1001',
    referenceCode: 'CC-2026-001',
    studentId: 'stu-shivashankar',
    studentName: 'Shivashankar',
    studentUsn: '26BTRCF048',
    studentEmail: 'student@example.com',
    observationId: 'obs-01',
    category: 'Infrastructure',
    title: 'Water pooling near ground-floor drinking water station',
    description:
      'Water is steadily dripping from the lower elbow joint behind the ground-floor East Wing corridor pipe, making the walkway slippery for students.',
    location: 'Ground Floor, East Wing Corridor',
    status: 'In Progress',
    adminResponse:
      'Plumbing maintenance team inspected the joint on Sept 10. Replacement valve and floor sealant scheduled for installation tomorrow morning.',
    respondedBy: 'Shiva (Campus Admin)',
    createdAt: '2026-09-08T08:45:00.000Z',
    updatedAt: '2026-09-10T11:20:00.000Z',
    timeline: [
      {
        status: 'Submitted',
        note: 'Complaint logged by student with location details.',
        timestamp: '2026-09-08T08:45:00.000Z',
        actor: 'Shivashankar',
      },
      {
        status: 'Under Review',
        note: 'Assigned to Campus Civil & Plumbing Maintenance Desk.',
        timestamp: '2026-09-09T09:15:00.000Z',
        actor: 'Campus Admin',
      },
      {
        status: 'In Progress',
        note: 'Plumbing team inspected the elbow joint; replacement gasket ordered.',
        timestamp: '2026-09-10T11:20:00.000Z',
        actor: 'Shiva',
      },
    ],
  },
  {
    id: 'cmp-1002',
    referenceCode: 'CC-2026-002',
    studentId: 'stu-shivashankar',
    studentName: 'Shivashankar',
    studentUsn: '26BTRCF048',
    studentEmail: 'student@example.com',
    observationId: 'obs-03',
    category: 'IT & Connectivity',
    title: 'Frequent Wi-Fi drops in Classroom 304 during lab sessions',
    description:
      'Students in CTIS Section A experience repeated disconnects and under 2 Mbps speeds when accessing online coding platforms during afternoon hours.',
    location: 'Academic Block, Room 304',
    status: 'Resolved',
    adminResponse:
      'IT Network Operations replaced the faulty PoE injector and rebalanced the 5 GHz channel on Floor 3 Access Point AP-304.',
    respondedBy: 'IT Support Desk',
    createdAt: '2026-09-03T10:30:00.000Z',
    updatedAt: '2026-09-06T16:10:00.000Z',
    timeline: [
      {
        status: 'Submitted',
        note: 'Connectivity report submitted for Room 304.',
        timestamp: '2026-09-03T10:30:00.000Z',
        actor: 'Shivashankar',
      },
      {
        status: 'Under Review',
        note: 'Ticket routed to Campus IT Infrastructure Team.',
        timestamp: '2026-09-04T09:00:00.000Z',
        actor: 'Campus Admin',
      },
      {
        status: 'In Progress',
        note: 'Signal audit conducted; faulty PoE injector identified.',
        timestamp: '2026-09-05T14:00:00.000Z',
        actor: 'IT Support Desk',
      },
      {
        status: 'Resolved',
        note: 'Replaced PoE injector and verified 85+ Mbps throughput.',
        timestamp: '2026-09-06T16:10:00.000Z',
        actor: 'IT Support Desk',
      },
    ],
  },
  {
    id: 'cmp-1003',
    referenceCode: 'CC-2026-003',
    studentId: 'stu-shivashankar',
    studentName: 'Shivashankar',
    studentUsn: '26BTRCF048',
    studentEmail: 'student@example.com',
    observationId: 'obs-07',
    category: 'Hygiene & Waste',
    title: 'Overflowing waste near ground-floor two-wheeler parking',
    description:
      'There is only one small bin near Gate B two-wheeler parking, and both wet food wrappers and dry bottles are mixed together.',
    location: 'Ground Floor Parking, Gate B',
    status: 'Under Review',
    adminResponse:
      'Facilities team has reviewed the spot and included two twin-bin sets in this week’s procurement batch.',
    respondedBy: 'Shiva (Campus Admin)',
    createdAt: '2026-09-11T12:05:00.000Z',
    updatedAt: '2026-09-12T10:00:00.000Z',
    timeline: [
      {
        status: 'Submitted',
        note: 'Student reported insufficient segregated dustbins at parking.',
        timestamp: '2026-09-11T12:05:00.000Z',
        actor: 'Shivashankar',
      },
      {
        status: 'Under Review',
        note: 'Reviewed by Housekeeping & Sanitation Supervisor.',
        timestamp: '2026-09-12T10:00:00.000Z',
        actor: 'Shiva',
      },
    ],
  },
  {
    id: 'cmp-1004',
    referenceCode: 'CC-2026-004',
    studentId: 'stu-shivashankar',
    studentName: 'Shivashankar',
    studentUsn: '26BTRCF048',
    studentEmail: 'student@example.com',
    observationId: 'obs-05',
    category: 'Classroom & Labs',
    title: 'Projector displaying faint pink tint in Seminar Hall 202',
    description:
      'The ceiling-mounted projector in Room 202 flickers after 10 minutes and loses HDMI signal intermittently during presentations.',
    location: '2nd Floor, Seminar Hall 202',
    status: 'Submitted',
    createdAt: '2026-09-12T14:20:00.000Z',
    updatedAt: '2026-09-12T14:20:00.000Z',
    timeline: [
      {
        status: 'Submitted',
        note: 'Classroom AV complaint submitted.',
        timestamp: '2026-09-12T14:20:00.000Z',
        actor: 'Shivashankar',
      },
    ],
  },
  {
    id: 'cmp-1005',
    referenceCode: 'CC-2026-005',
    studentId: 'stu-shivashankar',
    studentName: 'Shivashankar',
    studentUsn: '26BTRCF048',
    studentEmail: 'student@example.com',
    observationId: 'obs-09',
    category: 'Campus Safety',
    title: 'Honeycomb spotted above third-floor balcony ledge',
    description:
      'A medium-sized honeycomb has formed on the outer corner ledge near the North Stairwell window. Students passing nearby are concerned.',
    location: 'North Stairwell, 3rd Floor Outer Ledge',
    status: 'In Progress',
    adminResponse:
      'Safety officer has placed a caution sign on the stairwell landing and booked an authorized apiculturist for safe evening relocation.',
    respondedBy: 'Campus Safety Office',
    createdAt: '2026-09-09T15:10:00.000Z',
    updatedAt: '2026-09-11T09:40:00.000Z',
    timeline: [
      {
        status: 'Submitted',
        note: 'Safety alert submitted by student.',
        timestamp: '2026-09-09T15:10:00.000Z',
        actor: 'Shivashankar',
      },
      {
        status: 'Under Review',
        note: 'Verified location with Campus Security.',
        timestamp: '2026-09-10T08:30:00.000Z',
        actor: 'Campus Safety Office',
      },
      {
        status: 'In Progress',
        note: 'Caution signage placed; professional relocation scheduled.',
        timestamp: '2026-09-11T09:40:00.000Z',
        actor: 'Campus Safety Office',
      },
    ],
  },
];
