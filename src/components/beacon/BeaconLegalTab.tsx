import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  FileText,
  QrCode,
  Scale,
  Share2,
  Sliders,
} from 'lucide-react';
import { CitizenState } from '../../types';
import { LEGAL_TUTORIAL_QUESTIONS } from '../../data/privacyBeaconMocks';
import { PhoneLeakAuditPanel } from './PhoneLeakAuditPanel';
import { BlindSpotsFieldGuide } from './BlindSpotsFieldGuide';

interface BeaconLegalTabProps {
  state: CitizenState;
}

export const BeaconLegalTab: React.FC<BeaconLegalTabProps> = ({
  state,
}) => {
  // Legal & Compliance Declaration states
  const [declarantName, setDeclarantName] = useState('Paul Stuart');
  const [declarantEmail, setDeclarantEmail] = useState('overly.averted@icloud.com');
  const [declarantBeaconId, setDeclarantBeaconId] = useState<string>('all');
  const [declarantCustomDevice, setDeclarantCustomDevice] = useState('');
  const [declarantCustomSerial, setDeclarantCustomSerial] = useState('');
  const [declarationJurisdiction, setDeclarationJurisdiction] = useState<'USA' | 'EU' | 'CA' | 'JP' | 'Custom'>('USA');
  const [declarationPurpose, setDeclarationPurpose] = useState<'ai_optout' | 'anti_eavesdropping' | 'full_cloaking'>('ai_optout');
  const [declarationCustomNotes, setDeclarationCustomNotes] = useState('');
  const [isDeclarationGenerated, setIsDeclarationGenerated] = useState(false);
  const [declarationDocId, setDeclarationDocId] = useState('DEC-' + Math.floor(100000 + Math.random() * 900000));
  const [isPresenting, setIsPresenting] = useState(false);

  // Legal Tutorial Quiz states
  const [tutorialStep, setTutorialStep] = useState(0);
  const [tutorialAnswers, setTutorialAnswers] = useState<Record<number, number>>({});
  const [tutorialFeedback, setTutorialFeedback] = useState<string | null>(null);
  const [legalSubTab, setLegalSubTab] = useState<'rights' | 'audit' | 'guide'>('rights');

  return (
    <>
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
    <div className="flex flex-wrap gap-1.5 p-1 bg-slate-900/80 border border-slate-800 rounded-2xl w-full sm:w-fit">
      {([
        { id: 'rights', label: 'Rights & Declaration' },
        { id: 'audit', label: 'Phone Leak Audit' },
        { id: 'guide', label: 'Blind-Spots Guide' },
      ] as const).map((tab) => (
        <button
          key={tab.id}
          type="button"
          onClick={() => setLegalSubTab(tab.id)}
          className={`flex-1 sm:flex-initial min-h-[40px] sm:min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
            legalSubTab === tab.id
              ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35'
              : 'text-slate-400 hover:text-white border border-transparent'
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>

    {legalSubTab === 'audit' && <PhoneLeakAuditPanel />}
    {legalSubTab === 'guide' && <BlindSpotsFieldGuide />}

    {legalSubTab === 'rights' && (
    <>
    <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-white flex items-center gap-1.5 font-sans">
          <Scale className="w-4 h-4 text-blue-400" />
          Privacy Signal Declaration &amp; Rights Learning Center
        </h3>
        <span className="text-[10px] text-blue-400 font-mono uppercase font-bold">Real Document Export + Quiz</span>
      </div>
      <p className="text-xs text-slate-400 leading-relaxed font-sans">
        Generate a printable Privacy Signal Declaration referencing GDPR Article 21, CCPA § 1798.120, or FCC Part 15, or complete the interactive privacy rights quiz below.
      </p>
    </div>

    {!isDeclarationGenerated ? (
      <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-900 pb-2">
          <Sliders className="w-4 h-4 text-blue-400" />
          <h4 className="text-xs font-bold text-white uppercase tracking-wider">Customize Declaration Template</h4>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Link to Registered Beacon Device</label>
            <select
              value={declarantBeaconId}
              onChange={(e) => {
                const val = e.target.value;
                setDeclarantBeaconId(val);
                if (val !== 'custom' && val !== 'all') {
                  const found = state.hardwareLicenses?.find((l) => l.id === val);
                  if (found) {
                    setDeclarantCustomDevice(found.deviceName);
                    setDeclarantCustomSerial(found.serialNumber);
                    setDeclarationJurisdiction(
                      found.certType === 'FCC'
                        ? 'USA'
                        : found.certType === 'CE'
                        ? 'EU'
                        : found.certType === 'ISED'
                        ? 'CA'
                        : found.certType === 'MIC' || found.certType === 'VCCI'
                        ? 'JP'
                        : 'USA'
                    );
                  }
                }
              }}
              className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500/60"
            >
              <option value="all">Declare All Registered Devices (Consolidated)</option>
              {state.hardwareLicenses?.map((lic) => (
                <option key={lic.id} value={lic.id}>
                  {lic.deviceName} ({lic.serialNumber} - {lic.certType || 'FCC'})
                </option>
              ))}
              <option value="custom">Custom / Unlisted Hardware Device</option>
            </select>
          </div>

          {declarantBeaconId === 'custom' && (
            <>
              <div>
                <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Device Model Name</label>
                <input
                  type="text"
                  placeholder="e.g. BlurBubble Keychain Tag"
                  value={declarantCustomDevice}
                  onChange={(e) => setDeclarantCustomDevice(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500/60"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Hardware Serial Number</label>
                <input
                  type="text"
                  placeholder="e.g. BB-KEY-99120-Z"
                  value={declarantCustomSerial}
                  onChange={(e) => setDeclarantCustomSerial(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500/60 font-mono"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Declarant Full Name</label>
            <input
              type="text"
              value={declarantName}
              onChange={(e) => setDeclarantName(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500/60"
              required
            />
          </div>

          <div>
            <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Declarant Contact (Email/Phone)</label>
            <input
              type="text"
              value={declarantEmail}
              onChange={(e) => setDeclarantEmail(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500/60"
            />
          </div>

          <div>
            <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Jurisdictional Law Standard</label>
            <select
              value={declarationJurisdiction}
              onChange={(e) => setDeclarationJurisdiction(e.target.value as 'USA' | 'EU' | 'CA' | 'JP' | 'Custom')}
              className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500/60"
            >
              <option value="USA">United States (FCC Pt 15 / CCPA)</option>
              <option value="EU">European Union (CE RED / GDPR Art 21)</option>
              <option value="CA">Canada (ISED RSS-210 / PIPEDA)</option>
              <option value="JP">Japan (MIC Telecom / APPI)</option>
              <option value="Custom">International General Privacy Assertion</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Primary Shield Intent</label>
            <select
              value={declarationPurpose}
              onChange={(e) => setDeclarationPurpose(e.target.value as 'ai_optout' | 'anti_eavesdropping' | 'full_cloaking')}
              className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500/60"
            >
              <option value="ai_optout">AI Face-Scanning &amp; Scraping Opt-Out</option>
              <option value="anti_eavesdropping">Eavesdropping Mitigation &amp; Voice Privacy</option>
              <option value="full_cloaking">Complete Personal Space Security (Minors/Home)</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Custom Directives &amp; Addendums (Optional)</label>
            <textarea
              rows={3}
              placeholder="e.g. Operated to assert biometric opt-out rights under local data protection rules."
              value={declarationCustomNotes}
              onChange={(e) => setDeclarationCustomNotes(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/60"
            />
          </div>
        </div>

        <div className="pt-2">
          <button
            type="button"
            onClick={() => {
              setDeclarationDocId('DEC-' + Math.floor(100000 + Math.random() * 900000));
              setIsDeclarationGenerated(true);
            }}
            className="w-full bg-blue-500 hover:bg-blue-600 text-white font-bold text-xs py-2.5 rounded-lg flex items-center justify-center gap-1.5 transition shadow-lg shadow-blue-500/10 whitespace-nowrap"
          >
            <FileText className="w-4 h-4" />
            Generate Printable Signal Declaration Document
          </button>
        </div>
      </div>
    ) : (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/40 p-4 border border-slate-800 rounded-xl">
          <button
            type="button"
            onClick={() => setIsDeclarationGenerated(false)}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-750 text-xs text-slate-300 font-semibold rounded-lg border border-slate-700 transition whitespace-nowrap"
          >
            &larr; Edit Template Details
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsPresenting(true)}
              className="px-3 py-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-xs font-bold rounded-lg transition flex items-center gap-1.5 whitespace-nowrap"
            >
              <Share2 className="w-3.5 h-3.5" />
              Present Fullscreen Card
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="px-3 py-1.5 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/30 text-xs font-bold rounded-lg transition flex items-center gap-1.5 whitespace-nowrap"
            >
              <FileText className="w-3.5 h-3.5" />
              Print / Save PDF
            </button>
          </div>
        </div>

        <div className="bg-white text-slate-900 rounded-2xl p-6 md:p-8 space-y-6 shadow-2xl border border-slate-300 relative overflow-hidden font-sans print:m-0 print:border-0 print:p-0">
          <div className="border-b-2 border-slate-900 pb-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500 block">Digital Rights &amp; Signal Notice</span>
              <h1 className="text-lg md:text-xl font-black uppercase tracking-tight text-slate-900">Privacy Signal Declaration</h1>
              <p className="text-[10px] text-slate-600 uppercase font-mono tracking-wider font-semibold tabular-nums">
                DOCUMENT REF: {declarationDocId}
              </p>
            </div>

            <div className="bg-slate-100 border border-slate-300 rounded px-2.5 py-1 text-right">
              <span className="text-[9px] font-extrabold text-slate-500 uppercase block tracking-wider">Assertion Type</span>
              <span className="text-[11px] font-mono font-bold text-emerald-700">BB-BLE-v1 OPT-OUT NOTICE</span>
            </div>
          </div>

          <div className="space-y-4 text-xs leading-relaxed text-slate-800">
            <p>
              This declaration notifies camera operators, venue staff, and device administrators that the undersigned citizen asserts biometric capture opt-out rights under applicable data-protection law.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 border border-slate-200 p-4 rounded-xl">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-500 block">Authorized Declarant</span>
                <span className="text-sm font-bold text-slate-950 block">{declarantName}</span>
                <span className="text-[10px] text-slate-500 block">{declarantEmail || 'No contact provided'}</span>
              </div>

              <div>
                <span className="text-[10px] uppercase font-bold text-slate-500 block">Asserted Jurisdiction</span>
                <span className="text-sm font-bold text-slate-950 block">
                  {declarationJurisdiction === 'USA' && 'United States of America'}
                  {declarationJurisdiction === 'EU' && 'European Union'}
                  {declarationJurisdiction === 'CA' && 'Canada'}
                  {declarationJurisdiction === 'JP' && 'Japan'}
                  {declarationJurisdiction === 'Custom' && 'International Space'}
                </span>
                <span className="text-[10px] text-slate-500 block">
                  {declarationJurisdiction === 'USA' && 'CCPA § 1798.120 & FCC Part 15'}
                  {declarationJurisdiction === 'EU' && 'GDPR Article 21 & CE RED Directive'}
                  {declarationJurisdiction === 'CA' && 'PIPEDA § 5(1) & ISED RSS-210'}
                  {declarationJurisdiction === 'JP' && 'APPI Article 23 & MIC Ordinance'}
                  {declarationJurisdiction === 'Custom' && 'UDHR Art. 12 Privacy Principles'}
                </span>
              </div>
            </div>

            <div className="space-y-2 border-t border-slate-200 pt-4">
              <h3 className="font-bold uppercase text-[10px] text-slate-900 tracking-wider">Listed Hardware References</h3>
              {declarantBeaconId === 'all' ? (
                <div className="space-y-2">
                  {state.hardwareLicenses && state.hardwareLicenses.length > 0 ? (
                    state.hardwareLicenses.map((lic) => (
                      <div key={lic.id} className="bg-slate-50 p-3 rounded-lg border border-slate-200 flex items-center justify-between gap-4">
                        <div>
                          <span className="font-bold text-slate-900 block">{lic.deviceName}</span>
                          <span className="text-[10px] text-slate-500 font-mono">
                            Serial: {lic.serialNumber} / Authority Ref: {lic.rfComplianceCert}
                          </span>
                        </div>
                        <span className="text-[10px] text-emerald-700 font-bold uppercase whitespace-nowrap">{lic.certType || 'FCC'}</span>
                      </div>
                    ))
                  ) : (
                    <p className="text-[11px] text-slate-500 italic">No registered hardware items attached.</p>
                  )}
                </div>
              ) : (
                <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 flex items-center justify-between gap-4">
                  <div>
                    <span className="font-bold text-slate-900 block">
                      {declarantBeaconId === 'custom'
                        ? declarantCustomDevice || 'Unspecified Privacy Beacon'
                        : state.hardwareLicenses?.find((l) => l.id === declarantBeaconId)?.deviceName}
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono">
                      Serial:{' '}
                      {declarantBeaconId === 'custom'
                        ? declarantCustomSerial || 'BB-GENERIC-TAG'
                        : state.hardwareLicenses?.find((l) => l.id === declarantBeaconId)?.serialNumber}
                    </span>
                  </div>
                  <span className="text-[10px] text-emerald-700 font-bold uppercase">{declarationJurisdiction}</span>
                </div>
              )}
            </div>

            {declarationCustomNotes && (
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-slate-700 text-[11px]">
                <strong>Addendum:</strong> {declarationCustomNotes}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center border-t-2 border-slate-950 pt-6">
              <div className="md:col-span-8 space-y-2">
                <p className="text-[10px] text-slate-500 uppercase font-bold tracking-tight">Declarant Record</p>
                <div className="flex gap-6 pt-1">
                  <div>
                    <span className="text-[9px] uppercase font-bold text-slate-500 block">Declarant Signature</span>
                    <span className="text-base font-serif italic text-slate-900 font-bold block border-b border-slate-300 pr-12 pb-1">
                      {declarantName}
                    </span>
                    <span className="text-[9px] text-slate-400 font-mono block tabular-nums">
                      Issued {new Date().toISOString().split('T')[0]}
                    </span>
                  </div>
                </div>
              </div>

              <div className="md:col-span-4 flex flex-col items-center justify-center space-y-2">
                <div className="bg-white p-3 rounded-xl border border-slate-300">
                  <QrCode className="w-20 h-20 text-slate-900" />
                </div>
                <span className="text-[9px] font-mono font-bold text-slate-500 uppercase tracking-widest text-center">
                  Ref: {declarationDocId}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    )}

    {/* Interactive Legal & Compliance Scenario Tutorial */}
    <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-5 space-y-4">
      <div className="flex justify-between items-center border-b border-slate-900 pb-3">
        <div className="flex items-center gap-2">
          <Scale className="w-4 h-4 text-emerald-400" />
          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">Interactive Privacy Rights Quiz</h4>
            <p className="text-[10px] text-slate-400">Learn rule precedence, RF compliance boundaries, and digital erasure rights.</p>
          </div>
        </div>
        <span className="text-blue-400 text-[10px] font-mono font-bold uppercase tracking-wider">3 Scenarios</span>
      </div>

      {tutorialStep === 0 ? (
        <div className="space-y-4 py-2">
          <p className="text-[11px] text-slate-300 leading-relaxed">
            Test your understanding of biometric privacy, FCC Part 15 audio masking limits, and rule priority hierarchies across three short scenarios.
          </p>
          <div className="p-3 bg-slate-900/40 border border-slate-850 rounded-lg space-y-1.5 text-[10.5px]">
            <span className="font-bold text-slate-300 block">Topics Covered:</span>
            <ul className="list-disc pl-4 space-y-1 text-slate-400">
              <li>Rule Hierarchy (Warrant Override &gt; School Perimeter &gt; Family Whitelist)</li>
              <li>FCC Part 15 wave-cancellation boundaries vs radio jamming</li>
              <li>GDPR Article 17 dynamic obfuscation concepts</li>
            </ul>
          </div>
          <button
            type="button"
            onClick={() => {
              setTutorialStep(1);
              setTutorialAnswers({});
              setTutorialFeedback(null);
            }}
            className="w-full bg-blue-500 hover:bg-blue-600 text-slate-950 font-bold py-2 px-4 rounded-lg text-xs transition uppercase tracking-wider whitespace-nowrap"
          >
            Begin Compliance Quiz
          </button>
        </div>
      ) : tutorialStep >= 1 && tutorialStep <= 3 ? (
        (() => {
          const qIdx = tutorialStep - 1;
          const question = LEGAL_TUTORIAL_QUESTIONS[qIdx];
          const selectedAnsIdx = tutorialAnswers[question.id];

          return (
            <div className="space-y-4">
              <div className="flex justify-between items-center text-[10px] font-mono">
                <span className="text-slate-500 uppercase font-bold">{question.scenario}</span>
                <span className="text-blue-400 tabular-nums">Scenario {tutorialStep} of 3</span>
              </div>

              <p className="text-xs font-bold text-white">{question.question}</p>

              <div className="grid grid-cols-1 gap-2.5 pt-2">
                {question.options.map((opt) => {
                  const isChosen = selectedAnsIdx === opt.idx;
                  const isRevealed = selectedAnsIdx !== undefined;

                  let btnStyle = 'bg-slate-900/40 border-slate-850 hover:bg-slate-900 hover:border-slate-800 text-slate-300';
                  if (isChosen) {
                    btnStyle = opt.isCorrect
                      ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300'
                      : 'bg-red-500/10 border-red-500/40 text-red-300';
                  } else if (isRevealed && opt.isCorrect) {
                    btnStyle = 'bg-emerald-500/5 border-emerald-500/20 text-emerald-400';
                  }

                  return (
                    <button
                      key={opt.idx}
                      type="button"
                      disabled={isRevealed}
                      onClick={() => {
                        setTutorialAnswers((prev) => ({ ...prev, [question.id]: opt.idx }));
                        setTutorialFeedback(opt.feedback);
                      }}
                      className={`p-3 rounded-xl border text-left text-xs font-medium transition ${btnStyle}`}
                    >
                      <div className="flex items-start gap-2">
                        <span className="mt-0.5 select-none text-[10px] bg-slate-950/60 w-4 h-4 rounded-full flex items-center justify-center border border-slate-800 shrink-0 font-mono text-slate-400">
                          {String.fromCharCode(65 + opt.idx)}
                        </span>
                        <span>{opt.text}</span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {selectedAnsIdx !== undefined && (
                <div
                  className={`p-3 rounded-lg border text-[11px] leading-relaxed space-y-2 ${
                    question.options.find((o) => o.idx === selectedAnsIdx)?.isCorrect
                      ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300'
                      : 'bg-red-500/10 border-red-500/40 text-red-300'
                  }`}
                >
                  <div className="font-bold">
                    {question.options.find((o) => o.idx === selectedAnsIdx)?.isCorrect ? 'Correct — Solution Breakdown:' : 'Incorrect — Guidance:'}
                  </div>
                  <p className="text-slate-300">{tutorialFeedback}</p>

                  <button
                    type="button"
                    onClick={() => {
                      setTutorialFeedback(null);
                      setTutorialStep(tutorialStep === 3 ? 4 : tutorialStep + 1);
                    }}
                    className="bg-slate-950/60 hover:bg-slate-950 border border-slate-800 text-white font-bold py-1 px-3 rounded text-[10px] font-mono tracking-wider transition ml-auto block whitespace-nowrap"
                  >
                    {tutorialStep === 3 ? 'View Final Score' : 'Next Scenario'}
                  </button>
                </div>
              )}
            </div>
          );
        })()
      ) : (
        (() => {
          let score = 0;
          if (tutorialAnswers[1] === 1) score++;
          if (tutorialAnswers[2] === 0) score++;
          if (tutorialAnswers[3] === 1) score++;

          return (
            <div className="space-y-4 py-2 text-center">
              <div className="w-16 h-16 bg-blue-500/10 border-2 border-blue-400 rounded-full flex items-center justify-center mx-auto">
                <Scale className="w-7 h-7 text-blue-400" />
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest block">Assessment Completed</span>
                <h4 className="text-base font-extrabold text-white">
                  {score === 3 ? 'Certified Privacy Jurist' : 'Privacy Rights Learner'}
                </h4>
                <span className="text-xs text-blue-400 font-mono font-bold block tabular-nums">
                  Score: {score} / 3 Scenarios Correct
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  setTutorialStep(0);
                  setTutorialAnswers({});
                  setTutorialFeedback(null);
                }}
                className="px-6 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl transition uppercase tracking-wider mx-auto block whitespace-nowrap"
              >
                Retake Quiz
              </button>
            </div>
          );
        })()
      )}
    </div>
    </>
    )}
  </motion.div>

{/* Fullscreen Wallet Overlay for Presenting to Authorities */}
<AnimatePresence>
  {isPresenting && (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-slate-950/95 z-50 flex items-center justify-center p-4 backdrop-blur-xl"
    >
      <div className="w-full max-w-sm bg-slate-900 border-2 border-emerald-500 rounded-3xl p-6 relative overflow-hidden flex flex-col justify-between shadow-[0_0_40px_rgba(16,185,129,0.15)] h-[580px]">
        <button
          type="button"
          onClick={() => setIsPresenting(false)}
          className="absolute top-4 right-4 bg-slate-950 border border-slate-800 text-slate-400 hover:text-white px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap"
        >
          Close
        </button>

        <div className="space-y-4 pt-4">
          <div className="flex items-center gap-2">
            <Scale className="w-5 h-5 text-emerald-400" />
            <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-widest font-mono">Digital Declaration</span>
          </div>

          <div className="border-b border-slate-800 pb-3">
            <h2 className="text-lg font-black text-white uppercase tracking-tight">Privacy Declaration Card</h2>
            <span className="text-[10px] font-mono text-slate-500 block uppercase mt-0.5">BB-BLE-v1 OPT-OUT NOTICE</span>
          </div>
        </div>

        <div className="space-y-4 flex-1 py-4 justify-center flex flex-col">
          <div className="flex flex-col items-center gap-2">
            <div className="bg-white p-4 rounded-2xl border-4 border-emerald-500">
              <QrCode className="w-32 h-32 text-slate-900" />
            </div>
            <span className="text-[10px] text-emerald-400 font-bold font-mono uppercase tracking-widest tabular-nums">
              ID: {declarationDocId}
            </span>
          </div>

          <div className="space-y-2 text-xs bg-slate-950/60 p-4 border border-slate-850 rounded-xl mt-2">
            <div className="flex justify-between border-b border-slate-900 pb-1">
              <span className="text-slate-500">Declarant</span>
              <span className="text-white font-bold">{declarantName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Jurisdiction</span>
              <span className="text-white font-semibold font-mono">{declarationJurisdiction}</span>
            </div>
          </div>
        </div>

        <p className="text-[9px] text-center text-slate-500 leading-snug font-mono">
          Asserted Rights: CCPA § 1798.120 / GDPR Art. 21 / FCC Part 15 notice.
        </p>
      </div>
    </motion.div>
  )}
</AnimatePresence>
    </>
  );
};

export default BeaconLegalTab;
