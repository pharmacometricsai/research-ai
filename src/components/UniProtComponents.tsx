import { X, ExternalLink, Dna, TestTube } from 'lucide-react';
import type { UniProtEntry } from '@/types';

interface DetailProps {
  entry: UniProtEntry;
  isLoading: boolean;
  onClose: () => void;
}

export function UniProtDetailPanel({ entry, isLoading, onClose }: DetailProps) {
  return (
    <>
      <div className="p-4 border-b border-gray-200 flex justify-between items-start">
        <h3 className="text-base font-semibold text-gray-900 pr-4 leading-tight">
          {entry.proteinDescription?.recommendedName?.fullName?.value || entry.uniProtkbId}
        </h3>
        <div className="flex items-center space-x-1 flex-shrink-0 ml-2">
          <a
            href={`https://www.uniprot.org/uniprotkb/${entry.primaryAccession}/entry`}
            target="_blank"
            rel="noopener noreferrer"
            className="p-1.5 text-gray-400 hover:text-gray-600"
            title="View on UniProt"
          >
            <ExternalLink className="w-5 h-5" />
          </a>
          <button onClick={onClose} className="p-1.5 hover:bg-gray-100">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>
      </div>
      <div className="overflow-y-auto flex-1 p-4 space-y-4">
        {isLoading ? (
          <div className="space-y-4">
            <div className="h-4 bg-gray-200 w-1/3"></div>
            <div className="h-3 bg-gray-200 w-3/4"></div>
          </div>
        ) : (
          <>
            <div>
              <p className="text-xs text-gray-500 uppercase font-bold">Accession</p>
              <p className="font-mono text-sm">{entry.primaryAccession}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500 uppercase font-bold">Entry Name</p>
              <p className="text-sm">{entry.uniProtkbId}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500 uppercase font-bold">Gene</p>
              <p className="text-sm italic">{entry.genes?.[0]?.geneName?.value || 'N/A'}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500 uppercase font-bold">Organism</p>
              <p className="text-sm italic">{entry.organism?.scientificName}</p>
            </div>
            {entry.sequence && (
              <div className="border-t pt-4">
                <h4 className="font-semibold text-gray-800 text-sm mb-2">
                  Sequence ({entry.sequence.length} aa, {Math.round(entry.sequence.molWeight)} Da)
                </h4>
                <p className="font-mono text-xs break-all leading-relaxed bg-gray-50 p-2 border border-gray-200">
                  {entry.sequence.value}
                </p>
              </div>
            )}
            {entry.comments && entry.comments.length > 0 && (
              <div className="border-t pt-4">
                <h4 className="font-semibold text-gray-800 text-sm mb-2">Function & Comments</h4>
                <div className="space-y-3">
                  {entry.comments
                    .filter((c) => c.commentType === 'FUNCTION' && c.texts)
                    .map((c, i) => (
                      <div key={i}>
                        <p className="text-xs text-gray-500 uppercase font-bold">{c.commentType}</p>
                        <p className="text-sm text-gray-600 leading-relaxed">
                          {c.texts?.map((t) => t.value).join(' ')}
                        </p>
                      </div>
                    ))}
                </div>
              </div>
            )}
            {entry.references && entry.references.length > 0 && (
              <div className="border-t pt-4">
                <h4 className="font-semibold text-gray-800 text-sm mb-2">
                  References ({entry.references.length})
                </h4>
                <div className="space-y-3 max-h-64 overflow-y-auto">
                  {entry.references.slice(0, 10).map((ref, i) => (
                    <div key={i} className="text-xs text-gray-600 border-l-2 border-gray-200 pl-3">
                      <p className="font-medium">{ref.citation.title}</p>
                      <p className="text-gray-500 mt-1">
                        {ref.citation.authors.join(', ')}
                        {ref.citation.journalName && ` - ${ref.citation.journalName}`}
                        {ref.citation.publicationDate && ` (${ref.citation.publicationDate})`}
                      </p>
                      {ref.citationCrossReferences?.map((xref, j) => (
                        <a
                          key={j}
                          href={
                            xref.database === 'PubMed'
                              ? `https://pubmed.ncbi.nlm.nih.gov/${xref.id}/`
                              : xref.database === 'DOI'
                                ? `https://doi.org/${xref.id}`
                                : '#'
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:underline mr-2"
                        >
                          {xref.database}:{xref.id}
                        </a>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}

export function UniProtCard({
  entry,
  isSelected,
  onSelect,
}: {
  entry: UniProtEntry;
  isSelected: boolean;
  onSelect: () => void;
}) {
  return (
    <div
      onClick={onSelect}
      className={`bg-white border p-4 cursor-pointer ${
        isSelected ? 'border-blue-500 bg-blue-50/50' : 'border-gray-200 hover:border-gray-300'
      }`}
    >
      <div className="flex items-start justify-between mb-2">
        <h3 className="text-lg font-semibold text-gray-800 leading-tight flex-1 pr-4">
          {entry.proteinDescription?.recommendedName?.fullName?.value || entry.uniProtkbId}
        </h3>
        <a
          href={`https://www.uniprot.org/uniprotkb/${entry.primaryAccession}/entry`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="p-2 text-gray-400 hover:text-gray-600"
          title="View on UniProt"
        >
          <ExternalLink className="w-5 h-5" />
        </a>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-500">
        <div className="flex items-center space-x-1.5 font-mono text-xs bg-gray-100 px-2 py-1">
          <span>{entry.primaryAccession}</span>
        </div>
        {entry.genes?.[0]?.geneName?.value && (
          <div className="flex items-center space-x-1.5">
            <Dna className="w-4 h-4 text-gray-400" />
            <span className="italic">{entry.genes[0].geneName.value}</span>
          </div>
        )}
        <div className="flex items-center space-x-1.5">
          <TestTube className="w-4 h-4 text-gray-400" />
          <span>{entry.organism?.scientificName}</span>
        </div>
      </div>
    </div>
  );
}
