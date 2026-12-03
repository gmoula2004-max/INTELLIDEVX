import { ApiDesignData } from '../types';

export const INITIAL_API_DESIGN: ApiDesignData = {
  projectId: 'proj-smartcampus',
  summary: {
    totalEndpoints: 10,
    securedEndpoints: 9,
    openApiVersion: '3.1.0',
    authType: 'OAuth2.0 / Bearer JWT (RS256)',
    baseUrl: 'https://api.intellidevx.cloud/v1'
  },
  endpoints: [
    {
      id: 'ep-001',
      path: '/api/projects',
      method: 'GET',
      summary: 'List Multi-Agent Engineering Projects',
      description: 'Retrieves all active software engineering workspaces, requirement health scores, and agent activity metrics for the authenticated tenant.',
      authRequired: true,
      roleRequired: ['ADMIN', 'DEAN', 'LEAD_ARCHITECT'],
      tags: ['Workspace Management'],
      parameters: [
        { name: 'domain', in: 'query', type: 'string', required: false, description: 'Filter by domain category (e.g. Education, FinTech)' },
        { name: 'status', in: 'query', type: 'string', required: false, description: 'Filter by lifecycle status (ACTIVE, IN_REVIEW)' }
      ],
      requestBody: null,
      responses: [
        {
          statusCode: 200,
          description: 'Array of projects with SDLC progress metrics',
          exampleBody: JSON.stringify(
            {
              status: 'success',
              count: 3,
              data: [
                {
                  id: 'proj-smartcampus',
                  name: 'Smart Campus Management System',
                  code: 'SCMS',
                  qualityScore: 87,
                  activeAgents: 7,
                  artifactsCount: 68,
                  riskLevel: 'Low'
                }
              ]
            },
            null,
            2
          )
        }
      ]
    },
    {
      id: 'ep-002',
      path: '/api/projects',
      method: 'POST',
      summary: 'Initialize New Engineering Project Workspace',
      description: 'Creates a new multi-agent workspace, provisions storage buckets, initializes the 7-agent mesh, and generates initial project brief artifacts.',
      authRequired: true,
      roleRequired: ['ADMIN', 'LEAD_ARCHITECT'],
      tags: ['Workspace Management'],
      parameters: [],
      requestBody: {
        contentType: 'application/json',
        required: true,
        schemaDescription: 'Project initialization payload with technology stack and domain configuration.',
        example: JSON.stringify(
          {
            name: 'Smart Campus Management System',
            domain: 'Education / Enterprise',
            description: 'Autonomous academic administration, IoT smart access control, and automated grading platform.',
            architectureType: 'Microservices',
            primaryTechStack: ['React', 'TypeScript', 'Node.js', 'Go', 'PostgreSQL', 'TimescaleDB', 'Kafka', 'Docker'],
            enableAgents: ['business-analyst', 'requirement-quality', 'software-architect', 'database-designer', 'api-designer', 'testing-agent', 'project-manager']
          },
          null,
          2
        )
      },
      responses: [
        {
          statusCode: 201,
          description: 'Workspace successfully provisioned and agents spawned',
          exampleBody: JSON.stringify(
            {
              status: 'created',
              projectId: 'proj-smartcampus',
              workspaceUrl: 'https://intellidevx.cloud/workspaces/proj-smartcampus',
              agentsActive: 7,
              timestamp: '2026-08-31T10:30:00.000Z'
            },
            null,
            2
          )
        }
      ]
    },
    {
      id: 'ep-003',
      path: '/api/requirements',
      method: 'GET',
      summary: 'Query Structured Requirements & Quality Scores',
      description: 'Retrieves all functional and non-functional requirements, acceptance criteria, and requirement quality evaluation scores.',
      authRequired: true,
      roleRequired: ['ALL_AUTHENTICATED'],
      tags: ['Requirements Engineering'],
      parameters: [
        { name: 'category', in: 'query', type: 'string', required: false, description: 'Filter by category (e.g. Attendance & Access, Academic Administration)' },
        { name: 'priority', in: 'query', type: 'string', required: false, description: 'Filter by priority (HIGH, MEDIUM, LOW)' }
      ],
      requestBody: null,
      responses: [
        {
          statusCode: 200,
          description: 'List of requirements and traceability links',
          exampleBody: JSON.stringify(
            {
              totalCount: 18,
              qualityAverage: 87,
              items: [
                {
                  id: 'REQ-F01',
                  title: 'Biometric & RFID Student Attendance Tracking',
                  priority: 'High',
                  qualityScore: 92,
                  status: 'Approved'
                }
              ]
            },
            null,
            2
          )
        }
      ]
    },
    {
      id: 'ep-004',
      path: '/api/requirements',
      method: 'POST',
      summary: 'Submit Natural-Language Idea for AI Extraction',
      description: 'Passes natural language project briefs to the Business Analyst Agent for automated extraction of functional specifications, SLAs, and user stories.',
      authRequired: true,
      roleRequired: ['LEAD_ARCHITECT', 'ADMIN'],
      tags: ['Requirements Engineering'],
      parameters: [],
      requestBody: {
        contentType: 'application/json',
        required: true,
        schemaDescription: 'Natural language project requirements brief',
        example: JSON.stringify(
          {
            projectId: 'proj-smartcampus',
            promptText: 'Build an RFID student attendance scanner with sub-300ms verification SLA and TimescaleDB hypertable logging.',
            extractUserStories: true,
            strictnessLevel: 'ISO-29148'
          },
          null,
          2
        )
      },
      responses: [
        {
          statusCode: 200,
          description: 'AI analysis results with extracted requirements',
          exampleBody: JSON.stringify(
            {
              status: 'analyzed',
              extractedCount: 8,
              qualityScore: 91,
              agentMessage: 'Business Analyst Agent completed requirement extraction.'
            },
            null,
            2
          )
        }
      ]
    },
    {
      id: 'ep-005',
      path: '/api/test-cases',
      method: 'GET',
      summary: 'List QA Test-Case Specifications & Validation Rules',
      description: 'Retrieves test-case specifications and deterministic validation rules generated by the QA Engine, with requirement traceability and status states.',
      authRequired: true,
      roleRequired: ['ALL_AUTHENTICATED'],
      tags: ['Testing & QA'],
      parameters: [
        { name: 'test_type', in: 'query', type: 'string', required: false, description: 'UNIT | INTEGRATION | VALIDATION' },
        { name: 'status', in: 'query', type: 'string', required: false, description: 'PASSED | FAILED | PENDING' }
      ],
      requestBody: null,
      responses: [
        {
          statusCode: 200,
          description: 'Test matrix with 82% code coverage summary',
          exampleBody: JSON.stringify(
            {
              totalTests: 32,
              passed: 29,
              failed: 1,
              pending: 2,
              codeCoverage: '82.4%',
              testSuites: ['AuthSuite', 'AttendanceRFIDSuite', 'GradingSuite', 'GateAccessSuite']
            },
            null,
            2
          )
        }
      ]
    },
    {
      id: 'ep-006',
      path: '/api/test-cases/execute',
      method: 'POST',
      summary: 'Execute Automated Test Suite in Parallel Sandboxes',
      description: 'Triggers isolated execution of test suites across containerized sandboxes and returns real-time assertion outputs and regression logs.',
      authRequired: true,
      roleRequired: ['TEST_ENGINEER', 'ADMIN'],
      tags: ['Testing & QA'],
      parameters: [],
      requestBody: {
        contentType: 'application/json',
        required: true,
        schemaDescription: 'Test execution options',
        example: JSON.stringify(
          {
            suite: 'ALL',
            parallelWorkers: 4,
            timeoutMs: 5000
          },
          null,
          2
        )
      },
      responses: [
        {
          statusCode: 200,
          description: 'Test execution report',
          exampleBody: JSON.stringify(
            {
              executionId: 'exec-89412',
              durationMs: 1420,
              passed: 29,
              failed: 1,
              coverageAchieved: '82.4%'
            },
            null,
            2
          )
        }
      ]
    },
    {
      id: 'ep-007',
      path: '/api/database/schema',
      method: 'GET',
      summary: 'Fetch 3NF Relational Schema & DDL Blueprint',
      description: 'Returns normalized PostgreSQL 18 DDL, table entities, primary/foreign keys, and TimescaleDB hypertable definitions.',
      authRequired: true,
      roleRequired: ['ALL_AUTHENTICATED'],
      tags: ['Database Architecture'],
      parameters: [],
      requestBody: null,
      responses: [
        {
          statusCode: 200,
          description: 'Database schema topology',
          exampleBody: JSON.stringify(
            {
              engine: 'PostgreSQL 18 + TimescaleDB',
              normalization: '3NF Compliant',
              tablesCount: 9,
              tables: ['users', 'projects', 'requirements', 'tasks', 'test_cases', 'artifacts', 'courses', 'attendance_records', 'gate_access_logs']
            },
            null,
            2
          )
        }
      ]
    },
    {
      id: 'ep-008',
      path: '/api/architecture/topology',
      method: 'GET',
      summary: 'Inspect Distributed Architecture & SAGA Choreography',
      description: 'Fetches microservices topology, Envoy API Gateway routes, Kafka topic channels, and ADR decisions synthesized by the Software Architect Agent.',
      authRequired: true,
      roleRequired: ['ALL_AUTHENTICATED'],
      tags: ['System Architecture'],
      parameters: [],
      requestBody: null,
      responses: [
        {
          statusCode: 200,
          description: 'Microservice dependency graph',
          exampleBody: JSON.stringify(
            {
              style: 'Event-Driven Microservices',
              nodesCount: 9,
              eventBus: 'Apache Kafka 3.7',
              cache: 'Redis 7.2 Cluster',
              gateway: 'Envoy Proxy v1.29'
            },
            null,
            2
          )
        }
      ]
    },
    {
      id: 'ep-009',
      path: '/api/attendance/rfid-scan',
      method: 'POST',
      summary: 'Ingest Classroom RFID Badge Telemetry',
      description: 'Receives real-time UHF RFID scanner events from classroom hardware gateways, verifies badge cryptographic tokens, and logs attendance.',
      authRequired: true,
      roleRequired: ['IOT_GATEWAY_CLIENT'],
      tags: ['IoT Ingress'],
      parameters: [],
      requestBody: {
        contentType: 'application/json',
        required: true,
        schemaDescription: 'Hardware scanner RFID telemetry event',
        example: JSON.stringify(
          {
            scannerId: 'RFID-LECTURE-HALL-4B',
            badgeUid: 'A8-9F-34-12-EC-09',
            courseId: 'CS401',
            scanTimestamp: '2026-08-31T10:15:22.184Z'
          },
          null,
          2
        )
      },
      responses: [
        {
          statusCode: 200,
          description: 'Attendance event verified and logged in < 180ms',
          exampleBody: JSON.stringify(
            {
              status: 'VERIFIED',
              studentId: 'STU-98421',
              studentName: 'Alex Mercer',
              courseCode: 'CS401',
              latencyMs: 142,
              chimeCode: 'CHIME_SUCCESS'
            },
            null,
            2
          )
        }
      ]
    },
    {
      id: 'ep-010',
      path: '/api/courses',
      method: 'GET',
      summary: 'List Available Curriculum Courses & Live Seats',
      description: 'Retrieves semester course catalogs, prerequisite validation trees, faculty assignments, and real-time seat availability quotas.',
      authRequired: true,
      roleRequired: ['ALL_AUTHENTICATED'],
      tags: ['Academic Administration'],
      parameters: [
        { name: 'department', in: 'query', type: 'string', required: false, description: 'Department code (e.g. CS, EE, ME)' }
      ],
      requestBody: null,
      responses: [
        {
          statusCode: 200,
          description: 'Course catalog with seat quotas',
          exampleBody: JSON.stringify(
            {
              totalCourses: 48,
              semester: 'Fall 2026',
              courses: [
                { courseCode: 'CS401', title: 'Advanced Distributed Systems', credits: 4, capacity: 60, enrolledCount: 42 },
                { courseCode: 'CS405', title: 'Autonomous Multi-Agent AI', credits: 4, capacity: 50, enrolledCount: 48 }
              ]
            },
            null,
            2
          )
        }
      ]
    }
  ]
};
