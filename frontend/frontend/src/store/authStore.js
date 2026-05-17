import { create } from 'zustand';

export const useAuthStore = create((set, get) => ({
  user: null,
  token: null,
  isAuthenticated: false,
  
  // Login user
  login: (user, token) => {
    console.log('💾 Storing user in auth store:', user);
    
    // Save to localStorage
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));

    set({
      user: {
        user_id: user.user_id,
        email: user.email,
        name: user.name,
        role: user.role,
        facility_id: user.facility_id || null  // ← IMPORTANT!
      },
      token: token,
      isAuthenticated: true
    });
  },
  
  // Logout user
  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    set({
      user: null,
      token: null,
      isAuthenticated: false
    });
  },
  
  // Restore session from localStorage
  restoreSession: () => {
    const token = localStorage.getItem('token');
    const userStr = localStorage.getItem('user');

    if (token && userStr) {
      try {
        const user = JSON.parse(userStr);
        set({
          user: user,
          token: token,
          isAuthenticated: true
        });
        console.log('✅ Session restored');
      } catch (err) {
        console.error('Error restoring session:', err);
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      }
    }
  },
  
  // Check user role
  hasRole: (role) => {
    const state = get();
    return state.user?.role === role;
  }
}));