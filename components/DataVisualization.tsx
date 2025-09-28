import React, { useMemo } from 'react';
import { SalesRecord } from '../types';

// Recharts is loaded from a CDN, so we declare it to satisfy TypeScript
declare const Recharts: any;

// Heuristic function to find a key in the data headers
const findKey = (keys: string[], potentialNames:string[]): string | undefined => {
    for (const name of potentialNames) {
        const foundKey = keys.find(k => k.toLowerCase().replace(/_/g, ' ').includes(name));
        if (foundKey) return foundKey;
    }
    return undefined;
};

const ChartState: React.FC<{ message: string }> = ({ message }) => (
    <div className="flex items-center justify-center h-64 bg-slate-100/50 rounded-lg">
        <p className="text-sm text-slate-500 text-center p-4">{message}</p>
    </div>
);

interface DataVisualizationProps {
  data: SalesRecord[];
}

const DataVisualization: React.FC<DataVisualizationProps> = ({ data }) => {
    const chartState = useMemo(() => {
        if (data.length === 0 || !(window as any).Recharts) {
            return { status: 'loading' as const };
        }

        const headers = Object.keys(data[0]);
        const merchantKey = findKey(headers, ['merchant', 'customer', 'store', 'client', 'name']);
        const quantityKey = findKey(headers, ['quantity', 'qty', 'units', 'sold', 'items']);
        
        if (!merchantKey || !quantityKey) {
            return { status: 'error' as const, message: "Could not generate chart. Ensure your data has 'merchant' and 'quantity' columns." };
        }
        
        const salesByMerchant = data.reduce<Record<string, number>>((acc, record) => {
            const merchantName = String(record[merchantKey]);
            const quantity = Number(record[quantityKey]);

            if (merchantName && !isNaN(quantity)) {
                acc[merchantName] = (acc[merchantName] || 0) + quantity;
            }
            return acc;
        }, {});

        const sortedMerchants = Object.entries(salesByMerchant)
            .map(([name, quantity]) => ({ name, quantity }))
            .sort((a, b) => b.quantity - a.quantity);
        
        const top5 = sortedMerchants.slice(0, 5);
        
        if (top5.length === 0) {
             return { status: 'empty' as const };
        }
        
        return { status: 'success' as const, payload: top5 };

    }, [data]);

    if (chartState.status === 'loading') {
        return <ChartState message="Loading chart..." />;
    }
    
    if (chartState.status === 'error') {
         return <ChartState message={chartState.message} />;
    }

    if (chartState.status === 'empty') {
         return <ChartState message="No data to display in the chart." />;
    }
    
    const { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } = (window as any).Recharts;

    return (
        <div className="h-72 w-full -ml-4">
            <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartState.payload} margin={{ top: 5, right: 20, left: 0, bottom: 40 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis 
                        dataKey="name" 
                        tick={{ fontSize: 10, fill: '#475569' }} 
                        interval={0} 
                        angle={-35} 
                        textAnchor="end"
                    />
                    <YAxis tick={{ fontSize: 12, fill: '#475569' }} />
                    <Tooltip
                        cursor={{ fill: 'rgba(156, 96, 155, 0.4)' }}
                        contentStyle={{
                            backgroundColor: 'rgba(255, 255, 255, 0.9)',
                            backdropFilter: 'blur(4px)',
                            border: '1px solid #e2e8f0',
                            borderRadius: '0.75rem',
                            boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
                        }}
                    />
                    <Bar dataKey="quantity" name="Total Quantity" fill="#9c609b" radius={[4, 4, 0, 0]} />
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
};

export default DataVisualization;