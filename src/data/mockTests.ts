import { TestEngineeringData } from '../types';

export const INITIAL_TEST_ENGINEERING: TestEngineeringData = {
  projectId: 'proj-smartcampus',
  summary: {
    totalTestCases: 32,
    passedCount: 29,
    failedCount: 1,
    pendingCount: 2,
    codeCoveragePercent: 82,
    unitTestsCount: 16,
    integrationTestsCount: 10,
    e2eTestsCount: 6
  },
  testCases: [
    {
      id: 'TC-001',
      requirementId: 'REQ-F01',
      title: 'Verify RFID Ingress Scan Latency Under 300ms',
      testType: 'Unit',
      priority: 'High',
      status: 'Passed',
      description: 'Simulates 500 concurrent UHF RFID card scans and asserts telemetry payload is committed to TimescaleDB in < 300ms.',
      expectedResult: 'HTTP 200 OK returned with { status: "VERIFIED", latencyMs <= 300 }',
      codeSnippet: `it('should record RFID badge attendance in < 300ms', async () => {
  const start = performance.now();
  const res = await request(app)
    .post('/api/attendance/rfid-scan')
    .set('Authorization', \`Bearer \${token}\`)
    .send({ scannerId: 'SCANNER-4B', badgeUid: 'A8-9F-34-12-EC-09', courseId: 'CS401' });
  const latency = performance.now() - start;
  expect(res.status).toBe(200);
  expect(latency).toBeLessThan(300);
  expect(res.body.status).toBe('VERIFIED');
});`
    },
    {
      id: 'TC-002',
      requirementId: 'REQ-F02',
      title: 'Validate Prerequisite Course Dependency Graph Enforcement',
      testType: 'Unit',
      priority: 'High',
      status: 'Passed',
      description: 'Asserts student without CS201 Data Structures cannot register for CS401 Advanced Distributed Systems.',
      expectedResult: 'HTTP 422 Unprocessable Entity with error code PREREQUISITE_NOT_MET',
      codeSnippet: `it('should reject enrollment if prerequisite course is missing', async () => {
  const res = await request(app)
    .post('/api/enrollment/register')
    .send({ studentId: 'STU-1002', courseCode: 'CS401' });
  expect(res.status).toBe(422);
  expect(res.body.error).toBe('PREREQUISITE_NOT_MET');
});`
    },
    {
      id: 'TC-003',
      requirementId: 'REQ-F03',
      title: 'Assert Unauthorized Gate Tap Triggers Security Event',
      testType: 'Integration',
      priority: 'High',
      status: 'Passed',
      description: 'Tests that revoked or unassigned student badge at perimeter gate logs 403 and produces an alert to security Kafka topic.',
      expectedResult: 'Kafka topic "security.gate.breach" receives serialized telemetry record within 100ms.',
      codeSnippet: `it('should produce breach alert on invalid badge tap', async () => {
  const res = await request(gateway)
    .post('/api/gate/tap')
    .send({ badgeUid: 'REVOKED-UID-999', gateId: 'GATE-NORTH' });
  expect(res.status).toBe(403);
  const message = await kafkaConsumer.readNext('security.gate.breach');
  expect(message.badgeUid).toBe('REVOKED-UID-999');
});`
    },
    {
      id: 'TC-004',
      requirementId: 'REQ-F04',
      title: 'Gradebook CGPA Bell-Curve Calculation Accuracy',
      testType: 'Unit',
      priority: 'Medium',
      status: 'Passed',
      description: 'Verifies weighted 4.0 scale calculation across mid-term (30%), assignments (20%), and final examination (50%).',
      expectedResult: 'Calculated CGPA matches IEEE 754 precision formula without rounding bias.',
      codeSnippet: `it('should compute weighted GPA correctly', () => {
  const grades = [{ weight: 0.3, score: 90 }, { weight: 0.2, score: 85 }, { weight: 0.5, score: 94 }];
  const finalScore = calculateWeightedGPA(grades);
  expect(finalScore).toBeCloseTo(91.0, 2);
});`
    },
    {
      id: 'TC-005',
      requirementId: 'REQ-F07',
      title: 'Cafeteria Micro-Payment Idempotency Under Rapid Double-Tap',
      testType: 'Validation',
      priority: 'High',
      status: 'Failed',
      description: 'Simulates two rapid NFC card taps within 200ms with identical client idempotency key to test deduplication.',
      expectedResult: 'First tap returns 200 OK, second tap returns 200 with cached response and zero duplicate deduction.',
      codeSnippet: `it('should ignore duplicate NFC tap within 200ms', async () => {
  const key = uuidv4();
  const [req1, req2] = await Promise.all([
    sendNfcTap(key, 5.50),
    sendNfcTap(key, 5.50)
  ]);
  expect(req1.status).toBe(200);
  expect(req2.status).toBe(200);
  const balance = await getStudentBalance('STU-1001');
  expect(balance).toBe(44.50); // initial 50.00 - 5.50
});`
    },
    {
      id: 'TC-006',
      requirementId: 'REQ-F05',
      title: 'Dynamic Timetable Constraint Solver Zero-Collision Validation',
      testType: 'Validation',
      priority: 'Medium',
      status: 'Pending',
      description: 'Runs constraint solver across 120 course sections and validates room and faculty non-overlapping invariants.',
      expectedResult: 'Solver completes in < 60s with 0 hard constraint collisions.',
      codeSnippet: `it('should generate collision-free timetable', async () => {
  const schedule = await solver.solveSemesterSchedule(mockFaculty, mockRooms);
  expect(schedule.collisions).toHaveLength(0);
});`
    }
  ]
};
