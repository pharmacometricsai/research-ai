import { useLiveQuery } from 'dexie-react-hooks';
import type { ProjectItem, Relevance, SearchSource, PubMedArticle, DrugFDAResult, ClinicalTrialResult, UniProtEntry } from '@/types';
import { db, uid } from '@/lib/db';

export function buildItemFromArticle(projectId: string, article: PubMedArticle): Omit<ProjectItem, 'id' | 'created_at'> {
  return {
    project_id: projectId,
    source: 'pubmed',
    external_id: article.pmid,
    title: article.title,
    authors: article.authors,
    url: article.url,
    doi: article.doi || null,
    abstract: article.abstract || null,
    keywords: article.keywords || [],
    publish_date: article.publishDate || null,
    tags: [],
    relevance: 'unrated',
    notes: '',
    metadata: {
      journal: article.journal,
      pdfAvailable: article.pdfAvailable,
      pmcUrl: article.pmcUrl,
      citationCount: article.citationCount,
    },
  };
}

export function buildItemFromDrug(projectId: string, drug: DrugFDAResult): Omit<ProjectItem, 'id' | 'created_at'> {
  return {
    project_id: projectId,
    source: 'drug',
    external_id: drug.application_number,
    title: drug.openfda?.brand_name?.[0] || drug.openfda?.generic_name?.[0] || drug.application_number,
    authors: [drug.sponsor_name],
    url: drug.openfda?.spl_set_id?.[0]
      ? `https://dailymed.nlm.nih.gov/dailymed/lookup.cfm?setid=${drug.openfda.spl_set_id[0]}`
      : null,
    doi: null,
    abstract: drug.label_details?.indications_and_usage?.join('\n\n') || null,
    keywords: drug.label_details?.pharm_class_moa || [],
    publish_date: null,
    tags: [],
    relevance: 'unrated',
    notes: '',
    metadata: {
      generic_name: drug.openfda?.generic_name,
      manufacturer_name: drug.openfda?.manufacturer_name,
      products: drug.products,
      submissions: drug.submissions,
    },
  };
}

export function buildItemFromTrial(projectId: string, trial: ClinicalTrialResult): Omit<ProjectItem, 'id' | 'created_at'> {
  const idMod = trial.protocolSection.identificationModule;
  const statusMod = trial.protocolSection.statusModule;
  const sponsorMod = trial.protocolSection.sponsorCollaboratorsModule;
  const designMod = trial.protocolSection.designModule;
  return {
    project_id: projectId,
    source: 'clinicaltrials',
    external_id: idMod.nctId,
    title: idMod.briefTitle || idMod.officialTitle,
    authors: sponsorMod ? [sponsorMod.leadSponsor.name] : [],
    url: `https://clinicaltrials.gov/study/${idMod.nctId}`,
    doi: null,
    abstract: trial.protocolSection.descriptionModule.briefSummary || null,
    keywords: trial.protocolSection.conditionsModule?.conditions || [],
    publish_date: statusMod.startDateStruct?.date || null,
    tags: [],
    relevance: 'unrated',
    notes: '',
    metadata: {
      overallStatus: statusMod.overallStatus,
      studyType: designMod.studyType,
      phases: designMod.phases,
      enrollment: designMod.enrollmentInfo.count,
    },
  };
}

export function buildItemFromUniProt(projectId: string, entry: UniProtEntry): Omit<ProjectItem, 'id' | 'created_at'> {
  return {
    project_id: projectId,
    source: 'uniprot',
    external_id: entry.primaryAccession,
    title: entry.proteinDescription?.recommendedName?.fullName?.value || entry.uniProtkbId,
    authors: [],
    url: `https://www.uniprot.org/uniprotkb/${entry.primaryAccession}/entry`,
    doi: null,
    abstract: entry.comments?.find((c) => c.commentType === 'FUNCTION')?.texts?.map((t) => t.value).join(' ') || null,
    keywords: [],
    publish_date: null,
    tags: [],
    relevance: 'unrated',
    notes: '',
    metadata: {
      uniProtkbId: entry.uniProtkbId,
      gene: entry.genes?.[0]?.geneName?.value,
      organism: entry.organism?.scientificName,
      sequenceLength: entry.sequence?.length,
      molWeight: entry.sequence?.molWeight,
    },
  };
}

export function useProjectItems(projectId: string | null) {
  const items = useLiveQuery(
    () =>
      projectId
        ? db.projectItems.where('project_id').equals(projectId).reverse().sortBy('created_at')
        : Promise.resolve([] as ProjectItem[]),
    [projectId],
    [] as ProjectItem[]
  );

  const isLoading = items === undefined;

  const isSaved = (source: SearchSource, externalId: string) => {
    return (items || []).some((i) => i.source === source && i.external_id === externalId);
  };

  const addItem = async (item: Omit<ProjectItem, 'id' | 'created_at'>): Promise<ProjectItem | null> => {
    const existing = await db.projectItems
      .where('[project_id+source+external_id]')
      .equals([item.project_id, item.source, item.external_id])
      .first();
    if (existing) return null;
    const full: ProjectItem = { ...item, id: uid(), created_at: new Date().toISOString() };
    await db.projectItems.add(full);
    return full;
  };

  const removeItem = async (id: string): Promise<boolean> => {
    await db.projectItems.delete(id);
    return true;
  };

  const updateItem = async (id: string, updates: { tags?: string[]; relevance?: Relevance; notes?: string }): Promise<boolean> => {
    await db.projectItems.update(id, updates);
    return true;
  };

  return { items: items || [], isLoading, isSaved, addItem, removeItem, updateItem };
}
