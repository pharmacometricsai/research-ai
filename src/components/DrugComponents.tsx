import { useState } from 'react';
import {
  X,
  ExternalLink,
  ChevronDown,
  Building,
  FileText,
  Calendar,
  Beaker,
  Route,
  Archive,
  FlaskConical,
  ClipboardList,
  ClipboardEdit,
} from 'lucide-react';
import type { DrugFDAResult } from '@/types';
import { formatDate, getLatestSubmissionDate } from '@/lib/format';

interface DetailProps {
  drug: DrugFDAResult;
  isLoading: boolean;
  onClose: () => void;
}

export function DrugDetailPanel({ drug, isLoading, onClose }: DetailProps) {
  const [isInfoCollapsed, setIsInfoCollapsed] = useState(true);

  return (
    <>
      <div className="p-4 border-b border-gray-200 flex justify-between items-start">
        <h3 className="text-base font-semibold text-gray-900 pr-4 leading-tight">
          {(drug.openfda?.brand_name || [])[0] || (drug.openfda?.generic_name || [])[0] || 'Drug Details'}
        </h3>
        <button onClick={onClose} className="p-1.5 hover:bg-gray-100">
          <X className="w-5 h-5 text-gray-500" />
        </button>
      </div>
      <div className="overflow-y-auto flex-1">
        {isLoading ? (
          <div className="p-4 space-y-4">
            <div className="h-5 bg-gray-200 w-1/3"></div>
            <div className="space-y-3">
              <div className="h-3 bg-gray-200 w-1/4"></div>
              <div className="h-3 bg-gray-200 w-3/4"></div>
              <div className="h-3 bg-gray-200 w-1/4"></div>
              <div className="h-3 bg-gray-200 w-1/2"></div>
            </div>
            <div className="h-4 bg-gray-200 w-1/3 mt-4"></div>
            <div className="h-16 bg-gray-200"></div>
          </div>
        ) : (
          <>
            <div className="border-b border-gray-200">
              <button
                onClick={() => setIsInfoCollapsed(!isInfoCollapsed)}
                className="w-full flex justify-between items-center text-left p-4 bg-gray-50 hover:bg-gray-100"
              >
                <h4 className="font-semibold text-gray-800 text-sm">Drug Information</h4>
                <ChevronDown className={`w-5 h-5 text-gray-400 ${isInfoCollapsed ? '' : 'rotate-180'}`} />
              </button>
              {!isInfoCollapsed && (
                <div className="p-4 space-y-4 bg-gray-50">
                  <div className="flex items-start">
                    <Beaker className="w-4 h-4 text-gray-400 mr-3 mt-0.5 flex-shrink-0" />
                    <div>
                      <strong className="text-gray-600 block text-xs">Generic Name</strong>
                      <p className="text-gray-800 leading-snug">
                        {drug.label_details?.generic_name?.join(', ') ||
                          drug.openfda?.generic_name?.join(', ') ||
                          'N/A'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start">
                    <Building className="w-4 h-4 text-gray-400 mr-3 mt-0.5 flex-shrink-0" />
                    <div>
                      <strong className="text-gray-600 block text-xs">Manufacturer</strong>
                      <p className="text-gray-800 leading-snug">
                        {drug.label_details?.manufacturer_name?.join(', ') ||
                          drug.openfda?.manufacturer_name?.join(', ') ||
                          'N/A'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start">
                    <Route className="w-4 h-4 text-gray-400 mr-3 mt-0.5 flex-shrink-0" />
                    <div>
                      <strong className="text-gray-600 block text-xs">Route of Administration</strong>
                      <p className="text-gray-800 leading-snug">{drug.label_details?.route?.join(', ') || 'N/A'}</p>
                    </div>
                  </div>
                  <div className="flex items-start">
                    <Archive className="w-4 h-4 text-gray-400 mr-3 mt-0.5 flex-shrink-0" />
                    <div>
                      <strong className="text-gray-600 block text-xs">Total Submissions</strong>
                      <p className="text-gray-800 leading-snug">{drug.submissions?.length || 'N/A'}</p>
                    </div>
                  </div>
                  <div className="flex items-start">
                    <FlaskConical className="w-4 h-4 text-gray-400 mr-3 mt-0.5 flex-shrink-0" />
                    <div>
                      <strong className="text-gray-600 block text-xs">Active Ingredients</strong>
                      <p className="text-gray-800 leading-snug">
                        {drug.products?.[0]?.active_ingredients
                          ?.map((ing) => `${ing.name} (${ing.strength})`)
                          .join(', ') || 'N/A'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start">
                    <FileText className="w-4 h-4 text-gray-400 mr-3 mt-0.5 flex-shrink-0" />
                    <div>
                      <strong className="text-gray-600 block text-xs">Application Number</strong>
                      <p className="text-gray-800 leading-snug">{drug.application_number}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {drug.label_details?.indications_and_usage && (
              <div className="p-4">
                <h4 className="font-semibold text-gray-800 mb-2 text-sm flex items-center">
                  <ClipboardList className="w-4 h-4 mr-2 text-gray-400" />
                  Indications & Usage
                </h4>
                <p className="text-gray-600 text-sm leading-relaxed whitespace-pre-wrap">
                  {drug.label_details.indications_and_usage.join('\n\n')}
                </p>
              </div>
            )}
            {drug.label_details?.dosage_and_administration && (
              <div className="p-4 border-t border-gray-200">
                <h4 className="font-semibold text-gray-800 mb-2 text-sm flex items-center">
                  <ClipboardEdit className="w-4 h-4 mr-2 text-gray-400" />
                  Dosage & Administration
                </h4>
                <p className="text-gray-600 text-sm leading-relaxed whitespace-pre-wrap">
                  {drug.label_details.dosage_and_administration.join('\n\n')}
                </p>
              </div>
            )}
            {drug.label_details?.warnings && (
              <div className="p-4 border-t border-gray-200">
                <h4 className="font-semibold text-gray-800 mb-2 text-sm flex items-center">
                  <ClipboardList className="w-4 h-4 mr-2 text-gray-400" />
                  Warnings
                </h4>
                <p className="text-gray-600 text-sm leading-relaxed whitespace-pre-wrap">
                  {drug.label_details.warnings.join('\n\n')}
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}

export function DrugCard({
  drug,
  isSelected,
  onSelect,
}: {
  drug: DrugFDAResult;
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
          {(drug.openfda?.brand_name || [])[0] || (drug.openfda?.generic_name || [])[0] || 'Unknown Drug'}
        </h3>
        <div className="flex items-center space-x-1 ml-2 flex-shrink-0">
          {drug.openfda?.spl_set_id?.[0] && (
            <a
              href={`https://dailymed.nlm.nih.gov/dailymed/lookup.cfm?setid=${drug.openfda.spl_set_id[0]}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="p-2 text-gray-400 hover:text-gray-600"
              title="View on DailyMed"
            >
              <ExternalLink className="w-5 h-5" />
            </a>
          )}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-500">
        <div className="flex items-center space-x-1.5">
          <Building className="w-4 h-4 text-gray-400" />
          <span>{drug.sponsor_name}</span>
        </div>
        <div className="flex items-center space-x-1.5">
          <FileText className="w-4 h-4 text-gray-400" />
          <span className="truncate">{drug.application_number}</span>
        </div>
        <div className="flex items-center space-x-1.5">
          <Calendar className="w-4 h-4 text-gray-400" />
          <span>{getLatestSubmissionDate(drug.submissions)}</span>
        </div>
      </div>
    </div>
  );
}
