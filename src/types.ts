export interface PubMedArticle {
  pmid: string;
  title: string;
  authors: string[];
  journal: string;
  publishDate: string;
  abstract?: string;
  doi?: string;
  pmcid?: string;
  keywords?: string[];
  url: string;
  pdfAvailable?: boolean;
  pmcUrl?: string;
  citationCount?: number;
}

export interface DrugFDAResult {
  application_number: string;
  sponsor_name: string;
  products: {
    product_number: string;
    brand_name: string;
    marketing_status: string;
    active_ingredients: { name: string; strength: string }[];
  }[];
  submissions: {
    submission_type: string;
    submission_number: string;
    submission_status: string;
    submission_status_date: string;
  }[];
  openfda?: {
    brand_name: string[];
    generic_name: string[];
    manufacturer_name: string[];
    spl_set_id: string[];
  };
  label_details?: {
    indications_and_usage?: string[];
    warnings?: string[];
    dosage_and_administration?: string[];
    description?: string[];
    generic_name?: string[];
    manufacturer_name?: string[];
    pharm_class_moa?: string[];
    route?: string[];
  };
}

export interface ClinicalTrialResult {
  protocolSection: {
    identificationModule: {
      nctId: string;
      officialTitle: string;
      briefTitle: string;
    };
    statusModule: {
      overallStatus: string;
      startDateStruct?: { date: string };
    };
    sponsorCollaboratorsModule?: {
      leadSponsor: { name: string };
    };
    conditionsModule?: {
      conditions: string[];
    };
    descriptionModule: {
      briefSummary: string;
    };
    designModule: {
      studyType: string;
      phases?: string[];
      designInfo: {
        interventionModel?: string;
        primaryPurpose?: string;
        maskingInfo?: {
          masking?: string;
        };
      };
      enrollmentInfo: {
        count: number;
      };
    };
    eligibilityModule: {
      eligibilityCriteria: string;
      healthyVolunteers: boolean;
      sex: string;
      minimumAge: string;
      maximumAge: string;
    };
  };
}

export interface UniProtReferenceCitation {
  title: string;
  authors: string[];
  publicationDate: string;
  journalAbbreviation?: string;
  journalName?: string;
  firstPage?: string;
  lastPage?: string;
  volume?: string;
}

export interface UniProtReference {
  citation: UniProtReferenceCitation;
  citationCrossReferences?: {
    database: string;
    id: string;
  }[];
}

export interface UniProtEntry {
  primaryAccession: string;
  uniProtkbId: string;
  proteinDescription?: {
    recommendedName?: {
      fullName?: {
        value: string;
      };
    };
  };
  genes?: {
    geneName?: {
      value: string;
    };
  }[];
  organism?: {
    scientificName: string;
  };
  comments?: {
    commentType: string;
    texts?: { value: string }[];
  }[];
  sequence?: {
    value: string;
    length: number;
    molWeight: number;
  };
  references?: UniProtReference[];
}

export type SearchSource = 'pubmed' | 'drug' | 'clinicaltrials' | 'uniprot';

// ---- Project workspace types ----

export interface Project {
  id: string;
  name: string;
  description: string;
  created_at: string;
  updated_at: string;
}

export interface SearchSet {
  id: string;
  project_id: string;
  name: string;
  source: SearchSource;
  query: string;
  filters: Record<string, unknown>;
  result_count: number;
  created_at: string;
  last_run_at: string | null;
}

export type Relevance = 'high' | 'medium' | 'low' | 'unrated';

export interface ProjectItem {
  id: string;
  project_id: string;
  source: SearchSource;
  external_id: string;
  title: string;
  authors: string[];
  url: string | null;
  doi: string | null;
  abstract: string | null;
  keywords: string[];
  publish_date: string | null;
  tags: string[];
  relevance: Relevance;
  notes: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface ActivityEvent {
  id: string;
  project_id: string;
  event_type: string;
  description: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface SavedArticle extends PubMedArticle {
  id: string;
  created_at: string;
}

export type SearchResult =
  | { source: 'pubmed'; data: PubMedArticle }
  | { source: 'drug'; data: DrugFDAResult }
  | { source: 'clinicaltrials'; data: ClinicalTrialResult }
  | { source: 'uniprot'; data: UniProtEntry };
