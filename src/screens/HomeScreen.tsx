import React, { useEffect, useState, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    StatusBar,
    Dimensions,
    Platform
} from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useFocusEffect } from '@react-navigation/native';
import { getTransactions, initDB, Transaction } from '../db/database';
import DashboardCharts from '../components/DashboardCharts';

const { width } = Dimensions.get('window');
const BOX_WIDTH = (width - 60) / 2;

export default function HomeScreen({ navigation }: any) {
    const [data, setData] = useState<Transaction[]>([]);
    const [displayCurrency, setDisplayCurrency] = useState<'$' | '₹'>('$');
    const [exchangeRate, setExchangeRate] = useState(86);

    // Dashboard Metrics
    const [thisMonthEarnings, setThisMonthEarnings] = useState(0);
    const [monthlySavings, setMonthlySavings] = useState(0);
    const [monthlySpend, setMonthlySpend] = useState(0);
    const [todaySpend, setTodaySpend] = useState(0);

    useEffect(() => {
        initDB();
        fetchLiveRate();
    }, []);

    const fetchLiveRate = async () => {
        try {
            const response = await fetch('https://api.exchangerate-api.com/v4/latest/USD');
            const json = await response.json();
            if (json.rates && json.rates.INR) setExchangeRate(json.rates.INR);
        } catch (e) { }
    };

    const convert = (amount: number, itemCurrency: string) => {
        if (itemCurrency === displayCurrency) return amount;
        if (itemCurrency === '$' && displayCurrency === '₹') return amount * exchangeRate;
        if (itemCurrency === '₹' && displayCurrency === '$') return amount / exchangeRate;
        return amount;
    };

    const calculateMetrics = () => {
        const transactions = getTransactions();
        setData(transactions);

        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();
        const todayStr = now.toDateString();

        let incomeTotal = 0;
        let subTotal = 0;
        let spendTotal = 0;
        let todayTotal = 0;

        transactions.forEach(t => {
            const amount = convert(t.amount, t.currency);
            const tDate = new Date(t.date);
            const isThisMonth = tDate.getMonth() === currentMonth && tDate.getFullYear() === currentYear;
            const monthDiff = (currentYear - tDate.getFullYear()) * 12 + (currentMonth - tDate.getMonth());

            // 1. INCOME
            if (t.type === 'income') {
                if (t.frequency === 'Monthly') {
                    if (t.active === 1) incomeTotal += amount;
                }
                else if (t.frequency === 'Quarterly') {
                    if (t.active === 1 && monthDiff >= 0 && monthDiff % 3 === 0) incomeTotal += amount;
                }
                else {
                    if (isThisMonth) incomeTotal += amount;
                }
            }

            // 2. SUBSCRIPTIONS
            if (t.type === 'subscription' && t.active === 1) {
                if (t.frequency === 'Monthly') subTotal += amount;
                else if (t.frequency === 'Quarterly' && monthDiff >= 0 && monthDiff % 3 === 0) subTotal += amount;
                else if (t.frequency === 'Yearly' && tDate.getMonth() === currentMonth) subTotal += amount;
            }

            // 3. EXPENSES
            if (t.type === 'expense') {
                if (isThisMonth) spendTotal += amount;
                if (tDate.toDateString() === todayStr) todayTotal += amount;
            }
        });

        setThisMonthEarnings(incomeTotal);
        setMonthlySpend(spendTotal);
        setTodaySpend(todayTotal);
        setMonthlySavings(incomeTotal - (subTotal + spendTotal));
    };

    useFocusEffect(
        useCallback(() => {
            calculateMetrics();
        }, [displayCurrency, exchangeRate])
    );

    const toggleCurrency = () => {
        setDisplayCurrency(prev => prev === '$' ? '₹' : '$');
    };

    // --- 1. NEW: Defines the whole top section as a single component ---
    const renderHeader = () => (
        <View>
            <View style={styles.header}>
                <View>
                    {/* UPDATE THIS LINE: Added the dot '.' and changed font style */}
                    <Text style={styles.logoText}>Outgo.</Text>
                    <Text style={styles.date}>{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</Text>
                </View>
                <TouchableOpacity style={styles.currencyToggle} onPress={toggleCurrency}>
                    <Text style={styles.currencyToggleText}>{displayCurrency}</Text>
                </TouchableOpacity>
            </View>

            {/* 2x2 GRID */}
            <View style={styles.gridContainer}>
                {/* Box 1: Earnings */}
                <View style={styles.gridBox}>
                    <Text style={styles.boxLabel}>Earnings (Month)</Text>
                    <Text style={[styles.boxValue, { color: '#2E7D32' }]}>
                        {displayCurrency}{thisMonthEarnings.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                    </Text>
                </View>

                {/* Box 2: Monthly Savings */}
                <View style={styles.gridBox}>
                    <Text style={styles.boxLabel}>Monthly Savings</Text>
                    <Text style={[styles.boxValue, { color: monthlySavings >= 0 ? '#2E7D32' : '#D32F2F' }]}>
                        {displayCurrency}{monthlySavings.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                    </Text>
                </View>

                {/* Box 3: TODAY'S SPEND */}
                <View style={styles.gridBox}>
                    <Text style={styles.boxLabel}>Today's Spend</Text>
                    <Text style={[styles.boxValue, { color: todaySpend === 0 ? '#2E7D32' : '#D32F2F' }]}>
                        {displayCurrency}{todaySpend.toFixed(0)}
                    </Text>
                </View>

                {/* Box 4: Monthly Spend */}
                <View style={styles.gridBox}>
                    <Text style={styles.boxLabel}>Monthly Spend</Text>
                    <Text style={[styles.boxValue, { color: '#D32F2F' }]}>
                        {displayCurrency}{monthlySpend.toFixed(0)}
                    </Text>
                </View>
            </View>

            {/* CHARTS (No longer wrapped in gridContainer) */}
            <DashboardCharts
                transactions={data}
                currencySymbol={displayCurrency}
                exchangeRate={exchangeRate}
            />

            <Text style={styles.sectionHeader}>Recent Activity</Text>
        </View>
    );

    const renderItem = ({ item }: { item: Transaction }) => {
        const isIncome = item.type === 'income';
        return (
            <View style={styles.card}>
                <View style={[styles.iconBox, { backgroundColor: isIncome ? '#E8F5E9' : (item.type === 'subscription' ? '#E3F2FD' : '#FFEBEE') }]}>
                    <Text style={[styles.iconText, { color: isIncome ? '#2E7D32' : (item.type === 'subscription' ? '#1565C0' : '#C62828') }]}>
                        {item.title.charAt(0).toUpperCase()}
                    </Text>
                </View>
                <View style={styles.info}>
                    <Text style={styles.title}>{item.title}</Text>
                    <Text style={styles.subtext}>
                        {new Date(item.date).toLocaleDateString()} • {item.category}
                    </Text>
                </View>
                <Text style={[styles.amount, { color: isIncome ? '#2E7D32' : '#D32F2F' }]}>
                    {isIncome ? '+' : '-'}{item.currency}{item.amount.toFixed(2)}
                </Text>
            </View>
        );
    };

    return (
        <View style={styles.container}>
            <StatusBar barStyle="dark-content" />

            {/* 2. MAIN LIST - Notice how we pass renderHeader here */}
            <View style={styles.listContainer}>
                <FlashList
                    data={data}
                    renderItem={renderItem}
                    // This is the Magic: Moves everything into the scrolling list
                    ListHeaderComponent={renderHeader}
                    estimatedItemSize={70}
                    contentContainerStyle={{ paddingBottom: 100 }}
                    ListEmptyComponent={
                        <Text style={styles.emptyText}>No activity yet. Tap + to add.</Text>
                    }
                />
            </View>

            <TouchableOpacity
                style={styles.fab}
                onPress={() => navigation.navigate('AddTransaction')}
                activeOpacity={0.8}
            >
                <Text style={styles.fabText}>+</Text>
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F8F9FA' },
    // Removed paddingTop from header (FlashList handles top spacing naturally now)
    header: {
        paddingTop: 60, // Keep this for StatusBar spacing
        paddingHorizontal: 20,
        paddingBottom: 20,
        backgroundColor: '#FFF',
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center'
    },
    logoText: {
        fontSize: 32,          // Slightly larger for impact
        fontWeight: '900',     // Maximum boldness
        color: '#000',         // Pure Black
        letterSpacing: -1,     // Tight spacing makes it look like a custom logo
        fontFamily: Platform.OS === 'ios' ? 'Helvetica Neue' : 'sans-serif-condensed', // Clean, sharp font
    },
    date: { fontSize: 13, color: '#888', marginTop: 4, textTransform: 'uppercase', fontWeight: '600' },
    currencyToggle: { backgroundColor: '#F0F0F0', width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
    currencyToggleText: { fontSize: 20, fontWeight: 'bold' },
    gridContainer: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', padding: 20, gap: 15 },
    gridBox: {
        width: BOX_WIDTH,
        backgroundColor: '#FFF',
        padding: 15,
        borderRadius: 16,
        shadowColor: '#000',
        shadowOpacity: 0.03,
        shadowRadius: 5,
        elevation: 2,
        justifyContent: 'center'
    },
    boxLabel: { fontSize: 12, color: '#999', textTransform: 'uppercase', fontWeight: '700', marginBottom: 8 },
    boxValue: { fontSize: 20, fontWeight: 'bold', color: '#111' },

    // Updated List Container (No padding needed, FlashList handles it)
    listContainer: { flex: 1 },

    // Moved section header padding here since it's now inside the scroll view
    sectionHeader: { fontSize: 18, fontWeight: '700', marginBottom: 15, marginTop: 10, marginLeft: 20, color: '#333' },

    card: { flexDirection: 'row', backgroundColor: '#FFF', padding: 16, borderRadius: 16, marginBottom: 12, marginHorizontal: 20, alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.03, shadowRadius: 5, elevation: 1 },
    iconBox: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center', marginRight: 15 },
    iconText: { fontSize: 18, fontWeight: 'bold' },
    info: { flex: 1 },
    title: { fontSize: 16, fontWeight: '600', color: '#111' },
    subtext: { fontSize: 13, color: '#888', marginTop: 2 },
    amount: { fontSize: 16, fontWeight: '700' },
    emptyText: { textAlign: 'center', color: '#AAA', marginTop: 50 },
    fab: { position: 'absolute', right: 25, bottom: 35, width: 64, height: 64, borderRadius: 32, backgroundColor: '#111', justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.3, shadowOffset: { width: 0, height: 4 }, elevation: 8 },
    fabText: { fontSize: 32, color: '#FFF', marginTop: -4, fontWeight: '400' }
});