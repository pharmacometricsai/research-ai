import { useState } from 'react';
import {
  X,
  ExternalLink,
  FileText,
  Quote,
  ChevronDown,
  Users,
  BookOpen,
  Calendar,
  Star,
} from 'lucide-react';
import type { PubMedArticle } from '@/types';
import { formatLongDate } from '@/lib/format';

interface Props {
  article: PubMedArticle;
  isLoading: boolean;
  isSaved: boolean;
  onClose: () => void;
  onToggleSave: () => void;
}

export function PubMedDetailPanel({ article, isLoading, isSaved, onClose, onToggleSave }: Props) {
  const [isInfoCollapsed, setIsInfoCollapsed] = useState(true);

  return (
    <>
      <div className="p-4 border-b border-gray-200 flex justify-between items-start">
        <h3 className="text-base font-semibold text-gray-900 pr-4 leading-tight">{article.title}</h3>
        <div className="flex items-center space-x-1 flex-shrink-0 ml-2">
          <button
            onClick={onToggleSave}
            className={`p-1.5 hover:bg-gray-100 ${isSaved ? 'text-yellow-600' : 'text-gray-400 hover:text-gray-600'}`}
            title={isSaved ? 'Remove from saved' : 'Save article'}
          >
            <Star className={`w-5 h-5 ${isSaved ? 'fill-current' : ''}`} />
          </button>
          {!isLoading && article.pdfAvailable && article.pmcUrl && (
            <a
              href={article.pmcUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="p-1.5 hover:bg-green-100 text-green-600"
              title="Full text available on PubMed Central"
            >
              <FileText className="w-5 h-5" />
            </a>
          )}
          {!isLoading && article.pdfAvailable === false && (
            <div className="p-1.5 text-gray-400 cursor-help" title="Full text not available">
              <FileText className="w-5 h-5" />
            </div>
          )}
          <button onClick={onClose} className="p-1.5 hover:bg-gray-100">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>
      </div>
      <div className="overflow-y-auto flex-1">
        {isLoading ? (
          <div className="p-4 space-y-3">
            <div className="h-4 bg-gray-200 w-1/3"></div>
            <div className="h-3 bg-gray-200 w-full"></div>
            <div className="h-3 bg-gray-200 w-5/6"></div>
            <div className="h-4 bg-gray-200 w-1/4 mt-4"></div>
            <div className="h-3 bg-gray-200 w-full"></div>
            <div className="h-3 bg-gray-200 w-3/4"></div>
          </div>
        ) : (
          <>
            <div className="border-b border-gray-200">
              <button
                onClick={() => setIsInfoCollapsed(!isInfoCollapsed)}
                className="w-full flex justify-between items-center text-left p-4 bg-gray-50 hover:bg-gray-100"
              >
                <h4 className="font-semibold text-gray-800 text-sm">Article Information</h4>
                <ChevronDown className={`w-5 h-5 text-gray-400 ${isInfoCollapsed ? '' : 'rotate-180'}`} />
              </button>
              {!isInfoCollapsed && (
                <div className="p-4 space-y-3 text-sm bg-gray-50">
                  <div>
                    <strong className="text-gray-600 block mb-1">Authors:</strong>
                    <p className="text-gray-500 leading-relaxed">
                      {article.authors.slice(0, 20).join(', ')}
                      {article.authors.length > 20 && ' et al.'}
                    </p>
                  </div>
                  <div>
                    <strong className="text-gray-600">Journal:</strong>
                    <p className="text-gray-500 italic">{article.journal}</p>
                  </div>
                  <div>
                    <strong className="text-gray-600">Published:</strong>
                    <p className="text-gray-500">{formatLongDate(article.publishDate)}</p>
                  </div>
                  {article.doi && (
                    <div>
                      <strong className="text-gray-600">DOI:</strong>
                      <a
                        href={`https://doi.org/${article.doi}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline flex items-center space-x-1 break-all"
                      >
                        <span>{article.doi}</span>
                        <ExternalLink className="w-3.5 h-3.5 flex-shrink-0" />
                      </a>
                    </div>
                  )}
                  {article.citationCount !== undefined && (
                    <div className="flex items-center space-x-2 pt-2">
                      <Quote className="w-4 h-4 text-gray-400 flex-shrink-0" />
                      <span className="text-gray-600">
                        Cited by <strong className="text-gray-800">{article.citationCount}</strong> publications
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className="p-4">
              <h4 className="font-semibold text-gray-800 mb-2 text-sm">Abstract</h4>
              <p className="text-gray-600 text-sm leading-relaxed whitespace-pre-wrap">
                {article.abstract || 'No abstract available.'}
              </p>

              {article.keywords && article.keywords.length > 0 && (
                <div className="mt-6">
                  <h4 className="font-semibold text-gray-800 mb-3 text-sm">Keywords</h4>
                  <div className="flex flex-wrap gap-2">
                    {article.keywords.map((kw, i) => (
                      <span key={i} className="px-3 py-1 bg-blue-100 text-blue-800 text-xs font-medium">
                        {kw}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </>
  );
}

export function PubMedCard({
  article,
  isSelected,
  onSelect,
  isSaved,
  onToggleSave,
}: {
  article: PubMedArticle;
  isSelected: boolean;
  onSelect: () => void;
  isSaved: boolean;
  onToggleSave: () => void;
}) {
  return (
    <div
      onClick={onSelect}
      className={`bg-white border p-4 cursor-pointer ${
        isSelected ? 'border-blue-500 bg-blue-50/50' : 'border-gray-200 hover:border-gray-300'
      }`}
    >
      <div className="flex items-start justify-between mb-2">
        <h3 className="text-lg font-semibold text-gray-800 leading-tight flex-1 pr-4">{article.title}</h3>
        <div className="flex items-center space-x-1 ml-2 flex-shrink-0">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggleSave();
            }}
            className={`p-2 ${isSaved ? 'text-yellow-500' : 'text-gray-400 hover:text-gray-600'}`}
            title={isSaved ? 'Remove from saved' : 'Save article'}
          >
            <Star className={`w-5 h-5 ${isSaved ? 'fill-current' : ''}`} />
          </button>
          <a
            href={article.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="p-2 text-gray-400 hover:text-gray-600"
            title="View on PubMed"
          >
            <ExternalLink className="w-5 h-5" />
          </a>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-500">
        <div className="flex items-center space-x-1.5">
          <Users className="w-4 h-4 text-gray-400" />
          <span>
            {article.authors.slice(0, 2).join(', ')}
            {article.authors.length > 2 && ' et al.'}
          </span>
        </div>
        <div className="flex items-center space-x-1.5">
          <BookOpen className="w-4 h-4 text-gray-400" />
          <span className="truncate">{article.journal}</span>
        </div>
        <div className="flex items-center space-x-1.5">
          <Calendar className="w-4 h-4 text-gray-400" />
          {article.publishDate && <span>{article.publishDate}</span>}
        </div>
      </div>
    </div>
  );
}
