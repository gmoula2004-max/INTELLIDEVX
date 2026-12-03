import { Report } from '../types';

export const INITIAL_REPORTS: Report[] = [
  {
    id: 'rep-srs',
    title: 'Software Requirements Specification (SRS)',
    subtitle: 'IEEE-830-Style Structured Specification for Smart Campus Management System',
    category: 'Requirements',
    fileFormat: 'PDF / Markdown',
    fileSizeBytes: '1.4 MB',
    status: 'Ready',
    createdAt: '2026-08-31T10:30:00.000Z',
    authorAgent: 'Scribe Documentation Agent',
    version: '2.4.0',
    summary: 'Comprehensive software requirements specification detailing 18 functional requirements, 6 quantitative SLAs, 5 agile user stories, and hardware IoT interfacing protocols.',
    sections: [
      {
        heading: '1. Purpose & Scope',
        content: 'This document defines the software requirements for the Smart Campus Management System (SCMS). The system delivers end-to-end automation for student attendance, perimeter turnstile security, course enrollment, digital grade calculation, timetable optimization, and campus cafeteria micro-payments.'
      },
      {
        heading: '2. Overall Description & User Classes',
        content: 'The platform serves five distinct user personas: Matriculated Students, Faculty Professors, Department Deans, Campus Security Personnel, and System Administrators. Interaction occurs via responsive Web portals, native iOS/Android apps, and embedded IoT RFID hardware kiosks.'
      },
      {
        heading: '3. Specific System Requirements',
        content: 'All functional requirements (REQ-F01 through REQ-F08) and non-functional requirements (NFR-001 through NFR-006) are formally documented with acceptance criteria, priority weights, and verification methods.'
      }
    ]
  },
  {
    id: 'rep-quality',
    title: 'Requirement Quality & Ambiguity Analysis Report',
    subtitle: 'Multi-Dimensional Requirement Health & Ambiguity Evaluation',
    category: 'Quality Assurance',
    fileFormat: 'PDF / Markdown',
    fileSizeBytes: '840 KB',
    status: 'Ready',
    createdAt: '2026-08-31T10:30:00.000Z',
    authorAgent: 'Requirement Quality Agent',
    version: '1.8.0',
    summary: 'Formal audit evaluating requirement completeness (90%), consistency (88%), testability (89%), and clarity (86%), establishing an overall Quality Rating of 87/100.',
    sections: [
      {
        heading: '1. Executive Quality Scorecard',
        content: 'The requirements model achieved an aggregated score of 87/100. Zero critical blockers detected. 4 actionable precision enhancements were formulated and validated by the Requirement Quality Agent.'
      },
      {
        heading: '2. Identified Precision Issues & Recommended Fixes',
        content: 'Identified ambiguous clauses in offline sync back-off limits (REQ-F01), untestable role-based time windows (REQ-F03), and missing idempotency tokens in cafeteria POS (REQ-F07).'
      }
    ]
  },
  {
    id: 'rep-arch',
    title: 'System Architecture Blueprint & ADRs',
    subtitle: 'System Topology, API Gateway Routing & Architecture Decisions',
    category: 'Architecture',
    fileFormat: 'PDF / Markdown',
    fileSizeBytes: '2.1 MB',
    status: 'Ready',
    createdAt: '2026-08-31T10:30:00.000Z',
    authorAgent: 'Software Architect Agent',
    version: '3.1.0',
    summary: 'Detailed architecture blueprint defining system components, API Gateway routing, caching, and 3 ADR decisions.',
    sections: [
      {
        heading: '1. Architectural Topology Overview',
        content: 'The system employs a modular architecture with API ingress, service validation, and ACID relational persistence.'
      },
      {
        heading: '2. SAGA Choreography & Distributed Transactions',
        content: 'Multi-service workflows such as semester course registration utilize Kafka event choreography with automated compensating transactions on quota exhaustion.'
      }
    ]
  },
  {
    id: 'rep-db',
    title: 'Database Design & Relational ERD Specification',
    subtitle: 'PostgreSQL 18 3NF Relational Model & TimescaleDB Hypertables',
    category: 'Database',
    fileFormat: 'SQL / Markdown',
    fileSizeBytes: '1.1 MB',
    status: 'Ready',
    createdAt: '2026-08-31T10:30:00.000Z',
    authorAgent: 'Database Design Agent',
    version: '2.0.0',
    summary: '9-table 3NF relational schema specification covering users, projects, requirements, tasks, test_cases, artifacts, courses, attendance_records, and gate_access_logs.',
    sections: [
      {
        heading: '1. Entity-Relationship Data Model',
        content: '9 entities modeled in Third Normal Form (3NF) with 14 foreign-key relationships, strict check constraints, and composite indexes.'
      },
      {
        heading: '2. TimescaleDB Partitioning Strategy',
        content: 'High-throughput telemetry tables (attendance_records and gate_access_logs) partitioned into weekly chunk hypertables with automated 90-day compression.'
      }
    ]
  },
  {
    id: 'rep-api',
    title: 'OpenAPI 3.1 & REST API Catalog Specification',
    subtitle: 'RESTful Endpoints, OAuth2 Bearer Security & JSON Schema Contracts',
    category: 'API Engineering',
    fileFormat: 'JSON / OpenAPI',
    fileSizeBytes: '950 KB',
    status: 'Ready',
    createdAt: '2026-08-31T10:30:00.000Z',
    authorAgent: 'API Designer Agent',
    version: '1.4.0',
    summary: '10 fully specified REST endpoints with request parameter validation, JWT Bearer scopes, status response codes (200, 201, 400, 403, 422, 500), and mock execution payloads.',
    sections: [
      {
        heading: '1. Security & Authentication Scheme',
        content: 'All endpoints except public health checks require RS256 signed OAuth2.0 JSON Web Tokens passed in the Authorization header.'
      },
      {
        heading: '2. Core API Surface',
        content: 'Covers workspace management (/api/projects), requirements engineering (/api/requirements), automated testing (/api/test-cases), and IoT telemetry ingress (/api/attendance/rfid-scan).'
      }
    ]
  },
  {
    id: 'rep-test',
    title: 'Test Engineering & Quality Assurance Strategy',
    subtitle: 'Automated Unit, Integration & Validation Test Suites (82% Coverage)',
    category: 'Testing',
    fileFormat: 'PDF / Markdown',
    fileSizeBytes: '1.3 MB',
    status: 'Ready',
    createdAt: '2026-08-31T10:30:00.000Z',
    authorAgent: 'QA Engine',
    version: '1.2.0',
    summary: 'Test matrix comprising 32 automated test cases (16 Unit, 10 Integration, 6 E2E Validation) with 29 passed, 1 failed, 2 pending, establishing 82% code coverage.',
    sections: [
      {
        heading: '1. Test Execution Matrix',
        content: 'Automated test suite validates requirement compliance, edge-case race conditions, and sub-300ms RFID scan latency SLAs.'
      },
      {
        heading: '2. Regression & Load Benchmark',
        content: 'Distributed Gatling benchmark validated 15,000 concurrent user sessions during course registration simulations.'
      }
    ]
  },
  {
    id: 'rep-plan',
    title: 'Agile Project Delivery Plan & Work Breakdown Structure',
    subtitle: '4 Sprints (142 Story Points), Gantt Timeline & Risk Mitigation Roadmap',
    category: 'Planning',
    fileFormat: 'PDF / Markdown',
    fileSizeBytes: '1.6 MB',
    status: 'Ready',
    createdAt: '2026-08-31T10:30:00.000Z',
    authorAgent: 'Project Manager Agent',
    version: '1.5.0',
    summary: 'Work breakdown structure spanning 4 agile sprints, 142 total story points, Gantt critical path timeline, and 18% Low Risk mitigation roadmap.',
    sections: [
      {
        heading: '1. Sprint Breakdown & Milestones',
        content: 'Sprint 1 (Foundation), Sprint 2 (Academic Engine), Sprint 3 (IoT RFID Ingress), and Sprint 4 (Grading, Timetable & Handoff).'
      },
      {
        heading: '2. Predictive Risk Matrix',
        content: 'Maps morning RFID queue bottlenecks, registration concurrency race conditions, and FERPA privacy compliance.'
      }
    ]
  }
];
