import type { PubMedArticle, DrugFDAResult, ClinicalTrialResult, UniProtEntry } from '@/types';
import { PubMedDetailPanel } from '@/components/PubMedComponents';
import { DrugDetailPanel } from '@/components/DrugComponents';
import { ClinicalTrialDetailPanel } from '@/components/ClinicalTrialComponents';
import { UniProtDetailPanel } from '@/components/UniProtComponents';

interface Props {
  selectedArticle: PubMedArticle | null;
  selectedDrug: DrugFDAResult | null;
  selectedTrial: ClinicalTrialResult | null;
  selectedUniprotEntry: UniProtEntry | null;
  isDetailLoading: boolean;
  isArticleSaved: boolean;
  onClose: () => void;
  onToggleSave: (article: PubMedArticle) => void;
}

export function SearchDetailPanel({
  selectedArticle,
  selectedDrug,
  selectedTrial,
  selectedUniprotEntry,
  isDetailLoading,
  isArticleSaved,
  onClose,
  onToggleSave,
}: Props) {
  return (
    <div className="w-full lg:w-[40%]">
      <div className="lg:sticky lg:top-6 bg-white border border-slate-200 rounded-xl flex flex-col h-[60vh] lg:h-[calc(100vh-8rem)] overflow-hidden">
        {selectedArticle && (
          <PubMedDetailPanel
            article={selectedArticle}
            isLoading={isDetailLoading}
            isSaved={isArticleSaved}
            onClose={onClose}
            onToggleSave={() => onToggleSave(selectedArticle)}
          />
        )}
        {selectedDrug && (
          <DrugDetailPanel drug={selectedDrug} isLoading={isDetailLoading} onClose={onClose} />
        )}
        {selectedTrial && (
          <ClinicalTrialDetailPanel trial={selectedTrial} onClose={onClose} />
        )}
        {selectedUniprotEntry && (
          <UniProtDetailPanel entry={selectedUniprotEntry} isLoading={isDetailLoading} onClose={onClose} />
        )}
      </div>
    </div>
  );
}
