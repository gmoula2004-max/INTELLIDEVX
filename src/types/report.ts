export type ReportType = 
  | 'SRS' 
  | 'Requirement Quality' 
  | 'Architecture' 
  | 'Database' 
  | 'API Documentation' 
  | 'Testing' 
  | 'Project Plan'
  | string;

export interface ReportSection {
  id?: string;
  heading: string;
  content: string;
  subsections?: { title: string; body: string }[];
}

export interface Report {
  id: string;
  title: string;
  subtitle: string;
  type?: ReportType;
  category?: string;
  fileFormat: 'PDF' | 'Markdown' | 'OpenAPI JSON' | 'SQL' | string;
  fileSizeBytes: string;
  status: 'Draft' | 'Published' | 'Generating' | 'Ready' | string;
  authorAgent: string;
  version: string;
  summary: string;
  sections: ReportSection[];
  tags?: string[];
  createdAt: string;
}
