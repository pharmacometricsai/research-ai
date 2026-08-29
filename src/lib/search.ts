import type {
  PubMedArticle,
  DrugFDAResult,
  ClinicalTrialResult,
  UniProtEntry,
} from '@/types';

export async function searchPubMed(
  query: string,
  page: number,
  rpp: number,
  sort: string
): Promise<{ articles: PubMedArticle[]; total: number }> {
  const searchUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&term=${encodeURIComponent(query)}&retmax=${rpp}&retstart=${(page - 1) * rpp}&retmode=json&sort=${sort}`;

  const searchRes = await fetch(searchUrl);
  if (!searchRes.ok) throw new Error(`PubMed ESearch failed with status: ${searchRes.status}`);
  const searchData = await searchRes.json();

  const pmids = searchData.esearchresult?.idlist;
  const total = parseInt(searchData.esearchresult?.count || '0', 10);

  if (!pmids || pmids.length === 0) return { articles: [], total };

  const summaryUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?db=pubmed&id=${pmids.join(',')}&retmode=json`;
  const summaryRes = await fetch(summaryUrl);
  if (!summaryRes.ok) throw new Error(`PubMed ESummary failed with status: ${summaryRes.status}`);
  const summaryData = await summaryRes.json();

  const articles: PubMedArticle[] = summaryData.result.uids.map((pmid: string) => {
    const articleData = summaryData.result[pmid];
    const doi = articleData.articleids?.find((id: { idtype: string }) => id.idtype === 'doi')?.value;

    return {
      pmid,
      title: articleData.title,
      authors: (articleData.authors || []).map((a: { name: string }) => a.name),
      journal: articleData.source,
      publishDate: articleData.pubdate,
      url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`,
      doi,
    };
  });

  return { articles, total };
}

export async function fetchPubMedArticleDetails(
  pmid: string
): Promise<{ abstract: string; keywords: string[]; pdfAvailable: boolean; pmcUrl?: string }> {
  const efetchUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pubmed&id=${pmid}&retmode=xml`;
  const efetchRes = await fetch(efetchUrl);
  if (!efetchRes.ok) throw new Error(`PubMed EFetch failed: ${efetchRes.statusText}`);

  const xmlText = await efetchRes.text();
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(xmlText, 'text/xml');
  const articleNode = xmlDoc.querySelector('PubmedArticle');

  const abstractEls = Array.from(articleNode?.querySelectorAll('Abstract > AbstractText') || []);
  const abstract = abstractEls
    .map((el) => {
      const label = el.getAttribute('Label');
      const text = el.textContent || '';
      return label ? `${label.toUpperCase()}\n${text}` : text;
    })
    .join('\n\n');

  const keywords = Array.from(articleNode?.querySelectorAll('MeshHeadingList > MeshHeading > DescriptorName') || [])
    .map((kw) => kw.textContent || '')
    .filter(Boolean);

  const pmcNode = articleNode?.querySelector('PubmedData ArticleIdList ArticleId[IdType="pmc"]');
  const pmcId = pmcNode?.textContent;
  const pdfAvailable = !!pmcId;
  const pmcUrl = pmcId ? `https://www.ncbi.nlm.nih.gov/pmc/articles/${pmcId}/` : undefined;

  return { abstract, keywords, pdfAvailable, pmcUrl };
}

export async function fetchPubMedCitationCount(pmid: string): Promise<number> {
  const elinkUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/elink.fcgi?dbfrom=pubmed&id=${pmid}&linkname=pubmed_pubmed_citedin&retmode=json`;
  const elinkRes = await fetch(elinkUrl);
  if (!elinkRes.ok) return 0;
  const elinkData = await elinkRes.json();
  return elinkData.linksets?.[0]?.linksetdbs?.[0]?.links?.length ?? 0;
}

export async function searchDrugsFda(
  query: string,
  page: number,
  rpp: number
): Promise<{ drugs: DrugFDAResult[]; total: number }> {
  const skip = (page - 1) * rpp;
  const searchFields = ['openfda.brand_name', 'openfda.generic_name', 'sponsor_name', 'products.active_ingredients.name'];
  const escapedQuery = query.replace(/"/g, '\\"');
  const luceneQuery = searchFields.map((field) => `${field}:"${escapedQuery}"`).join(' OR ');
  const searchUrl = `https://api.fda.gov/drug/drugsfda.json?search=${encodeURIComponent(luceneQuery)}&limit=${rpp}&skip=${skip}`;

  const searchRes = await fetch(searchUrl);
  if (!searchRes.ok) throw new Error(`Drugs@FDA search failed with status: ${searchRes.status}`);
  const searchData = await searchRes.json();

  const results = searchData.results;
  const total = searchData.meta.results.total;

  return { drugs: results || [], total };
}

export async function fetchDrugLabelDetails(drugName: string): Promise<Partial<DrugFDAResult>> {
  const labelUrl = `https://api.fda.gov/drug/label.json?search=clinical_pharmacology:${encodeURIComponent(drugName)}`;
  const labelRes = await fetch(labelUrl);
  if (!labelRes.ok) throw new Error(`FDA Label API failed: ${labelRes.statusText}`);

  const labelData = await labelRes.json();
  const labelResult = labelData.results?.[0];
  if (!labelResult) throw new Error('Label details not found using clinical pharmacology search.');

  return {
    label_details: {
      indications_and_usage: labelResult.indications_and_usage,
      warnings: labelResult.warnings,
      dosage_and_administration: labelResult.dosage_and_administration,
      description: labelResult.description,
      generic_name: labelResult.openfda?.generic_name,
      manufacturer_name: labelResult.openfda?.manufacturer_name,
      pharm_class_moa: labelResult.pharm_class_moa,
      route: labelResult.openfda?.route,
    },
  };
}

export async function searchClinicalTrials(
  query: string,
  page: number,
  rpp: number,
  pageToken?: string
): Promise<{ trials: ClinicalTrialResult[]; total: number; nextPageToken?: string }> {
  let searchUrl = `https://clinicaltrials.gov/api/v2/studies?query.term=${encodeURIComponent(query)}&pageSize=${rpp}`;
  if (pageToken) {
    searchUrl += `&pageToken=${pageToken}`;
  }

  const searchRes = await fetch(searchUrl);
  if (!searchRes.ok) throw new Error(`ClinicalTrials.gov search failed: ${searchRes.statusText}`);
  const searchData = await searchRes.json();

  const results = searchData.studies;
  const total = searchData.totalCount;
  const nextPageToken = searchData.nextPageToken;

  return { trials: results || [], total, nextPageToken };
}

export async function searchUniProt(
  query: string,
  page: number,
  rpp: number
): Promise<{ entries: UniProtEntry[]; total: number }> {
  const offset = (page - 1) * rpp;
  const searchUrl = `https://rest.uniprot.org/uniprotkb/search?query=${encodeURIComponent(query)}&size=${rpp}&offset=${offset}`;

  const searchRes = await fetch(searchUrl);
  if (!searchRes.ok) throw new Error(`UniProt search failed: ${searchRes.statusText}`);
  const total = parseInt(searchRes.headers.get('x-total-results') || '0', 10);
  const searchData = await searchRes.json();

  const results = searchData.results;
  return { entries: results || [], total };
}

export async function fetchUniProtEntryDetails(accession: string): Promise<UniProtEntry> {
  const response = await fetch(`https://rest.uniprot.org/uniprotkb/${accession}.json`);
  if (!response.ok) throw new Error(`UniProt details fetch failed: ${response.statusText}`);
  return response.json();
}
