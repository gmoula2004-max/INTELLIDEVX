export type TestType = 'Unit' | 'Integration' | 'Validation / E2E' | 'Validation' | 'Security / Auth' | 'Performance' | string;
export type TestStatus = 'Passed' | 'Failed' | 'Pending' | 'Running' | string;
export type TestPriority = 'High' | 'Medium' | 'Low' | string;

export interface TestCase {
  id: string;
  requirementId: string;
  requirementTitle?: string;
  title: string;
  description?: string;
  type?: TestType;
  testType: TestType;
  priority: TestPriority;
  status: TestStatus;
  executionTimeMs?: number;
  preconditions?: string[];
  testSteps?: string[];
  expectedResult: string;
  actualResult?: string;
  automatedScriptSnippet?: string;
  codeSnippet?: string;
  lastRunAt?: string;
}

export interface TestSummary {
  unitTestsCount?: number;
  integrationTestsCount?: number;
  validationTestsCount?: number;
  e2eTestsCount?: number;
  totalTestCases?: number;
  totalTestsCount?: number;
  passedCount: number;
  failedCount: number;
  pendingCount: number;
  codeCoveragePercent: number;
  lastSuiteRunTime?: string;
}

export interface TestEngineeringData {
  projectId: string;
  summary: TestSummary;
  testCases: TestCase[];
  generatedAt?: string;
}
