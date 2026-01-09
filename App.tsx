import React, { useState, useEffect, useMemo } from 'react';
import { Plus, Trash2, TrendingUp, RefreshCw, Sparkles, AlertCircle } from 'lucide-react';
import { Category, Expense } from './types';
import ExpenseChart from './components/ExpenseChart';
import { analyzeExpenses, parseSmartInput } from './services/geminiService';

const App: React.FC = () => {
  // State
  const [expenses, setExpenses] = useState<Expense[]>(() => {
    const saved = localStorage.getItem('expenses');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [exchangeRate, setExchangeRate] = useState<number>(() => {
    const saved = localStorage.getItem('exchangeRate');
    return saved ? parseFloat(saved) : 0.215; // Default rough estimate
  });

  // Form State
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<Category>(Category.FOOD);
  const [smartInput, setSmartInput] = useState('');
  
  // UI State
  const [isSmartMode, setIsSmartMode] = useState(false);
  const [isLoadingSmart, setIsLoadingSmart] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiAdvice, setAiAdvice] = useState<string | null>(null);

  // Persistence
  useEffect(() => {
    localStorage.setItem('expenses', JSON.stringify(expenses));
  }, [expenses]);

  useEffect(() => {
    localStorage.setItem('exchangeRate', exchangeRate.toString());
  }, [exchangeRate]);

  // Derived State
  const totalJPY = useMemo(() => expenses.reduce((acc, curr) => acc + curr.amountJPY, 0), [expenses]);
  const totalTWD = useMemo(() => Math.round(totalJPY * exchangeRate), [totalJPY, exchangeRate]);

  // Handlers
  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!description || !amount) return;

    const newExpense: Expense = {
      id: Date.now().toString(),
      description,
      amountJPY: parseInt(amount),
      category,
      date: new Date().toISOString(),
    };

    setExpenses([newExpense, ...expenses]);
    setDescription('');
    setAmount('');
  };

  const handleDelete = (id: string) => {
    setExpenses(expenses.filter(e => e.id !== id));
  };

  const handleSmartAdd = async () => {
    if (!smartInput.trim()) return;
    setIsLoadingSmart(true);
    try {
        const result = await parseSmartInput(smartInput);
        if (result && result.amount) {
            const newExpense: Expense = {
                id: Date.now().toString(),
                description: result.description || smartInput,
                amountJPY: result.amount,
                category: Object.values(Category).includes(result.category as Category) 
                    ? (result.category as Category) 
                    : Category.OTHER,
                date: new Date().toISOString(),
            };
            setExpenses([newExpense, ...expenses]);
            setSmartInput('');
            setIsSmartMode(false);
        } else {
            alert("AI 無法辨識金額，請手動輸入。");
        }
    } catch (e) {
        alert("AI 服務暫時無法使用。");
    } finally {
        setIsLoadingSmart(false);
    }
  };

  const handleAnalyze = async () => {
    setIsAnalyzing(true);
    setAiAdvice(null);
    const advice = await analyzeExpenses(expenses, exchangeRate);
    setAiAdvice(advice);
    setIsAnalyzing(false);
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header / Dashboard */}
      <div className="bg-gradient-to-r from-teal-600 to-emerald-600 text-white p-6 rounded-b-3xl shadow-lg">
        <header className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold tracking-tight">日本旅遊記帳趣 🇯🇵</h1>
          <div className="flex items-center space-x-2 bg-white/20 px-3 py-1 rounded-full text-sm backdrop-blur-sm">
            <span>匯率:</span>
            <input
              type="number"
              step="0.001"
              value={exchangeRate}
              onChange={(e) => setExchangeRate(parseFloat(e.target.value))}
              className="w-16 bg-transparent text-white border-b border-white/50 focus:outline-none focus:border-white text-center font-mono"
            />
          </div>
        </header>

        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white/10 p-4 rounded-2xl backdrop-blur-sm border border-white/10">
            <p className="text-teal-100 text-sm mb-1">總支出 (日幣)</p>
            <p className="text-3xl font-bold font-mono">¥{totalJPY.toLocaleString()}</p>
          </div>
          <div className="bg-white/10 p-4 rounded-2xl backdrop-blur-sm border border-white/10">
            <p className="text-teal-100 text-sm mb-1">約合台幣 (TWD)</p>
            <p className="text-3xl font-bold font-mono">NT${totalTWD.toLocaleString()}</p>
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 -mt-6">
        {/* Main Content Area */}
        <div className="space-y-6">
          
          {/* Action Card */}
          <div className="bg-white rounded-2xl shadow-md p-5 border border-gray-100">
             <div className="flex justify-between items-center mb-4">
                 <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                     <Plus className="w-5 h-5 text-teal-600" /> 新增支出
                 </h2>
                 <button 
                    onClick={() => setIsSmartMode(!isSmartMode)}
                    className="text-xs bg-indigo-50 text-indigo-600 px-2 py-1 rounded-md flex items-center gap-1 hover:bg-indigo-100 transition-colors"
                 >
                    <Sparkles className="w-3 h-3" />
                    {isSmartMode ? "切換回手動" : "AI 智慧輸入"}
                 </button>
             </div>

            {isSmartMode ? (
                 <div className="space-y-3">
                    <textarea
                        value={smartInput}
                        onChange={(e) => setSmartInput(e.target.value)}
                        placeholder="例如：在便利商店買了早餐 800 日圓..."
                        className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-teal-500 focus:border-transparent outline-none resize-none h-24 text-gray-700"
                    />
                    <button
                        onClick={handleSmartAdd}
                        disabled={isLoadingSmart || !smartInput}
                        className="w-full bg-indigo-600 text-white py-3 rounded-xl font-medium hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center gap-2"
                    >
                        {isLoadingSmart ? (
                            <><RefreshCw className="w-4 h-4 animate-spin" /> 解析中...</>
                        ) : (
                            <><Sparkles className="w-4 h-4" /> AI 紀錄</>
                        )}
                    </button>
                    <p className="text-xs text-gray-400 text-center">輸入自然語句，AI 將自動辨識金額與分類。</p>
                 </div>
            ) : (
                <form onSubmit={handleAddExpense} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                    <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">金額 (JPY)</label>
                    <input
                        type="number"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder="0"
                        className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-teal-500 outline-none text-lg font-mono"
                        required
                    />
                    </div>
                    <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">分類</label>
                    <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value as Category)}
                        className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-teal-500 outline-none h-[52px]" // Height match
                    >
                        {Object.values(Category).map((cat) => (
                        <option key={cat} value={cat}>{cat}</option>
                        ))}
                    </select>
                    </div>
                </div>
                <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">描述</label>
                    <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="例如：一蘭拉麵"
                    className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-teal-500 outline-none"
                    required
                    />
                </div>
                <button
                    type="submit"
                    className="w-full bg-teal-600 text-white py-3 rounded-xl font-medium hover:bg-teal-700 transition-colors shadow-sm active:scale-[0.99] transform duration-100"
                >
                    新增紀錄
                </button>
                </form>
            )}
          </div>

          {/* AI Analysis Section */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
             <div className="p-4 bg-gradient-to-r from-indigo-50 to-purple-50 flex justify-between items-center border-b border-indigo-100">
                <h3 className="font-bold text-indigo-900 flex items-center gap-2">
                    <TrendingUp className="w-5 h-5" /> 旅遊財務助理
                </h3>
                <button 
                    onClick={handleAnalyze}
                    disabled={isAnalyzing || expenses.length === 0}
                    className="text-xs bg-indigo-600 text-white px-3 py-1.5 rounded-full hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                    {isAnalyzing ? '分析中...' : '分析我的消費'}
                </button>
             </div>
             
             {aiAdvice && (
                 <div className="p-5 text-sm text-gray-700 leading-relaxed whitespace-pre-line bg-white">
                     {aiAdvice}
                 </div>
             )}
             
             {!aiAdvice && !isAnalyzing && (
                 <div className="p-6 text-center text-gray-400 text-sm">
                     點擊按鈕，讓 AI 幫你分析這趟旅程的錢都花去哪了！
                 </div>
             )}
          </div>

          {/* Chart Section */}
          <ExpenseChart expenses={expenses} />

          {/* List Section */}
          <div className="space-y-4">
            <h3 className="text-gray-700 font-bold ml-1">最近紀錄</h3>
            {expenses.length === 0 ? (
              <div className="text-center py-10 text-gray-400 bg-white rounded-2xl border border-dashed border-gray-200">
                <AlertCircle className="w-10 h-10 mx-auto mb-2 text-gray-300" />
                <p>還沒有消費紀錄，快去吃點好吃的吧！</p>
              </div>
            ) : (
              <div className="space-y-3">
                {expenses.map((expense) => (
                  <div key={expense.id} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex justify-between items-center group hover:border-teal-100 transition-colors">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium 
                          ${expense.category === Category.FOOD ? 'bg-orange-100 text-orange-600' : 
                            expense.category === Category.TRANSPORT ? 'bg-blue-100 text-blue-600' : 
                            expense.category === Category.SHOPPING ? 'bg-pink-100 text-pink-600' :
                            'bg-gray-100 text-gray-600'}`}>
                          {expense.category}
                        </span>
                        <span className="text-xs text-gray-400">{expense.date.split('T')[0]}</span>
                      </div>
                      <p className="text-gray-800 font-medium">{expense.description}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold font-mono text-gray-900">¥{expense.amountJPY.toLocaleString()}</p>
                      <p className="text-xs text-gray-400 font-mono">≈ NT${Math.round(expense.amountJPY * exchangeRate).toLocaleString()}</p>
                    </div>
                    <button 
                      onClick={() => handleDelete(expense.id)}
                      className="ml-4 p-2 text-gray-300 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
                      aria-label="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
};

export default App;