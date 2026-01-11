import React, { useState } from 'react';
import {
    View,
    Text,
    TextInput,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    KeyboardAvoidingView,
    Platform,
    Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import DateTimePicker from '@react-native-community/datetimepicker';
import { addTransaction } from '../db/database';

export default function AddTransactionScreen({ navigation }: any) {
    const [mode, setMode] = useState<'expense' | 'subscription' | 'income'>('expense');
    const [title, setTitle] = useState('');
    const [amount, setAmount] = useState('');
    const [currency, setCurrency] = useState('$');
    const [showCurrencyPicker, setShowCurrencyPicker] = useState(false);
    const [category, setCategory] = useState('General');
    const [frequency, setFrequency] = useState('Monthly');

    // Date State
    const [date, setDate] = useState(new Date());
    const [showDatePicker, setShowDatePicker] = useState(false);

    // New: Salary Schedule Logic
    const [salarySchedule, setSalarySchedule] = useState('exact_date');

    const categories = ['Food', 'Transport', 'Shopping', 'Entertainment', 'Bills', 'Health'];
    const incomeCategories = ['Salary', 'Freelance', 'Gift', 'Investment', 'Refund'];
    const currencies = ['$', '₹', '€', '£'];

    // Salary Options Configuration
    const salaryOptions = [
        { id: 'exact_date', label: 'Specific Date', sub: `Always on the ${date.getDate()}${getOrdinal(date.getDate())}` },
        { id: 'last_day', label: 'Last Day of Month', sub: '28th, 30th, or 31st' },
        { id: 'last_working_day', label: 'Last Working Day', sub: 'Before weekend if needed' },
        { id: 'first_day', label: 'First Day of Month', sub: 'Always the 1st' },
        { id: 'first_working_day', label: 'First Working Day', sub: 'After weekend if needed' },
    ];

    function getOrdinal(n: number) {
        const s = ["th", "st", "nd", "rd"];
        const v = n % 100;
        return s[(v - 20) % 10] || s[v] || s[0];
    }

    const onDateChange = (event: any, selectedDate?: Date) => {
        setShowDatePicker(false);
        if (selectedDate) setDate(selectedDate);
    };

    const handleSave = () => {
        if (!title || !amount) {
            Alert.alert('Missing Info', 'Please enter a title and amount');
            return;
        }
        const numAmount = parseFloat(amount);
        if (isNaN(numAmount)) {
            Alert.alert('Error', 'Please enter a valid amount');
            return;
        }

        try {
            addTransaction(
                title,
                numAmount,
                currency,
                mode,
                category,
                date,
                (mode === 'subscription' || mode === 'income') ? frequency : 'one-time',
                mode === 'income' && category === 'Salary' ? salarySchedule : 'exact_date' // Pass selected logic
            );
            navigation.goBack();
        } catch (e) {
            console.error(e);
            Alert.alert('Error', 'Could not save transaction');
        }
    };

    return (
        <View style={styles.mainContainer}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                style={{ flex: 1 }}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
            >
                <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">

                    {/* Top Toggle */}
                    <View style={styles.toggleContainer}>
                        <TouchableOpacity style={[styles.toggleBtn, mode === 'expense' && styles.activeBtn]} onPress={() => setMode('expense')}>
                            <Text style={[styles.toggleText, mode === 'expense' && styles.activeText]}>Expense</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={[styles.toggleBtn, mode === 'subscription' && styles.activeBtn]} onPress={() => setMode('subscription')}>
                            <Text style={[styles.toggleText, mode === 'subscription' && styles.activeText]}>Sub</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={[styles.toggleBtn, mode === 'income' && styles.activeBtn]} onPress={() => { setMode('income'); setCategory('Salary'); }}>
                            <Text style={[styles.toggleText, mode === 'income' && styles.activeText]}>Income</Text>
                        </TouchableOpacity>
                    </View>

                    {/* Title */}
                    <Text style={styles.label}>Title</Text>
                    <TextInput
                        style={styles.input}
                        placeholder={mode === 'income' ? "e.g. Google Salary" : "e.g. Netflix"}
                        placeholderTextColor="#999"
                        value={title}
                        onChangeText={setTitle}
                    />

                    {/* Amount */}
                    <Text style={styles.label}>Amount</Text>
                    <View style={styles.amountContainer}>
                        <TouchableOpacity style={styles.currencyButton} onPress={() => setShowCurrencyPicker(!showCurrencyPicker)}>
                            <Text style={styles.currencyText}>{currency} ▼</Text>
                        </TouchableOpacity>
                        <TextInput
                            style={[styles.input, styles.amountInput]}
                            placeholder="0.00"
                            placeholderTextColor="#999"
                            keyboardType="numeric"
                            value={amount}
                            onChangeText={setAmount}
                        />
                        {showCurrencyPicker && (
                            <View style={styles.dropdown}>
                                {currencies.map((curr) => (
                                    <TouchableOpacity key={curr} style={styles.dropdownItem} onPress={() => { setCurrency(curr); setShowCurrencyPicker(false); }}>
                                        <Text style={styles.dropdownItemText}>{curr}</Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        )}
                    </View>

                    {/* Date Picker (Hidden if using Last/First day logic, optional UX choice, but kept for reference) */}
                    <Text style={styles.label}>
                        {mode === 'income' ? 'Approx. Date' : 'Billing Date'}
                    </Text>
                    <TouchableOpacity style={styles.dateBtn} onPress={() => setShowDatePicker(true)}>
                        <Text style={styles.dateText}>
                            {date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                        </Text>
                        <Text style={styles.calendarIcon}>📅</Text>
                    </TouchableOpacity>
                    {showDatePicker && (
                        <DateTimePicker
                            value={date}
                            mode="date"
                            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                            onChange={onDateChange}
                        />
                    )}

                    {/* Category */}
                    <Text style={styles.label}>Category</Text>
                    <View style={styles.chipContainer}>
                        {(mode === 'income' ? incomeCategories : categories).map((cat) => (
                            <TouchableOpacity key={cat} style={[styles.chip, category === cat && styles.activeChip]} onPress={() => setCategory(cat)}>
                                <Text style={[styles.chipText, category === cat && styles.activeChipText]}>{cat}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>

                    {/* Frequency & Salary Logic */}
                    {(mode === 'subscription' || mode === 'income') && (
                        <View style={styles.subOptions}>
                            <Text style={styles.label}>{mode === 'income' ? 'Frequency' : 'Billing Cycle'}</Text>
                            <View style={styles.row}>
                                <TouchableOpacity style={[styles.cycleBtn, frequency === 'Monthly' && styles.activeCycle]} onPress={() => setFrequency('Monthly')}>
                                    <Text style={[styles.cycleText, frequency === 'Monthly' && styles.activeCycleText]}>Monthly</Text>
                                </TouchableOpacity>
                                <TouchableOpacity style={[styles.cycleBtn, frequency === 'Quarterly' && styles.activeCycle]} onPress={() => setFrequency('Quarterly')}>
                                    <Text style={[styles.cycleText, frequency === 'Quarterly' && styles.activeCycleText]}>Quarterly</Text>
                                </TouchableOpacity>
                                <TouchableOpacity style={[styles.cycleBtn, frequency === 'Yearly' && styles.activeCycle]} onPress={() => setFrequency('Yearly')}>
                                    <Text style={[styles.cycleText, frequency === 'Yearly' && styles.activeCycleText]}>Yearly</Text>
                                </TouchableOpacity>
                                {mode === 'income' && (
                                    <TouchableOpacity style={[styles.cycleBtn, frequency === 'one-time' && styles.activeCycle]} onPress={() => setFrequency('one-time')}>
                                        <Text style={[styles.cycleText, frequency === 'one-time' && styles.activeCycleText]}>One-Time</Text>
                                    </TouchableOpacity>
                                )}
                            </View>

                            {/* === SPECIAL SALARY LOGIC (Only visible for Monthly Salary) === */}
                            {mode === 'income' && category === 'Salary' && frequency === 'Monthly' && (
                                <View style={styles.salarySection}>
                                    <Text style={styles.salaryHeader}>When is it credited?</Text>
                                    {salaryOptions.map((opt) => (
                                        <TouchableOpacity
                                            key={opt.id}
                                            style={[styles.salaryOption, salarySchedule === opt.id && styles.activeSalaryOption]}
                                            onPress={() => setSalarySchedule(opt.id)}
                                        >
                                            <View style={[styles.radioCircle, salarySchedule === opt.id && styles.activeRadioCircle]}>
                                                {salarySchedule === opt.id && <View style={styles.radioDot} />}
                                            </View>
                                            <View>
                                                <Text style={[styles.salaryLabel, salarySchedule === opt.id && styles.activeSalaryLabel]}>{opt.label}</Text>
                                                <Text style={styles.salarySub}>{opt.sub}</Text>
                                            </View>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            )}
                        </View>
                    )}

                </ScrollView>

                <SafeAreaView edges={['bottom']} style={styles.footer}>
                    <TouchableOpacity
                        style={[styles.saveBtn, { backgroundColor: mode === 'income' ? '#2E7D32' : '#000' }]}
                        onPress={handleSave}
                    >
                        <Text style={styles.saveBtnText}>Save</Text>
                    </TouchableOpacity>
                </SafeAreaView>

            </KeyboardAvoidingView>
        </View>
    );
}

const styles = StyleSheet.create({
    mainContainer: { flex: 1, backgroundColor: '#F8F9FA' },
    scrollContent: { padding: 20, paddingBottom: 20 },
    toggleContainer: { flexDirection: 'row', backgroundColor: '#E0E0E0', borderRadius: 12, padding: 4, marginBottom: 25 },
    toggleBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 10 },
    activeBtn: { backgroundColor: '#FFF', elevation: 2 },
    toggleText: { fontSize: 13, fontWeight: '600', color: '#777' },
    activeText: { color: '#000' },
    label: { fontSize: 14, fontWeight: '700', marginBottom: 8, color: '#333', marginTop: 10 },
    input: { backgroundColor: '#FFF', padding: 16, borderRadius: 12, fontSize: 16, borderWidth: 1, borderColor: '#EEE', color: '#000' },
    amountContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', borderRadius: 12, borderWidth: 1, borderColor: '#EEE', zIndex: 10 },
    currencyButton: { paddingHorizontal: 16, paddingVertical: 16, borderRightWidth: 1, borderRightColor: '#EEE' },
    currencyText: { fontSize: 18, fontWeight: 'bold', color: '#333' },
    amountInput: { flex: 1, borderWidth: 0, paddingLeft: 12, height: '100%' },
    dropdown: { position: 'absolute', top: 60, left: 0, backgroundColor: '#FFF', borderRadius: 12, elevation: 5, width: 80, zIndex: 100, borderWidth: 1, borderColor: '#EEE' },
    dropdownItem: { padding: 15, alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#F5F5F5' },
    dropdownItemText: { fontSize: 18, fontWeight: 'bold' },
    dateBtn: { backgroundColor: '#FFF', padding: 16, borderRadius: 12, borderWidth: 1, borderColor: '#EEE', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    dateText: { fontSize: 16, color: '#000' },
    calendarIcon: { fontSize: 16 },
    chipContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 5 },
    chip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: '#EEE' },
    activeChip: { backgroundColor: '#000' },
    chipText: { color: '#555', fontWeight: '500' },
    activeChipText: { color: '#FFF' },
    subOptions: { marginTop: 20, padding: 16, backgroundColor: '#FFF3E0', borderRadius: 12, borderWidth: 1, borderColor: '#FFCC80' },
    row: { flexDirection: 'row', gap: 10 },
    cycleBtn: { flex: 1, padding: 12, borderRadius: 8, alignItems: 'center', backgroundColor: '#FFF', borderWidth: 1, borderColor: '#FFCC80' },
    activeCycle: { backgroundColor: '#FF9800', borderColor: '#F57C00' },
    cycleText: { fontWeight: '600', color: '#E65100' },
    activeCycleText: { color: '#FFF' },
    footer: { padding: 20, backgroundColor: '#FFF', borderTopWidth: 1, borderColor: '#EEE' },
    saveBtn: { padding: 18, borderRadius: 16, alignItems: 'center' },
    saveBtnText: { color: '#FFF', fontSize: 18, fontWeight: '700' },

    // === NEW STYLES FOR SALARY SELECTOR ===
    salarySection: { marginTop: 20, borderTopWidth: 1, borderTopColor: '#FFCC80', paddingTop: 15 },
    salaryHeader: { fontSize: 14, fontWeight: '700', marginBottom: 10, color: '#E65100' },
    salaryOption: { flexDirection: 'row', alignItems: 'center', padding: 12, marginBottom: 8, borderRadius: 10, backgroundColor: '#FFF', borderWidth: 1, borderColor: 'transparent' },
    activeSalaryOption: { backgroundColor: '#FFF8E1', borderColor: '#FFB74D' },
    radioCircle: { height: 20, width: 20, borderRadius: 10, borderWidth: 2, borderColor: '#CCC', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
    activeRadioCircle: { borderColor: '#E65100' },
    radioDot: { height: 10, width: 10, borderRadius: 5, backgroundColor: '#E65100' },
    salaryLabel: { fontSize: 14, fontWeight: '600', color: '#333' },
    activeSalaryLabel: { color: '#E65100' },
    salarySub: { fontSize: 11, color: '#888' }
});