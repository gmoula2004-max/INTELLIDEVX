export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';

export interface ApiParameter {
  name: string;
  in: 'path' | 'query' | 'header' | 'body' | string;
  type: string;
  required: boolean;
  description: string;
  example?: string;
  schema?: Record<string, unknown>;
}

export interface ApiResponse {
  statusCode: number;
  description: string;
  schemaSample?: string;
  exampleBody?: string;
}

export interface ApiEndpoint {
  id: string;
  method: HttpMethod;
  path: string;
  tag?: string;
  tags?: string[];
  summary: string;
  description: string;
  requiresAuth?: boolean;
  authRequired?: boolean;
  roleRequired?: string[];
  authType?: 'Bearer JWT' | 'API Key' | 'OAuth2' | string;
  rateLimit?: string;
  parameters: ApiParameter[];
  requestBody?: {
    contentType: string;
    required: boolean;
    schemaDescription?: string;
    example: string;
  } | null;
  requestBodySample?: string;
  responses: ApiResponse[];
  linkedRequirementId?: string;
}

export interface ApiDesignData {
  projectId: string;
  baseUrl?: string;
  version?: string;
  summary?: {
    totalEndpoints: number;
    securedEndpoints: number;
    openApiVersion: string;
    authType: string;
    baseUrl: string;
  };
  endpoints: ApiEndpoint[];
  openApiSpecJson?: string;
  generatedAt?: string;
}
