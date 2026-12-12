import React, { useState, useEffect, useMemo } from 'react';
import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc, onSnapshot, updateDoc } from 'firebase/firestore';
import {
  Plus, Heart, Navigation, CheckSquare, Square,
  ShoppingBag, Briefcase, Receipt, ArrowRight,
  Users, Calendar, Sparkles, ChevronUp, ChevronDown,
  Share2, LogOut, Check, Compass, Pencil, Trash2, X
} from 'lucide-react';

const firebaseConfig = {
  apiKey: "AIzaSyD5oTN_ZRzgROyi2Y3AVYEsJQHLHRcXycw",
  authDomain: "kyoto-trip-cac63.firebaseapp.com",
  projectId: "kyoto-trip-cac63",
  storageBucket: "kyoto-trip-cac63.firebasestorage.app",
  messagingSenderId: "823373637307",
  appId: "1:823373637307:web:932e2b77146aaeae38eb9e",
  measurementId: "G-CVJZLKV2Y0"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const USER_COLORS = ['#4A6B53', '#C85A32', '#3B6E8C', '#8C5E3C', '#6B5B95', '#2E7D6B'];

const INITIAL_TRIP_DATA = {
  title: '我的精彩旅程',
  rate: 0.215,
  totalDays: 3,
  members: [],
  itinerary: {
    1: [
      { id: 'i1', time: '13:30', title: '京都車站 & 拉麵小路', stay: '1.5 hr', note: '先買 ICOCA 與寄放行李，推薦德島拉麵東大', votes: 3, mapQuery: 'Kyoto Station' },
      { id: 'i2', time: '15:30', title: '四條河原町 町家Check-in', stay: '1 hr', note: '民宿密碼：8824#，放完行李去鴨川散步', votes: 2, mapQuery: 'Shijo Kawaramachi Kyoto' }
    ],
    2: [
      { id: 'i4', time: '08:30', title: '清水寺 & 二年坂三年坂', stay: '2.5 hr', note: '早點出門避開人潮，順路逛 % ARABICA 咖啡', votes: 4, mapQuery: 'Kiyomizu-dera Kyoto' }
    ],
    3: [
      { id: 'i7', time: '09:30', title: '嵐山竹林小徑 & 渡月橋', stay: '3 hr', note: '搭乘嵐電前往，順路吃鯛匠 HANANA', votes: 3, mapQuery: 'Arashiyama Bamboo Forest' }
    ]
  },
  packingList: [
    { id: 'p1', text: '護照 & Visit Japan Web 截圖', type: 'personal', assignee: '全員', checkedBy: [] },
    { id: 'p2', text: '網卡 / eSIM / 漫遊開通', type: 'personal', assignee: '全員', checkedBy: [] },
    { id: 'p3', text: '多孔快充頭 & 延長線', type: 'shared', assignee: '主揪', checkedBy: [] }
  ],
  shoppingList: [
    { id: 's1', name: '宇治抹茶夾心餅乾', priceJpy: 1800, note: '伴手禮買3盒', tag: '自用', buyer: '小美', bought: false }
  ],
  expenses: []
};

export default function App() {
  const [roomCode, setRoomCode] = useState('');
  const [inputRoom, setInputRoom] = useState('');
  const [userName, setUserName] = useState('');
  const [tripTitleInput, setTripTitleInput] = useState('2026大阪京都9日遊');
  const [tripData, setTripData] = useState(null);
  const [loading, setLoading] = useState(false);

  const [activeTab, setActiveTab] = useState('itinerary');
  const [selectedDay, setSelectedDay] = useState(1);
  const [showSpotModal, setShowSpotModal] = useState(false);
  const [editingSpotId, setEditingSpotId] = useState(null);
  const [showExpModal, setShowExpModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const [spotForm, setSpotForm] = useState({ time: '10:00', title: '', stay: '1.5 hr', note: '' });
  const [newPack, setNewPack] = useState({ text: '', type: 'personal', assignee: '' });
  const [newShop, setNewShop] = useState({ name: '', priceJpy: '', note: '', tag: '自用' });
  const [newExp, setNewExp] = useState({ title: '', amountJpy: '', payer: '', splitWith: [] });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlRoom = params.get('room');
    if (urlRoom) setInputRoom(urlRoom.toUpperCase());
    const savedName = localStorage.getItem('tripsync_username');
    if (savedName) setUserName(savedName);
  }, []);

  useEffect(() => {
    if (!roomCode) return;
    setLoading(true);
    const unsub = onSnapshot(doc(db, 'trips', roomCode), (docSnap) => {
      if (docSnap.exists()) {
        setTripData(docSnap.data());
      }
      setLoading(false);
    });
    return () => unsub();
  }, [roomCode]);

  const handleCreateRoom = async (e) => {
    e.preventDefault();
    if (!userName.trim()) return alert('請先輸入你的暱稱喔！');
    localStorage.setItem('tripsync_username', userName.trim());
    const generatedCode = 'TRIP-' + Math.floor(100 + Math.random() * 900);
    const firstMember = { name: userName.trim(), color: USER_COLORS[0] };
    const newData = {
      ...INITIAL_TRIP_DATA,
      title: tripTitleInput.trim() || '我的精彩旅程',
      members: [firstMember],
      expenses: [
        { id: 'e1', title: '第一餐拉麵 (範例)', amountJpy: 3200, payer: userName.trim(), splitWith: [userName.trim()], date: 'Day 1' }
      ]
    };
    await setDoc(doc(db, 'trips', generatedCode), newData);
    window.history.replaceState({}, '', `?room=${generatedCode}`);
    setRoomCode(generatedCode);
  };

  const handleJoinRoom = async (e) => {
    e.preventDefault();
    const code = inputRoom.trim().toUpperCase();
    if (!code || !userName.trim()) return alert('請輸入旅程代碼與你的暱稱！');
    localStorage.setItem('tripsync_username', userName.trim());
    const tripRef = doc(db, 'trips', code);
    const unsub = onSnapshot(tripRef, async (snap) => {
      unsub();
      if (!snap.exists()) {
        alert('找不到這個旅程代碼，請確認是否輸入正確，或直接建立新旅程！');
        return;
      }
      const data = snap.data();
      const exists = data.members?.some(m => m.name === userName.trim());
      if (!exists) {
        const nextColor = USER_COLORS[(data.members?.length || 0) % USER_COLORS.length];
        await updateDoc(tripRef, {
          members: [...(data.members || []), { name: userName.trim(), color: nextColor }]
        });
      }
      window.history.replaceState({}, '', `?room=${code}`);
      setRoomCode(code);
    });
  };

  const copyInviteLink = () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}?room=${roomCode}`;
    navigator.clipboard.writeText(`一起來編輯「${tripData?.title}」的行程與分帳吧！\n房間代碼：${roomCode}\n點我直接加入：${shareUrl}`);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const syncUpdate = async (updatedFields) => {
    if (!roomCode) return;
    await updateDoc(doc(db, 'trips', roomCode), updatedFields);
  };

  const totalDaysCount = useMemo(() => {
    if (!tripData) return 3;
    const keys = Object.keys(tripData.itinerary || {}).map(Number);
    return Math.max(tripData.totalDays || 3, ...keys, 1);
  }, [tripData]);

  const handleAddDay = () => {
    const nextDay = totalDaysCount + 1;
    syncUpdate({
      totalDays: nextDay,
      [`itinerary.${nextDay}`]: []
    });
    setSelectedDay(nextDay);
  };

  const handleDeleteLastDay = () => {
    if (totalDaysCount <= 1) return alert('至少需要保留 1 天行程喔！');
    if (!window.confirm(`確定要刪除 Day ${totalDaysCount} 的所有行程嗎？`)) return;
    const newItinerary = { ...tripData.itinerary };
    delete newItinerary[totalDaysCount];
    syncUpdate({
      totalDays: totalDaysCount - 1,
      itinerary: newItinerary
    });
    if (selectedDay === totalDaysCount) {
      setSelectedDay(totalDaysCount - 1);
    }
  };

  const handleEditTripTitle = () => {
    const nextTitle = window.prompt('請輸入新的旅程名稱：', tripData.title);
    if (nextTitle && nextTitle.trim()) {
      syncUpdate({ title: nextTitle.trim() });
    }
  };

  const handleEditRate = () => {
    const nextRate = window.prompt('請輸入外幣換算台幣匯率（例如 0.215）：', tripData.rate);
    const num = parseFloat(nextRate);
    if (!isNaN(num) && num > 0) {
      syncUpdate({ rate: num });
    }
  };

  const handleVote = (itemId) => {
    const dayList = (tripData.itinerary[selectedDay] || []).map(item =>
      item.id === itemId ? { ...item, votes: item.votes + 1 } : item
    );
    syncUpdate({ [`itinerary.${selectedDay}`]: dayList });
  };

  const moveSpot = (index, direction) => {
    const list = [...(tripData.itinerary[selectedDay] || [])];
    const target = index + direction;
    if (target < 0 || target >= list.length) return;
    [list[index], list[target]] = [list[target], list[index]];
    syncUpdate({ [`itinerary.${selectedDay}`]: list });
  };

  const openAddSpotModal = () => {
    setEditingSpotId(null);
    setSpotForm({ time: '10:00', title: '', stay: '1.5 hr', note: '' });
    setShowSpotModal(true);
  };

  const openEditSpotModal = (item) => {
    setEditingSpotId(item.id);
    setSpotForm({ time: item.time, title: item.title, stay: item.stay, note: item.note || '' });
    setShowSpotModal(true);
  };

  const handleSaveSpot = (e) => {
    e.preventDefault();
    if (!spotForm.title.trim()) return;
    const currentList = tripData.itinerary[selectedDay] || [];

    if (editingSpotId) {
      const updatedList = currentList.map(item =>
        item.id === editingSpotId
          ? { ...item, ...spotForm, mapQuery: spotForm.title }
          : item
      );
      syncUpdate({ [`itinerary.${selectedDay}`]: updatedList });
    } else {
      const newItem = {
        id: 'i' + Date.now(),
        ...spotForm,
        votes: 1,
        mapQuery: spotForm.title
      };
      syncUpdate({ [`itinerary.${selectedDay}`]: [...currentList, newItem] });
    }
    setShowSpotModal(false);
    setEditingSpotId(null);
  };

  const handleDeleteSpot = (itemId, title) => {
    if (!window.confirm(`確定要刪除「${title}」嗎？`)) return;
    const updatedList = (tripData.itinerary[selectedDay] || []).filter(item => item.id !== itemId);
    syncUpdate({ [`itinerary.${selectedDay}`]: updatedList });
  };

  const togglePack = (id) => {
    const updated = tripData.packingList.map(p => {
      if (p.id !== id) return p;
      const checked = p.checkedBy || [];
      const hasChecked = checked.includes(userName);
      return {
        ...p,
        checkedBy: hasChecked ? checked.filter(n => n !== userName) : [...checked, userName]
      };
    });
    syncUpdate({ packingList: updated });
  };

  const handleDeletePack = (e, id) => {
    e.stopPropagation();
    syncUpdate({ packingList: tripData.packingList.filter(p => p.id !== id) });
  };

  const handleAddPack = (e) => {
    e.preventDefault();
    if (!newPack.text.trim()) return;
    const item = {
      id: 'p' + Date.now(),
      text: newPack.text,
      type: newPack.type,
      assignee: newPack.type === 'shared' ? (newPack.assignee || userName) : '全員',
      checkedBy: []
    };
    syncUpdate({ packingList: [...tripData.packingList, item] });
    setNewPack({ text: '', type: 'personal', assignee: '' });
  };

  const toggleShop = (id) => {
    const updated = tripData.shoppingList.map(s => s.id === id ? { ...s, bought: !s.bought } : s);
    syncUpdate({ shoppingList: updated });
  };

  const handleDeleteShop = (e, id) => {
    e.stopPropagation();
    syncUpdate({ shoppingList: tripData.shoppingList.filter(s => s.id !== id) });
  };

  const handleAddShop = (e) => {
    e.preventDefault();
    if (!newShop.name.trim()) return;
    const item = {
      id: 's' + Date.now(),
      name: newShop.name,
      priceJpy: Number(newShop.priceJpy) || 0,
      note: newShop.note,
      tag: newShop.tag,
      buyer: userName,
      bought: false
    };
    syncUpdate({ shoppingList: [...tripData.shoppingList, item] });
    setNewShop({ name: '', priceJpy: '', note: '', tag: '自用' });
  };

  const handleAddExpense = (e) => {
    e.preventDefault();
    if (!newExp.title.trim() || !newExp.amountJpy) return;
    const payer = newExp.payer || userName;
    const splitMembers = newExp.splitWith.length > 0 ? newExp.splitWith : tripData.members.map(m => m.name);
    const item = {
      id: 'e' + Date.now(),
      title: newExp.title,
      amountJpy: Number(newExp.amountJpy),
      payer,
      splitWith: splitMembers,
      date: `Day ${selectedDay}`
    };
    syncUpdate({ expenses: [item, ...tripData.expenses] });
    setNewExp({ title: '', amountJpy: '', payer: userName, splitWith: [] });
    setShowExpModal(false);
  };

  const handleDeleteExpense = (id, title) => {
    if (!window.confirm(`確定要刪除這筆「${title}」花費紀錄嗎？`)) return;
    syncUpdate({ expenses: tripData.expenses.filter(exp => exp.id !== id) });
  };

  const settlements = useMemo(() => {
    if (!tripData) return [];
    const balances = {};
    tripData.members.forEach(m => (balances[m.name] = 0));
    tripData.expenses.forEach(exp => {
      const twd = exp.amountJpy * tripData.rate;
      balances[exp.payer] = (balances[exp.payer] || 0) + twd;
      const share = twd / (exp.splitWith?.length || 1);
      exp.splitWith?.forEach(person => {
        balances[person] = (balances[person] || 0) - share;
      });
    });
    const debtors = [];
    const creditors = [];
    Object.entries(balances).forEach(([name, bal]) => {
      if (bal < -1) debtors.push({ name, amount: -bal });
      if (bal > 1) creditors.push({ name, amount: bal });
    });
    const res = [];
    let i = 0, j = 0;
    while (i < debtors.length && j < creditors.length) {
      const pay = Math.min(debtors[i].amount, creditors[j].amount);
      res.push({ from: debtors[i].name, to: creditors[j].name, amount: Math.round(pay) });
      debtors[i].amount -= pay;
      creditors[j].amount -= pay;
      if (debtors[i].amount < 1) i++;
      if (creditors[j].amount < 1) j++;
    }
    return res;
  }, [tripData]);

  if (!roomCode) {
    return (
      <div className="min-h-screen bg-[#F7F5F0] text-[#2C2A29] flex flex-col justify-center items-center p-5">
        <div className="w-full max-w-md bg-[#FAF8F5] border border-[#E2DDD3] rounded-3xl p-6 shadow-sm">
          <div className="flex items-center gap-2 text-[#4A6B53] mb-2">
            <Compass className="w-6 h-6" />
            <span className="text-xs font-bold tracking-widest uppercase">Travel Helper</span>
          </div>
          <h1 className="text-2xl font-bold text-[#2C2A29] mb-1">旅遊小幫手</h1>
          <p className="text-sm text-[#7A756E] mb-6">多人即時編輯行程、行李購物清單與外幣分帳</p>

          <div className="mb-5">
            <label className="block text-xs font-bold text-[#5C5751] mb-1.5">你的旅伴暱稱 *</label>
            <input
              type="text"
              placeholder="例如：小美、阿明"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-white border border-[#E2DDD3] focus:outline-none focus:border-[#4A6B53] text-sm"
            />
          </div>

          <form onSubmit={handleJoinRoom} className="mb-6 pb-6 border-b border-[#E2DDD3]">
            <label className="block text-xs font-bold text-[#5C5751] mb-1.5">已有房間代碼？直接加入</label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="輸入代碼 (如 KYOTO-870)"
                value={inputRoom}
                onChange={(e) => setInputRoom(e.target.value)}
                className="flex-1 px-4 py-3 rounded-xl bg-white border border-[#E2DDD3] focus:outline-none focus:border-[#4A6B53] text-sm uppercase"
              />
              <button
                type="submit"
                className="px-5 py-3 rounded-xl bg-[#4A6B53] text-white font-medium text-sm hover:bg-[#3D5A45] transition"
              >
                加入
              </button>
            </div>
          </form>

          <form onSubmit={handleCreateRoom}>
            <label className="block text-xs font-bold text-[#5C5751] mb-1.5">或建立一趟新旅程</label>
            <input
              type="text"
              placeholder="旅程名稱（如：2026大阪京都9日遊）"
              value={tripTitleInput}
              onChange={(e) => setTripTitleInput(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-white border border-[#E2DDD3] focus:outline-none focus:border-[#4A6B53] text-sm mb-3"
            />
            <button
              type="submit"
              className="w-full py-3.5 rounded-xl bg-[#C85A32] text-white font-bold text-sm hover:bg-[#B24D28] transition flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4" /> 建立新旅程房間
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (loading || !tripData) {
    return (
      <div className="min-h-screen bg-[#F7F5F0] flex items-center justify-center text-[#4A6B53] font-medium">
        正在連線至旅遊小幫手雲端...
      </div>
    );
  }

  const totalJpy = tripData.expenses.reduce((sum, e) => sum + e.amountJpy, 0);
  const daysArray = Array.from({ length: totalDaysCount }, (_, i) => i + 1);

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#2C2A29] pb-24 max-w-md mx-auto shadow-lg relative">
      {/* 頂部看板 */}
      <header className="bg-[#4A6B53] text-white px-5 pt-5 pb-6 rounded-b-3xl shadow-sm">
        <div className="flex justify-between items-start mb-3">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full bg-[#C85A32] text-white text-[11px] font-bold tracking-wide">
                房間 {roomCode}
              </span>
              <span className="text-xs text-[#D8E2DC]">旅遊小幫手 · 同步中</span>
            </div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight">{tripData.title}</h1>
              <button onClick={handleEditTripTitle} title="修改旅程名稱" className="p-1 text-white/75 hover:text-white">
                <Pencil className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          <div className="flex gap-1.5">
            <button
              onClick={copyInviteLink}
              className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-medium flex items-center gap-1.5 transition"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
              {copiedLink ? '已複製邀請' : '邀請旅伴'}
            </button>
            <button
              onClick={() => setRoomCode('')}
              title="離開房間"
              className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 transition"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-white/15 text-xs">
          <div className="flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-[#D8E2DC]" />
            <div className="flex -space-x-1.5">
              {tripData.members.map((m, idx) => (
                <span
                  key={idx}
                  style={{ backgroundColor: m.color }}
                  className="w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold border-2 border-[#4A6B53]"
                  title={m.name}
                >
                  {m.name.slice(0, 1)}
                </span>
              ))}
            </div>
            <span className="text-[#D8E2DC] ml-1">{tripData.members.map(m => m.name).join('、')}</span>
          </div>
          <button
            onClick={handleEditRate}
            title="點擊修改匯率"
            className="bg-black/20 hover:bg-black/30 px-2.5 py-1 rounded-lg text-[#FAF8F5] flex items-center gap-1"
          >
            <span>1 JPY ≈ {tripData.rate} TWD</span>
            <Pencil className="w-2.5 h-2.5 opacity-70" />
          </button>
        </div>
      </header>

      {/* 分頁一：共同編輯行程表 */}
      {activeTab === 'itinerary' && (
        <main className="p-4">
          <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-3">
            {daysArray.map((day) => (
              <button
                key={day}
                onClick={() => setSelectedDay(day)}
                className={`px-4 py-2 rounded-xl text-sm font-bold whitespace-nowrap transition shrink-0 ${
                  selectedDay === day
                    ? 'bg-[#4A6B53] text-white shadow-sm'
                    : 'bg-[#FAF8F5] text-[#7A756E] border border-[#E2DDD3]'
                }`}
              >
                Day {day}
              </button>
            ))}
            <button
              onClick={handleAddDay}
              className="px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap bg-[#EAE5DC] text-[#4A6B53] hover:bg-[#DFD9CE] flex items-center gap-1 shrink-0"
            >
              <Plus className="w-3.5 h-3.5" /> 天數
            </button>
          </div>

          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-[#4A6B53]">Day {selectedDay} 行程安排</span>
              {selectedDay === totalDaysCount && totalDaysCount > 1 && (
                <button
                  onClick={handleDeleteLastDay}
                  className="text-[11px] text-[#8C857B] hover:text-[#C85A32] flex items-center gap-0.5 px-2 py-0.5 rounded bg-[#EAE5DC]/60"
                >
                  <Trash2 className="w-3 h-3" /> 刪除此天
                </button>
              )}
            </div>
            <button
              onClick={openAddSpotModal}
              className="px-3.5 py-2 rounded-xl bg-[#C85A32] text-white text-xs font-bold flex items-center gap-1 shadow-sm"
            >
              <Plus className="w-4 h-4" /> 新增景點
            </button>
          </div>

          <div className="space-y-3">
            {(tripData.itinerary[selectedDay] || []).length === 0 ? (
              <div className="bg-[#FAF8F5] border border-dashed border-[#D5CFC4] rounded-2xl p-8 text-center text-sm text-[#8C857B]">
                Day {selectedDay} 還沒有安排景點，點擊右上方「+ 新增景點」開始規劃吧！
              </div>
            ) : (
              (tripData.itinerary[selectedDay] || []).map((item, idx) => (
                <div key={item.id} className="bg-[#FAF8F5] border border-[#E2DDD3] rounded-2xl p-4 shadow-sm">
                  <div className="flex justify-between items-start mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-[#EAE5DC] text-[#4A6B53] font-bold text-xs">
                        {item.time}
                      </span>
                      <span className="text-xs text-[#8C857B]">停留 {item.stay}</span>
                    </div>
                    <div className="flex items-center gap-0.5">
                      <button onClick={() => moveSpot(idx, -1)} title="往上移" className="p-1.5 text-[#8C857B] hover:text-[#2C2A29]">
                        <ChevronUp className="w-4 h-4" />
                      </button>
                      <button onClick={() => moveSpot(idx, 1)} title="往下移" className="p-1.5 text-[#8C857B] hover:text-[#2C2A29]">
                        <ChevronDown className="w-4 h-4" />
                      </button>
                      <button onClick={() => openEditSpotModal(item)} title="編輯景點" className="p-1.5 text-[#4A6B53] hover:bg-[#4A6B53]/10 rounded-lg">
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => handleDeleteSpot(item.id, item.title)} title="刪除景點" className="p-1.5 text-[#C85A32] hover:bg-[#C85A32]/10 rounded-lg">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <h3 className="font-bold text-base text-[#2C2A29] mb-1">{item.title}</h3>
                  {item.note && <p className="text-xs text-[#6E685F] mb-3 leading-relaxed">{item.note}</p>}

                  <div className="flex items-center justify-between pt-2.5 border-t border-[#ECE7DD]">
                    <button
                      onClick={() => handleVote(item.id)}
                      className="flex items-center gap-1.5 text-xs font-bold text-[#C85A32] bg-[#C85A32]/10 px-3 py-1.5 rounded-lg"
                    >
                      <Heart className="w-3.5 h-3.5 fill-[#C85A32]" /> 想去 ({item.votes})
                    </button>
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(item.mapQuery || item.title)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1.5 text-xs font-bold text-white bg-[#4A6B53] px-3.5 py-1.5 rounded-lg hover:bg-[#3D5A45]"
                    >
                      <Navigation className="w-3.5 h-3.5" /> Google Maps 導航
                    </a>
                  </div>
                </div>
              ))
            )}
          </div>
        </main>
      )}

      {/* 分頁二：行李與購物清單 */}
      {activeTab === 'lists' && (
        <main className="p-4 space-y-6">
          <section className="bg-[#FAF8F5] border border-[#E2DDD3] rounded-2xl p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-bold text-base flex items-center gap-2 text-[#4A6B53]">
                <Briefcase className="w-4 h-4" /> 出發前行李清單
              </h2>
              <span className="text-xs text-[#7A756E]">點擊勾選完成</span>
            </div>

            <div className="space-y-2 mb-3">
              {tripData.packingList.map((item) => {
                const isDone = item.checkedBy?.includes(userName);
                return (
                  <div
                    key={item.id}
                    onClick={() => togglePack(item.id)}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-white border border-[#ECE7DD] cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      {isDone ? (
                        <CheckSquare className="w-4 h-4 text-[#4A6B53]" />
                      ) : (
                        <Square className="w-4 h-4 text-[#B5AEA4]" />
                      )}
                      <span className={`text-sm ${isDone ? 'line-through text-[#9E978E]' : 'text-[#2C2A29]'}`}>
                        {item.text}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-[11px] px-2 py-0.5 rounded-md font-medium ${
                          item.type === 'shared'
                            ? 'bg-[#C85A32]/15 text-[#C85A32]'
                            : 'bg-[#4A6B53]/10 text-[#4A6B53]'
                        }`}
                      >
                        {item.type === 'shared' ? `公用：${item.assignee}` : '個人'}
                      </span>
                      <button
                        onClick={(e) => handleDeletePack(e, item.id)}
                        className="p-1 text-[#B5AEA4] hover:text-[#C85A32]"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <form onSubmit={handleAddPack} className="flex gap-1.5">
              <input
                type="text"
                placeholder="新增要帶的東西..."
                value={newPack.text}
                onChange={(e) => setNewPack({ ...newPack, text: e.target.value })}
                className="flex-1 px-3 py-2 rounded-xl bg-white border border-[#E2DDD3] text-xs"
              />
              <select
                value={newPack.type}
                onChange={(e) => setNewPack({ ...newPack, type: e.target.value })}
                className="px-2 py-2 rounded-xl bg-white border border-[#E2DDD3] text-xs"
              >
                <option value="personal">個人</option>
                <option value="shared">公用分工</option>
              </select>
              <button type="submit" className="px-3 py-2 rounded-xl bg-[#4A6B53] text-white text-xs font-bold">
                加入
              </button>
            </form>
          </section>

          <section className="bg-[#FAF8F5] border border-[#E2DDD3] rounded-2xl p-4">
            <h2 className="font-bold text-base flex items-center gap-2 text-[#C85A32] mb-3">
              <ShoppingBag className="w-4 h-4" /> 必買購物清單
            </h2>

            <div className="space-y-2 mb-3">
              {tripData.shoppingList.map((item) => (
                <div
                  key={item.id}
                  onClick={() => toggleShop(item.id)}
                  className="flex items-center justify-between p-3 rounded-xl bg-white border border-[#ECE7DD] cursor-pointer"
                >
                  <div className="flex items-start gap-2.5">
                    {item.bought ? (
                      <CheckSquare className="w-4 h-4 text-[#4A6B53] mt-0.5" />
                    ) : (
                      <Square className="w-4 h-4 text-[#B5AEA4] mt-0.5" />
                    )}
                    <div>
                      <div className={`text-sm font-bold ${item.bought ? 'line-through text-[#9E978E]' : ''}`}>
                        {item.name}
                      </div>
                      <div className="text-[11px] text-[#7A756E]">
                        {item.buyer} 想買 · {item.note || '無備註'}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="text-right">
                      <span className="text-[10px] px-2 py-0.5 rounded bg-[#EAE5DC] text-[#5C5751] font-bold">
                        {item.tag}
                      </span>
                      {item.priceJpy > 0 && (
                        <div className="text-xs font-bold text-[#4A6B53] mt-1">
                          ¥{item.priceJpy.toLocaleString()}
                        </div>
                      )}
                    </div>
                    <button
                      onClick={(e) => handleDeleteShop(e, item.id)}
                      className="p-1 text-[#B5AEA4] hover:text-[#C85A32]"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddShop} className="space-y-2 pt-2 border-t border-[#ECE7DD]">
              <div className="flex gap-1.5">
                <input
                  type="text"
                  placeholder="想買的商品名稱..."
                  value={newShop.name}
                  onChange={(e) => setNewShop({ ...newShop, name: e.target.value })}
                  className="flex-1 px-3 py-2 rounded-xl bg-white border border-[#E2DDD3] text-xs"
                />
                <input
                  type="number"
                  placeholder="外幣預算"
                  value={newShop.priceJpy}
                  onChange={(e) => setNewShop({ ...newShop, priceJpy: e.target.value })}
                  className="w-24 px-3 py-2 rounded-xl bg-white border border-[#E2DDD3] text-xs"
                />
              </div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  placeholder="備註（型號/店家）"
                  value={newShop.note}
                  onChange={(e) => setNewShop({ ...newShop, note: e.target.value })}
                  className="flex-1 px-3 py-2 rounded-xl bg-white border border-[#E2DDD3] text-xs"
                />
                <select
                  value={newShop.tag}
                  onChange={(e) => setNewShop({ ...newShop, tag: e.target.value })}
                  className="px-2 py-2 rounded-xl bg-white border border-[#E2DDD3] text-xs"
                >
                  <option value="自用">自用</option>
                  <option value="幫代購">幫代購</option>
                </select>
                <button type="submit" className="px-3.5 py-2 rounded-xl bg-[#C85A32] text-white text-xs font-bold">
                  新增
                </button>
              </div>
            </form>
          </section>
        </main>
      )}

      {/* 分頁三：智慧旅遊分帳 */}
      {activeTab === 'expenses' && (
        <main className="p-4 space-y-4">
          <div className="bg-[#4A6B53] text-white rounded-2xl p-4 shadow-sm">
            <div className="flex justify-between items-center mb-3">
              <div>
                <div className="text-xs text-[#D8E2DC]">累積旅費總支出</div>
                <div className="text-2xl font-bold">
                  ¥{totalJpy.toLocaleString()}{' '}
                  <span className="text-xs font-normal text-[#D8E2DC]">
                    (約 NT${Math.round(totalJpy * tripData.rate).toLocaleString()})
                  </span>
                </div>
              </div>
              <button
                onClick={() => {
                  setNewExp({
                    title: '',
                    amountJpy: '',
                    payer: userName,
                    splitWith: tripData.members.map(m => m.name)
                  });
                  setShowExpModal(true);
                }}
                className="px-3.5 py-2 rounded-xl bg-[#C85A32] text-white text-xs font-bold flex items-center gap-1 shadow"
              >
                <Plus className="w-4 h-4" /> 記一筆
              </button>
            </div>

            <div className="bg-black/15 rounded-xl p-3">
              <div className="text-xs font-bold text-[#D8E2DC] mb-2">智慧結算建議（台幣）：</div>
              {settlements.length === 0 ? (
                <div className="text-xs text-white/80">目前大家帳目已兩清！</div>
              ) : (
                <div className="space-y-1.5">
                  {settlements.map((s, idx) => (
                    <div key={idx} className="flex items-center justify-between text-xs bg-white/10 px-3 py-1.5 rounded-lg">
                      <span className="font-bold">{s.from}</span>
                      <span className="flex items-center gap-1 text-[#D8E2DC]">
                        給 <ArrowRight className="w-3 h-3" /> <strong className="text-white">{s.to}</strong>
                      </span>
                      <span className="font-bold text-[#FFD166]">NT$ {s.amount.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-bold text-[#7A756E] px-1">消費紀錄明細</h3>
            {tripData.expenses.map((exp) => (
              <div key={exp.id} className="bg-[#FAF8F5] border border-[#E2DDD3] rounded-2xl p-3.5 flex justify-between items-center">
                <div>
                  <div className="font-bold text-sm text-[#2C2A29]">{exp.title}</div>
                  <div className="text-[11px] text-[#7A756E] mt-0.5">
                    <span className="text-[#4A6B53] font-bold">{exp.payer}</span> 先墊付 · 分攤：{exp.splitWith?.join('、')}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="text-right">
                    <div className="font-bold text-sm text-[#C85A32]">¥{exp.amountJpy.toLocaleString()}</div>
                    <div className="text-[11px] text-[#8C857B]">
                      ≈ NT${Math.round(exp.amountJpy * tripData.rate).toLocaleString()}
                    </div>
                  </div>
                  <button
                    onClick={() => handleDeleteExpense(exp.id, exp.title)}
                    className="p-1.5 text-[#B5AEA4] hover:text-[#C85A32]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </main>
      )}

      {/* 新增 / 編輯景點視窗 */}
      {showSpotModal && (
        <div className="fixed inset-0 bg-black/50 flex items-end justify-center z-50 p-4">
          <div className="bg-[#FAF8F5] w-full max-w-md rounded-3xl p-5 shadow-xl">
            <form onSubmit={handleSaveSpot} className="space-y-3">
              <h3 className="font-bold text-base text-[#4A6B53]">
                {editingSpotId ? `編輯 Day ${selectedDay} 景點` : `新增 Day ${selectedDay} 景點`}
              </h3>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="時間 (如 16:00)"
                  value={spotForm.time}
                  onChange={(e) => setSpotForm({ ...spotForm, time: e.target.value })}
                  className="w-1/3 px-3 py-2.5 rounded-xl bg-white border border-[#E2DDD3] text-sm"
                />
                <input
                  type="text"
                  placeholder="停留 (如 1.5 hr)"
                  value={spotForm.stay}
                  onChange={(e) => setSpotForm({ ...spotForm, stay: e.target.value })}
                  className="w-2/3 px-3 py-2.5 rounded-xl bg-white border border-[#E2DDD3] text-sm"
                />
              </div>
              <input
                type="text"
                placeholder="景點或餐廳名稱（支援 Google Maps 搜尋）"
                value={spotForm.title}
                onChange={(e) => setSpotForm({ ...spotForm, title: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#E2DDD3] text-sm"
                required
              />
              <input
                type="text"
                placeholder="備註（訂位代號、必吃推薦）"
                value={spotForm.note}
                onChange={(e) => setSpotForm({ ...spotForm, note: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#E2DDD3] text-sm"
              />
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowSpotModal(false)}
                  className="flex-1 py-2.5 rounded-xl border border-[#E2DDD3] text-sm font-medium"
                >
                  取消
                </button>
                <button type="submit" className="flex-1 py-2.5 rounded-xl bg-[#4A6B53] text-white text-sm font-bold">
                  {editingSpotId ? '儲存修改' : '加入行程'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 新增花費視窗 */}
      {showExpModal && (
        <div className="fixed inset-0 bg-black/50 flex items-end justify-center z-50 p-4">
          <div className="bg-[#FAF8F5] w-full max-w-md rounded-3xl p-5 shadow-xl">
            <form onSubmit={handleAddExpense} className="space-y-3">
              <h3 className="font-bold text-base text-[#4A6B53]">新增一筆花費</h3>
              <input
                type="text"
                placeholder="消費項目（如：車票、晚餐）"
                value={newExp.title}
                onChange={(e) => setNewExp({ ...newExp, title: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#E2DDD3] text-sm"
                required
              />
              <input
                type="number"
                placeholder="外幣金額"
                value={newExp.amountJpy}
                onChange={(e) => setNewExp({ ...newExp, amountJpy: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#E2DDD3] text-sm"
                required
              />
              <div>
                <label className="block text-xs font-bold text-[#5C5751] mb-1">誰先墊付？</label>
                <select
                  value={newExp.payer}
                  onChange={(e) => setNewExp({ ...newExp, payer: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#E2DDD3] text-sm"
                >
                  {tripData.members.map((m, i) => (
                    <option key={i} value={m.name}>{m.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#5C5751] mb-1">分攤成員（點擊切換）</label>
                <div className="flex flex-wrap gap-1.5">
                  {tripData.members.map((m, i) => {
                    const active = newExp.splitWith.includes(m.name);
                    return (
                      <button
                        type="button"
                        key={i}
                        onClick={() => {
                          const next = active
                            ? newExp.splitWith.filter(n => n !== m.name)
                            : [...newExp.splitWith, m.name];
                          setNewExp({ ...newExp, splitWith: next });
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                          active
                            ? 'bg-[#4A6B53] text-white border-[#4A6B53]'
                            : 'bg-white text-[#7A756E] border-[#E2DDD3]'
                        }`}
                      >
                        {m.name}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowExpModal(false)}
                  className="flex-1 py-2.5 rounded-xl border border-[#E2DDD3] text-sm font-medium"
                >
                  取消
                </button>
                <button type="submit" className="flex-1 py-2.5 rounded-xl bg-[#C85A32] text-white text-sm font-bold">
                  儲存帳目
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 底部三大核心導覽列 */}
      <nav className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-[#FAF8F5] border-t border-[#E2DDD3] px-6 py-2.5 flex justify-around items-center z-40">
        <button
          onClick={() => setActiveTab('itinerary')}
          className={`flex flex-col items-center gap-1 text-xs font-bold ${
            activeTab === 'itinerary' ? 'text-[#4A6B53]' : 'text-[#9E978E]'
          }`}
        >
          <Calendar className="w-5 h-5" />
          <span>行程</span>
        </button>
        <button
          onClick={() => setActiveTab('lists')}
          className={`flex flex-col items-center gap-1 text-xs font-bold ${
            activeTab === 'lists' ? 'text-[#4A6B53]' : 'text-[#9E978E]'
          }`}
        >
          <CheckSquare className="w-5 h-5" />
          <span>清單</span>
        </button>
        <button
          onClick={() => setActiveTab('expenses')}
          className={`flex flex-col items-center gap-1 text-xs font-bold ${
            activeTab === 'expenses' ? 'text-[#4A6B53]' : 'text-[#9E978E]'
          }`}
        >
          <Receipt className="w-5 h-5" />
          <span>記帳</span>
        </button>
      </nav>
    </div>
  );
}
