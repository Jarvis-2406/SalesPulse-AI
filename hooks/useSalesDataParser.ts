import React, { useState, useCallback } from 'react';
import { SalesRecord } from '../types';

// These are loaded from CDN, so we access them via the window object.
declare const Papa: any;
declare const XLSX: any;

export const useSalesDataParser = () => {
    const [data, setData] = useState<SalesRecord[]>([]);
    const [headers, setHeaders] = useState<string[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(false);

    const parseFile = useCallback((file: File) => {
        if (!file) return;

        const fileExtension = file.name.split('.').pop()?.toLowerCase();

        if (!['csv', 'xlsx', 'xls'].includes(fileExtension!)) {
            setError('Invalid file type. Please upload a CSV or Excel file (.csv, .xlsx, .xls).');
            return;
        }

        setIsLoading(true);
        setError(null);
        setData([]);
        setHeaders([]);
        
        const handleCsvParse = () => {
            (window as any).Papa.parse(file, {
                header: true,
                skipEmptyLines: true,
                dynamicTyping: true,
                complete: (results: any) => {
                    if (results.errors.length > 0) {
                        setError('Error parsing CSV file: ' + results.errors[0].message);
                        setIsLoading(false);
                        return;
                    }
                    setHeaders(results.meta.fields || []);
                    setData(results.data as SalesRecord[]);
                    setIsLoading(false);
                },
                error: (err: Error) => {
                    setError('Error parsing CSV file: ' + err.message);
                    setIsLoading(false);
                }
            });
        };

        const handleXlsxParse = () => {
            const reader = new FileReader();
            reader.onload = (event) => {
                try {
                    const binaryStr = event.target?.result;
                    const workbook = (window as any).XLSX.read(binaryStr, { type: 'binary' });
                    const sheetName = workbook.SheetNames[0];
                    const worksheet = workbook.Sheets[sheetName];
                    const jsonData = (window as any).XLSX.utils.sheet_to_json(worksheet) as SalesRecord[];

                    if (jsonData.length > 0) {
                        setHeaders(Object.keys(jsonData[0]));
                    } else {
                        setHeaders([]);
                    }
                    setData(jsonData);
                } catch (err: any) {
                     setError('Error parsing Excel file: ' + err.message);
                } finally {
                    setIsLoading(false);
                }
            };
             reader.onerror = () => {
                setError('Error reading file.');
                setIsLoading(false);
            };
            reader.readAsBinaryString(file);
        };

        const waitForLibrary = (libName: 'Papa' | 'XLSX', callback: () => void) => {
            let attempts = 0;
            const interval = setInterval(() => {
                if (typeof (window as any)[libName] !== 'undefined') {
                    clearInterval(interval);
                    callback();
                } else {
                    attempts++;
                    if (attempts > 20) { // Wait up to 5 seconds (20 * 250ms)
                        clearInterval(interval);
                        const libDisplayName = libName === 'Papa' 
                            ? 'CSV parsing library (PapaParse)' 
                            : 'Excel parsing library (SheetJS)';
                        setError(`${libDisplayName} could not be loaded. Please check your internet connection and refresh.`);
                        setIsLoading(false);
                    }
                }
            }, 250);
        };


        if (fileExtension === 'csv') {
            if (typeof (window as any).Papa !== 'undefined') {
                handleCsvParse();
            } else {
                waitForLibrary('Papa', handleCsvParse);
            }
        } else { // xlsx or xls
            if (typeof (window as any).XLSX !== 'undefined') {
                handleXlsxParse();
            } else {
                waitForLibrary('XLSX', handleXlsxParse);
            }
        }
    }, []);

    const reset = useCallback(() => {
        setData([]);
        setHeaders([]);
        setError(null);
        setIsLoading(false);
    }, []);

    return { data, headers, error, isLoading, parseFile, reset };
};
