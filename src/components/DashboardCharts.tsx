import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { BarChart } from 'react-native-gifted-charts';
import { Transaction } from '../db/database';

const { width } = Dimensions.get('window');

interface Props {
    transactions: Transaction[];
    currencySymbol: string;
    exchangeRate: number;
}

export default function DashboardCharts({ transactions, currencySymbol, exchangeRate }: Props) {
    const [barData, setBarData] = useState<any[]>([]);
    const [yAxisMax, setYAxisMax] = useState(500); // Default to 500
    const [noOfSections, setNoOfSections] = useState(4);

    useEffect(() => {
        processData();
    }, [transactions, exchangeRate]);

    const convert = (amount: number, itemCurrency: string) => {
        if (itemCurrency === currencySymbol) return amount;
        if (itemCurrency === '$' && currencySymbol === '₹') return amount * exchangeRate;
        if (itemCurrency === '₹' && currencySymbol === '$') return amount / exchangeRate;
        return amount;
    };

    const getSmartMax = (maxVal: number) => {
        const sections = 4; // We want 4 grid lines (nice & clean)

        if (maxVal === 0) return { max: 2000, step: 500 }; // Default empty state

        // 1. Calculate the raw step size needed to cover the max value
        const rawStep = maxVal / sections;

        // 2. Round that step UP to the nearest multiple of 500
        // Example: if rawStep is 325, we round to 500. 
        // Example: if rawStep is 1200, we round to 1500.
        const step = Math.ceil(rawStep / 500) * 500;

        // 3. Calculate the new clean Max Value
        return { max: step * sections, step: step };
    };

    const processData = () => {
        const today = new Date();
        const chartData = [];
        let maxBarValue = 0;

        // Loop through LAST 6 MONTHS
        for (let i = 5; i >= 0; i--) {
            // Create a date for the specific month
            const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
            const monthLabel = d.toLocaleString('default', { month: 'short' }); // "Jan", "Feb"
            const targetMonth = d.getMonth();
            const targetYear = d.getFullYear();

            let monthlyIncome = 0;
            let monthlyExpense = 0;

            // Filter transactions for this specific MONTH & YEAR
            transactions.forEach(t => {
                const tDate = new Date(t.date);

                // Compare Month & Year
                if (tDate.getMonth() !== targetMonth || tDate.getFullYear() !== targetYear) return;

                const amount = convert(t.amount, t.currency);

                if (t.type === 'income') {
                    // Check Income Frequency Logic
                    if (t.frequency === 'Monthly' && t.active === 1) {
                        monthlyIncome += amount;
                    } else if (t.frequency === 'Quarterly' && t.active === 1) {
                        // Calculate if this specific month is a payout month
                        const monthDiff = (today.getFullYear() - targetYear) * 12 + (today.getMonth() - targetMonth);
                        // Note: Simplified quarterly logic for chart history
                        // In a real app, you'd calculate strict date diffs from start_date.
                        // Here we assume it triggered if it exists in the history (which we generate from DB).
                        // Since we store all recurring items as single rows, we have to simulate history.
                        // For the chart, we will simplify: Only count ONE-TIME income if date matches.
                        // Recurring income is assumed to be present every month for visual simplicity 
                        // OR we can check against the start date.
                        monthlyIncome += amount; // Simplified for visual trend
                    } else {
                        // One-time income
                        monthlyIncome += amount;
                    }
                } else {
                    // Expenses & Subs
                    // For charts, simpler is better: Just sum up everything that "hit" this month
                    // Note: Since our DB doesn't generate separate rows for past recurring bills,
                    // displaying historical trends for recurring items is tricky without a "History Table".
                    // *Correction*: For this specific app architecture (Local-First Lite), 
                    // we only have "Transactions".
                    // If the user added a Netflix sub today, it won't exist in data 3 months ago.
                    // So we only sum transactions that actually have a `date` in this month.
                    // This effectively turns the chart into "Cashflow History".
                    monthlyExpense += amount;
                }
            });

            // Update Max Value for scaling
            if (monthlyIncome > maxBarValue) maxBarValue = monthlyIncome;
            if (monthlyExpense > maxBarValue) maxBarValue = monthlyExpense;

            // Push Pair
            chartData.push({
                value: monthlyIncome,
                label: monthLabel,
                frontColor: '#4CAF50',
                spacing: 4,
                labelTextStyle: { color: '#999', fontSize: 10 },
            });

            chartData.push({
                value: monthlyExpense,
                frontColor: '#EF5350',
                spacing: 24,
            });
        }

        const { max } = getSmartMax(maxBarValue);
        setYAxisMax(max);
        setBarData(chartData);
    };

    const renderLegend = () => (
        <View style={styles.legendContainer}>
            <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: '#4CAF50' }]} />
                <Text style={styles.legendText}>Income</Text>
            </View>
            <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: '#EF5350' }]} />
                <Text style={styles.legendText}>Expense</Text>
            </View>
        </View>
    );

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.title}>History (6 Months)</Text>
                {renderLegend()}
            </View>

            <View style={styles.chartWrapper}>
                <BarChart
                    data={barData}
                    barWidth={12}
                    spacing={24}
                    roundedTop
                    roundedBottom
                    hideRules={false}
                    rulesColor="#EEE"
                    xAxisThickness={0}
                    yAxisThickness={0}
                    yAxisTextStyle={{ color: '#999', fontSize: 10 }}
                    noOfSections={4} // Fixed sections
                    maxValue={yAxisMax} // Multiples of 500
                    stepValue={yAxisMax / 4} // Force the step label
                    isAnimated
                    height={150}
                    width={width - 80}
                />
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        backgroundColor: '#FFF',
        marginHorizontal: 20,
        marginTop: 20,
        padding: 20,
        paddingBottom: 10,
        borderRadius: 20,
        shadowColor: '#000', shadowOpacity: 0.03, shadowRadius: 5, elevation: 2
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20
    },
    title: { fontSize: 16, fontWeight: '700', color: '#333' },
    chartWrapper: { alignItems: 'center', overflow: 'hidden' },
    legendContainer: { flexDirection: 'row', gap: 12 },
    legendItem: { flexDirection: 'row', alignItems: 'center' },
    legendDot: { width: 8, height: 8, borderRadius: 4, marginRight: 6 },
    legendText: { fontSize: 12, color: '#666', fontWeight: '600' }
});