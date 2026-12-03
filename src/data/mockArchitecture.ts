import { ArchitectureDesign } from '../types';

export const INITIAL_ARCHITECTURE_DESIGN: ArchitectureDesign = {
  projectId: 'proj-smartcampus',
  style: 'Event-Driven Microservices Architecture',
  summary: 'A resilient, low-latency distributed microservices topology utilizing Envoy API Gateway, asynchronous Apache Kafka event streaming, Redis 7.2 distributed caching, and PostgreSQL 18 with TimescaleDB for high-throughput IoT attendance and academic transaction isolation.',
  techRecommendations: {
    frontend: ['React 19', 'TypeScript', 'Tailwind CSS', 'Vite', 'PWA / WebSockets'],
    backend: ['Go (High-throughput IoT & RFID Ingress)', 'Node.js / Express (Academic APIs)', 'Python (Scheduling Solver & AI Engine)'],
    database: ['PostgreSQL 18 (Relational ACID 3NF)', 'TimescaleDB (IoT Attendance Hypertables)', 'Redis 7.2 (Distributed Sessions & Rate Limiting)'],
    messaging: ['Apache Kafka 3.7 (Event Streaming & Audit Logs)', 'RabbitMQ (Low-latency push notifications)'],
    infrastructure: ['Docker', 'Kubernetes (EKS / GKE)', 'Envoy API Gateway', 'Prometheus & Grafana Telemetry']
  },
  patterns: [
    {
      name: 'SAGA Choreography Pattern',
      description: 'Coordinates multi-service distributed transactions (e.g. course registration seat decrementing, tuition billing check, and timetable allocation) without distributed 2PC locks.',
      status: 'Implemented'
    },
    {
      name: 'CQRS (Command Query Responsibility Segregation)',
      description: 'Separates high-frequency read queries (e.g., student attendance history, catalog search) from write commands (grade entry, badge scans) for optimized throughput.',
      status: 'Implemented'
    },
    {
      name: 'Circuit Breaker & Retry with Exponential Backoff',
      description: 'Protects critical microservices from cascading failures during network partitions or external payment gateway downtimes.',
      status: 'Implemented'
    },
    {
      name: 'Transactional Outbox Pattern',
      description: 'Guarantees at-least-once message delivery to Apache Kafka topics by committing domain events within the same relational transaction.',
      status: 'Implemented'
    }
  ],
  nodes: [
    {
      id: 'node-client-portal',
      name: 'Student & Faculty Web Portal',
      tier: 'Frontend / Client Tier',
      description: 'React SPA providing responsive self-service interfaces for course registration, grade inspection, and timetable view.',
      tech: 'React 19, TypeScript, Tailwind CSS',
      protocol: 'HTTPS / WSS',
      latencyBudget: '< 150ms'
    },
    {
      id: 'node-iot-readers',
      name: 'Classroom RFID & Gate IoT Ingress',
      tier: 'Edge / IoT Hardware Tier',
      description: 'Embedded Linux / ESP32 hardware kiosks communicating telemetry directly to edge ingress nodes.',
      tech: 'C++ / Go Micro-agent, MQTT over TLS',
      protocol: 'MQTT / gRPC',
      latencyBudget: '< 50ms'
    },
    {
      id: 'node-gateway',
      name: 'Envoy API Gateway & Reverse Proxy',
      tier: 'API Gateway Tier',
      description: 'Central ingress router handling OAuth2 JWT validation, rate limiting, SSL termination, and distributed trace propagation.',
      tech: 'Envoy Proxy v1.29, Redis Token Store',
      protocol: 'HTTP/2, gRPC',
      latencyBudget: '< 15ms'
    },
    {
      id: 'node-auth',
      name: 'Identity & Access Management Service (IAM)',
      tier: 'Microservices Layer',
      description: 'Handles Argon2id authentication, RBAC policy enforcement, biometric token issuance, and OAuth2 session tokens.',
      tech: 'Go, PostgreSQL, Redis',
      protocol: 'gRPC / JSON',
      latencyBudget: '< 40ms'
    },
    {
      id: 'node-attendance',
      name: 'Attendance & IoT Telemetry Service',
      tier: 'Microservices Layer',
      description: 'High-throughput event consumer processing RFID badge scans, face verification vectors, and TimescaleDB logging.',
      tech: 'Go, TimescaleDB, Kafka Consumer',
      protocol: 'gRPC / Kafka',
      latencyBudget: '< 80ms'
    },
    {
      id: 'node-academic',
      name: 'Academic & Course Management Service',
      tier: 'Microservices Layer',
      description: 'Manages curriculum catalog, prerequisite validation graph solver, seat allocations, and professor assignments.',
      tech: 'Node.js, TypeScript, PostgreSQL',
      protocol: 'REST / gRPC',
      latencyBudget: '< 120ms'
    },
    {
      id: 'node-grading',
      name: 'Examination & Grading Service',
      tier: 'Microservices Layer',
      description: 'Calculates GPA/CGPA scores, rubric curves, academic transcripts, and cryptographic certificate verification.',
      tech: 'Node.js, PostgreSQL, MinIO',
      protocol: 'REST / JSON',
      latencyBudget: '< 150ms'
    },
    {
      id: 'node-eventbus',
      name: 'Apache Kafka Event Streaming Bus',
      tier: 'Event & Messaging Layer',
      description: 'Distributed pub/sub event broker routing domain events: StudentEnrolled, AttendanceScanned, GradePublished, GateBreachAlert.',
      tech: 'Apache Kafka 3.7, KRaft Cluster',
      protocol: 'Kafka Binary Protocol',
      latencyBudget: '< 10ms'
    },
    {
      id: 'node-database-cluster',
      name: 'PostgreSQL 18 & TimescaleDB Cluster',
      tier: 'Persistence Layer',
      description: 'Primary/Replica relational database cluster with TimescaleDB hypertables for time-series attendance and access logs.',
      tech: 'PostgreSQL 18, TimescaleDB, PgBouncer Pool',
      protocol: 'PostgreSQL Wire Protocol',
      latencyBudget: '< 20ms'
    }
  ],
  decisions: [
    {
      id: 'ADR-001',
      title: 'ADR-001: Adoption of Event-Driven Microservices with Apache Kafka',
      status: 'Approved',
      context: 'The campus system experiences huge spikes during morning gate arrivals (10,000 scans in 15 mins) and semester registration. A monolith would suffer lock contention.',
      decision: 'Adopt decoupled microservices using Apache Kafka as the single source of truth for asynchronous events and Envoy as the ingress gateway.',
      consequences: 'Enables independent service scaling and zero-downtime deployments; requires robust distributed tracing and SAGA error compensation.'
    },
    {
      id: 'ADR-002',
      title: 'ADR-002: Utilization of TimescaleDB for RFID Telemetry',
      status: 'Approved',
      context: 'Standard PostgreSQL tables degrade in query performance when indexing millions of attendance and gate log records per semester.',
      decision: 'Partition attendance and security tables into TimescaleDB automated chunks (hypertables) while preserving SQL relational queries.',
      consequences: 'Improves telemetry ingestion speed by 350% and provides automated retention compression policies.'
    },
    {
      id: 'ADR-003',
      title: 'ADR-003: SAGA Choreography for Semester Course Registration',
      status: 'Approved',
      context: 'Course enrollment touches seat inventory, prerequisite checks, tuition hold validation, and calendar scheduling across three microservices.',
      decision: 'Implement SAGA choreography via Kafka topics with compensating rollback events on quota exhaustion.',
      consequences: 'Eliminates distributed deadlocks; provides auditability for every registration state transition.'
    }
  ]
};
