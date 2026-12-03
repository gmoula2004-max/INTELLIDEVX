export type FieldDataType = 
  | 'UUID' 
  | 'VARCHAR(255)' 
  | 'VARCHAR(100)'
  | 'VARCHAR(64)'
  | 'VARCHAR(50)'
  | 'VARCHAR(32)'
  | 'VARCHAR(16)'
  | 'TEXT' 
  | 'INTEGER' 
  | 'BIGINT' 
  | 'DECIMAL(10,2)' 
  | 'BOOLEAN' 
  | 'TIMESTAMP' 
  | 'TIMESTAMPTZ'
  | 'JSONB' 
  | 'ENUM'
  | string;

export interface EntityField {
  name: string;
  type: FieldDataType;
  isPrimaryKey: boolean;
  isForeignKey: boolean;
  isNullable: boolean;
  isUnique?: boolean;
  references?: {
    table: string;
    field: string;
  };
  description: string;
}

export interface DatabaseRelationship {
  id: string;
  sourceTable: string;
  sourceField: string;
  targetTable: string;
  targetField: string;
  type: '1:1' | '1:N' | 'N:M' | string;
  onDelete: 'CASCADE' | 'SET NULL' | 'RESTRICT' | string;
}

export interface DatabaseEntity {
  id: string;
  name: string;
  tableName: string;
  description: string;
  fields: EntityField[];
  indexes: string[];
  category: 'Core Entity' | 'Transactional' | 'Reference' | 'Log / Audit' | 'System Entity' | 'SDLC Entity' | 'Planning Entity' | 'QA Entity' | 'Academic Entity' | 'IoT Telemetry Entity' | 'Security Entity' | string;
}

export interface DatabaseSummary {
  tablesCount: number;
  relationshipsCount: number;
  primaryKeysCount: number;
  foreignKeysCount: number;
  normalizationLevel: string;
  estimatedStorageInitial: string;
  databaseEngine: string;
}

export interface DatabaseDesignData {
  projectId: string;
  entities: DatabaseEntity[];
  relationships?: DatabaseRelationship[];
  summary: DatabaseSummary;
  sqlSchema: string;
  generatedAt?: string;
}
