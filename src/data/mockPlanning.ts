import { ProjectPlanningData } from '../types';

export const INITIAL_PROJECT_PLANNING: ProjectPlanningData = {
  projectId: 'proj-smartcampus',
  totalStoryPoints: 142,
  completedStoryPoints: 91,
  totalDurationWeeks: 8,
  estimatedDeliveryDate: '2026-10-25',
  overallRiskPercent: 18,
  sprints: [
    {
      id: 'sprint-1',
      name: 'Sprint 1: Core Domain, Identity & Schema Foundation',
      goal: 'Establish PostgreSQL 18 3NF schema, Argon2id IAM microservice, and Envoy API Gateway routing.',
      startDate: '2026-09-01',
      endDate: '2026-09-14',
      status: 'Completed',
      velocity: 36,
      tasks: [
        {
          id: 'tsk-001',
          title: 'PostgreSQL 18 3NF DDL & TimescaleDB Setup',
          assignee: 'Database Designer Agent',
          assigneeRole: 'Database Architect',
          storyPoints: 8,
          priority: 'High',
          status: 'Done',
          requirementId: 'REQ-F01'
        },
        {
          id: 'tsk-002',
          title: 'Identity & Access Management (IAM) OAuth2 Service',
          assignee: 'Software Architect Agent',
          assigneeRole: 'Security Engineer',
          storyPoints: 13,
          priority: 'High',
          status: 'Done',
          requirementId: 'REQ-F01'
        },
        {
          id: 'tsk-003',
          title: 'Envoy API Gateway Ingress Configuration',
          assignee: 'API Designer Agent',
          assigneeRole: 'DevOps / Platform',
          storyPoints: 8,
          priority: 'Medium',
          status: 'Done',
          requirementId: 'REQ-F01'
        },
        {
          id: 'tsk-004',
          title: 'Automated CI/CD Pipeline & Sandbox Containers',
          assignee: 'QA Engine',
          assigneeRole: 'QA Automation',
          storyPoints: 7,
          priority: 'Medium',
          status: 'Done',
          requirementId: 'REQ-F01'
        }
      ]
    },
    {
      id: 'sprint-2',
      name: 'Sprint 2: Academic Curriculum & Prerequisite Engine',
      goal: 'Deliver course catalog, prerequisite graph solver, and student web registration portal.',
      startDate: '2026-09-15',
      endDate: '2026-09-28',
      status: 'Completed',
      velocity: 38,
      tasks: [
        {
          id: 'tsk-005',
          title: 'Prerequisite Graph Validation Algorithm',
          assignee: 'Software Architect Agent',
          assigneeRole: 'Algorithm Specialist',
          storyPoints: 13,
          priority: 'High',
          status: 'Done',
          requirementId: 'REQ-F02'
        },
        {
          id: 'tsk-006',
          title: 'Course Catalog & Real-Time Seat Quota APIs',
          assignee: 'API Designer Agent',
          assigneeRole: 'Backend Lead',
          storyPoints: 8,
          priority: 'High',
          status: 'Done',
          requirementId: 'REQ-F02'
        },
        {
          id: 'tsk-007',
          title: 'Student Course Registration Web UI & Timetable Preview',
          assignee: 'Business Analyst Agent',
          assigneeRole: 'Frontend Specialist',
          storyPoints: 12,
          priority: 'High',
          status: 'Done',
          requirementId: 'REQ-F02'
        },
        {
          id: 'tsk-008',
          title: 'Unit Test Coverage for Enrollment SAGA Transactions',
          assignee: 'QA Engine',
          assigneeRole: 'QA Automation',
          storyPoints: 5,
          priority: 'Medium',
          status: 'Done',
          requirementId: 'REQ-F02'
        }
      ]
    },
    {
      id: 'sprint-3',
      name: 'Sprint 3: IoT RFID Ingress & Smart Turnstile Access',
      goal: 'Implement MQTT/gRPC telemetry consumer, TimescaleDB hypertables, and security alert broker.',
      startDate: '2026-09-29',
      endDate: '2026-10-12',
      status: 'In Progress',
      velocity: 34,
      tasks: [
        {
          id: 'tsk-009',
          title: 'Classroom UHF RFID Hardware Reader Protocol Parser',
          assignee: 'Software Architect Agent',
          assigneeRole: 'Embedded / IoT Lead',
          storyPoints: 13,
          priority: 'High',
          status: 'In Progress',
          requirementId: 'REQ-F01'
        },
        {
          id: 'tsk-010',
          title: 'Perimeter Gate Access Authorization Engine & Curfew Policies',
          assignee: 'API Designer Agent',
          assigneeRole: 'Security Specialist',
          storyPoints: 8,
          priority: 'High',
          status: 'In Progress',
          requirementId: 'REQ-F03'
        },
        {
          id: 'tsk-011',
          title: 'Cafeteria Contactless NFC Micro-Payments & Idempotency Key',
          assignee: 'Database Designer Agent',
          assigneeRole: 'FinTech Lead',
          storyPoints: 8,
          priority: 'Medium',
          status: 'In Review',
          requirementId: 'REQ-F07'
        },
        {
          id: 'tsk-012',
          title: 'Continuous Attendance Anomaly Detection Test Suite',
          assignee: 'QA Engine',
          assigneeRole: 'QA Automation',
          storyPoints: 5,
          priority: 'Medium',
          status: 'Backlog',
          requirementId: 'REQ-F08'
        }
      ]
    },
    {
      id: 'sprint-4',
      name: 'Sprint 4: Grading, Timetable Solver & System Handoff',
      goal: 'Finalize dynamic schedule optimizer, gradebook curves, and stakeholder reporting center.',
      startDate: '2026-10-13',
      endDate: '2026-10-26',
      status: 'Planned',
      velocity: 34,
      tasks: [
        {
          id: 'tsk-013',
          title: 'Constraint Satisfaction Timetable Solver (0% Collision)',
          assignee: 'Software Architect Agent',
          assigneeRole: 'Optimization Engineer',
          storyPoints: 13,
          priority: 'High',
          status: 'Backlog',
          requirementId: 'REQ-F05'
        },
        {
          id: 'tsk-014',
          title: 'Gradebook Bell-Curve Formula & Signed Transcripts',
          assignee: 'Business Analyst Agent',
          assigneeRole: 'Academic Analyst',
          storyPoints: 8,
          priority: 'High',
          status: 'Backlog',
          requirementId: 'REQ-F04'
        },
        {
          id: 'tsk-015',
          title: 'Full E2E Stress Test Suite (15,000 Concurrent Users)',
          assignee: 'QA Engine',
          assigneeRole: 'Performance Lead',
          storyPoints: 8,
          priority: 'High',
          status: 'Backlog',
          requirementId: 'REQ-F02'
        },
        {
          id: 'tsk-016',
          title: 'Production Deployment & SRS Artifact Handoff',
          assignee: 'Project Manager Agent',
          assigneeRole: 'Delivery Lead',
          storyPoints: 5,
          priority: 'Medium',
          status: 'Backlog',
          requirementId: 'REQ-F01'
        }
      ]
    }
  ],
  risks: [
    {
      id: 'rsk-001',
      title: 'Morning RFID Ingress Throughput Contention',
      severity: 'Medium',
      impact: 'Physical queue buildup at campus perimeter during 08:30-09:00 peak.',
      mitigationPlan: 'Provisioned edge SQLite local queues and TimescaleDB hypertable batch workers with sub-300ms SLA.',
      status: 'Mitigated'
    },
    {
      id: 'rsk-002',
      title: 'Registration Seat Quota Race Condition Under High Concurrency',
      severity: 'Low',
      impact: 'Potential course over-subscription if multiple students register simultaneously.',
      mitigationPlan: 'Enforced atomic Redis distributed locks and SAGA choreography transaction rollbacks.',
      status: 'Mitigated'
    },
    {
      id: 'rsk-003',
      title: 'Student Grade Record Privacy & FERPA Compliance',
      severity: 'Low',
      impact: 'Unauthorized access to student academic performance metrics.',
      mitigationPlan: 'Applied AES-256 field-level encryption, role-based RBAC, and immutable audit logs.',
      status: 'Mitigated'
    }
  ]
};
