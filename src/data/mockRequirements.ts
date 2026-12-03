import { FunctionalRequirement, NonFunctionalRequirement, UserStory, RequirementsBundle } from '../types';

export const INITIAL_FUNCTIONAL_REQUIREMENTS: FunctionalRequirement[] = [
  {
    id: 'REQ-F01',
    title: 'Biometric & RFID Student Attendance Tracking',
    statement: 'The system shall capture student classroom and laboratory attendance via automated UHF RFID desk readers and facial recognition kiosks within 500ms of entry.',
    category: 'Attendance & Access',
    priority: 'High',
    status: 'Approved',
    complexity: 'Medium',
    qualityScore: 92,
    associatedUserStories: ['US-001', 'US-006'],
    acceptanceCriteria: [
      'RFID scans match student badge UUID and log timestamp in TimescaleDB within 500ms.',
      'Offline caching queues attendance if network connectivity drops, syncing upon reconnection.',
      'Daily attendance summary is dispatched to student and faculty portals by 18:00 UTC.'
    ],
    dependencies: []
  },
  {
    id: 'REQ-F02',
    title: 'Automated Course Enrollment & Prerequisite Validation',
    statement: 'The system shall allow matriculated students to select semester elective courses with automated prerequisite checking, credit limit enforcement, and seat conflict resolution.',
    category: 'Academic Administration',
    priority: 'High',
    status: 'Approved',
    complexity: 'High',
    qualityScore: 94,
    associatedUserStories: ['US-002'],
    acceptanceCriteria: [
      'Course prerequisite graphs are evaluated deterministically in < 200ms.',
      'Seat allocation uses atomic distributed locking to prevent over-subscription.',
      'Waitlisted students are automatically promoted upon seat cancellation.'
    ],
    dependencies: ['REQ-F01']
  },
  {
    id: 'REQ-F03',
    title: 'IoT Smart Campus Gate & Hostel Turnstile Access Control',
    statement: 'The system shall authenticate and authorize digital student/faculty credentials at campus perimeter gates, laboratory barriers, and hostel turnstiles with role-based time windows.',
    category: 'Security & Facilities',
    priority: 'High',
    status: 'Approved',
    complexity: 'High',
    qualityScore: 89,
    associatedUserStories: ['US-003'],
    acceptanceCriteria: [
      'Turnstile unlocks in < 300ms following valid cryptographic NFC badge tap.',
      'Unauthorized access attempts trigger immediate security dispatch alert.',
      'Hostel curfew policy rules are enforced automatically based on assigned residence.'
    ],
    dependencies: ['REQ-F01']
  },
  {
    id: 'REQ-F04',
    title: 'Digital Examination Grading & Continuous Assessment Evaluation',
    statement: 'The system shall calculate weighted GPA/CGPA scores across mid-terms, laboratory assignments, quizzes, and end-semester examinations with customizable rubric curves.',
    category: 'Grading & Exams',
    priority: 'High',
    status: 'Approved',
    complexity: 'Medium',
    qualityScore: 91,
    associatedUserStories: ['US-004'],
    acceptanceCriteria: [
      'Faculty can upload standardized grades via CSV or direct web spreadsheet editor.',
      'CGPA recalculation triggers asynchronously across 10,000 students in < 30 seconds.',
      'Digital grade transcripts generate cryptographically signed verification QR codes.'
    ],
    dependencies: ['REQ-F02']
  },
  {
    id: 'REQ-F05',
    title: 'Dynamic Timetable & Room Scheduling Engine',
    statement: 'The system shall automatically generate conflict-free academic lecture timetables by optimizing faculty availability, room capacity, and laboratory equipment constraints.',
    category: 'Academic Administration',
    priority: 'Medium',
    status: 'Approved',
    complexity: 'High',
    qualityScore: 88,
    associatedUserStories: ['US-005'],
    acceptanceCriteria: [
      'Constraint satisfaction solver computes semester schedule in < 60 seconds.',
      'Room double-booking collision rate is 0.00%.',
      'Faculty rescheduling requests trigger automatic alternate slot recommendation.'
    ],
    dependencies: ['REQ-F02']
  },
  {
    id: 'REQ-F06',
    title: 'Digital Library RFID Book Checkout & Catalog Search',
    statement: 'The system shall allow self-service RFID kiosk checkout of library materials, manage loan durations, compute overdue fine ledgers, and index academic journal databases.',
    category: 'Library & Resources',
    priority: 'Medium',
    status: 'Approved',
    complexity: 'Low',
    qualityScore: 95,
    associatedUserStories: ['US-007'],
    acceptanceCriteria: [
      'Kiosk scans up to 5 book RFID tags simultaneously in < 1 second.',
      'Overdue automated SMS/Email reminders trigger 48 hours prior to due date.',
      'Integration with campus student wallet for automated fine deductions.'
    ],
    dependencies: ['REQ-F01']
  },
  {
    id: 'REQ-F07',
    title: 'Campus Dining & Cafeteria NFC Micro-Payments',
    statement: 'The system shall provide cashless NFC contactless point-of-sale micro-transactions for student meal plans, campus cafeterias, and vending machines with daily spending limits.',
    category: 'Finance & Dining',
    priority: 'Medium',
    status: 'Approved',
    complexity: 'Medium',
    qualityScore: 86,
    associatedUserStories: ['US-008'],
    acceptanceCriteria: [
      'Contactless NFC tap deducts meal credits in < 250ms.',
      'Parents can top up student balance via Stripe, Razorpay, or Apple Pay.',
      'Daily cafeteria settlement report compiles automatically at 23:59 UTC.'
    ],
    dependencies: ['REQ-F01']
  },
  {
    id: 'REQ-F08',
    title: 'Predictive Student Retention & Academic Performance Analytics',
    statement: 'The system shall aggregate attendance patterns, assignment submissions, and LMS activity to generate early-warning dropout risk indicators for academic advisors.',
    category: 'Analytics & Insights',
    priority: 'Medium',
    status: 'Approved',
    complexity: 'High',
    qualityScore: 87,
    associatedUserStories: ['US-009'],
    acceptanceCriteria: [
      'Risk scoring algorithm updates nightly based on attendance and test performance.',
      'Students with attendance < 75% trigger advisory intervention workflows.',
      'Faculty dashboard visualizes grade distribution bell-curves per course section.'
    ],
    dependencies: ['REQ-F01', 'REQ-F04']
  }
];

export const INITIAL_NON_FUNCTIONAL_REQUIREMENTS: NonFunctionalRequirement[] = [
  {
    id: 'NFR-001',
    category: 'Performance',
    title: 'Sub-300ms Turnstile & RFID Scanner Response SLA',
    targetValue: '< 300 ms at p99',
    metric: 'Millisecond Latency',
    verificationMethod: 'Distributed Load Simulation (1,000 req/sec peak)',
    description: 'Hardware IoT gateways and perimeter turnstiles must authenticate and grant physical ingress in less than 300 milliseconds to avoid morning rush bottlenecks.'
  },
  {
    id: 'NFR-002',
    category: 'Availability',
    title: 'High-Availability Service Uptime SLA',
    targetValue: '99.95% Availability',
    metric: 'Uptime Percentage',
    verificationMethod: 'Multi-AZ Kubernetes Pod Rebalancing & Synthetic Probing',
    description: 'The core academic management portal and examination submission pipelines must maintain 99.95% uptime throughout the academic semester.'
  },
  {
    id: 'NFR-003',
    category: 'Security',
    title: 'FERPA & GDPR Compliance with Role-Based Access (RBAC)',
    targetValue: 'Zero Unauthenticated Access & Full Audit Logging',
    metric: 'Compliance Audit',
    verificationMethod: 'Automated Pen-Testing & Cryptographic Key Audits',
    description: 'Student academic records, biometric hashes, and disciplinary history must be encrypted at rest (AES-256) and in transit (TLS 1.3) with granular RBAC permissions.'
  },
  {
    id: 'NFR-004',
    category: 'Scalability',
    title: 'Peak Semester Registration Concurrency',
    targetValue: '15,000 Concurrent Active Sessions',
    metric: 'Simultaneous Active Users',
    verificationMethod: 'Distributed Gatling Stress Test',
    description: 'The enrollment microservice must handle 15,000 concurrent students during the semester course registration window without thread pool exhaustion.'
  },
  {
    id: 'NFR-005',
    category: 'Data Integrity',
    title: 'ACID Relational Consistency for Grades & Financial Wallets',
    targetValue: 'Zero Phantom Balance or Grade Drift',
    metric: 'Transaction Isolation',
    verificationMethod: 'Two-Phase Commit Chaos Injection',
    description: 'All grading alterations and campus micro-payment transactions must execute under Serializable / Repeatable Read transaction isolation levels.'
  },
  {
    id: 'NFR-006',
    category: 'Disaster Recovery',
    title: 'RPO < 1 Minute & RTO < 15 Minutes',
    targetValue: 'RPO <= 60s, RTO <= 900s',
    metric: 'Time to Recovery',
    verificationMethod: 'Simulated AZ Failure Drills',
    description: 'Database write-ahead logs (WAL) streamed continuously to secondary cloud region to guarantee near-zero data loss in disaster scenarios.'
  }
];

export const INITIAL_USER_STORIES: UserStory[] = [
  {
    id: 'US-001',
    role: 'Undergraduate Student',
    goal: 'tap my digital campus badge or scan my RFID card upon entering lecture halls',
    benefit: 'my attendance is logged accurately without manual roll-call delays',
    storyPoints: 5,
    priority: 'High',
    epic: 'Attendance Automation',
    acceptanceCriteria: [
      'Card reader displays a green confirmation chime with student name within 500ms.',
      'Student mobile app receives an immediate push notification confirming check-in.'
    ]
  },
  {
    id: 'US-002',
    role: 'Academic Student',
    goal: 'browse available semester courses and register for electives with real-time seat availability',
    benefit: 'I can complete my curriculum track smoothly without schedule clashes',
    storyPoints: 8,
    priority: 'High',
    epic: 'Course Enrollment',
    acceptanceCriteria: [
      'System displays prerequisite requirements and warns if criteria are unmet.',
      'Timetable calendar shows conflict preview before final submission.'
    ]
  },
  {
    id: 'US-003',
    role: 'Campus Security Officer',
    goal: 'monitor live gate ingress telemetry and receive instant alerts on invalid badge taps',
    benefit: 'I can maintain campus safety and prevent unauthorized physical entry',
    storyPoints: 5,
    priority: 'High',
    epic: 'Perimeter Access',
    acceptanceCriteria: [
      'Dashboard displays real-time pedestrian and vehicle turnstile throughput.',
      'Restricted zone breaches trigger an audio alarm and camera feed switch.'
    ]
  },
  {
    id: 'US-004',
    role: 'Faculty Professor',
    goal: 'enter student assessment marks and generate automated grade curve distributions',
    benefit: 'I can publish transparent academic evaluations aligned with departmental rubrics',
    storyPoints: 5,
    priority: 'High',
    epic: 'Grading & Examinations',
    acceptanceCriteria: [
      'Grade formula calculates letter grades (A+, A, B, etc.) from percentage inputs.',
      'Students cannot view marks until official dean approval workflow is finalized.'
    ]
  },
  {
    id: 'US-005',
    role: 'Department Dean',
    goal: 'view department-wide enrollment metrics and automated timetable allocations',
    benefit: 'I can balance teaching workloads and classroom physical utilization',
    storyPoints: 8,
    priority: 'Medium',
    epic: 'Academic Planning',
    acceptanceCriteria: [
      'Heatmap indicates classroom utilization percentages throughout the week.',
      'One-click export produces official university timetable PDF.'
    ]
  }
];

export const INITIAL_REQUIREMENTS_BUNDLE: RequirementsBundle = {
  projectId: 'proj-smartcampus',
  rawPrompt: 'Build an enterprise Smart Campus Management System that unifies student academic records, automated RFID attendance tracking, IoT gate access control, course registration with prerequisite validation, dynamic timetable scheduling, digital gradebooks, library automation, and campus cafeteria micro-payments into a resilient microservices ecosystem.',
  functional: INITIAL_FUNCTIONAL_REQUIREMENTS,
  nonFunctional: INITIAL_NON_FUNCTIONAL_REQUIREMENTS,
  userStories: INITIAL_USER_STORIES,
  lastAnalyzedAt: '2026-08-31T10:30:00.000Z'
};
