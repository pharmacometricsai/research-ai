import { useState } from 'react';
import { X, ExternalLink, ChevronDown, Building, Calendar } from 'lucide-react';
import type { ClinicalTrialResult } from '@/types';

interface DetailProps {
  trial: ClinicalTrialResult;
  onClose: () => void;
}

export function ClinicalTrialDetailPanel({ trial, onClose }: DetailProps) {
  const [isCriteriaCollapsed, setIsCriteriaCollapsed] = useState(true);
  const idMod = trial.protocolSection.identificationModule;
  const statusMod = trial.protocolSection.statusModule;
  const sponsorMod = trial.protocolSection.sponsorCollaboratorsModule;
  const conditionsMod = trial.protocolSection.conditionsModule;
  const designMod = trial.protocolSection.designModule;
  const eligibilityMod = trial.protocolSection.eligibilityModule;

  return (
    <>
      <div className="p-4 border-b border-gray-200 flex justify-between items-start">
        <h3 className="text-base font-semibold text-gray-900 pr-4 leading-tight">
          {idMod.briefTitle || idMod.officialTitle}
        </h3>
        <div className="flex items-center space-x-1 flex-shrink-0 ml-2">
          <a
            href={`https://clinicaltrials.gov/study/${idMod.nctId}`}
            target="_blank"
            rel="noopener noreferrer"
            className="p-1.5 text-gray-400 hover:text-gray-600"
            title="View on ClinicalTrials.gov"
          >
            <ExternalLink className="w-5 h-5" />
          </a>
          <button onClick={onClose} className="p-1.5 hover:bg-gray-100">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>
      </div>
      <div className="overflow-y-auto flex-1 p-4 space-y-4">
        <div>
          <h4 className="font-semibold text-gray-800 text-sm">Brief Summary</h4>
          <p className="text-gray-600 text-sm mt-1">{trial.protocolSection.descriptionModule.briefSummary}</p>
        </div>
        <div className="border-t pt-4">
          <h4 className="font-semibold text-gray-800 text-sm mb-2">Study Details</h4>
          <div className="space-y-2 text-sm">
            <p>
              <strong className="text-gray-600">NCT ID:</strong> {idMod.nctId}
            </p>
            <p>
              <strong className="text-gray-600">Status:</strong> {statusMod.overallStatus}
            </p>
            {conditionsMod && (
              <p>
                <strong className="text-gray-600">Conditions:</strong>{' '}
                {conditionsMod.conditions.join(', ')}
              </p>
            )}
            <p>
              <strong className="text-gray-600">Study Type:</strong> {designMod.studyType}
            </p>
            {designMod.phases && (
              <p>
                <strong className="text-gray-600">Phases:</strong> {designMod.phases.join(', ')}
              </p>
            )}
            <p>
              <strong className="text-gray-600">Enrollment:</strong> {designMod.enrollmentInfo.count}
            </p>
            {sponsorMod && (
              <p>
                <strong className="text-gray-600">Sponsor:</strong> {sponsorMod.leadSponsor.name}
              </p>
            )}
            {statusMod.startDateStruct && (
              <p>
                <strong className="text-gray-600">Start Date:</strong> {statusMod.startDateStruct.date}
              </p>
            )}
          </div>
        </div>
        <div className="border-t pt-4">
          <button
            onClick={() => setIsCriteriaCollapsed(!isCriteriaCollapsed)}
            className="w-full flex justify-between items-center text-left"
          >
            <h4 className="font-semibold text-gray-800 text-sm">Eligibility Criteria</h4>
            <ChevronDown className={`w-5 h-5 text-gray-400 ${isCriteriaCollapsed ? '' : 'rotate-180'}`} />
          </button>
          {!isCriteriaCollapsed && (
            <div className="mt-2 space-y-2">
              <p className="text-sm text-gray-600">
                <strong>Age:</strong> {eligibilityMod.minimumAge} - {eligibilityMod.maximumAge}
              </p>
              <p className="text-sm text-gray-600">
                <strong>Sex:</strong> {eligibilityMod.sex}
              </p>
              <p className="text-sm text-gray-600">
                <strong>Healthy Volunteers:</strong>{' '}
                {eligibilityMod.healthyVolunteers ? 'Yes' : 'No'}
              </p>
              <div className="text-gray-600 text-sm whitespace-pre-wrap pt-2">
                {eligibilityMod.eligibilityCriteria}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

export function ClinicalTrialCard({
  trial,
  isSelected,
  onSelect,
}: {
  trial: ClinicalTrialResult;
  isSelected: boolean;
  onSelect: () => void;
}) {
  const idMod = trial.protocolSection.identificationModule;
  const statusMod = trial.protocolSection.statusModule;
  const sponsorMod = trial.protocolSection.sponsorCollaboratorsModule;

  return (
    <div
      onClick={onSelect}
      className={`bg-white border p-4 cursor-pointer ${
        isSelected ? 'border-blue-500 bg-blue-50/50' : 'border-gray-200 hover:border-gray-300'
      }`}
    >
      <div className="flex items-start justify-between mb-2">
        <h3 className="text-lg font-semibold text-gray-800 leading-tight flex-1 pr-4">
          {idMod.briefTitle || idMod.officialTitle}
        </h3>
        <a
          href={`https://clinicaltrials.gov/study/${idMod.nctId}`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="p-2 text-gray-400 hover:text-gray-600"
          title="View on ClinicalTrials.gov"
        >
          <ExternalLink className="w-5 h-5" />
        </a>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-500">
        <div className="flex items-center space-x-1.5 font-mono text-xs bg-gray-100 px-2 py-1">
          <span>{idMod.nctId}</span>
        </div>
        <div className="flex items-center space-x-1.5">
          <Building className="w-4 h-4 text-gray-400" />
          <span>{sponsorMod?.leadSponsor.name}</span>
        </div>
        <div className="flex items-center space-x-1.5">
          <Calendar className="w-4 h-4 text-gray-400" />
          <span>{statusMod.overallStatus}</span>
        </div>
      </div>
    </div>
  );
}
