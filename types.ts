
export interface Member {
  id: string;
  name: string;
  studentId: string;
  createdAt: string;
}

export interface Book {
  id: string;
  title: string;
  genre: string;
  author: string;
  stock: number;
}

export interface Admin {
  id: string;
  fullName: string;
  username: string;
  password?: string; // Dalam aplikasi nyata, ini harus di-hash
  role: 'Super Admin' | 'Petugas';
  createdAt: string;
}

export type TransactionStatus = 'Dipinjam' | 'Kembali';

export interface Transaction {
  id: string;
  memberId: string;
  bookId: string;
  borrowDate: string;
  returnDate?: string;
  status: TransactionStatus;
}

export type ViewState = 'dashboard' | 'members' | 'books' | 'borrow' | 'return' | 'report';
