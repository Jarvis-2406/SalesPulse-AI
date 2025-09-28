import React from 'react';
import { AnomalyDetails } from '../types';

interface EmailModalProps {
  isOpen: boolean;
  onClose: () => void;
  details: AnomalyDetails | null;
}

const EmailModal: React.FC<EmailModalProps> = ({ isOpen, onClose, details }) => {
  if (!isOpen || !details) return null;

  const subject = `Sales Anomaly Detected: ${details.merchantName}`;
  const body = `Hi Team,\n\nAn automated sales anomaly has been detected for the merchant: ${details.merchantName}.\n\nDetails:\n- Nature of Change: ${details.changeDescription}\n- Previous Quantity: ${details.previousQuantity}\n- Current Quantity: ${details.currentQuantity}\n\nAI Summary: ${details.details}\n\nPlease investigate this activity.\n\nBest,\nSalesPulse AI`;

  const mailtoLink = `mailto:${details.recipientEmail ? encodeURIComponent(details.recipientEmail) : ''}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center p-4 backdrop-blur-sm">
      <div className="bg-white/90 backdrop-blur-xl rounded-2xl shadow-xl w-full max-w-lg transform transition-all border border-slate-200">
        <div className="p-6">
          <div className="flex items-start">
            <div className="mx-auto flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full bg-yellow-100 sm:mx-0 sm:h-10 sm:w-10">
              <svg className="h-6 w-6 text-yellow-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z" />
              </svg>
            </div>
            <div className="mt-3 text-center sm:mt-0 sm:ml-4 sm:text-left">
              <h3 className="text-lg leading-6 font-medium text-slate-900">Sales Anomaly Detected</h3>
              <div className="mt-2">
                <p className="text-sm text-slate-500">
                  A significant change was detected for <strong className="text-slate-700">{details.merchantName}</strong>.
                </p>
              </div>
            </div>
          </div>
          <div className="mt-4 border-t border-slate-200 pt-4">
            <dl className="space-y-2">
              <div className="flex justify-between text-sm"><dt className="text-slate-500">Change:</dt><dd className="font-medium text-slate-800">{details.changeDescription}</dd></div>
              <div className="flex justify-between text-sm"><dt className="text-slate-500">Previous Qty:</dt><dd className="font-medium text-slate-800">{details.previousQuantity}</dd></div>
              <div className="flex justify-between text-sm"><dt className="text-slate-500">Current Qty:</dt><dd className="font-medium text-slate-800">{details.currentQuantity}</dd></div>
            </dl>
             <div className="mt-4 text-sm bg-slate-100 p-3 rounded-md">
                <p className="text-slate-600 font-medium">AI Summary:</p>
                <p className="text-slate-500 mt-1">{details.details}</p>
             </div>
          </div>
        </div>
        <div className="bg-slate-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse rounded-b-2xl">
          <a
            href={mailtoLink}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClose}
            className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-gradient-to-br from-brand-mauve to-violet-700 text-base font-medium text-white hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-50 focus:ring-purple-500 sm:ml-3 sm:w-auto sm:text-sm transition-all"
          >
            Draft Email
          </a>
          <button
            type="button"
            onClick={onClose}
            className="mt-3 w-full inline-flex justify-center rounded-md border border-slate-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-50 focus:ring-purple-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

export default EmailModal;