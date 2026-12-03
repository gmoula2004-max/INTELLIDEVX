import {
  FunctionalRequirement,
  NonFunctionalRequirement,
  UserStory,
  RequirementQualityEvaluation,
  ArchitectureDesign,
  DatabaseDesignData,
  ApiDesignData,
  TestEngineeringData,
  ProjectPlanningData
} from '../types';
import {
  INITIAL_NON_FUNCTIONAL_REQUIREMENTS,
  INITIAL_QUALITY_EVALUATION,
  INITIAL_ARCHITECTURE_DESIGN,
  INITIAL_DATABASE_DESIGN,
  INITIAL_API_DESIGN,
  INITIAL_TEST_ENGINEERING,
  INITIAL_PROJECT_PLANNING
} from '../data/mockData';

export interface AIStepProgress {
  step: number;
  totalSteps: number;
  message: string;
  status: 'pending' | 'in-progress' | 'completed';
}

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Intelligent topic synthesizer based on keywords
function detectTopicKeywords(prompt: string) {
  const p = prompt.toLowerCase();
  if (p.includes('health') || p.includes('doctor') || p.includes('patient') || p.includes('hospital') || p.includes('clinic') || p.includes('medical')) {
    return 'health';
  }
  if (p.includes('bank') || p.includes('pay') || p.includes('crypto') || p.includes('wallet') || p.includes('fintech') || p.includes('money') || p.includes('trading')) {
    return 'fintech';
  }
  if (p.includes('learn') || p.includes('course') || p.includes('student') || p.includes('teacher') || p.includes('school') || p.includes('quiz') || p.includes('edu')) {
    return 'edtech';
  }
  if (p.includes('social') || p.includes('chat') || p.includes('post') || p.includes('message') || p.includes('feed') || p.includes('friend')) {
    return 'social';
  }
  if (p.includes('ride') || p.includes('uber') || p.includes('taxi') || p.includes('driver') || p.includes('car') || p.includes('trip')) {
    return 'rideshare';
  }
  if (p.includes('real estate') || p.includes('property') || p.includes('rent') || p.includes('house') || p.includes('apartment')) {
    return 'realestate';
  }
  if (p.includes('food') || p.includes('restaurant') || p.includes('meal') || p.includes('deliver') || p.includes('dish')) {
    return 'food';
  }
  return 'custom';
}

export class MockAIService {
  /**
   * Intelligently decomposes any project idea into domain-specific requirements.
   */
  async analyzeRequirements(
    ideaPrompt: string,
    onProgress?: (progress: AIStepProgress) => void
  ): Promise<{
    functional: FunctionalRequirement[];
    nonFunctional: NonFunctionalRequirement[];
    userStories: UserStory[];
    quality: RequirementQualityEvaluation;
  }> {
    const topic = detectTopicKeywords(ideaPrompt);
    const steps = [
      'Parsing project idea...',
      'Extracting requirements...',
      'Classifying requirements...',
      'Checking completeness...',
      'Preparing structured output...'
    ];

    for (let i = 0; i < steps.length; i++) {
      onProgress?.({
        step: i + 1,
        totalSteps: steps.length,
        message: steps[i],
        status: 'in-progress'
      });
      await delay(500);
    }

    onProgress?.({
      step: steps.length,
      totalSteps: steps.length,
      message: 'Analysis complete!',
      status: 'completed'
    });

    let functional: FunctionalRequirement[];
    let userStories: UserStory[];

    if (topic === 'health') {
      functional = [
        {
          id: 'FR-001',
          title: 'Patient & Practitioner Account Verification',
          statement: 'The system shall verify patient and clinician identities using HIPAA-compliant multi-factor credentials and medical license validation.',
          category: 'User Management',
          priority: 'High',
          status: 'Approved',
          complexity: 'High',
          qualityScore: 94,
          associatedUserStories: ['US-001'],
          acceptanceCriteria: ['NPI registry validation for doctors', 'End-to-end encrypted biometric login'],
          dependencies: []
        },
        {
          id: 'FR-002',
          title: 'Telehealth Video Consultation & Real-time Booking',
          statement: 'The system shall allow patients to book appointment slots with doctors and launch WebRTC encrypted video consults.',
          category: 'Catalog & Search',
          priority: 'High',
          status: 'Approved',
          complexity: 'High',
          qualityScore: 92,
          associatedUserStories: ['US-002'],
          acceptanceCriteria: ['Slot collision prevention algorithm', 'WebRTC session latency < 150ms'],
          dependencies: ['FR-001']
        },
        {
          id: 'FR-003',
          title: 'E-Prescription & Pharmacy Dispatching',
          statement: 'The system shall enable clinicians to generate digital prescriptions and dispatch them to accredited local pharmacies.',
          category: 'Order Processing',
          priority: 'High',
          status: 'Approved',
          complexity: 'Medium',
          qualityScore: 89,
          associatedUserStories: ['US-003'],
          acceptanceCriteria: ['Digital cryptographic doctor signature', 'Drug interaction warnings checked in < 200ms'],
          dependencies: ['FR-001', 'FR-002']
        },
        {
          id: 'FR-004',
          title: 'Wearable Vitals Telemetry Ingestion',
          statement: 'The system shall ingest continuous heart rate and blood glucose telemetry streams from wearable BLE sensors.',
          category: 'Performance & Reliability',
          priority: 'Medium',
          status: 'Approved',
          complexity: 'High',
          qualityScore: 87,
          associatedUserStories: ['US-004'],
          acceptanceCriteria: ['Anomaly detection alerts triage team in < 3 seconds'],
          dependencies: ['FR-001']
        }
      ];

      userStories = [
        {
          id: 'US-001',
          role: 'Patient',
          goal: 'book a consultation with a specialist cardiologist',
          benefit: 'I can receive medical guidance from home without long waiting room delays',
          storyPoints: 5,
          priority: 'High',
          status: 'Approved',
          acceptanceCriteria: ['Filter by doctor specialty', 'Instant confirmation SMS'],
          linkedRequirements: ['FR-001', 'FR-002']
        },
        {
          id: 'US-002',
          role: 'Clinician',
          goal: 'review patient vital history during video calls',
          benefit: 'I can make accurate diagnostic assessments with live biometric telemetry',
          storyPoints: 8,
          priority: 'High',
          status: 'Approved',
          acceptanceCriteria: ['Synchronized vitals dashboard alongside video'],
          linkedRequirements: ['FR-002', 'FR-004']
        }
      ];
    } else if (topic === 'fintech') {
      functional = [
        {
          id: 'FR-001',
          title: 'KYC Identity & Bank Account Linking',
          statement: 'The system shall verify customer government ID documents using automated OCR and link primary banking checking accounts.',
          category: 'User Management',
          priority: 'High',
          status: 'Approved',
          complexity: 'High',
          qualityScore: 95,
          associatedUserStories: ['US-001'],
          acceptanceCriteria: ['Instant liveness check verification', 'Plaid / OpenBanking API sync in < 2.0s'],
          dependencies: []
        },
        {
          id: 'FR-002',
          title: 'Instant Peer-to-Peer Fund Transfer & Ledger',
          statement: 'The system shall execute real-time money transfers between user wallets with atomic double-entry ledger bookkeeping.',
          category: 'Payment & Billing',
          priority: 'High',
          status: 'Approved',
          complexity: 'High',
          qualityScore: 93,
          associatedUserStories: ['US-002'],
          acceptanceCriteria: ['Strict ACID balance verification', 'Zero negative balance race condition'],
          dependencies: ['FR-001']
        },
        {
          id: 'FR-003',
          title: 'Real-time Fraud Scoring & Anomaly Quarantine',
          statement: 'The system shall evaluate risk scores for outgoing transactions and trigger step-up biometric MFA for suspicious transfers.',
          category: 'Security & Compliance',
          priority: 'High',
          status: 'Approved',
          complexity: 'High',
          qualityScore: 90,
          associatedUserStories: ['US-003'],
          acceptanceCriteria: ['ML inference completes within 50ms per transaction'],
          dependencies: ['FR-002']
        }
      ];

      userStories = [
        {
          id: 'US-001',
          role: 'Wallet User',
          goal: 'send $50 to a friend using their phone number',
          benefit: 'I can split bills instantly without paying wire transfer fees',
          storyPoints: 5,
          priority: 'High',
          status: 'Approved',
          acceptanceCriteria: ['Funds arrive in receiver balance in < 1 second'],
          linkedRequirements: ['FR-001', 'FR-002']
        }
      ];
    } else if (topic === 'edtech') {
      functional = [
        {
          id: 'FR-001',
          title: 'Student & Educator Course Enrollment',
          statement: 'The system shall allow students to browse interactive courses, enroll in curriculum tracks, and track lecture completion.',
          category: 'Catalog & Search',
          priority: 'High',
          status: 'Approved',
          complexity: 'Medium',
          qualityScore: 92,
          associatedUserStories: ['US-001'],
          acceptanceCriteria: ['Instant video player resumption from last timestamp'],
          dependencies: []
        },
        {
          id: 'FR-002',
          title: 'Interactive Code Sandbox & Automated Grading',
          statement: 'The system shall provide an in-browser code editor that compiles and evaluates student programming assignments against automated test cases.',
          category: 'Order Processing',
          priority: 'High',
          status: 'Approved',
          complexity: 'High',
          qualityScore: 91,
          associatedUserStories: ['US-002'],
          acceptanceCriteria: ['Sandboxed Docker container execution within 2.5 seconds'],
          dependencies: ['FR-001']
        }
      ];

      userStories = [
        {
          id: 'US-001',
          role: 'Learner',
          goal: 'submit Python assignments and receive instant line-by-line feedback',
          benefit: 'I can fix programming errors immediately without waiting days for manual review',
          storyPoints: 8,
          priority: 'High',
          status: 'Approved',
          acceptanceCriteria: ['Real-time test feedback badge displayed'],
          linkedRequirements: ['FR-001', 'FR-002']
        }
      ];
    } else {
      // Custom / General: synthesize tailored requirements incorporating the user's actual prompt text
      const cleanIdea = ideaPrompt.trim() || 'AI Software Engineering Workspace';
      functional = [
        {
          id: 'FR-001',
          title: `User Authentication & Profile Provisioning`,
          statement: `The system shall support secure account onboarding, role-based permissions, and session management for: "${cleanIdea.substring(0, 80)}"`,
          category: 'User Management',
          priority: 'High',
          status: 'Approved',
          complexity: 'Medium',
          qualityScore: 93,
          associatedUserStories: ['US-001'],
          acceptanceCriteria: ['Multi-factor email OTP and OAuth2 authentication', 'JWT token expiration after 15 minutes'],
          dependencies: []
        },
        {
          id: 'FR-002',
          title: `Core Domain Search & Interactive Catalog`,
          statement: `The system shall allow users to search, filter, and inspect entities relevant to "${cleanIdea.substring(0, 70)}" with sub-300ms latency.`,
          category: 'Catalog & Search',
          priority: 'High',
          status: 'Approved',
          complexity: 'High',
          qualityScore: 91,
          associatedUserStories: ['US-002'],
          acceptanceCriteria: ['Full-text search indexing', 'Pagination up to 50,000 items'],
          dependencies: ['FR-001']
        },
        {
          id: 'FR-003',
          title: `Transactional Processing & State Machine`,
          statement: `The system shall execute core transactional workflows outlined in: "${cleanIdea.substring(0, 100)}" with distributed idempotency.`,
          category: 'Order Processing',
          priority: 'High',
          status: 'Approved',
          complexity: 'High',
          qualityScore: 89,
          associatedUserStories: ['US-003'],
          acceptanceCriteria: ['ACID database transaction guarantees', 'Automatic rollback on external gateway failure'],
          dependencies: ['FR-001', 'FR-002']
        },
        {
          id: 'FR-004',
          title: `Real-time Telemetry & Notification Alerts`,
          statement: `The system shall dispatch real-time status updates and push notifications for state transitions across WebSocket channels.`,
          category: 'Notifications',
          priority: 'Medium',
          status: 'Approved',
          complexity: 'Medium',
          qualityScore: 88,
          associatedUserStories: [],
          acceptanceCriteria: ['Sub-500ms message delivery', 'Delivery receipt confirmation'],
          dependencies: ['FR-003']
        }
      ];

      userStories = [
        {
          id: 'US-001',
          role: 'Active User',
          goal: `interact seamlessly with ${cleanIdea.substring(0, 40)}`,
          benefit: 'I can accomplish my core objectives quickly with high reliability',
          storyPoints: 5,
          priority: 'High',
          status: 'Approved',
          acceptanceCriteria: ['Fast responsive UI', 'Instant state updates'],
          linkedRequirements: ['FR-001', 'FR-002']
        },
        {
          id: 'US-002',
          role: 'Administrator',
          goal: 'monitor platform transactions and user telemetry',
          benefit: 'I can ensure service health and audit compliance',
          storyPoints: 8,
          priority: 'High',
          status: 'Approved',
          acceptanceCriteria: ['Real-time dashboard metrics'],
          linkedRequirements: ['FR-003', 'FR-004']
        }
      ];
    }

    return {
      functional,
      nonFunctional: INITIAL_NON_FUNCTIONAL_REQUIREMENTS,
      userStories,
      quality: {
        ...INITIAL_QUALITY_EVALUATION,
        analyzedRequirementsCount: functional.length,
        lastCheckedAt: new Date().toISOString()
      }
    };
  }

  /**
   * Requirement Quality Agent (Iris) inspection & automated fix suggestions.
   * Calls the live backend at POST http://localhost:8000/api/agents/requirement-quality/analyze
   */
  async checkRequirementQuality(
    requirements: FunctionalRequirement[] | string,
    onProgress?: (progress: AIStepProgress) => void
  ): Promise<RequirementQualityEvaluation> {
    const { analyzeRequirementQuality } = await import('./mockAI');
    return analyzeRequirementQuality(requirements, onProgress);
  }


  /**
   * Simulates Software Architect Agent topology generation.
   */
  async generateArchitecture(
    projectId: string,
    onProgress?: (progress: AIStepProgress) => void
  ): Promise<ArchitectureDesign> {
    const steps = [
      'Evaluating throughput SLAs and domain boundaries...',
      'Selecting optimal communication protocols (REST, gRPC, Kafka)...',
      'Configuring Envoy/Kong API Gateway edge routing & rate limits...',
      'Synthesizing resilient SAGA orchestration & Outbox patterns...',
      'Validating zero-trust mTLS and PCI-DSS compliance topology...'
    ];

    for (let i = 0; i < steps.length; i++) {
      onProgress?.({
        step: i + 1,
        totalSteps: steps.length,
        message: steps[i],
        status: 'in-progress'
      });
      await delay(500);
    }

    onProgress?.({
      step: steps.length,
      totalSteps: steps.length,
      message: 'Architecture generated!',
      status: 'completed'
    });

    return {
      ...INITIAL_ARCHITECTURE_DESIGN,
      projectId,
      generatedAt: new Date().toISOString()
    };
  }

  /**
   * Simulates Database Design Agent relational ER diagram & DDL generation.
   */
  async generateDatabase(
    projectId: string,
    onProgress?: (progress: AIStepProgress) => void
  ): Promise<DatabaseDesignData> {
    const steps = [
      'Extracting entities and attributes from functional requirements...',
      'Normalizing relational tables to 3NF standard...',
      'Establishing 1:1, 1:N, and N:M foreign key constraints...',
      'Generating PostgreSQL DDL with PostGIS geospatial indexes...',
      'Validating database ACID integrity rules...'
    ];

    for (let i = 0; i < steps.length; i++) {
      onProgress?.({
        step: i + 1,
        totalSteps: steps.length,
        message: steps[i],
        status: 'in-progress'
      });
      await delay(500);
    }

    onProgress?.({
      step: steps.length,
      totalSteps: steps.length,
      message: 'Database schema generated!',
      status: 'completed'
    });

    return {
      ...INITIAL_DATABASE_DESIGN,
      projectId,
      generatedAt: new Date().toISOString()
    };
  }

  /**
   * Simulates API Design Agent REST contract & OpenAPI 3.0 synthesis.
   */
  async generateAPI(
    projectId: string,
    onProgress?: (progress: AIStepProgress) => void
  ): Promise<ApiDesignData> {
    const steps = [
      'Scanning service boundaries for public & internal endpoints...',
      'Formulating standard RESTful resource URIs and HTTP verbs...',
      'Applying Bearer JWT authentication & rate limiting policies...',
      'Generating request validation schemas and RFC 7807 error responses...',
      'Compiling exportable OpenAPI 3.0 (Swagger) specification...'
    ];

    for (let i = 0; i < steps.length; i++) {
      onProgress?.({
        step: i + 1,
        totalSteps: steps.length,
        message: steps[i],
        status: 'in-progress'
      });
      await delay(500);
    }

    onProgress?.({
      step: steps.length,
      totalSteps: steps.length,
      message: 'API contracts generated!',
      status: 'completed'
    });

    return {
      ...INITIAL_API_DESIGN,
      projectId,
      generatedAt: new Date().toISOString()
    };
  }

  /**
   * Generates QA Engine test-case specifications and deterministic validation rules.
   */
  async generateTestCases(
    projectId: string,
    onProgress?: (progress: AIStepProgress) => void
  ): Promise<TestEngineeringData> {
    const steps = [
      'Reading requirements...',
      'Identifying testable conditions...',
      'Generating test cases...',
      'Checking coverage...',
      'Preparing results...'
    ];

    for (let i = 0; i < steps.length; i++) {
      onProgress?.({
        step: i + 1,
        totalSteps: steps.length,
        message: steps[i],
        status: 'in-progress'
      });
      await delay(500);
    }

    onProgress?.({
      step: steps.length,
      totalSteps: steps.length,
      message: '32 Test cases generated and executed!',
      status: 'completed'
    });

    return {
      ...INITIAL_TEST_ENGINEERING,
      projectId,
      generatedAt: new Date().toISOString()
    };
  }

  /**
   * Simulates Project Manager Agent agile sprint & risk synthesis.
   */
  async generateProjectPlan(
    projectId: string,
    onProgress?: (progress: AIStepProgress) => void
  ): Promise<ProjectPlanningData> {
    const steps = [
      'Estimating story points and development complexity...',
      'Structuring 4 2-week agile sprint delivery milestones...',
      'Calculating critical-path Gantt dependency schedules...',
      'Evaluating technical, timeline, and security risk factors...',
      'Balancing team resource allocation & engineering workloads...'
    ];

    for (let i = 0; i < steps.length; i++) {
      onProgress?.({
        step: i + 1,
        totalSteps: steps.length,
        message: steps[i],
        status: 'in-progress'
      });
      await delay(500);
    }

    onProgress?.({
      step: steps.length,
      totalSteps: steps.length,
      message: 'Project plan & risk matrix generated!',
      status: 'completed'
    });

    return {
      ...INITIAL_PROJECT_PLANNING,
      projectId,
      generatedAt: new Date().toISOString()
    };
  }
}

export const mockAIService = new MockAIService();
