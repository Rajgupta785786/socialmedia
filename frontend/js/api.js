/**
 * Nexus Social Media - API Client Service
 */

// Dynamically target backend port 5000 across all hostnames (localhost, 127.0.0.1, LAN IPs like 172.x.x.x, or file://)
const BACKEND_PORT = 5000;
const isServedByBackend = window.location.port === String(BACKEND_PORT);
const currentHost = (window.location.hostname && window.location.hostname !== '') ? window.location.hostname : 'localhost';
const currentProtocol = window.location.protocol === 'https:' ? 'https:' : 'http:';

const SERVER_BASE_URL = isServedByBackend ? '' : `${currentProtocol}//${currentHost}:${BACKEND_PORT}`;
const API_BASE_URL = isServedByBackend ? '/api' : `${SERVER_BASE_URL}/api`;

const API = {
  // Get stored authentication token
  getToken() {
    return localStorage.getItem('nexus_token');
  },

  // Set authentication token
  setToken(token) {
    if (token) {
      localStorage.setItem('nexus_token', token);
    } else {
      localStorage.removeItem('nexus_token');
    }
  },

  // Stored user object
  getCurrentUser() {
    try {
      const user = localStorage.getItem('nexus_user');
      return user ? JSON.parse(user) : null;
    } catch (e) {
      return null;
    }
  },

  setCurrentUser(user) {
    if (user) {
      localStorage.setItem('nexus_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('nexus_user');
    }
  },

  // Central Request Handler
  async request(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    const token = this.getToken();

    const headers = {
      ...(options.headers || {})
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    // If body is NOT FormData, set JSON content type
    let body = options.body;
    if (body && !(body instanceof FormData)) {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(body);
    }

    try {
      const response = await fetch(url, {
        method: options.method || 'GET',
        headers,
        body
      });

      const contentType = response.headers.get('content-type') || '';
      let data;

      if (contentType.includes('application/json')) {
        data = await response.json();
      } else {
        const text = await response.text();
        throw new Error(
          `Cannot reach backend API at ${url}. Please ensure the Node.js backend server is running on port ${BACKEND_PORT}.`
        );
      }

      if (!response.ok) {
        if (response.status === 401 && endpoint !== '/auth/login' && endpoint !== '/auth/register') {
          console.warn('Session expired or invalid. Please log in.');
        }
        throw new Error(data.message || 'Something went wrong with the request');
      }

      return data;
    } catch (error) {
      console.error(`API Error on [${options.method || 'GET'} ${endpoint}]:`, error.message);
      throw error;
    }
  },

  // Auth Endpoints
  auth: {
    register(formData) {
      return API.request('/auth/register', {
        method: 'POST',
        body: formData
      });
    },
    login(credential, password) {
      return API.request('/auth/login', {
        method: 'POST',
        body: { credential, password }
      });
    },
    getMe() {
      return API.request('/auth/me');
    }
  },

  // Posts Endpoints
  posts: {
    getAll(params = {}) {
      const query = new URLSearchParams(params).toString();
      return API.request(`/posts${query ? `?${query}` : ''}`);
    },
    getById(id) {
      return API.request(`/posts/${id}`);
    },
    getUserPosts(userId, params = {}) {
      const query = new URLSearchParams(params).toString();
      return API.request(`/posts/user/${userId}${query ? `?${query}` : ''}`);
    },
    create(formData) {
      return API.request('/posts', {
        method: 'POST',
        body: formData
      });
    },
    update(id, formData) {
      return API.request(`/posts/${id}`, {
        method: 'PUT',
        body: formData
      });
    },
    delete(id) {
      return API.request(`/posts/${id}`, {
        method: 'DELETE'
      });
    },
    toggleLike(id) {
      return API.request(`/posts/${id}/like`, {
        method: 'POST'
      });
    }
  },

  // Comments Endpoints
  comments: {
    getByPost(postId) {
      return API.request(`/posts/${postId}/comments`);
    },
    create(postId, content) {
      return API.request(`/posts/${postId}/comments`, {
        method: 'POST',
        body: { content }
      });
    },
    delete(commentId) {
      return API.request(`/comments/${commentId}`, {
        method: 'DELETE'
      });
    }
  },

  // Users Endpoints
  users: {
    getAll(params = {}) {
      const query = new URLSearchParams(params).toString();
      return API.request(`/users${query ? `?${query}` : ''}`);
    },
    getSuggested() {
      return API.request('/users/suggested');
    },
    getProfile(idOrUsername) {
      return API.request(`/users/${idOrUsername}`);
    },
    updateProfile(formData) {
      return API.request('/users/profile', {
        method: 'PUT',
        body: formData
      });
    },
    toggleFollow(userId) {
      return API.request(`/users/${userId}/follow`, {
        method: 'POST'
      });
    },
    getFollowers(userId) {
      return API.request(`/users/${userId}/followers`);
    },
    getFollowing(userId) {
      return API.request(`/users/${userId}/following`);
    }
  }
};
