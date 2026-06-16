/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useEffect } from 'react';
import { DatabaseState, User, Book, BookCopy, BorrowRequest, BorrowRecord, ReturnRecord, Fine, FinePayment, Notification, Role, BookCondition, BookCopyStatus, FineStatus, BorrowRequestStatus, BorrowRecordStatus } from '../types';
import { INITIAL_STATE } from '../data';
import { generateId, isValidEmail, isValidPhone, validatePassword } from '../utils/security';

interface DatabaseContextType {
  state: DatabaseState;
  currentUser: User | null;
  login: (usernameOrEmail: string, password: string) => boolean;
  register: (name: string, email: string, address: string, phone: string, username: string, password: string) => { success: boolean; message: string };
  changePassword: (userId: string, newPassword: string) => void;
  logout: () => void;
  switchUser: (role: Role) => void;
  
  // Book Operations
  addBook: (title: string, author: string, isbn: string, category: string, description: string, publisher: string, publishYear: number, copiesCount: number, coverUrl?: string) => void;
  updateBook: (updatedBook: Book) => void;
  deleteBook: (bookId: string) => { success: boolean; message: string };
  updateCopyStatus: (copyId: string, status: BookCopyStatus) => void;
  
  // Borrow Process
  submitBorrowRequest: (bookId: string) => { success: boolean; message: string };
  approveBorrowRequest: (requestId: string, copyId: string, borrowDate: string, dueDate: string, notes: string) => void;
  rejectBorrowRequest: (requestId: string, notes: string) => void;
  assignBorrowerDirectly: (bookId: string, borrowerId: string, copyId: string, borrowDate: string, dueDate: string, notes: string) => void;
  
  // Return System
  processReturn: (borrowRecordId: string, returnDate: string, condition: BookCondition) => { success: boolean; overdueDays: number; fineAmount: number };
  
  // Fine Operations
  issueFine: (userId: string, bookId: string, amount: number, reason: string, borrowRecordId?: string) => void;
  payFine: (fineId: string, amountPaid: number, notes?: string) => void;
  
  // User Management
  updateUser: (userId: string, updatedFields: Partial<Omit<User, 'id' | 'joinedDate'>>) => void;

  // Notifications
  markNotificationsAsRead: () => void;
  clearNotifications: () => void;

  // Admin Specific Operations
  adminCreateUser: (name: string, email: string, role: Role, address: string, phone: string, username?: string) => boolean;
  adminDeleteUser: (userId: string) => { success: boolean; message: string };
  updateSystemConfig: (overdueRate: number, damageCeiling: number, replacementFee: number) => void;
}

const DatabaseContext = createContext<DatabaseContextType | undefined>(undefined);

const LOCAL_STORAGE_KEY = 'smart_library_db';
const AUTH_USER_KEY = 'smart_library_user';

export const DatabaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<DatabaseState>(() => {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
    let baseState = INITIAL_STATE;
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.users && parsed.books && parsed.copies) {
          baseState = parsed;
        }
      } catch (e) {
        console.error('Failed to parse database state from localStorage, resetting.', e);
      }
    }

    const demoAccounts = [
      {
        id: 'usr-admin-demo',
        name: 'Sarah Jenkins',
        email: 'admin@library.com',
        username: 'admin',
        password: 'admin123',
        role: 'ADMIN' as Role,
        address: '452 Elm St, New York, NY 10001',
        phone: '+1 (555) 019-2834',
        joinedDate: '2025-01-10',
        firstLogin: false
      },
      {
        id: 'usr-lib-demo',
        name: 'Robert Carver',
        email: 'librarian@library.com',
        username: 'librarian',
        password: 'lib123',
        role: 'LIBRARIAN' as Role,
        address: '89 Main Ave, Brooklyn, NY 11201',
        phone: '+1 (555) 014-9876',
        joinedDate: '2025-02-15',
        firstLogin: false
      },
      {
        id: 'usr-member-demo',
        name: 'Alex Mercer',
        email: 'member@library.com',
        username: 'member',
        password: 'mem123',
        role: 'USER' as Role,
        address: '742 Evergreen Terr, Springfield',
        phone: '+1 (555) 867-5309',
        joinedDate: '2025-05-20',
        firstLogin: false
      }
    ];

    let mergedUsers = [...baseState.users];
    demoAccounts.forEach(demo => {
      const idx = mergedUsers.findIndex(u => 
        (u.username && u.username.toLowerCase() === demo.username.toLowerCase()) || 
        u.email.toLowerCase() === demo.email.toLowerCase()
      );
      if (idx > -1) {
        mergedUsers[idx] = {
          ...mergedUsers[idx],
          username: demo.username,
          password: mergedUsers[idx].password || demo.password,
          firstLogin: mergedUsers[idx].firstLogin !== undefined ? mergedUsers[idx].firstLogin : demo.firstLogin,
        };
      } else {
        mergedUsers.push(demo);
      }
    });

    mergedUsers = mergedUsers.map(u => {
      if (u.role === 'ADMIN' && u.username === 'admin') {
        return { ...u, password: u.password || 'admin123', firstLogin: false };
      }
      if (u.role === 'LIBRARIAN' && u.username === 'librarian') {
        return { ...u, password: u.password || 'lib123', firstLogin: false };
      }
      if (u.role === 'USER' && u.username === 'member') {
        return { ...u, password: u.password || 'mem123', firstLogin: false };
      }
      
      const username = u.username || u.email.split('@')[0];
      const password = u.password || '123456';
      const firstLogin = u.firstLogin !== undefined ? u.firstLogin : true;
      return {
        ...u,
        username,
        password,
        firstLogin
      };
    });

    return {
      ...baseState,
      users: mergedUsers
    };
  });

  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem(AUTH_USER_KEY);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return null;
      }
    }
    return null;
  });

  // Sync state to LocalStorage
  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  // Sync auth user to LocalStorage
  useEffect(() => {
    if (currentUser) {
      localStorage.setItem(AUTH_USER_KEY, JSON.stringify(currentUser));
    } else {
      localStorage.removeItem(AUTH_USER_KEY);
    }
  }, [currentUser]);

  // Auth Operations
  // FIX 1: login now ALWAYS requires password - removed unauthenticated bypass
  const login = (usernameOrEmail: string, password: string): boolean => {
    if (!usernameOrEmail || !password) return false;
    const cleanInput = usernameOrEmail.trim().toLowerCase();
    const user = state.users.find(u =>
      u.email.toLowerCase() === cleanInput ||
      (u.username && u.username.toLowerCase() === cleanInput)
    );
    if (user && user.password === password) {
      setCurrentUser(user);
      return true;
    }
    return false;
  };

  // FIX 2: register - added email/phone/password validation
  const register = (name: string, email: string, address: string, phone: string, username: string, password: string): { success: boolean; message: string } => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanUsername = username.trim().toLowerCase();

    if (!name.trim() || name.trim().length < 2) {
      return { success: false, message: 'Name must be at least 2 characters.' };
    }
    if (!isValidEmail(cleanEmail)) {
      return { success: false, message: 'Invalid email address.' };
    }
    if (!isValidPhone(phone)) {
      return { success: false, message: 'Invalid phone number.' };
    }
    const pwCheck = validatePassword(password);
    if (!pwCheck.valid) {
      return { success: false, message: pwCheck.message };
    }

    const exists = state.users.some(u =>
      u.email.toLowerCase() === cleanEmail ||
      (u.username && u.username.toLowerCase() === cleanUsername)
    );
    if (exists) return { success: false, message: 'Username or Email is already registered.' };

    const newUser: User = {
      id: generateId('usr-user'),
      name: name.trim(),
      email: email.trim(),
      username: username.trim(),
      password: password,
      firstLogin: false,
      role: 'USER',
      address: address.trim(),
      phone: phone.trim(),
      joinedDate: new Date().toISOString().split('T')[0]
    };

    setState(prev => ({
      ...prev,
      users: [...prev.users, newUser]
    }));
    setCurrentUser(newUser);

    addNotificationInternal(
      newUser.id,
      'Welcome to Smart Library!',
      `Hello ${name.trim()}, welcome to your library membership. You can now browse the catalog and submit borrow requests online.`,
      'BORROW_APPROVED'
    );

    return { success: true, message: 'Account registered successfully!' };
  };

  const changePassword = (userId: string, newPassword: string) => {
    setState(prev => ({
      ...prev,
      users: prev.users.map(u => u.id === userId ? { ...u, password: newPassword, firstLogin: false } : u)
    }));
    if (currentUser && currentUser.id === userId) {
      setCurrentUser(prev => prev ? { ...prev, password: newPassword, firstLogin: false } : null);
    }
  };

  const logout = () => {
    setCurrentUser(null);
  };

  const switchUser = (role: Role) => {
    const matched = state.users.find(u => u.role === role);
    if (matched) {
      setCurrentUser(matched);
    }
  };

  // FIX 3: Use useCallback + useEffect queue instead of setTimeout inside setState
  const [pendingNotifications, setPendingNotifications] = useState<Array<{
    userId: string; title: string; message: string; type: 'BORROW_APPROVED' | 'BORROW_REJECTED' | 'DUE_SOON' | 'OVERDUE' | 'FINE_ISSUED' | 'FINE_PAID';
  }>>([]);

  useEffect(() => {
    if (pendingNotifications.length === 0) return;
    const notifs = pendingNotifications.map(n => ({
      id: generateId('nt'),
      userId: n.userId,
      title: n.title,
      message: n.message,
      type: n.type,
      read: false,
      createdAt: new Date().toISOString()
    }));
    setState(prev => ({
      ...prev,
      notifications: [...notifs, ...prev.notifications]
    }));
    setPendingNotifications([]);
  }, [pendingNotifications]);

  // Notification Helper
  const addNotificationInternal = (userId: string, title: string, message: string, type: 'BORROW_APPROVED' | 'BORROW_REJECTED' | 'DUE_SOON' | 'OVERDUE' | 'FINE_ISSUED' | 'FINE_PAID') => {
    setPendingNotifications(prev => [...prev, { userId, title, message, type }]);
  };

  // Admin / Librarian Books Management
  const addBook = (
    title: string,
    author: string,
    isbn: string,
    category: string,
    description: string,
    publisher: string,
    publishYear: number,
    copiesCount: number,
    coverUrl?: string
  ) => {
    const bookId = generateId('bk');
    const defaultCover = coverUrl || `https://images.unsplash.com/photo-1543002588-bfa74002ed7e?auto=format&fit=crop&q=80&w=400`;
    
    const newBook: Book = {
      id: bookId,
      isbn,
      title,
      author,
      category,
      description,
      publisher,
      publishYear,
      totalCopies: copiesCount,
      availableCopies: copiesCount,
      coverUrl: defaultCover
    };

    // Create book copies
    const newCopies: BookCopy[] = [];
    for (let i = 1; i <= copiesCount; i++) {
      newCopies.push({
        id: `cp-${bookId}-${i}`,
        bookId,
        copyNumber: i,
        status: 'AVAILABLE'
      });
    }

    setState(prev => ({
      ...prev,
      books: [...prev.books, newBook],
      copies: [...prev.copies, ...newCopies]
    }));
  };

  const updateBook = (updatedBook: Book) => {
    setState(prev => {
      // Calculate how many copies are currently marked as available
      const copiesOfThisBook = prev.copies.filter(c => c.bookId === updatedBook.id);
      const availableCount = copiesOfThisBook.filter(c => c.status === 'AVAILABLE').length;

      return {
        ...prev,
        books: prev.books.map(b => b.id === updatedBook.id ? {
          ...updatedBook,
          availableCopies: availableCount // keep synced
        } : b)
      };
    });
  };


  const updateCopyStatus = (copyId: string, status: BookCopyStatus) => {
    setState(prev => {
      const copyToUpdate = prev.copies.find(c => c.id === copyId);
      if (!copyToUpdate) return prev;

      const newCopies = prev.copies.map(c => c.id === copyId ? { ...c, status, borrowerId: status === 'AVAILABLE' ? undefined : c.borrowerId } : c);
      
      // Re-calculate available copies
      const bookId = copyToUpdate.bookId;
      const availableCount = newCopies.filter(c => c.bookId === bookId && c.status === 'AVAILABLE').length;

      return {
        ...prev,
        copies: newCopies,
        books: prev.books.map(b => b.id === bookId ? { ...b, availableCopies: availableCount } : b)
      };
    });
  };

  // Borrow Flow
  const submitBorrowRequest = (bookId: string): { success: boolean; message: string } => {
    if (!currentUser) return { success: false, message: 'Please login to borrow books.' };
    
    // Check if user has an outstanding unpaid fine
    const hasUnpaidFines = state.fines.some(f => f.userId === currentUser.id && f.status === 'UNPAID');
    if (hasUnpaidFines) {
      return { success: false, message: 'Your block is restricted due to outstanding fine. Please pay first.' };
    }

    // Check if user already has an active borrowing or pending request for the same book
    const alreadyRequestPending = state.borrowRequests.some(r => r.userId === currentUser.id && r.bookId === bookId && r.status === 'PENDING');
    const alreadyHolding = state.borrowRecords.some(r => r.userId === currentUser.id && r.bookId === bookId && r.status === 'BORROWED');
    if (alreadyRequestPending) {
      return { success: false, message: 'You already have an outstanding request for this item.' };
    }
    if (alreadyHolding) {
      return { success: false, message: 'You currently holding this book.' };
    }

    // Check availability
    const targetBook = state.books.find(b => b.id === bookId);
    if (!targetBook || targetBook.availableCopies <= 0) {
      return { success: false, message: 'This book has no available copies at this moment.' };
    }

    const newRequest: BorrowRequest = {
      id: generateId('req'),
      userId: currentUser.id,
      bookId,
      requestDate: new Date().toISOString().split('T')[0],
      status: 'PENDING',
      librarianNotes: 'Pending librarian verification'
    };

    setState(prev => ({
      ...prev,
      borrowRequests: [...prev.borrowRequests, newRequest]
    }));

    return { success: true, message: 'Your borrow request has been submitted successfully!' };
  };

  const approveBorrowRequest = (requestId: string, copyId: string, borrowDate: string, dueDate: string, notes: string) => {
    setState(prev => {
      const request = prev.borrowRequests.find(r => r.id === requestId);
      if (!request) return prev;

      const targetCopy = prev.copies.find(c => c.id === copyId);
      if (!targetCopy) return prev;

      // Create BorrowRecord
      const newRecord: BorrowRecord = {
        id: generateId('rec'),
        userId: request.userId,
        bookId: request.bookId,
        copyId,
        borrowDate,
        dueDate,
        notes,
        status: 'BORROWED'
      };

      // Set copy of book to borrowed
      const updatedCopies = prev.copies.map(c => c.id === copyId ? { ...c, status: 'BORROWED' as BookCopyStatus, borrowerId: request.userId } : c);
      
      // Update book inventory count
      const updatedBooks = prev.books.map(b => b.id === request.bookId ? { 
        ...b, 
        availableCopies: Math.max(0, updatedCopies.filter(c => c.bookId === request.bookId && c.status === 'AVAILABLE').length)
      } : b);

      // Create success notification to borrower
      const borrower = prev.users.find(u => u.id === request.userId);
      if (borrower) {
        addNotificationInternal(
          request.userId,
          'Borrow Request Approved',
          `Your borrow request for "${updatedBooks.find(b => b.id === request.bookId)?.title}" has been approved! Return by ${dueDate}.`,
          'BORROW_APPROVED'
        );
      }

      return {
        ...prev,
        borrowRequests: prev.borrowRequests.map(r => r.id === requestId ? { ...r, status: 'BORROWED' as BorrowRequestStatus, librarianNotes: `Approved and matched with Copy #${targetCopy.copyNumber}` } : r),
        borrowRecords: [...prev.borrowRecords, newRecord],
        copies: updatedCopies,
        books: updatedBooks
      };
    });
  };

  const rejectBorrowRequest = (requestId: string, notes: string) => {
    setState(prev => {
      const request = prev.borrowRequests.find(r => r.id === requestId);
      if (!request) return prev;

      const bookTitle = prev.books.find(b => b.id === request.bookId)?.title || 'Book';

      addNotificationInternal(
        request.userId,
        'Borrow Request Rejected',
        `Your request for "${bookTitle}" was rejected. Librarian notes: ${notes || 'No reason provided.'}`,
        'BORROW_REJECTED'
      );

      return {
        ...prev,
        borrowRequests: prev.borrowRequests.map(r => r.id === requestId ? { ...r, status: 'REJECTED' as BorrowRequestStatus, librarianNotes: notes } : r)
      };
    });
  };

  const assignBorrowerDirectly = (bookId: string, borrowerId: string, copyId: string, borrowDate: string, dueDate: string, notes: string) => {
    setState(prev => {
      const targetBook = prev.books.find(b => b.id === bookId);
      if (!targetBook) return prev;

      // Create BorrowRecord
      const newRecord: BorrowRecord = {
        id: generateId('rec'),
        userId: borrowerId,
        bookId,
        copyId,
        borrowDate,
        dueDate,
        notes,
        status: 'BORROWED'
      };

      // Set copy of book to borrowed
      const updatedCopies = prev.copies.map(c => c.id === copyId ? { ...c, status: 'BORROWED' as BookCopyStatus, borrowerId: borrowerId } : c);
      
      // Update book inventory count
      const updatedBooks = prev.books.map(b => b.id === bookId ? { 
        ...b, 
        availableCopies: Math.max(0, updatedCopies.filter(c => c.bookId === bookId && c.status === 'AVAILABLE').length)
      } : b);

      // Create random associated borrow request
      const manualRequest: BorrowRequest = {
        id: generateId('req-direct'),
        userId: borrowerId,
        bookId,
        requestDate: borrowDate,
        status: 'BORROWED',
        librarianNotes: 'Issued directly by librarian'
      };

      addNotificationInternal(
        borrowerId,
        'Book Issued Directly',
        `Librarian assigned you "${targetBook.title}". Due date is ${dueDate}.`,
        'BORROW_APPROVED'
      );

      return {
        ...prev,
        borrowRequests: [...prev.borrowRequests, manualRequest],
        borrowRecords: [...prev.borrowRecords, newRecord],
        copies: updatedCopies,
        books: updatedBooks
      };
    });
  };

  // Return Processing
  const processReturn = (borrowRecordId: string, returnDate: string, condition: BookCondition): { success: boolean; overdueDays: number; fineAmount: number } => {
    const record = state.borrowRecords.find(r => r.id === borrowRecordId);
    if (!record || record.status !== 'BORROWED') {
      return { success: false, overdueDays: 0, fineAmount: 0 };
    }

    // Auto calculate overdue days
    const dDueDate = new Date(record.dueDate);
    const dReturnDate = new Date(returnDate);
    const msDiff = dReturnDate.getTime() - dDueDate.getTime();
    const overdueDays = msDiff > 0 ? Math.ceil(msDiff / (1000 * 60 * 60 * 24)) : 0;
    
    const config = state.systemConfig || { overdueRate: 0.50, damageCeiling: 20.00, replacementFee: 50.00 };
    
    // Fine rate: dynamic config per day
    const overdueAmount = overdueDays * config.overdueRate;
    let categoryAmount = 0;
    if (condition === 'DAMAGED') {
      categoryAmount = config.damageCeiling;
    } else if (condition === 'LOST') {
      categoryAmount = config.replacementFee;
    }

    const totalFine = overdueAmount + categoryAmount;

    setState(prev => {
      // Create ReturnRecord
      const newRetRecord: ReturnRecord = {
        id: generateId('ret'),
        borrowRecordId,
        returnDate,
        condition,
        overdueDays,
        overdueFineAmount: overdueAmount
      };

      let nextCopyStatus: BookCopyStatus = 'AVAILABLE';
      if (condition === 'DAMAGED') nextCopyStatus = 'DAMAGED';
      else if (condition === 'LOST') nextCopyStatus = 'LOST';

      const updatedCopies = prev.copies.map(c => c.id === record.copyId ? { 
        ...c, 
        status: nextCopyStatus,
        borrowerId: undefined 
      } : c);

      const updatedBooks = prev.books.map(b => b.id === record.bookId ? {
        ...b,
        availableCopies: updatedCopies.filter(c => c.bookId === record.bookId && c.status === 'AVAILABLE').length
      } : b);

      // Create fine if amount > 0
      const updatedFines = [...prev.fines];
      if (totalFine > 0) {
        const fineId = generateId('fn');
        const fineReason = overdueDays > 0 
          ? `Overdue Fine: ${overdueDays} days @ $${config.overdueRate.toFixed(2)}/day${condition !== 'GOOD' ? ` + ${condition} book penalty ($${categoryAmount.toFixed(2)})` : ''}`
          : `${condition} book damage penalty`;

        updatedFines.push({
          id: fineId,
          userId: record.userId,
          bookId: record.bookId,
          borrowRecordId,
          amount: totalFine,
          reason: fineReason,
          status: 'UNPAID',
          createdAt: returnDate
        });

        addNotificationInternal(
          record.userId,
          'Fine Issued',
          `A penalty fine of $${totalFine.toFixed(2)} was charged for your borrowing of "${updatedBooks.find(b => b.id === record.bookId)?.title}". Reason: ${fineReason}`,
          'FINE_ISSUED'
        );
      }

      // Close corresponding borrow request as returned if there is matches
      const updatedRequests = prev.borrowRequests.map(req => {
        if (req.userId === record.userId && req.bookId === record.bookId && req.status === 'BORROWED') {
          return { ...req, status: 'RETURNED' as BorrowRequestStatus, librarianNotes: `Successfully returned in ${condition} condition on ${returnDate}` };
        }
        return req;
      });

      // Notify user about return
      addNotificationInternal(
        record.userId,
        'Book Returned Successfully',
        `You returned "${updatedBooks.find(b => b.id === record.bookId)?.title}" on ${returnDate}. Status marked as returned.`,
        'BORROW_APPROVED'
      );

      return {
        ...prev,
        borrowRecords: prev.borrowRecords.map(r => r.id === borrowRecordId ? { ...r, status: (condition === 'GOOD' ? 'RETURNED' : condition === 'DAMAGED' ? 'DAMAGED' : 'LOST') as BorrowRecordStatus } : r),
        returnRecords: [...prev.returnRecords, newRetRecord],
        copies: updatedCopies,
        books: updatedBooks,
        fines: updatedFines,
        borrowRequests: updatedRequests
      };
    });

    return { success: true, overdueDays, fineAmount: totalFine };
  };

  // Fine Actions

  // FIX 4: deleteBook now checks for active borrows before deletion
  const deleteBook = (bookId: string): { success: boolean; message: string } => {
    const activeBorrows = state.borrowRecords.filter(r => r.bookId === bookId && r.status === 'BORROWED');
    if (activeBorrows.length > 0) {
      return { success: false, message: `Cannot delete: ${activeBorrows.length} active borrow(s) exist for this book.` };
    }
    setState(prev => ({
      ...prev,
      books: prev.books.filter(b => b.id !== bookId),
      copies: prev.copies.filter(c => c.bookId !== bookId),
      borrowRequests: prev.borrowRequests.filter(r => r.bookId !== bookId)
    }));
    return { success: true, message: 'Book deleted successfully.' };
  };

  // FIX 5: adminDeleteUser checks for active borrows/unpaid fines
  const adminDeleteUser = (userId: string): { success: boolean; message: string } => {
    const activeBorrows = state.borrowRecords.filter(r => r.userId === userId && r.status === 'BORROWED');
    if (activeBorrows.length > 0) {
      return { success: false, message: `Cannot delete: user has ${activeBorrows.length} active borrow(s).` };
    }
    const unpaidFines = state.fines.filter(f => f.userId === userId && f.status === 'UNPAID');
    if (unpaidFines.length > 0) {
      return { success: false, message: `Cannot delete: user has ${unpaidFines.length} unpaid fine(s).` };
    }
    setState(prev => ({
      ...prev,
      users: prev.users.filter(u => u.id !== userId)
    }));
    return { success: true, message: 'User deleted successfully.' };
  };

  const issueFine = (userId: string, bookId: string, amount: number, reason: string, borrowRecordId?: string) => {
    const newFine: Fine = {
      id: generateId('fn'),
      userId,
      bookId,
      borrowRecordId,
      amount,
      reason,
      status: 'UNPAID',
      createdAt: new Date().toISOString().split('T')[0]
    };
    setState(prev => ({
      ...prev,
      fines: [...prev.fines, newFine]
    }));
    addNotificationInternal(
      userId,
      'New Fine Levied',
      `An administrative fine of $${amount.toFixed(2)} was registered to your profile. Details: ${reason}`,
      'FINE_ISSUED'
    );
  };

  const payFine = (fineId: string, amountPaid: number, notes?: string) => {
    const fine = state.fines.find(f => f.id === fineId);
    if (!fine) return;

    const newPayment: FinePayment = {
      id: generateId('pay'),
      fineId,
      paymentDate: new Date().toISOString().split('T')[0],
      amountPaid,
      notes: notes || 'Paid at check-out desk'
    };
    setState(prev => ({
      ...prev,
      fines: prev.fines.map(f => f.id === fineId ? { ...f, status: 'PAID' as FineStatus } : f),
      finePayments: [...prev.finePayments, newPayment]
    }));
    addNotificationInternal(
      fine.userId,
      'Fine Paid Successfully',
      `Recorded payment of $${amountPaid.toFixed(2)} for ${fine.reason}.`,
      'FINE_PAID'
    );
  };

  const updateUser = (userId: string, updatedFields: Partial<Omit<User, 'id' | 'joinedDate'>>) => {
    setState(prev => ({
      ...prev,
      users: prev.users.map(u => u.id === userId ? { ...u, ...updatedFields } : u)
    }));
    // Also if the currently checked-in user is updated, update the state so localStorage gets standard updates
    if (currentUser && currentUser.id === userId) {
      setCurrentUser(prev => prev ? { ...prev, ...updatedFields } : null);
    }
  };

  const markNotificationsAsRead = () => {
    if (!currentUser) return;
    setState(prev => ({
      ...prev,
      notifications: prev.notifications.map(n => n.userId === currentUser.id ? { ...n, read: true } : n)
    }));
  };

  const clearNotifications = () => {
    if (!currentUser) return;
    setState(prev => ({
      ...prev,
      notifications: prev.notifications.filter(n => n.userId !== currentUser.id)
    }));
  };

  const adminCreateUser = (name: string, email: string, role: Role, address: string, phone: string, username?: string): boolean => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanUsername = (username || email.split('@')[0]).trim().toLowerCase();

    const exists = state.users.some(u => 
      u.email.toLowerCase() === cleanEmail || 
      (u.username && u.username.toLowerCase() === cleanUsername)
    );
    if (exists) return false;

    const newUser: User = {
      id: generateId(`usr-${role.toLowerCase()}`),
      name,
      email: cleanEmail,
      username: cleanUsername,
      password: '123456', // default temporary password
      firstLogin: true, // defaults to true for new accounts
      role,
      address,
      phone,
      joinedDate: new Date().toISOString().split('T')[0]
    };

    setState(prev => ({
      ...prev,
      users: [...prev.users, newUser]
    }));

    addNotificationInternal(
      newUser.id,
      'Account Privileges Configured',
      `Welcome ${name}! Your credentials have been authorized under the official ${role} platform role.`,
      'BORROW_APPROVED'
    );

    return true;
  };

  const updateSystemConfig = (overdueRate: number, damageCeiling: number, replacementFee: number) => {
    setState(prev => ({
      ...prev,
      systemConfig: {
        overdueRate,
        damageCeiling,
        replacementFee
      }
    }));
  };

  const resolvedCurrentUser = currentUser ? (state.users.find(u => u.id === currentUser.id) || currentUser) : null;

  return (
    <DatabaseContext.Provider value={{
      state,
      currentUser: resolvedCurrentUser,
      login,
      register,
      changePassword,
      logout,
      switchUser,
      addBook,
      updateBook,
      deleteBook,
      updateCopyStatus,
      submitBorrowRequest,
      approveBorrowRequest,
      rejectBorrowRequest,
      assignBorrowerDirectly,
      processReturn,
      issueFine,
      payFine,
      updateUser,
      markNotificationsAsRead,
      clearNotifications,
      adminCreateUser,
      adminDeleteUser,
      updateSystemConfig
    }}>
      {children}
    </DatabaseContext.Provider>
  );
};

export const useDatabase = () => {
  const context = useContext(DatabaseContext);
  if (context === undefined) {
    throw new Error('useDatabase must be used within a DatabaseProvider');
  }
  return context;
};
