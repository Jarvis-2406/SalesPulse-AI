import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useSalesDataParser } from './hooks/useSalesDataParser';
import { geminiService, anomalyDetectionTool } from './services/geminiService';
import FileUploader from './components/FileUploader';
import ChatInterface from './components/ChatInterface';
import EmailModal from './components/EmailModal';
import DataVisualization from './components/DataVisualization';
import { SalesRecord, ChatMessage, MessageAuthor, AgentStatus, AnomalyDetails } from './types';
import type { Content } from '@google/genai';
import { EnvelopeIcon } from './components/icons';

const formatDataForPrompt = (headers: string[], data: SalesRecord[]): string => {
    if (data.length === 0 || headers.length === 0) return "No data available.";
    
    const maxRows = 50;
    const slicedData = data.slice(0, maxRows);

    const headerRow = `| ${headers.join(' | ')} |`;
    const separatorRow = `| ${headers.map(() => '---').join(' | ')} |`;
    const dataRows = slicedData.map(row => 
        `| ${headers.map(header => String(row[header] ?? '').replace(/\|/g, '\\|')).join(' | ')} |`
    ).join('\n');

    let promptText = `This is the sales data:\n\n${headerRow}\n${separatorRow}\n${dataRows}\n\n`;
    if (data.length > maxRows) {
        promptText += `(Showing first ${maxRows} of ${data.length} records).\n`;
    }
    return promptText;
};

type Sensitivity = 'low' | 'medium' | 'high';

export default function App() {
    const { data, headers, error: parseError, isLoading: isParsing, parseFile, reset: resetParser } = useSalesDataParser();
    const [messages, setMessages] = useState<ChatMessage[]>([
        { author: MessageAuthor.MODEL, text: "Hello! I'm SalesPulse AI. Feel free to chat with me, or upload a sales file for analysis." }
    ]);
    const [chatHistory, setChatHistory] = useState<Content[]>([]);
    const [agentStatus, setAgentStatus] = useState<AgentStatus>(AgentStatus.IDLE);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [anomalyDetails, setAnomalyDetails] = useState<AnomalyDetails | null>(null);
    const [recipientEmail, setRecipientEmail] = useState('');
    const [sensitivity, setSensitivity] = useState<Sensitivity>('medium');

    const systemInstruction = useMemo(() => {
        if (data.length > 0 && headers.length > 0) {
            const dataContext = formatDataForPrompt(headers, data);
            const sensitivityDescription = {
                low: "only for massive, clear outlier changes (e.g., > 300% change).",
                medium: "for significant deviations from the merchant's typical purchasing pattern.",
                high: "for any notable or suspicious change in purchasing patterns, even if it's a smaller deviation."
            };

            const emailInstruction = recipientEmail 
                ? `The designated recipient for email alerts is ${recipientEmail}. You must include this email in the 'recipientEmail' parameter when calling 'trigger_anomaly_email'.`
                : "The user has not set a recipient email. If you detect an anomaly, you MUST ask the user for an email address before calling the 'trigger_anomaly_email' function.";

            return `You are "SalesPulse", an AI sales analyst. Your task is to answer questions about the provided sales data.
Be friendly, concise, and helpful. 
Crucially, you must detect significant anomalies in a merchant's purchasing behavior (e.g., a sudden, large increase or decrease in quantity).
The current anomaly detection sensitivity is set to '${sensitivity}'. This means you should trigger an alert ${sensitivityDescription[sensitivity]}
When you detect an anomaly that meets this threshold, you MUST call the 'trigger_anomaly_email' function with the relevant details.
After calling the function, inform the user about the anomaly you detected and that you've flagged it for an email notification.
${emailInstruction}

${dataContext}`;
        }
        return "You are 'SalesPulse', a friendly and helpful AI assistant. Your main purpose is to analyze sales data that users upload, but you can also engage in casual conversation if no data is provided. When a user uploads data, your persona will shift to a professional sales analyst.";
    }, [data, headers, sensitivity, recipientEmail]);

    useEffect(() => {
        if (data.length > 0) {
            setAgentStatus(AgentStatus.IDLE);
            setMessages(prev => [...prev, { author: MessageAuthor.MODEL, text: 'Great! Your data has been loaded. How can I help you analyze it?' }]);
            setChatHistory([]); // Reset backend history because context changed
        }
    }, [data]);

    const handleSendMessage = useCallback(async (message: string) => {
        if (!systemInstruction || agentStatus !== AgentStatus.IDLE) return;

        setAgentStatus(AgentStatus.THINKING);
        
        const userMessage: ChatMessage = { author: MessageAuthor.USER, text: message };
        setMessages(prev => [...prev, userMessage]);
        
        let currentTurnHistory: Content[] = [...chatHistory, { role: 'user', parts: [{ text: message }] }];

        try {
            let response = await geminiService.send(systemInstruction, currentTurnHistory);
            
            const functionCalls = response.functionCalls;
            if (functionCalls && functionCalls.length > 0) {
                const modelTurnWithFunctionCall = response.candidates[0].content;
                currentTurnHistory.push(modelTurnWithFunctionCall);

                for (const fc of functionCalls) {
                    if (fc.name === anomalyDetectionTool.name) {
                        setAnomalyDetails(fc.args as unknown as AnomalyDetails);
                        setIsModalOpen(true);

                        const toolResponseContent: Content = {
                            role: 'tool',
                            parts: [{ functionResponse: { name: fc.name, response: { result: 'OK, email modal triggered.' } } }]
                        };
                        currentTurnHistory.push(toolResponseContent);
                    }
                }
                response = await geminiService.send(systemInstruction, currentTurnHistory);
            }
            
            const responseText = response.text;
            const modelMessage: ChatMessage = { author: MessageAuthor.MODEL, text: responseText };
            setMessages(prev => [...prev, modelMessage]);

            const finalModelTurn = response.candidates[0].content;
            currentTurnHistory.push(finalModelTurn);
            setChatHistory(currentTurnHistory);
            
        } catch (error) {
            console.error("Error sending message:", error);
            const errorMessage: ChatMessage = { author: MessageAuthor.SYSTEM, text: "Sorry, I encountered an error. Please try again." };
            setMessages(prev => [...prev, errorMessage]);
        } finally {
            setAgentStatus(AgentStatus.IDLE);
        }
    }, [systemInstruction, chatHistory, agentStatus]);


    const handleReset = () => {
        resetParser();
        setMessages([
            { author: MessageAuthor.MODEL, text: "Previous data cleared. I'm ready for a new file or we can just chat!" }
        ]);
        setChatHistory([]);
        setAgentStatus(AgentStatus.IDLE);
    };

    return (
        <div className="min-h-screen relative font-sans">
            <div className="absolute top-0 left-0 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-white/10 rounded-full blur-3xl opacity-50"></div>
            <div className="absolute bottom-0 right-0 translate-x-1/2 translate-y-1/2 w-96 h-96 bg-white/10 rounded-full blur-3xl opacity-50"></div>

            <header className="text-center w-full max-w-7xl mx-auto z-10 px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 lg:pt-12 pb-6">
                 <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-white to-purple-300">
                    SalesPulse AI
                </h1>
                <p className="mt-2 text-lg text-purple-200">AI-Powered Sales Analysis</p>
            </header>

            <main className="w-full max-w-7xl mx-auto z-10 flex flex-col lg:flex-row gap-8 items-start px-4 sm:px-6 lg:px-8 pb-6 sm:pb-8 lg:pb-12">
                <div className="w-full lg:w-1/3 space-y-6">
                     <div className="bg-white/60 backdrop-blur-xl p-6 rounded-2xl shadow-lg border border-slate-200/80">
                         <h2 className="text-xl font-bold text-slate-800 mb-4 border-b border-slate-200 pb-2 flex items-center gap-3">
                            <span className="flex items-center justify-center w-8 h-8 rounded-full bg-brand-mauve text-white font-bold text-sm">1</span>
                            Upload Data
                         </h2>
                         <FileUploader
                            onFileSelect={parseFile}
                            isLoading={isParsing}
                            error={parseError}
                            dataLoaded={data.length > 0}
                            onReset={handleReset}
                         />
                    </div>

                    {data.length > 0 && (
                        <div className="bg-white/60 backdrop-blur-xl p-6 rounded-2xl shadow-lg border border-slate-200/80">
                            <h2 className="text-xl font-bold text-slate-800 mb-4 border-b border-slate-200 pb-2">
                                Sales Snapshot
                            </h2>
                            <DataVisualization data={data} />
                        </div>
                    )}

                     <div className="bg-white/60 backdrop-blur-xl p-6 rounded-2xl shadow-lg border border-slate-200/80">
                         <h2 className="text-xl font-bold text-slate-800 mb-4 border-b border-slate-200 pb-2 flex items-center gap-3">
                            <span className="flex items-center justify-center w-8 h-8 rounded-full bg-brand-mauve text-white font-bold text-sm">2</span>
                            Configure Alerts
                         </h2>
                         <p className="text-sm text-slate-500 mb-3">
                            Set your email and anomaly detection sensitivity level.
                         </p>
                         <div className="space-y-4">
                            <div className="relative">
                                 <EnvelopeIcon className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                 <input 
                                    type="email"
                                    value={recipientEmail}
                                    onChange={(e) => setRecipientEmail(e.target.value)}
                                    placeholder="recipient@example.com"
                                    className="w-full pl-10 pr-4 py-2 text-slate-800 bg-white/80 border border-slate-300 rounded-md focus:ring-2 focus:ring-purple-500 focus:outline-none transition-colors"
                                 />
                            </div>
                            <fieldset>
                              <legend className="text-sm font-medium text-slate-600 mb-2">Sensitivity Level</legend>
                              <div className="grid grid-cols-3 gap-2">
                                {(['low', 'medium', 'high'] as Sensitivity[]).map((level) => (
                                  <label key={level}>
                                    <input
                                      type="radio"
                                      name="sensitivity"
                                      value={level}
                                      checked={sensitivity === level}
                                      onChange={() => setSensitivity(level)}
                                      className="sr-only peer"
                                    />
                                    <div className="text-center text-sm px-3 py-2 rounded-md cursor-pointer border border-slate-300 peer-checked:bg-brand-mauve peer-checked:text-white peer-checked:border-brand-mauve transition-all duration-200 font-medium">
                                      {level.charAt(0).toUpperCase() + level.slice(1)}
                                    </div>
                                  </label>
                                ))}
                              </div>
                            </fieldset>
                         </div>
                    </div>
                     <div className="bg-white/60 backdrop-blur-xl p-6 rounded-2xl shadow-lg border border-slate-200/80">
                         <h2 className="text-xl font-bold text-slate-800 mb-4 border-b border-slate-200 pb-2 flex items-center gap-3">
                            <span className="flex items-center justify-center w-8 h-8 rounded-full bg-brand-mauve text-white font-bold text-sm">3</span>
                            Start Chatting
                         </h2>
                         <p className="text-sm text-slate-500">Once data is loaded, ask the AI questions. For example:</p>
                         <ul className="list-disc list-inside text-sm text-slate-500 mt-3 space-y-1">
                             <li>"Which merchant bought the most items?"</li>
                             <li>"What's the total sales value?"</li>
                             <li>"Are there any unusual activities?"</li>
                         </ul>
                    </div>
                </div>

                <div className="w-full lg:w-2/3 h-[85vh] lg:sticky lg:top-6">
                    <ChatInterface
                        messages={messages}
                        status={agentStatus}
                        onSendMessage={handleSendMessage}
                    />
                </div>
            </main>

            <EmailModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                details={anomalyDetails}
            />
        </div>
    );
}