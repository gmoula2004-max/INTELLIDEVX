import { DatabaseDesignData } from '../types';

export const INITIAL_DATABASE_DESIGN: DatabaseDesignData = {
  projectId: 'proj-smartcampus',
  summary: {
    tablesCount: 9,
    relationshipsCount: 12,
    primaryKeysCount: 9,
    foreignKeysCount: 14,
    normalizationLevel: '3NF Compliant',
    estimatedStorageInitial: '65 GB / academic year',
    databaseEngine: 'PostgreSQL 18 (Relational ACID + TimescaleDB Extension)'
  },
  entities: [
    {
      id: 'tbl-users',
      name: 'User',
      tableName: 'users',
      description: 'Unified account entity for Students, Faculty Professors, Deans, Security Personnel, and System Admins.',
      category: 'Core Entity',
      fields: [
        { name: 'id', type: 'UUID', isPrimaryKey: true, isForeignKey: false, isNullable: false, isUnique: true, description: 'Unique user identifier' },
        { name: 'email', type: 'VARCHAR(255)', isPrimaryKey: false, isForeignKey: false, isNullable: false, isUnique: true, description: 'University email address for authentication' },
        { name: 'password_hash', type: 'VARCHAR(255)', isPrimaryKey: false, isForeignKey: false, isNullable: false, description: 'Argon2id cryptographic salted password hash' },
        { name: 'full_name', type: 'VARCHAR(255)', isPrimaryKey: false, isForeignKey: false, isNullable: false, description: 'Official legal name' },
        { name: 'role', type: 'ENUM', isPrimaryKey: false, isForeignKey: false, isNullable: false, description: 'STUDENT | FACULTY | DEAN | SECURITY | ADMIN' },
        { name: 'rfid_badge_uid', type: 'VARCHAR(64)', isPrimaryKey: false, isForeignKey: false, isNullable: true, isUnique: true, description: 'Hardware RFID NFC card identifier' },
        { name: 'is_active', type: 'BOOLEAN', isPrimaryKey: false, isForeignKey: false, isNullable: false, description: 'Active enrollment or employment status' },
        { name: 'created_at', type: 'TIMESTAMPTZ', isPrimaryKey: false, isForeignKey: false, isNullable: false, description: 'Record creation timestamp' }
      ],
      indexes: ['users_email_idx', 'users_rfid_idx', 'users_role_idx']
    },
    {
      id: 'tbl-projects',
      name: 'Project',
      tableName: 'projects',
      description: 'Multi-agent software engineering workspace projects and research initiative containers.',
      category: 'System Entity',
      fields: [
        { name: 'id', type: 'UUID', isPrimaryKey: true, isForeignKey: false, isNullable: false, isUnique: true, description: 'Primary project key' },
        { name: 'name', type: 'VARCHAR(255)', isPrimaryKey: false, isForeignKey: false, isNullable: false, description: 'Project title' },
        { name: 'code', type: 'VARCHAR(32)', isPrimaryKey: false, isForeignKey: false, isNullable: false, isUnique: true, description: 'Project code key (e.g. SCMS)' },
        { name: 'owner_id', type: 'UUID', isPrimaryKey: false, isForeignKey: true, isNullable: false, references: { table: 'users', field: 'id' }, description: 'FK to owning user' },
        { name: 'domain', type: 'VARCHAR(100)', isPrimaryKey: false, isForeignKey: false, isNullable: false, description: 'Target business domain' },
        { name: 'quality_score', type: 'INTEGER', isPrimaryKey: false, isForeignKey: false, isNullable: false, description: 'Aggregated requirement quality score (0-100)' },
        { name: 'status', type: 'VARCHAR(50)', isPrimaryKey: false, isForeignKey: false, isNullable: false, description: 'ACTIVE | IN_REVIEW | ARCHIVED' },
        { name: 'created_at', type: 'TIMESTAMPTZ', isPrimaryKey: false, isForeignKey: false, isNullable: false, description: 'Creation timestamp' }
      ],
      indexes: ['projects_code_idx', 'projects_owner_idx']
    },
    {
      id: 'tbl-requirements',
      name: 'Requirement',
      tableName: 'requirements',
      description: 'Structured software and system requirements extracted and verified by AI agents.',
      category: 'SDLC Entity',
      fields: [
        { name: 'id', type: 'UUID', isPrimaryKey: true, isForeignKey: false, isNullable: false, isUnique: true, description: 'Requirement primary key' },
        { name: 'project_id', type: 'UUID', isPrimaryKey: false, isForeignKey: true, isNullable: false, references: { table: 'projects', field: 'id' }, description: 'FK linking to project' },
        { name: 'req_code', type: 'VARCHAR(32)', isPrimaryKey: false, isForeignKey: false, isNullable: false, description: 'Code identifier (e.g. REQ-F01)' },
        { name: 'title', type: 'VARCHAR(255)', isPrimaryKey: false, isForeignKey: false, isNullable: false, description: 'Requirement short title' },
        { name: 'statement', type: 'TEXT', isPrimaryKey: false, isForeignKey: false, isNullable: false, description: 'Formal IEEE requirement statement' },
        { name: 'priority', type: 'VARCHAR(32)', isPrimaryKey: false, isForeignKey: false, isNullable: false, description: 'HIGH | MEDIUM | LOW' },
        { name: 'quality_rating', type: 'INTEGER', isPrimaryKey: false, isForeignKey: false, isNullable: false, description: 'Quality score percentage' },
        { name: 'status', type: 'VARCHAR(32)', isPrimaryKey: false, isForeignKey: false, isNullable: false, description: 'APPROVED | PENDING | REJECTED' }
      ],
      indexes: ['requirements_project_idx', 'requirements_code_idx']
    },
    {
      id: 'tbl-tasks',
      name: 'Task',
      tableName: 'tasks',
      description: 'Agile development and operational tasks assigned to engineering team and autonomous agents.',
      category: 'Planning Entity',
      fields: [
        { name: 'id', type: 'UUID', isPrimaryKey: true, isForeignKey: false, isNullable: false, isUnique: true, description: 'Task primary key' },
        { name: 'project_id', type: 'UUID', isPrimaryKey: false, isForeignKey: true, isNullable: false, references: { table: 'projects', field: 'id' }, description: 'FK to project' },
        { name: 'requirement_id', type: 'UUID', isPrimaryKey: false, isForeignKey: true, isNullable: true, references: { table: 'requirements', field: 'id' }, description: 'FK to parent requirement' },
        { name: 'title', type: 'VARCHAR(255)', isPrimaryKey: false, isForeignKey: false, isNullable: false, description: 'Task title' },
        { name: 'assignee_agent', type: 'VARCHAR(100)', isPrimaryKey: false, isForeignKey: false, isNullable: false, description: 'Agent or engineer assigned' },
        { name: 'story_points', type: 'INTEGER', isPrimaryKey: false, isForeignKey: false, isNullable: false, description: 'Fibonacci estimation points' },
        { name: 'status', type: 'VARCHAR(32)', isPrimaryKey: false, isForeignKey: false, isNullable: false, description: 'BACKLOG | IN_PROGRESS | IN_REVIEW | DONE' }
      ],
      indexes: ['tasks_project_idx', 'tasks_req_idx', 'tasks_status_idx']
    },
    {
      id: 'tbl-testcases',
      name: 'TestCase',
      tableName: 'test_cases',
      description: 'Test-case specifications and deterministic validation rules generated by the QA Engine.',
      category: 'QA Entity',
      fields: [
        { name: 'id', type: 'UUID', isPrimaryKey: true, isForeignKey: false, isNullable: false, isUnique: true, description: 'Test case primary key' },
        { name: 'requirement_id', type: 'UUID', isPrimaryKey: false, isForeignKey: true, isNullable: false, references: { table: 'requirements', field: 'id' }, description: 'FK linking to verified requirement' },
        { name: 'test_code', type: 'VARCHAR(32)', isPrimaryKey: false, isForeignKey: false, isNullable: false, description: 'Test identifier (e.g. TC-001)' },
        { name: 'title', type: 'VARCHAR(255)', isPrimaryKey: false, isForeignKey: false, isNullable: false, description: 'Test objective' },
        { name: 'test_type', type: 'VARCHAR(50)', isPrimaryKey: false, isForeignKey: false, isNullable: false, description: 'UNIT | INTEGRATION | VALIDATION | SECURITY' },
        { name: 'expected_result', type: 'TEXT', isPrimaryKey: false, isForeignKey: false, isNullable: false, description: 'Expected outcome' },
        { name: 'status', type: 'VARCHAR(32)', isPrimaryKey: false, isForeignKey: false, isNullable: false, description: 'PASSED | FAILED | PENDING' }
      ],
      indexes: ['testcases_req_idx', 'testcases_status_idx']
    },
    {
      id: 'tbl-artifacts',
      name: 'Artifact',
      tableName: 'artifacts',
      description: 'Formal SDLC specifications, OpenAPI files, SQL DDLs, and SRS reports.',
      category: 'SDLC Entity',
      fields: [
        { name: 'id', type: 'UUID', isPrimaryKey: true, isForeignKey: false, isNullable: false, isUnique: true, description: 'Artifact primary key' },
        { name: 'project_id', type: 'UUID', isPrimaryKey: false, isForeignKey: true, isNullable: false, references: { table: 'projects', field: 'id' }, description: 'FK linking to project' },
        { name: 'title', type: 'VARCHAR(255)', isPrimaryKey: false, isForeignKey: false, isNullable: false, description: 'Artifact document title' },
        { name: 'artifact_type', type: 'VARCHAR(50)', isPrimaryKey: false, isForeignKey: false, isNullable: false, description: 'SRS | ARCH_SPEC | ERD | OPENAPI | TEST_PLAN' },
        { name: 'format', type: 'VARCHAR(32)', isPrimaryKey: false, isForeignKey: false, isNullable: false, description: 'MARKDOWN | JSON | SQL | YAML | PDF' },
        { name: 'version', type: 'VARCHAR(32)', isPrimaryKey: false, isForeignKey: false, isNullable: false, description: 'Document semantic version' },
        { name: 'author_agent', type: 'VARCHAR(100)', isPrimaryKey: false, isForeignKey: false, isNullable: false, description: 'Generating agent name' }
      ],
      indexes: ['artifacts_project_idx', 'artifacts_type_idx']
    },
    {
      id: 'tbl-courses',
      name: 'Course',
      tableName: 'courses',
      description: 'Academic course curriculum catalogs, credits, prerequisite rules, and assigned department.',
      category: 'Academic Entity',
      fields: [
        { name: 'id', type: 'UUID', isPrimaryKey: true, isForeignKey: false, isNullable: false, isUnique: true, description: 'Course primary key' },
        { name: 'course_code', type: 'VARCHAR(32)', isPrimaryKey: false, isForeignKey: false, isNullable: false, isUnique: true, description: 'Code (e.g. CS401)' },
        { name: 'title', type: 'VARCHAR(255)', isPrimaryKey: false, isForeignKey: false, isNullable: false, description: 'Course title' },
        { name: 'credits', type: 'INTEGER', isPrimaryKey: false, isForeignKey: false, isNullable: false, description: 'Academic credit value (3-4)' },
        { name: 'department', type: 'VARCHAR(100)', isPrimaryKey: false, isForeignKey: false, isNullable: false, description: 'Computer Science, Electrical, etc.' },
        { name: 'capacity', type: 'INTEGER', isPrimaryKey: false, isForeignKey: false, isNullable: false, description: 'Maximum student seat quota' },
        { name: 'enrolled_count', type: 'INTEGER', isPrimaryKey: false, isForeignKey: false, isNullable: false, description: 'Active enrolled count' }
      ],
      indexes: ['courses_code_idx', 'courses_dept_idx']
    },
    {
      id: 'tbl-attendance',
      name: 'AttendanceRecord',
      tableName: 'attendance_records',
      description: 'Time-series sensor telemetry logging student presence via RFID desk sensors and facial kiosks.',
      category: 'IoT Telemetry Entity',
      fields: [
        { name: 'id', type: 'UUID', isPrimaryKey: true, isForeignKey: false, isNullable: false, isUnique: true, description: 'Attendance event primary key' },
        { name: 'user_id', type: 'UUID', isPrimaryKey: false, isForeignKey: true, isNullable: false, references: { table: 'users', field: 'id' }, description: 'FK to student' },
        { name: 'course_id', type: 'UUID', isPrimaryKey: false, isForeignKey: true, isNullable: false, references: { table: 'courses', field: 'id' }, description: 'FK to lecture course' },
        { name: 'timestamp', type: 'TIMESTAMPTZ', isPrimaryKey: false, isForeignKey: false, isNullable: false, description: 'Precise scan timestamp' },
        { name: 'scanner_id', type: 'VARCHAR(64)', isPrimaryKey: false, isForeignKey: false, isNullable: false, description: 'Physical classroom RFID scanner ID' },
        { name: 'verification_status', type: 'VARCHAR(32)', isPrimaryKey: false, isForeignKey: false, isNullable: false, description: 'VERIFIED | FLAGGED | MANUAL_OVERRIDE' }
      ],
      indexes: ['attendance_user_idx', 'attendance_course_idx', 'attendance_time_idx']
    },
    {
      id: 'tbl-gateaccess',
      name: 'GateAccessLog',
      tableName: 'gate_access_logs',
      description: 'Physical perimeter barrier turnstile telemetry logs with cryptographic credential verification.',
      category: 'Security Entity',
      fields: [
        { name: 'id', type: 'UUID', isPrimaryKey: true, isForeignKey: false, isNullable: false, isUnique: true, description: 'Access log primary key' },
        { name: 'user_id', type: 'UUID', isPrimaryKey: false, isForeignKey: true, isNullable: false, references: { table: 'users', field: 'id' }, description: 'FK to authenticated cardholder' },
        { name: 'gate_identifier', type: 'VARCHAR(64)', isPrimaryKey: false, isForeignKey: false, isNullable: false, description: 'Main Gate A, North Turnstile 3, etc.' },
        { name: 'access_direction', type: 'VARCHAR(16)', isPrimaryKey: false, isForeignKey: false, isNullable: false, description: 'ENTRY | EXIT' },
        { name: 'is_authorized', type: 'BOOLEAN', isPrimaryKey: false, isForeignKey: false, isNullable: false, description: 'Whether barrier unlocked' },
        { name: 'timestamp', type: 'TIMESTAMPTZ', isPrimaryKey: false, isForeignKey: false, isNullable: false, description: 'Access timestamp' }
      ],
      indexes: ['gateaccess_user_idx', 'gateaccess_gate_idx', 'gateaccess_time_idx']
    }
  ],
  sqlSchema: `-- IntelliDevX Database Design Agent (Nova - Simulated)
-- Target Engine: PostgreSQL 18 + TimescaleDB Extension
-- Schema Version: 2.4.0 (3NF Relational Model)
-- Project: Smart Campus Management System (SCMS)

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "timescaledb";

-- 1. Users Table (Core Identity & RBAC)
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    role VARCHAR(32) NOT NULL CHECK (role IN ('STUDENT', 'FACULTY', 'DEAN', 'SECURITY', 'ADMIN')),
    rfid_badge_uid VARCHAR(64) UNIQUE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Projects Table (Workspaces)
CREATE TABLE projects (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    code VARCHAR(32) NOT NULL UNIQUE,
    owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    domain VARCHAR(100) NOT NULL,
    quality_score INTEGER NOT NULL DEFAULT 85 CHECK (quality_score BETWEEN 0 AND 100),
    status VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Requirements Table (Software Specifications)
CREATE TABLE requirements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    req_code VARCHAR(32) NOT NULL,
    title VARCHAR(255) NOT NULL,
    statement TEXT NOT NULL,
    priority VARCHAR(32) NOT NULL DEFAULT 'HIGH',
    quality_rating INTEGER NOT NULL DEFAULT 90,
    status VARCHAR(32) NOT NULL DEFAULT 'APPROVED',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Tasks Table (Agile Work Breakdown)
CREATE TABLE tasks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    requirement_id UUID REFERENCES requirements(id) ON DELETE SET NULL,
    title VARCHAR(255) NOT NULL,
    assignee_agent VARCHAR(100) NOT NULL,
    story_points INTEGER NOT NULL DEFAULT 5,
    status VARCHAR(32) NOT NULL DEFAULT 'BACKLOG',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Test Cases Table (Automated QA Matrix)
CREATE TABLE test_cases (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    requirement_id UUID NOT NULL REFERENCES requirements(id) ON DELETE CASCADE,
    test_code VARCHAR(32) NOT NULL,
    title VARCHAR(255) NOT NULL,
    test_type VARCHAR(50) NOT NULL,
    expected_result TEXT NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'PASSED',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Artifacts Table (Generated IEEE / SDLC Documents)
CREATE TABLE artifacts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    artifact_type VARCHAR(50) NOT NULL,
    format VARCHAR(32) NOT NULL DEFAULT 'MARKDOWN',
    version VARCHAR(32) NOT NULL DEFAULT '1.0.0',
    author_agent VARCHAR(100) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Courses Table (Curriculum & Academic Catalog)
CREATE TABLE courses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    course_code VARCHAR(32) NOT NULL UNIQUE,
    title VARCHAR(255) NOT NULL,
    credits INTEGER NOT NULL DEFAULT 3,
    department VARCHAR(100) NOT NULL,
    capacity INTEGER NOT NULL DEFAULT 60,
    enrolled_count INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Attendance Records Table (IoT Hyper-Table)
CREATE TABLE attendance_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    scanner_id VARCHAR(64) NOT NULL,
    verification_status VARCHAR(32) NOT NULL DEFAULT 'VERIFIED'
);
SELECT create_hypertable('attendance_records', 'timestamp', if_not_exists => TRUE);

-- 9. Gate Access Logs Table (Perimeter Turnstile Access)
CREATE TABLE gate_access_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    gate_identifier VARCHAR(64) NOT NULL,
    access_direction VARCHAR(16) NOT NULL CHECK (access_direction IN ('ENTRY', 'EXIT')),
    is_authorized BOOLEAN NOT NULL DEFAULT TRUE,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
SELECT create_hypertable('gate_access_logs', 'timestamp', if_not_exists => TRUE);

-- Optimized Performance Indexes
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_rfid ON users(rfid_badge_uid);
CREATE INDEX idx_requirements_project ON requirements(project_id);
CREATE INDEX idx_tasks_project ON tasks(project_id);
CREATE INDEX idx_testcases_req ON test_cases(requirement_id);
CREATE INDEX idx_artifacts_project ON artifacts(project_id);
CREATE INDEX idx_attendance_user ON attendance_records(user_id, timestamp DESC);
CREATE INDEX idx_gateaccess_user ON gate_access_logs(user_id, timestamp DESC);`
};
