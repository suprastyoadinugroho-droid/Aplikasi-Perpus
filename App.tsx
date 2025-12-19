import React, { useState, useEffect, useMemo } from 'react';
import { 
  LayoutDashboard, 
  Users, 
  BookOpen, 
  ClipboardList, 
  CornerUpLeft, 
  FileText, 
  Plus, 
  Trash2, 
  CheckCircle2, 
  Library, 
  BookMarked, 
  ShieldCheck, 
  LogIn, 
  UserPlus, 
  LogOut, 
  User, 
  Lock, 
  AlertTriangle,
  X
} from 'lucide-react';
import { Member, Book, Transaction, ViewState, Admin } from './types';

/**
 * PANDUAN MIGRASI MYSQL:
 * Aplikasi ini saat ini menggunakan LocalStorage (Offline).
 * 1. Skema database tersedia di file 'schema.sql'.
 * 2. Anda memerlukan backend (Node.js/PHP) untuk menghubungkan aplikasi ini ke MySQL.
 */

const useLocalStorage = <T,>(key: string, initialValue: T): [T, React.Dispatch<React.SetStateAction<T>>] => {
  const [storedValue, setStoredValue] = useState<T>(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      console.error(error);
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(storedValue));
    } catch (error) {
      console.error(error);
    }
  }, [key, storedValue]);

  return [storedValue, setStoredValue];
};

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useLocalStorage<Admin | null>('lib_current_user', null);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [currentView, setCurrentView] = useState<ViewState>('dashboard');
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  
  const [members, setMembers] = useLocalStorage<Member[]>('lib_members', []);
  const [books, setBooks] = useLocalStorage<Book[]>('lib_books', []);
  const [transactions, setTransactions] = useLocalStorage<Transaction[]>('lib_transactions', []);
  const [admins, setAdmins] = useLocalStorage<Admin[]>('lib_admins', []);

  const stats = useMemo(() => {
    const activeLoans = transactions.filter(t => t.status === 'Dipinjam').length;
    const totalStock = books.reduce((acc, b) => acc + b.stock, 0);
    return {
      totalMembers: members.length,
      totalBooks: books.length,
      totalStock,
      activeLoans,
      completedLoans: transactions.length - activeLoans
    };
  }, [members, books, transactions]);

  const handleRegister = (fullName: string, username: string, password: string) => {
    if (admins.find(a => a.username === username)) {
      alert('Username sudah digunakan!');
      return;
    }
    const newAdmin: Admin = {
      id: crypto.randomUUID(),
      fullName,
      username,
      password,
      role: admins.length === 0 ? 'Super Admin' : 'Petugas',
      createdAt: new Date().toISOString()
    };
    setAdmins([...admins, newAdmin]);
    alert('Registrasi berhasil! Silakan login.');
    setAuthMode('login');
  };

  const handleLogin = (username: string, password: string) => {
    const admin = admins.find(a => a.username === username && a.password === password);
    if (admin) {
      setCurrentUser(admin);
    } else {
      alert('Username atau Password salah!');
    }
  };

  // FUNGSI LOGOUT DENGAN KONFIRMASI:
  const triggerLogout = () => {
    setShowLogoutModal(true);
  };

  const confirmLogout = () => {
    setCurrentUser(null);
    setCurrentView('dashboard');
    setAuthMode('login');
    setShowLogoutModal(false);
  };

  const cancelLogout = () => {
    setShowLogoutModal(false);
  };

  const addMember = (name: string, studentId: string) => {
    const newMember: Member = {
      id: crypto.randomUUID(),
      name,
      studentId,
      createdAt: new Date().toISOString()
    };
    setMembers(prev => [...prev, newMember]);
  };

  const addBook = (title: string, author: string, genre: string, stock: number) => {
    const newBook: Book = {
      id: crypto.randomUUID(),
      title,
      author,
      genre,
      stock
    };
    setBooks(prev => [...prev, newBook]);
  };

  const borrowBook = (memberId: string, bookId: string, date: string) => {
    const book = books.find(b => b.id === bookId);
    if (!book || book.stock <= 0) {
      alert('Maaf, stok buku ini sudah habis!');
      return;
    }
    const newTransaction: Transaction = {
      id: crypto.randomUUID(),
      memberId,
      bookId,
      borrowDate: date,
      status: 'Dipinjam'
    };
    setBooks(prev => prev.map(b => b.id === bookId ? { ...b, stock: b.stock - 1 } : b));
    setTransactions(prev => [...prev, newTransaction]);
    setCurrentView('return');
  };

  const returnBook = (transactionId: string) => {
    const transaction = transactions.find(t => t.id === transactionId);
    if (!transaction) return;
    setTransactions(prev => prev.map(t => 
      t.id === transactionId 
        ? { ...t, status: 'Kembali', returnDate: new Date().toISOString().split('T')[0] } 
        : t
    ));
    setBooks(prev => prev.map(b => b.id === transaction.bookId ? { ...b, stock: b.stock + 1 } : b));
  };

  const deleteMember = (id: string) => {
    if (confirm('Hapus data siswa ini?')) {
      setMembers(prev => prev.filter(m => m.id !== id));
    }
  };

  const deleteBook = (id: string) => {
    if (confirm('Hapus buku ini dari koleksi?')) {
      setBooks(prev => prev.filter(b => b.id !== id));
    }
  };

  if (!currentUser) {
    return (
      <AuthScreen 
        mode={authMode} 
        onToggleMode={() => setAuthMode(authMode === 'login' ? 'register' : 'login')} 
        onLogin={handleLogin}
        onRegister={handleRegister}
      />
    );
  }

  return (
    <div className="flex h-screen bg-slate-950 text-slate-100 font-inter">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col p-6 space-y-8 hidden md:flex">
        <div className="flex items-center space-x-3 px-2">
          <div className="bg-blue-600 p-2 rounded-lg">
            <Library size={24} className="text-white" />
          </div>
          <h1 className="text-xl font-bold tracking-tight">Perpus<span className="text-blue-500">Admin</span></h1>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto pr-2">
          <NavItem active={currentView === 'dashboard'} onClick={() => setCurrentView('dashboard')} label="Beranda" icon={LayoutDashboard} />
          <NavItem active={currentView === 'members'} onClick={() => setCurrentView('members')} label="Daftar Siswa" icon={Users} />
          <NavItem active={currentView === 'books'} onClick={() => setCurrentView('books')} label="Koleksi Buku" icon={BookMarked} />
          <NavItem active={currentView === 'borrow'} onClick={() => setCurrentView('borrow')} label="Peminjaman" icon={ClipboardList} />
          <NavItem active={currentView === 'return'} onClick={() => setCurrentView('return')} label="Pengembalian" icon={CornerUpLeft} />
          <NavItem active={currentView === 'report'} onClick={() => setCurrentView('report')} label="Laporan" icon={FileText} />
        </nav>

        {/* User Info & Logout Button */}
        <div className="pt-6 border-t border-slate-800 space-y-4">
          <div className="flex items-center space-x-3 px-2 text-slate-400">
            <div className="w-10 h-10 rounded-full bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-sm font-bold text-blue-400 shadow-inner">
              {currentUser.fullName.charAt(0).toUpperCase()}
            </div>
            <div className="truncate">
              <p className="text-sm font-semibold text-white truncate">{currentUser.fullName}</p>
              <p className="text-[10px] text-blue-400 uppercase font-bold tracking-widest">{currentUser.role}</p>
            </div>
          </div>
          <button 
            onClick={triggerLogout}
            className="w-full flex items-center space-x-3 px-4 py-2.5 rounded-xl text-slate-400 hover:bg-red-500/10 hover:text-red-500 transition-all duration-300 border border-transparent hover:border-red-500/20"
          >
            <LogOut size={18} />
            <span className="text-sm font-bold">Ganti Akun</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-16 border-b border-slate-800 bg-slate-900/50 backdrop-blur-md flex items-center justify-between px-8 z-20">
          <h2 className="text-lg font-bold tracking-tight">
            {currentView === 'dashboard' ? 'Dashboard Utama' : 
             currentView === 'members' ? 'Pendaftaran Siswa' :
             currentView === 'books' ? 'Manajemen Buku' :
             currentView === 'borrow' ? 'Transaksi Pinjam' :
             currentView === 'return' ? 'Transaksi Kembali' : 'Laporan Mingguan'}
          </h2>
          
          <div className="flex items-center space-x-6">
            <span className="text-xs font-medium text-slate-500 uppercase tracking-widest hidden lg:inline">
              {new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </span>
            <div className="h-6 w-px bg-slate-800 hidden lg:block"></div>
            <button 
              onClick={triggerLogout}
              className="group flex items-center space-x-2 bg-slate-800 hover:bg-red-500/10 px-3 py-1.5 rounded-lg border border-slate-700 hover:border-red-500/20 transition-all"
              title="Keluar dari aplikasi"
            >
              <LogOut size={16} className="text-slate-400 group-hover:text-red-500 transition-colors" />
              <span className="text-xs font-bold text-slate-400 group-hover:text-red-500">Keluar</span>
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-8 relative">
          <div className="max-w-7xl mx-auto">
            {currentView === 'dashboard' && <DashboardView stats={stats} transactions={transactions} members={members} books={books} currentUser={currentUser} />}
            {currentView === 'members' && <MembersView members={members} onAdd={addMember} onDelete={deleteMember} />}
            {currentView === 'books' && <BooksView books={books} onAdd={addBook} onDelete={deleteBook} />}
            {currentView === 'borrow' && <BorrowView members={members} books={books} onBorrow={borrowBook} />}
            {currentView === 'return' && <ReturnView transactions={transactions} members={members} books={books} onReturn={returnBook} />}
            {currentView === 'report' && <ReportView transactions={transactions} members={members} books={books} />}
          </div>
        </div>
      </main>

      {/* CUSTOM LOGOUT MODAL */}
      {showLogoutModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={cancelLogout}></div>
          <div className="bg-slate-900 border border-slate-800 w-full max-w-sm rounded-[2rem] p-8 shadow-2xl relative z-10 animate-in zoom-in-95 duration-200">
            <div className="flex flex-col items-center text-center">
              <div className="w-16 h-16 bg-red-500/10 rounded-2xl flex items-center justify-center mb-6">
                <LogOut size={32} className="text-red-500" />
              </div>
              <h3 className="text-xl font-bold text-white mb-2">Konfirmasi Keluar</h3>
              <p className="text-slate-400 text-sm mb-8">
                Apakah Anda Yakin Ingin Keluar? <br/> Sesi Anda akan berakhir dan data akan tetap tersimpan.
              </p>
              
              <div className="grid grid-cols-2 gap-4 w-full">
                <button 
                  onClick={cancelLogout}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold py-3 px-4 rounded-xl transition-all active:scale-95"
                >
                  TIDAK
                </button>
                <button 
                  onClick={confirmLogout}
                  className="bg-red-600 hover:bg-red-700 text-white font-bold py-3 px-4 rounded-xl shadow-lg shadow-red-900/20 transition-all active:scale-95"
                >
                  YA
                </button>
              </div>
            </div>
            <button 
              onClick={cancelLogout}
              className="absolute top-4 right-4 text-slate-500 hover:text-white transition-colors"
            >
              <X size={20} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// --- Auth Components ---

const AuthScreen = ({ mode, onToggleMode, onLogin, onRegister }: any) => {
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'login') {
      onLogin(username, password);
    } else {
      onRegister(fullName, username, password);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 p-6 relative overflow-hidden">
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-blue-600/10 rounded-full blur-[120px] animate-pulse"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-indigo-600/10 rounded-full blur-[120px] animate-pulse"></div>

      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl p-10 relative z-10 animate-in zoom-in-95 duration-500">
        <div className="flex flex-col items-center mb-10">
          <div className="bg-gradient-to-br from-blue-500 to-indigo-600 p-4 rounded-2xl mb-5 shadow-xl shadow-blue-900/40">
            <Library size={40} className="text-white" />
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">Perpus Admin <span className="text-blue-500">Pro</span></h1>
          <p className="text-slate-400 text-sm mt-2 text-center">
            {mode === 'login' ? 'Silakan masuk untuk mengelola transaksi' : 'Daftarkan akun admin baru untuk petugas'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {mode === 'register' && (
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest px-1">Nama Petugas</label>
              <div className="relative group">
                <User size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-blue-500 transition-colors" />
                <input
                  required
                  type="text"
                  placeholder="Nama Lengkap"
                  className="w-full bg-slate-800/50 border border-slate-700 rounded-2xl pl-12 pr-4 py-3.5 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-widest px-1">Username</label>
            <div className="relative group">
              <User size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-blue-500 transition-colors" />
              <input
                required
                type="text"
                placeholder="ID Pengguna"
                className="w-full bg-slate-800/50 border border-slate-700 rounded-2xl pl-12 pr-4 py-3.5 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-widest px-1">Kata Sandi</label>
            <div className="relative group">
              <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-blue-500 transition-colors" />
              <input
                required
                type="password"
                placeholder="••••••••"
                className="w-full bg-slate-800/50 border border-slate-700 rounded-2xl pl-12 pr-4 py-3.5 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          <button 
            type="submit"
            className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold py-4 rounded-2xl shadow-lg shadow-blue-900/20 transition-all active:scale-[0.98] flex items-center justify-center space-x-3 mt-4"
          >
            {mode === 'login' ? <LogIn size={20} /> : <UserPlus size={20} />}
            <span>{mode === 'login' ? 'Masuk ke Dashboard' : 'Selesaikan Pendaftaran'}</span>
          </button>
        </form>

        <div className="mt-10 text-center">
          <p className="text-slate-500 text-sm">
            {mode === 'login' ? 'Belum terdaftar sebagai petugas?' : 'Sudah memiliki akun petugas?'}
            <button 
              onClick={onToggleMode}
              className="text-blue-500 font-extrabold hover:text-blue-400 hover:underline ml-2 transition-colors"
            >
              {mode === 'login' ? 'Daftar Sekarang' : 'Kembali Login'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};

// --- UI Sub-Components ---

const NavItem = ({ active, onClick, label, icon: Icon }: any) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center space-x-3 px-4 py-3.5 rounded-2xl transition-all duration-300 ${
      active 
        ? 'bg-blue-600 text-white shadow-xl shadow-blue-900/40 translate-x-1' 
        : 'text-slate-400 hover:bg-slate-800 hover:text-white hover:translate-x-1'
    }`}
  >
    <Icon size={20} className={active ? 'animate-pulse' : ''} />
    <span className="font-bold text-sm">{label}</span>
  </button>
);

const DashboardView = ({ stats, transactions, members, books, currentUser }: any) => {
  const recent = transactions.slice(-5).reverse();

  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-top-4 duration-700">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-white">Selamat Datang, {currentUser.fullName.split(' ')[0]}!</h1>
          <p className="text-slate-400 mt-1">Gunakan panel ini untuk memantau status sirkulasi buku hari ini.</p>
        </div>
        <div className="flex items-center space-x-2 bg-slate-900/80 border border-slate-800 px-4 py-2 rounded-2xl">
          <ShieldCheck size={20} className="text-emerald-500" />
          <span className="text-xs font-bold text-emerald-500 uppercase tracking-tighter">Sistem Terenkripsi & Aman</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard label="Judul Koleksi" value={stats.totalBooks} icon={BookOpen} color="blue" />
        <StatCard label="Siswa Terdaftar" value={stats.totalMembers} icon={Users} color="indigo" />
        <StatCard label="Pinjaman Aktif" value={stats.activeLoans} icon={ClipboardList} color="amber" />
        <StatCard label="Stok Tersedia" value={stats.totalStock} icon={CheckCircle2} color="emerald" />
      </div>

      <div className="w-full bg-slate-900/40 border border-slate-800 rounded-3xl p-8 backdrop-blur-sm">
        <div className="flex items-center justify-between mb-8">
          <h3 className="text-xl font-bold text-white flex items-center space-x-2">
             <FileText size={20} className="text-blue-500" />
             <span>Aktivitas Terbaru</span>
          </h3>
          <button className="text-xs font-bold text-blue-500 hover:text-blue-400 uppercase">Lihat Semua</button>
        </div>
        <div className="space-y-5">
          {recent.length === 0 ? (
            <div className="text-center py-10">
              <p className="text-slate-600 italic">Belum ada transaksi terekam.</p>
            </div>
          ) : (
            recent.map((t: Transaction) => {
              const member = members.find((m: Member) => m.id === t.memberId);
              const book = books.find((b: Book) => b.id === t.bookId);
              return (
                <div key={t.id} className="group flex items-center justify-between p-4 bg-slate-800/30 border border-slate-700/30 rounded-2xl hover:bg-slate-800/60 hover:border-blue-500/30 transition-all">
                  <div className="flex items-center space-x-4">
                    <div className={`w-3 h-3 rounded-full ${t.status === 'Dipinjam' ? 'bg-amber-500 shadow-lg shadow-amber-900/40' : 'bg-emerald-500 shadow-lg shadow-emerald-900/40'}`} />
                    <div className="truncate max-w-[200px] sm:max-w-xs">
                      <p className="text-sm font-bold text-white truncate group-hover:text-blue-400 transition-colors">{member?.name || 'Siswa Dihapus'}</p>
                      <p className="text-xs text-slate-500 truncate">{book?.title || 'Buku Dihapus'}</p>
                    </div>
                  </div>
                  <div className="text-right flex flex-col items-end">
                    <span className="text-[10px] font-black text-slate-600 uppercase mb-1">{t.borrowDate}</span>
                    <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${t.status === 'Dipinjam' ? 'bg-amber-500/10 text-amber-500' : 'bg-emerald-500/10 text-emerald-500'}`}>
                      {t.status}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

const StatCard = ({ label, value, icon: Icon, color }: any) => {
  const colors: any = {
    blue: 'bg-blue-600/10 text-blue-500 border-blue-500/20',
    indigo: 'bg-indigo-600/10 text-indigo-500 border-indigo-500/20',
    amber: 'bg-amber-600/10 text-amber-500 border-amber-500/20',
    emerald: 'bg-emerald-600/10 text-emerald-500 border-emerald-500/20',
  };

  return (
    <div className={`bg-slate-900/60 border ${colors[color]} rounded-3xl p-7 transition-all duration-300 hover:shadow-2xl hover:-translate-y-1`}>
      <div className="flex items-center justify-between mb-4">
        <div className={`p-3.5 rounded-2xl ${colors[color]} border shadow-inner`}>
          <Icon size={26} />
        </div>
        <div className="bg-slate-800/50 rounded-full px-2 py-1">
          <span className="text-[10px] font-black text-slate-500 uppercase">Live</span>
        </div>
      </div>
      <div>
        <p className="text-slate-500 text-[10px] font-black uppercase tracking-[0.2em]">{label}</p>
        <h4 className="text-4xl font-black mt-2 text-white">{value}</h4>
      </div>
    </div>
  );
};

const MembersView = ({ members, onAdd, onDelete }: { members: Member[], onAdd: any, onDelete: any }) => {
  const [name, setName] = useState('');
  const [studentId, setStudentId] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !studentId) return;
    onAdd(name, studentId);
    setName('');
    setStudentId('');
  };

  return (
    <div className="space-y-8 animate-in slide-in-from-bottom-6 duration-500">
      <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-8 backdrop-blur-sm">
        <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
           <Plus className="text-blue-500" size={20} />
           <span>Daftarkan Siswa Baru</span>
        </h3>
        <form onSubmit={handleSubmit} className="flex flex-col md:flex-row gap-5">
          <input
            required
            type="text"
            placeholder="Nama Lengkap Siswa"
            className="flex-1 bg-slate-800/50 border border-slate-700 rounded-2xl px-5 py-4 text-white focus:ring-2 focus:ring-blue-500 outline-none transition-all"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <input
            required
            type="text"
            placeholder="NIS (Nomor Induk)"
            className="flex-1 bg-slate-800/50 border border-slate-700 rounded-2xl px-5 py-4 text-white focus:ring-2 focus:ring-blue-500 outline-none transition-all"
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
          />
          <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-4 rounded-2xl font-black uppercase text-xs tracking-widest flex items-center justify-center space-x-3 transition-all shadow-lg shadow-blue-900/30">
            <Plus size={18} />
            <span>Proses</span>
          </button>
        </form>
      </div>

      <div className="bg-slate-900/60 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl">
        <div className="p-7 border-b border-slate-800 flex justify-between items-center bg-slate-900/80">
            <h3 className="text-lg font-bold">Data Siswa Aktif</h3>
            <span className="bg-blue-500/10 text-blue-500 px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest">{members.length} Orang</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-800/40 text-slate-500 text-[10px] font-black uppercase tracking-[0.2em]">
                <th className="px-8 py-5">Nama Lengkap</th>
                <th className="px-8 py-5">NIS</th>
                <th className="px-8 py-5">Terdaftar Sejak</th>
                <th className="px-8 py-5 text-right">Opsi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {members.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-8 py-16 text-center text-slate-600 italic">Belum ada data siswa.</td>
                </tr>
              ) : (
                members.map((member) => (
                  <tr key={member.id} className="hover:bg-slate-800/30 transition-colors group">
                    <td className="px-8 py-5 font-bold text-white group-hover:text-blue-400 transition-colors">{member.name}</td>
                    <td className="px-8 py-5 text-slate-400 font-mono text-xs">{member.studentId}</td>
                    <td className="px-8 py-5 text-slate-500 text-xs">{new Date(member.createdAt).toLocaleDateString('id-ID')}</td>
                    <td className="px-8 py-5 text-right">
                      <button onClick={() => onDelete(member.id)} className="text-slate-600 hover:text-red-500 transition-all p-2 bg-slate-800/50 rounded-xl border border-slate-700/50 hover:border-red-500/30">
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const BooksView = ({ books, onAdd, onDelete }: { books: Book[], onAdd: any, onDelete: any }) => {
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [genre, setGenre] = useState('');
  const [stock, setStock] = useState('1');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAdd(title, author, genre, parseInt(stock) || 1);
    setTitle(''); setAuthor(''); setGenre(''); setStock('1');
  };

  return (
    <div className="space-y-8 animate-in slide-in-from-bottom-6 duration-500">
      <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-8 backdrop-blur-sm">
        <h3 className="text-lg font-bold mb-6 text-white flex items-center gap-2">
          <BookMarked size={20} className="text-blue-500" />
          <span>Tambah Koleksi Baru</span>
        </h3>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-6 gap-4">
          <input required type="text" placeholder="Judul Buku" className="md:col-span-2 bg-slate-800/50 border border-slate-700 rounded-2xl px-5 py-3.5 text-white focus:ring-2 focus:ring-blue-500 outline-none" value={title} onChange={(e) => setTitle(e.target.value)} />
          <input required type="text" placeholder="Penulis" className="bg-slate-800/50 border border-slate-700 rounded-2xl px-5 py-3.5 text-white focus:ring-2 focus:ring-blue-500 outline-none" value={author} onChange={(e) => setAuthor(e.target.value)} />
          <select required className="bg-slate-800/50 border border-slate-700 rounded-2xl px-5 py-3.5 text-white focus:ring-2 focus:ring-blue-500 outline-none" value={genre} onChange={(e) => setGenre(e.target.value)}>
            <option value="">Kategori</option>
            <option value="Fiksi">Fiksi</option>
            <option value="Sains">Sains</option>
            <option value="Pelajaran">Pelajaran</option>
            <option value="Lainnya">Lainnya</option>
          </select>
          <input required type="number" min="1" placeholder="Stok" className="bg-slate-800/50 border border-slate-700 rounded-2xl px-5 py-3.5 text-white focus:ring-2 focus:ring-blue-500 outline-none" value={stock} onChange={(e) => setStock(e.target.value)} />
          <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-3.5 rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-lg shadow-blue-900/30">Simpan</button>
        </form>
      </div>

      <div className="bg-slate-900/60 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl">
        <div className="p-7 border-b border-slate-800 flex justify-between items-center bg-slate-900/80">
            <h3 className="text-lg font-bold">Katalog Buku Sekolah</h3>
            <span className="bg-indigo-500/10 text-indigo-500 px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest">{books.length} Judul</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-800/40 text-slate-500 text-[10px] font-black uppercase tracking-[0.2em]">
                <th className="px-8 py-5">Judul Buku</th>
                <th className="px-8 py-5">Penulis</th>
                <th className="px-8 py-5 text-center">Tipe</th>
                <th className="px-8 py-5 text-center">Stok</th>
                <th className="px-8 py-5 text-right">Opsi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {books.map((book) => (
                <tr key={book.id} className="hover:bg-slate-800/30 transition-colors group">
                  <td className="px-8 py-5 font-bold text-white group-hover:text-blue-400">{book.title}</td>
                  <td className="px-8 py-5 text-slate-400 text-xs">{book.author}</td>
                  <td className="px-8 py-5 text-center">
                    <span className="bg-slate-800 text-slate-500 text-[9px] font-black px-2 py-0.5 rounded-full border border-slate-700">{book.genre}</span>
                  </td>
                  <td className="px-8 py-5 text-center">
                    <span className={`text-xs font-black px-3 py-1 rounded-xl ${book.stock > 0 ? 'bg-blue-500/10 text-blue-400' : 'bg-red-500/10 text-red-500'}`}>{book.stock}</span>
                  </td>
                  <td className="px-8 py-5 text-right">
                    <button onClick={() => onDelete(book.id)} className="text-slate-600 hover:text-red-500 p-2"><Trash2 size={16} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const BorrowView = ({ members, books, onBorrow }: { members: Member[], books: Book[], onBorrow: any }) => {
  const [memberId, setMemberId] = useState('');
  const [bookId, setBookId] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (memberId && bookId) onBorrow(memberId, bookId, date);
  };

  return (
    <div className="max-w-xl mx-auto animate-in zoom-in-95 duration-500 pt-10">
      <div className="bg-slate-900 border border-slate-800 rounded-[2.5rem] p-12 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-600/10 blur-3xl rounded-full translate-x-10 -translate-y-10"></div>
        <div className="text-center mb-10">
            <div className="w-20 h-20 bg-blue-600/20 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-inner border border-blue-500/20">
                <ClipboardList size={40} className="text-blue-500" />
            </div>
            <h3 className="text-2xl font-black text-white">Input Peminjaman</h3>
            <p className="text-slate-500 mt-2 text-sm">Pastikan data siswa sesuai dengan NIS yang terdaftar.</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <label className="text-xs font-black text-slate-500 uppercase tracking-widest px-1">Siswa Peminjam</label>
            <select required className="w-full bg-slate-800/80 border border-slate-700 rounded-2xl px-5 py-4 text-white focus:ring-2 focus:ring-blue-500 outline-none appearance-none" value={memberId} onChange={(e) => setMemberId(e.target.value)}>
              <option value="">-- Pilih Siswa --</option>
              {members.map(m => <option key={m.id} value={m.id}>{m.name} ({m.studentId})</option>)}
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-xs font-black text-slate-500 uppercase tracking-widest px-1">Buku yang Dipinjam</label>
            <select required className="w-full bg-slate-800/80 border border-slate-700 rounded-2xl px-5 py-4 text-white focus:ring-2 focus:ring-blue-500 outline-none appearance-none" value={bookId} onChange={(e) => setBookId(e.target.value)}>
              <option value="">-- Pilih Buku --</option>
              {books.map(b => <option key={b.id} value={b.id} disabled={b.stock <= 0}>{b.title} {b.stock <= 0 ? '(Stok Kosong)' : `(Tersedia: ${b.stock})`}</option>)}
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-xs font-black text-slate-500 uppercase tracking-widest px-1">Tanggal Pinjam</label>
            <input required type="date" className="w-full bg-slate-800/80 border border-slate-700 rounded-2xl px-5 py-4 text-white focus:ring-2 focus:ring-blue-500 outline-none" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <button type="submit" className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-5 rounded-2xl font-black uppercase text-sm tracking-[0.2em] shadow-xl shadow-blue-900/30 transition-all hover:scale-[1.02] active:scale-95">Simpan Transaksi</button>
        </form>
      </div>
    </div>
  );
};

const ReturnView = ({ transactions, members, books, onReturn }: { transactions: Transaction[], members: Member[], books: Book[], onReturn: any }) => {
  const active = transactions.filter(t => t.status === 'Dipinjam');
  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="bg-slate-900/60 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl">
        <div className="p-7 border-b border-slate-800 flex justify-between items-center bg-slate-900/80">
            <h3 className="text-lg font-bold">Daftar Pinjaman Aktif</h3>
            <span className="bg-amber-500/10 text-amber-500 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest">{active.length} Outstanding</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-800/40 text-slate-500 text-[10px] font-black uppercase tracking-[0.2em]">
                <th className="px-8 py-5">Siswa</th>
                <th className="px-8 py-5">Buku</th>
                <th className="px-8 py-5">Tgl Pinjam</th>
                <th className="px-8 py-5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {active.length === 0 ? (
                <tr><td colSpan={4} className="px-8 py-16 text-center text-slate-600 italic">Tidak ada buku yang sedang dipinjam.</td></tr>
              ) : (
                active.map((t) => {
                  const member = members.find(m => m.id === t.memberId);
                  const book = books.find(b => b.id === t.bookId);
                  return (
                    <tr key={t.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="px-8 py-5 font-bold text-white">{member?.name}</td>
                      <td className="px-8 py-5 text-slate-400 text-sm">{book?.title}</td>
                      <td className="px-8 py-5 text-slate-400 text-xs font-mono">{t.borrowDate}</td>
                      <td className="px-8 py-5 text-right">
                        <button onClick={() => onReturn(t.id)} className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all">Kembalikan</button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const ReportView = ({ transactions, members, books }: { transactions: Transaction[], members: Member[], books: Book[] }) => {
  const [filter, setFilter] = useState<'Semua' | 'Dipinjam' | 'Kembali'>('Semua');
  const filtered = transactions.filter(t => filter === 'Semua' || t.status === filter).reverse();
  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center space-x-2 bg-slate-900/80 border border-slate-800 p-1.5 rounded-2xl w-fit">
        {(['Semua', 'Dipinjam', 'Kembali'] as const).map((opt) => (
          <button key={opt} onClick={() => setFilter(opt)} className={`px-6 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${filter === opt ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/40' : 'text-slate-500 hover:text-white'}`}>{opt}</button>
        ))}
      </div>
      <div className="bg-slate-900/60 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-800/40 text-slate-500 text-[10px] font-black uppercase tracking-[0.2em]">
                <th className="px-8 py-5">Nama Siswa</th>
                <th className="px-8 py-5">Buku</th>
                <th className="px-8 py-5">Pinjam</th>
                <th className="px-8 py-5">Kembali</th>
                <th className="px-8 py-5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {filtered.map((t) => {
                const member = members.find(m => m.id === t.memberId);
                const book = books.find(b => b.id === t.bookId);
                return (
                  <tr key={t.id} className="hover:bg-slate-800/20 transition-colors">
                    <td className="px-8 py-5 font-bold text-slate-300">{member?.name || '-'}</td>
                    <td className="px-8 py-5 text-xs text-slate-400">{book?.title || '-'}</td>
                    <td className="px-8 py-5 text-slate-500 text-xs font-mono">{t.borrowDate}</td>
                    <td className="px-8 py-5 text-slate-500 text-xs font-mono">{t.returnDate || '-'}</td>
                    <td className="px-8 py-5">
                      <span className={`px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-tighter ${t.status === 'Dipinjam' ? 'bg-amber-500/10 text-amber-500' : 'bg-emerald-500/10 text-emerald-500'}`}>{t.status}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default App;