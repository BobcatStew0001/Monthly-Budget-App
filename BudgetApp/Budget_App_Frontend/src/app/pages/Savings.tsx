import {useState, useEffect} from 'react';
import {getSavings, createSaving, updateSaving, deleteSaving } from "../../services/savingService";
import {Saving as SavingType} from "../../types/saving";
import { formatMoney, sumMonthly } from '../../utils/money';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { EntryActions } from '../components/EntryActions';
import { Plus, PiggyBank, Target, TrendingUp, DollarSign } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const emptySaving = () => ({
  goalName: '',
  amount: 0,
  frequency: 'Monthly',
  categoryId: 18,
  targetAmount: 0,
  currentAmount: 0,
  deadline: '',
  priority: 'Medium',
});

  export function Savings() {
    const [savings, setSavings] = useState<SavingType[]>([]);
    const [showModal, setShowModal] = useState(false);
    const [newGoal, setNewGoal] = useState(emptySaving);
    // null means the form is adding a new entry rather than changing an existing one.
    const [editingId, setEditingId] = useState<number | null>(null);
    const [saveError, setSaveError] = useState('');
    const refresh = async () => setSavings(await getSavings());

    const openAddForm = () => {
      setEditingId(null);
      setNewGoal(emptySaving());
      setSaveError('');
      setShowModal(true);
    };

    const openEditForm = (saving: SavingType) => {
      setEditingId(saving.id);
      setNewGoal({
        goalName: saving.goalName ?? '',
        amount: saving.amount,
        frequency: saving.frequency,
        categoryId: saving.categoryId,
        targetAmount: saving.targetAmount,
        currentAmount: saving.currentAmount,
        deadline: saving.deadline ?? '',
        priority: saving.priority ?? 'Medium',
      });
      setSaveError('');
      setShowModal(true);
    };

    const handleSubmit = async () => {
      setSaveError('');
      try {
        if (editingId === null) {
          await createSaving(newGoal);
        } else {
          await updateSaving(editingId, newGoal);
        }
        await refresh();
        setShowModal(false);
      } catch (err) {
        // Leave the form open so nothing typed is lost.
        setSaveError(err instanceof Error ? err.message : 'Could not save.');
      }
    };

    const handleDelete = async (id: number) => {
      await deleteSaving(id);
      await refresh();
    };
    useEffect(() => {
      getSavings().then(data => setSavings(data))
    }, []);
    
    const colors = [
      'from-cyan-500 to-cyan-600',
      'from-amber-500 to-amber-600',
      'from-purple-500 to-purple-600',
      'from-emerald-500 to-emerald-600',
    ]
    const savingsGoals = savings.map((saving, index) => ({
      saving,
      name: saving.goalName || `Goal #${saving.id}`,
      target: saving.targetAmount,
      current: saving.currentAmount,
      deadline: saving.deadline,
      priority: saving.priority,
      color: colors[index % colors.length],
    }));
    const savingsProgress: {month: string; amount: number}[] = [];
      const savingsTips : string[] = [];
      const totalSavings = savingsGoals.reduce((sum, goal) => sum + goal.current, 0);
      const totalGoals = savingsGoals.reduce((sum, goal) => sum + goal.target, 0);
      const overallProgress = totalGoals > 0 ? ((totalSavings / totalGoals) * 100).toFixed(1) : '0.0';
    
    return (
        <div className="space-y-6">
          {/* Page Header */}
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-3xl font-bold text-gray-800 mb-2">Savings</h2>
              <p className="text-gray-600">Track your savings goals and progress</p>
            </div>
            <Button
                onClick={openAddForm}
                className="bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white shadow-lg">
              <Plus className="w-4 h-4 mr-2"/>
              Add Goal
            </Button>
          </div>

          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <Card className="p-6 bg-gradient-to-br from-amber-500 to-amber-600 text-white border-none shadow-xl">
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
                  <PiggyBank className="w-6 h-6"/>
                </div>
              </div>
              <div className="space-y-1">
                <p className="text-amber-100 text-sm font-medium">Total Savings</p>
                <p className="text-3xl font-bold">{formatMoney(totalSavings)}</p>
              </div>
            </Card>

            <Card className="p-6 bg-gradient-to-br from-cyan-500 to-cyan-600 text-white border-none shadow-xl">
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
                  <Target className="w-6 h-6"/>
                </div>
              </div>
              <div className="space-y-1">
                <p className="text-cyan-100 text-sm font-medium">Overall Progress</p>
                <p className="text-3xl font-bold">{overallProgress}%</p>
              </div>
            </Card>

            <Card className="p-6 bg-gradient-to-br from-purple-500 to-purple-600 text-white border-none shadow-xl">
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
                  <DollarSign className="w-6 h-6"/>
                </div>
              </div>
              <div className="space-y-1">
                <p className="text-purple-100 text-sm font-medium">Monthly Savings</p>
                <p className="text-3xl font-bold">{formatMoney(sumMonthly(savings))}</p>
              </div>
            </Card>

            <Card className="p-6 bg-gradient-to-br from-emerald-500 to-emerald-600 text-white border-none shadow-xl">
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
                  <TrendingUp className="w-6 h-6"/>
                </div>
              </div>
              <div className="space-y-1">
                <p className="text-emerald-100 text-sm font-medium">Active Goals</p>
                <p className="text-3xl font-bold">{savingsGoals.length}</p>
              </div>
            </Card>
          </div>

          {/* Savings Growth Chart */}
          <Card className="p-6 bg-white/80 backdrop-blur-lg border-white/20 shadow-xl">
            <div className="mb-6">
              <h3 className="text-xl font-bold text-gray-800 mb-1">Savings Growth</h3>
              <p className="text-sm text-gray-600">Your total savings over time</p>
            </div>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={savingsProgress}>
                <defs>
                  <linearGradient id="savingsGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.1}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb"/>
                <XAxis dataKey="month" stroke="#6b7280"/>
                <YAxis stroke="#6b7280"/>
                <Tooltip
                    contentStyle={{
                      backgroundColor: 'rgba(255, 255, 255, 0.95)',
                      border: 'none',
                      borderRadius: '12px',
                      boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                    }}
                />
                <Line
                    type="monotone"
                    dataKey="amount"
                    stroke="#f59e0b"
                    strokeWidth={3}
                    fill="url(#savingsGradient)"
                    dot={{fill: '#f59e0b', r: 6}}
                    activeDot={{r: 8}}
                    name="Total Savings"
                />
              </LineChart>
            </ResponsiveContainer>
          </Card>

          {/* Savings Goals */}
          <Card className="p-6 bg-white/80 backdrop-blur-lg border-white/20 shadow-xl">
            <div className="mb-6">
              <h3 className="text-xl font-bold text-gray-800 mb-1">Savings Goals</h3>
              <p className="text-sm text-gray-600">Track progress towards your financial goals</p>
            </div>
            <div className="space-y-6">
              {savingsGoals.map(goal => {
                const progress = (goal.current / goal.target) * 100;
                const remaining = goal.target - goal.current;
                return (
                    <div key={goal.saving.id} className="space-y-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <h4 className="font-bold text-lg text-gray-800">{goal.name}</h4>
                          <div className="flex items-center space-x-3 mt-1">
                      <span className="text-sm text-gray-600">
                        {formatMoney(goal.current)} of {formatMoney(goal.target)}
                      </span>
                            <span
                                className={`text-xs px-2 py-1 rounded-lg ${
                                    goal.priority === 'High'
                                        ? 'bg-red-100 text-red-700'
                                        : 'bg-amber-100 text-amber-700'
                                }`}
                            >
                        {goal.priority} Priority
                      </span>
                          </div>
                        </div>
                        <div className="flex items-start space-x-4">
                          <div className="text-right">
                            <p className="text-2xl font-bold bg-gradient-to-r from-amber-600 to-orange-600 bg-clip-text text-transparent">
                              {progress.toFixed(0)}%
                            </p>
                            <p className="text-sm text-gray-500">{goal.deadline}</p>
                          </div>
                          <EntryActions
                              name={goal.name}
                              onEdit={() => openEditForm(goal.saving)}
                              onDelete={() => handleDelete(goal.saving.id)}
                          />
                        </div>
                      </div>
                      <div className="relative">
                        <div className="w-full bg-gray-200 rounded-full h-4 overflow-hidden">
                          <div
                              className={`h-4 bg-gradient-to-r ${goal.color} rounded-full transition-all duration-500 shadow-lg`}
                              style={{width: `${Math.min(progress, 100)}%`}}
                          ></div>
                        </div>
                      </div>
                      <p className="text-sm text-gray-600">
                        {formatMoney(remaining)} remaining to reach your goal
                      </p>
                    </div>
                );
              })}
            </div>
          </Card>

          {/* Savings Tips */}
          <Card className="p-6 bg-gradient-to-br from-emerald-50 to-cyan-50 border border-emerald-200 shadow-xl">
            <div className="mb-4">
              <h3 className="text-xl font-bold text-gray-800 mb-1">💡 Savings Insights</h3>
              <p className="text-sm text-gray-600">Personalized tips to boost your savings</p>
            </div>
            <div className="space-y-3">
              {savingsTips.map((tip, index) => (
                  <div
                      key={index}
                      className="p-4 bg-white/70 rounded-xl border border-emerald-200 hover:bg-white transition-colors"
                  >
                    <p className="text-gray-700">{tip}</p>
                  </div>
              ))}
            </div>
          </Card>
          {showModal && (
              <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md mx-4">
                  <h3 className="text-2xl font-bold text-gray-800 mb-6">{editingId === null ? 'Add' : 'Edit'} Savings Goal</h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Goal Name</label>
                      <input
                          type="text"
                          className="w-full border border-gray-300 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-amber-400"
                          value={newGoal.goalName}
                          onChange={e => setNewGoal({...newGoal, goalName: e.target.value})}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Amount</label>
                      <input
                          type="number"
                          className="w-full border border-gray-300 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-amber-400"
                          value={newGoal.amount}
                          onChange={e => setNewGoal({...newGoal, amount: parseFloat(e.target.value)})}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Frequency</label>
                      <select
                          className="w-full border border-gray-300 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-amber-400"
                          value={newGoal.frequency}
                          onChange={e => setNewGoal({...newGoal, frequency: e.target.value})}
                      >
                        <option>Weekly</option>
                        <option>BiWeekly</option>
                        <option>Monthly</option>
                        <option>Yearly</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                      <select
                          className="w-full border border-gray-300 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-amber-400"
                          value={newGoal.categoryId}
                          onChange={e => setNewGoal({...newGoal, categoryId: parseInt(e.target.value)})}
                      >
                        <option value={18}>Savings</option>
                        <option value={19}>Investments</option>
                        <option value={20}>Emergency</option>
                        <option value={21}>Retirement</option>
                        <option value={22}>Other Savings</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Target Amount</label>
                      <input
                          type="number"
                          className="w-full border border-gray-300 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-amber-400"
                          value={newGoal.targetAmount}
                          onChange={e => setNewGoal({...newGoal, targetAmount: parseFloat(e.target.value)})}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Current Amount</label>
                      <input
                          type="number"
                          className="w-full border border-gray-300 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-amber-400"
                          value={newGoal.currentAmount}
                          onChange={e => setNewGoal({...newGoal, currentAmount: parseFloat(e.target.value)})}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Deadline</label>
                      <input
                          type="text"
                          placeholder="e.g. Dec 2026"
                          className="w-full border border-gray-300 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-amber-400"
                          value={newGoal.deadline}
                          onChange={e => setNewGoal({...newGoal, deadline: e.target.value})}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
                      <select
                          className="w-full border border-gray-300 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-amber-400"
                          value={newGoal.priority}
                          onChange={e => setNewGoal({...newGoal, priority: e.target.value})}
                      >
                        <option>High</option>
                        <option>Medium</option>
                        <option>Low</option>
                      </select>
                    </div>
                  </div>
                  {saveError && <p role="alert" className="mt-4 text-sm text-red-600">{saveError}</p>}
                  <div className="flex space-x-3 mt-6">
                    <button
                        onClick={() => setShowModal(false)}
                        className="flex-1 border border-gray-300 text-gray-700 rounded-xl py-2 hover:bg-gray-50 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                        onClick={handleSubmit}
                        className="flex-1 bg-gradient-to-r from-amber-500 to-amber-600 text-white rounded-xl py-2 hover:from-amber-600 hover:to-amber-700 transition-colors"
                    >
                      {editingId === null ? 'Save Goal' : 'Save Changes'}
                    </button>
                  </div>
                </div>
              </div>
          )}
        </div>
    );
  }

