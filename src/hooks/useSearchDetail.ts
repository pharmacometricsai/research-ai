import { useState, useCallback } from 'react';
import type { PubMedArticle, DrugFDAResult, ClinicalTrialResult, UniProtEntry } from '@/types';
import {
  fetchPubMedArticleDetails,
  fetchPubMedCitationCount,
  fetchDrugLabelDetails,
  fetchUniProtEntryDetails,
} from '@/lib/search';

export function useSearchDetail(onToggleSave: (article: PubMedArticle) => void) {
  const [selectedArticle, setSelectedArticle] = useState<PubMedArticle | null>(null);
  const [selectedDrug, setSelectedDrug] = useState<DrugFDAResult | null>(null);
  const [selectedTrial, setSelectedTrial] = useState<ClinicalTrialResult | null>(null);
  const [selectedUniprotEntry, setSelectedUniprotEntry] = useState<UniProtEntry | null>(null);
  const [isDetailLoading, setIsDetailLoading] = useState(false);

  const handleArticleSelect = useCallback(async (article: PubMedArticle) => {
    if (selectedArticle?.pmid === article.pmid && selectedArticle.abstract) return;
    setSelectedArticle(article);
    setSelectedDrug(null);
    setSelectedTrial(null);
    setSelectedUniprotEntry(null);
    setIsDetailLoading(true);
    try {
      const { abstract, keywords, pdfAvailable, pmcUrl } = await fetchPubMedArticleDetails(article.pmid);
      const fullArticleData: PubMedArticle = { ...article, abstract, keywords, pdfAvailable, pmcUrl, citationCount: 0 };
      setSelectedArticle(fullArticleData);
      setIsDetailLoading(false);
      try {
        const citationCount = await fetchPubMedCitationCount(article.pmid);
        setSelectedArticle((prev) => (prev ? { ...prev, citationCount } : null));
      } catch {
        console.warn('Could not fetch citation count');
      }
    } catch (err) {
      console.error('Failed to fetch article details', err);
      setSelectedArticle((prev) => (prev ? { ...prev, abstract: 'Failed to load abstract.', pdfAvailable: false, citationCount: 0 } : null));
      setIsDetailLoading(false);
    }
  }, [selectedArticle]);

  const handleDrugSelect = useCallback(async (drug: DrugFDAResult) => {
    if (selectedDrug?.application_number === drug.application_number && selectedDrug.label_details) return;
    setSelectedDrug(drug);
    setSelectedArticle(null);
    setSelectedTrial(null);
    setSelectedUniprotEntry(null);
    setIsDetailLoading(true);
    try {
      const drugName = drug.openfda?.brand_name?.[0] || drug.openfda?.generic_name?.[0];
      if (!drugName) throw new Error('No brand or generic name available.');
      const labelDetails = await fetchDrugLabelDetails(drugName);
      setSelectedDrug((prev) => (prev ? { ...prev, label_details: labelDetails.label_details } : null));
    } catch (err) {
      console.error('Failed to fetch drug label', err);
      setSelectedDrug((prev) => (prev ? { ...prev, label_details: { description: [`Failed to load: ${err instanceof Error ? err.message : 'Unknown error'}`] } } : null));
    } finally {
      setIsDetailLoading(false);
    }
  }, [selectedDrug]);

  const handleTrialSelect = useCallback((trial: ClinicalTrialResult) => {
    setSelectedTrial(trial);
    setSelectedArticle(null);
    setSelectedDrug(null);
    setSelectedUniprotEntry(null);
  }, []);

  const handleUniprotSelect = useCallback(async (entry: UniProtEntry) => {
    if (selectedUniprotEntry?.primaryAccession === entry.primaryAccession && selectedUniprotEntry.sequence) return;
    setSelectedUniprotEntry(entry);
    setSelectedArticle(null);
    setSelectedDrug(null);
    setSelectedTrial(null);
    setIsDetailLoading(true);
    try {
      const fullEntryData = await fetchUniProtEntryDetails(entry.primaryAccession);
      setSelectedUniprotEntry((prev) => ({ ...prev, ...fullEntryData }));
    } catch (err) {
      console.error('Failed to fetch UniProt details', err);
      setSelectedUniprotEntry((prev) => (prev ? { ...prev, sequence: { value: `Error: ${err instanceof Error ? err.message : 'Unknown'}`, length: 0, molWeight: 0 } } : null));
    } finally {
      setIsDetailLoading(false);
    }
  }, [selectedUniprotEntry]);

  const handleCloseDetail = useCallback(() => {
    setSelectedArticle(null);
    setSelectedDrug(null);
    setSelectedTrial(null);
    setSelectedUniprotEntry(null);
  }, []);

  const handleToggleSave = useCallback(
    async (article: PubMedArticle) => {
      try {
        await onToggleSave(article);
      } catch (err) {
        console.error('Failed to toggle save:', err);
      }
    },
    [onToggleSave]
  );

  const anySelection = selectedArticle || selectedDrug || selectedTrial || selectedUniprotEntry;

  return {
    selectedArticle,
    selectedDrug,
    selectedTrial,
    selectedUniprotEntry,
    isDetailLoading,
    anySelection,
    handleArticleSelect,
    handleDrugSelect,
    handleTrialSelect,
    handleUniprotSelect,
    handleCloseDetail,
    handleToggleSave,
  };
}
