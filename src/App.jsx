import React, { useState, useEffect, useMemo } from 'react';
import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc, onSnapshot, updateDoc } from 'firebase/firestore';
import {
  MapPin, Plus, Heart, Navigation, CheckSquare, Square,
  ShoppingBag, Briefcase, Receipt, Camera, ArrowRight,
  Users, Calendar, Sparkles, ChevronUp, ChevronDown,
  Share2, LogOut, Copy, Check, Compass
} from 'lucide-react';

// 你的專屬 Firebase 連線設定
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
  title: '京都古都慢旅 4日遊',
  rate: 0.215,
  members: [],
  activeDay: 1,
  itinerary: {
    1: [
      { id: 'i1', time: '13:30', title: '京都車站 & 拉麵小路', stay: '1.5 hr', note: '先買 ICOCA 與寄放行李，推薦德島拉麵東大', votes: 3, mapQuery: 'Kyoto Station' },
      { id: 'i2', time: '15:30', title: '四條河原町 町家Check-in', stay: '1 hr', note: '民宿密碼：8824#，放完行李去鴨川散步', votes: 2, mapQuery: 'Shijo Kawaramachi Kyoto' },
      { id: 'i3', time: '18:00', title: '先斗町 柚子元鍋物', stay: '2 hr', note: '已訂位 18:00，必點柚子火鍋與煎餃', votes: 4, mapQuery: 'Pontocho Alley Kyoto' }
    ],
    2: [
      { id: 'i4', time: '08:30', title: '清水寺 & 二年坂三年坂', stay: '2.5 hr', note: '早點出門避開人潮，順路逛 % ARABICA 咖啡', votes: 4, mapQuery: 'Kiyomizu-dera Kyoto' },
      { id: 'i5', time: '12:00', title: '祇園辻利 抹茶聖代 & 午餐', stay: '1.5 hr', note: '花見小路走走拍照', votes: 3, mapQuery: 'Gion Tsujiri Main Store Kyoto' },
      { id: 'i6', time: '15:30', title: '伏見稻荷大社 千本鳥居', stay: '2 hr', note: '搭京阪電車直達，黃昏光線拍鳥居超美', votes: 4, mapQuery: 'Fushimi Inari Taisha' }
    ],
    3: [
      { id: 'i7', time: '09:30', title: '嵐山竹林小徑 & 渡月橋', stay: '3 hr', note: '搭乘嵐電前往，順路吃鯛匠 HANANA', votes: 3, mapQuery: 'Arashiyama Bamboo Forest' },
      { id: 'i8', time: '15:00', title: '錦市場 邊走邊吃 & 藥妝採買', stay: '2.5 hr', note: '三木雞卵、豆乳甜甜圈、OS Drug 買藥妝', votes: 4, mapQuery: 'Nishiki Market Kyoto' }
    ]
  },
  packingList: [
    { id: 'p1', text: '護照 & Visit Japan Web 截圖', type: 'personal', assignee: '全員', checkedBy: [] },
    { id: 'p2', text: '日本 5G eSIM / 漫遊開通', type: 'personal', assignee: '全員', checkedBy: [] },
    { id: 'p3', text: '多孔快充頭 & 延長線', type: 'shared', assignee: '主揪', checkedBy: [] },
    { id: 'p4', text: '常備腸胃藥 & 休足時間', type: 'shared', assignee: '大家一起', checkedBy: [] }
  ],
  shoppingList: [
    { id: 's1', name: '京都限定 宇治抹茶夾心餅乾', priceJpy: 1800, note: '伴手禮買3盒', tag: '自用', buyer: '小美', bought: false },
    { id: 's2', name: '合利他命 EX Plus 270錠', priceJpy: 5480, note: '錦市場 OS Drug 比價', tag: '幫代購', buyer: '阿明', bought: false },
    { id: 's3', name: 'よーじや 吸油面紙禮盒', priceJpy: 1200, note: '祇園本店限定包裝', tag: '自用', buyer: '小美', bought: false }
  ],
  expenses: [
    { id: 'e1', title: '京都車站拉麵午餐', amountJpy: 4800, payer: '小美', splitWith: ['小美', '阿明'], date: 'Day 1' },
    { id: 'e2', title: '先斗町柚子火鍋晚餐', amountJpy: 9600, payer: '阿明', splitWith: ['小美', '阿明'], date: 'Day 1' }
  ]
};

export default function App() {
  const [roomCode, setRoomCode] = useState('');
  const [inputRoom, setInputRoom] = useState('');
  const [userName, setUserName] = useState('');
  const [tripTitleInput, setTripTitleInput] = useState('京都古都慢旅 4日遊');
  const [tripData, setTripData] = useState(null);
  const [loading, setLoading] = useState(false);

  const [activeTab, setActiveTab] = useState('itinerary');
  const [selectedDay, setSelectedDay] = useState(1);
  const [showAddModal, setShowAddModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // 表單狀態
  const [newSpot, setNewSpot] = useState({ time: '10:00', title: '', stay: '1.5 hr', note: '' });
  const [newPack, setNewPack] = useState({ text: '', type: 'personal', assignee: '' });
  const [newShop, setNewShop] = useState({ name: '', priceJpy: '', note: '', tag: '自用' });
  const [newExp, setNewExp] = useState({ title: '', amountJpy: '', payer: '', splitWith: [] });

  // 檢查網址是否帶有 ?room=代碼
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlRoom = params.get('room');
    if (urlRoom) setInputRoom(urlRoom.toUpperCase());
    const savedName = localStorage.getItem('tripsync_username');
    if (savedName) setUserName(savedName);
  }, []);

  // 即時監聽 Firebase 雲端資料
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
    const generatedCode = 'KYOTO-' + Math.floor(100 + Math.random() * 900);
    const firstMember = { name: userName.trim(), color: USER_COLORS[0] };
    const newData = {
      ...INITIAL_TRIP_DATA,
      title: tripTitleInput.trim() || '京都古都慢旅',
      members: [firstMember],
      expenses: [
        { id: 'e1', title: '京都車站拉麵小路 (範例)', amountJpy: 3200, payer: userName.trim(), splitWith: [userName.trim()], date: 'Day 1' }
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

  // 行程操作
  const handleVote = (itemId) => {
    const dayList = tripData.itinerary[selectedDay].map(item =>
      item.id === itemId ? { ...item, votes: item.votes + 1 } : item
    );
    syncUpdate({ [`itinerary.${selectedDay}`]: dayList });
  };

  const moveSpot = (index, direction) => {
    const list = [...tripData.itinerary[selectedDay]];
    const target = index + direction;
    if (target < 0 || target >= list.length) return;
    [list[index], list[target]] = [list[target], list[index]];
    syncUpdate({ [`itinerary.${selectedDay}`]: list });
  };

  const handleAddSpot = (e) => {
    e.preventDefault();
    if (!newSpot.title.trim()) return;
    const item = {
      id: 'i' + Date.now(),
      ...newSpot,
      votes: 1,
      mapQuery: newSpot.title + ' Kyoto'
    };
    const currentList = tripData.itinerary[selectedDay] || [];
    syncUpdate({ [`itinerary.${selectedDay}`]: [...currentList, item] });
    setNewSpot({ time: '14:00', title: '', stay: '1.5 hr', note: '' });
    setShowAddModal(false);
  };

  // 清單操作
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

  // 分帳操作與債務最簡化計算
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
    setShowAddModal(false);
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

  // 登入 / 建立房間畫面
  if (!roomCode) {
    return (
      <div className="min-h-screen bg-[#F7F5F0] text-[#2C2A29] flex flex-col justify-center items-center p-5">
        <div className="w-full max-w-md bg-[#FAF8F5] border border-[#E2DDD3] rounded-3xl p-6 shadow-sm">
          <div className="flex items-center gap-2 text-[#4A6B53] mb-2">
            <Compass className="w-6 h-6" />
            <span className="text-xs font-bold tracking-widest uppercase">TripSync Kyoto</span>
          </div>
          <h1 className="text-2xl font-bold text-[#2C2A29] mb-1">京都旅伴同步助手</h1>
          <p className="text-sm text-[#7A756E] mb-6">多人即時編輯行程、行李購物清單與日幣分帳</p>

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
                placeholder="輸入代碼 (如 KYOTO-882)"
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
              placeholder="旅程名稱（如：京都賞楓 4日遊）"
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
        正在連線至京都雲端行程表...
      </div>
    );
  }

  const totalJpy = tripData.expenses.reduce((sum, e) => sum + e.amountJpy, 0);

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#2C2A29] pb-24 max-w-md mx-auto shadow-lg relative">
      {/* 頂部京都和風看板 */}
      <header className="bg-[#4A6B53] text-white px-5 pt-5 pb-6 rounded-b-3xl shadow-sm">
        <div className="flex justify-between items-start mb-3">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full bg-[#C85A32] text-white text-[11px] font-bold tracking-wide">
                房間 {roomCode}
              </span>
              <span className="text-xs text-[#D8E2DC]">即時雲端同步中</span>
            </div>
            <h1 className="text-xl font-bold tracking-tight">{tripData.title}</h1>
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
              title="切換房間"
              className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 transition"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 旅伴頭像列與匯率 */}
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
          <div className="bg-black/20 px-2.5 py-1 rounded-lg text-[#FAF8F5]">
            1 JPY ≈ {tripData.rate} TWD
          </div>
        </div>
      </header>

      {/* 分頁一：共同編輯行程表 */}
      {activeTab === 'itinerary' && (
        <main className="p-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex gap-2">
              {[1, 2, 3].map((day) => (
                <button
                  key={day}
                  onClick={() => setSelectedDay(day)}
                  className={`px-4 py-2 rounded-xl text-sm font-bold transition ${
                    selectedDay === day
                      ? 'bg-[#4A6B53] text-white shadow-sm'
                      : 'bg-[#FAF8F5] text-[#7A756E] border border-[#E2DDD3]'
                  }`}
                >
                  Day {day}
                </button>
              ))}
            </div>
            <button
              onClick={() => setShowAddModal(true)}
              className="px-3.5 py-2 rounded-xl bg-[#C85A32] text-white text-xs font-bold flex items-center gap-1 shadow-sm"
            >
              <Plus className="w-4 h-4" /> 新增景點
            </button>
          </div>

          <div className="space-y-3">
            {(tripData.itinerary[selectedDay] || []).map((item, idx) => (
              <div key={item.id} className="bg-[#FAF8F5] border border-[#E2DDD3] rounded-2xl p-4 shadow-sm">
                <div className="flex justify-between items-start mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-[#EAE5DC] text-[#4A6B53] font-bold text-xs">
                      {item.time}
                    </span>
                    <span className="text-xs text-[#8C857B]">停留 {item.stay}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => moveSpot(idx, -1)} className="p-1 text-[#8C857B] hover:text-[#2C2A29]">
                      <ChevronUp className="w-4 h-4" />
                    </button>
                    <button onClick={() => moveSpot(idx, 1)} className="p-1 text-[#8C857B] hover:text-[#2C2A29]">
                      <ChevronDown className="w-4 h-4" />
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
            ))}
          </div>
        </main>
      )}

      {/* 分頁二：行李與購物清單 */}
      {activeTab === 'lists' && (
        <main className="p-4 space-y-6">
          {/* 行李清單 */}
          <section className="bg-[#FAF8F5] border border-[#E2DDD3] rounded-2xl p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-bold text-base flex items-center gap-2 text-[#4A6B53]">
                <Briefcase className="w-4 h-4" /> 出發前行李清單
              </h2>
              <span className="text-xs text-[#7A756E]">點擊勾選個人完成狀態</span>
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
                    <span
                      className={`text-[11px] px-2 py-0.5 rounded-md font-medium ${
                        item.type === 'shared'
                          ? 'bg-[#C85A32]/15 text-[#C85A32]'
                          : 'bg-[#4A6B53]/10 text-[#4A6B53]'
                      }`}
                    >
                      {item.type === 'shared' ? `公用：${item.assignee}` : '個人'}
                    </span>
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

          {/* 購物清單 */}
          <section className="bg-[#FAF8F5] border border-[#E2DDD3] rounded-2xl p-4">
            <h2 className="font-bold text-base flex items-center gap-2 text-[#C85A32] mb-3">
              <ShoppingBag className="w-4 h-4" /> 京都必買購物清單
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
                  placeholder="日幣預算"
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
          {/* 結算總覽卡片 */}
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
                  setShowAddModal(true);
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

          {/* 消費明細 */}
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
                <div className="text-right">
                  <div className="font-bold text-sm text-[#C85A32]">¥{exp.amountJpy.toLocaleString()}</div>
                  <div className="text-[11px] text-[#8C857B]">
                    ≈ NT${Math.round(exp.amountJpy * tripData.rate).toLocaleString()}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </main>
      )}

      {/* 彈出新增視窗 */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 flex items-end justify-center z-50 p-4">
          <div className="bg-[#FAF8F5] w-full max-w-md rounded-3xl p-5 shadow-xl">
            {activeTab === 'itinerary' ? (
              <form onSubmit={handleAddSpot} className="space-y-3">
                <h3 className="font-bold text-base text-[#4A6B53]">新增 Day {selectedDay} 景點</h3>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="時間 (如 16:00)"
                    value={newSpot.time}
                    onChange={(e) => setNewSpot({ ...newSpot, time: e.target.value })}
                    className="w-1/3 px-3 py-2.5 rounded-xl bg-white border border-[#E2DDD3] text-sm"
                  />
                  <input
                    type="text"
                    placeholder="停留 (如 1.5 hr)"
                    value={newSpot.stay}
                    onChange={(e) => setNewSpot({ ...newSpot, stay: e.target.value })}
                    className="w-2/3 px-3 py-2.5 rounded-xl bg-white border border-[#E2DDD3] text-sm"
                  />
                </div>
                <input
                  type="text"
                  placeholder="景點或餐廳名稱（支援 Google Maps 搜尋）"
                  value={newSpot.title}
                  onChange={(e) => setNewSpot({ ...newSpot, title: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#E2DDD3] text-sm"
                  required
                />
                <input
                  type="text"
                  placeholder="備註（訂位代號、必吃推薦）"
                  value={newSpot.note}
                  onChange={(e) => setNewSpot({ ...newSpot, note: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#E2DDD3] text-sm"
                />
                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="flex-1 py-2.5 rounded-xl border border-[#E2DDD3] text-sm font-medium"
                  >
                    取消
                  </button>
                  <button type="submit" className="flex-1 py-2.5 rounded-xl bg-[#4A6B53] text-white text-sm font-bold">
                    加入行程
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleAddExpense} className="space-y-3">
                <h3 className="font-bold text-base text-[#4A6B53]">新增一筆日幣花費</h3>
                <input
                  type="text"
                  placeholder="消費項目（如：嵐山小火車車票）"
                  value={newExp.title}
                  onChange={(e) => setNewExp({ ...newExp, title: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#E2DDD3] text-sm"
                  required
                />
                <input
                  type="number"
                  placeholder="日幣金額 (JPY)"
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
                    onClick={() => setShowAddModal(false)}
                    className="flex-1 py-2.5 rounded-xl border border-[#E2DDD3] text-sm font-medium"
                  >
                    取消
                  </button>
                  <button type="submit" className="flex-1 py-2.5 rounded-xl bg-[#C85A32] text-white text-sm font-bold">
                    儲存帳目
                  </button>
                </div>
              </form>
            )}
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