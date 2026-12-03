import { RequirementQualityEvaluation } from '../types';

export const INITIAL_QUALITY_EVALUATION: RequirementQualityEvaluation = {
  projectId: 'proj-smartcampus',
  overallScore: 87,
  qualityRating: 'Good',
  evaluatedAt: '2026-08-31T10:30:00.000Z',
  metrics: {
    completeness: 90,
    consistency: 88,
    clarity: 86,
    testability: 89,
    traceability: 92,
    ambiguity: 13
  },
  issues: [
    {
      id: 'iss-001',
      requirementId: 'REQ-F01',
      type: 'ambiguity',
      severity: 'Medium',
      title: 'Ambiguous Offline Caching Recovery Window',
      description: 'Requirement states "syncing upon reconnection" without specifying timeout back-off or batch limit constraints for TimescaleDB synchronization.',
      affectedText: 'Offline caching queues attendance if network connectivity drops, syncing upon reconnection.',
      suggestedFix: 'Offline caching queues up to 10,000 attendance records locally with SQLite encryption, initiating exponential backoff sync (max 500 records/batch) within 3 seconds of network re-establishment.',
      isResolved: false
    },
    {
      id: 'iss-002',
      requirementId: 'REQ-F03',
      type: 'untestability',
      severity: 'High',
      title: 'Untestable Role-Based Time Window Statement',
      description: 'The phrase "with role-based time windows" lacks quantitative operating schedules or curfew boundary rules required for deterministic unit testing.',
      affectedText: 'authenticate and authorize digital student/faculty credentials at campus perimeter gates with role-based time windows.',
      suggestedFix: 'evaluate badge credentials against active RBAC schedule policies (Students: 06:00-22:00, Faculty: 24/7, Security: 24/7) returning 403 Forbidden with AUDIT_LOG event outside authorized hours.',
      isResolved: false
    },
    {
      id: 'iss-003',
      requirementId: 'REQ-F07',
      type: 'incompleteness',
      severity: 'Medium',
      title: 'Missing Idempotency Key Specification for Cafeteria POS',
      description: 'NFC micro-payment transactions do not define UUID idempotency mechanisms to prevent double-charging on duplicate card taps.',
      affectedText: 'contactless NFC tap deducts meal credits in < 250ms.',
      suggestedFix: 'contactless NFC tap generates a client-side UUIDv4 Idempotency-Key in the payment header, preventing duplicate balance deductions within a 60-second cooldown window.',
      isResolved: false
    },
    {
      id: 'iss-004',
      requirementId: 'REQ-F05',
      type: 'consistency',
      severity: 'Low',
      title: 'Collision Metric Precision Definition',
      description: 'Double-booking collision rate specified as 0.00% should explicitly reference hard-constraint validation in the scheduling solver.',
      affectedText: 'Room double-booking collision rate is 0.00%.',
      suggestedFix: 'Constraint satisfaction solver enforces hard non-overlapping invariants across room_id and timeslot_id with Zero permissible collision tolerance.',
      isResolved: false
    }
  ]
};
