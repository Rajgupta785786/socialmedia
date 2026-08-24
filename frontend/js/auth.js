/**
 * Nexus Social Media - Authentication Management
 */

const Auth = {
  // Check if currently authenticated
  isAuthenticated() {
    return !!API.getToken();
  },

  // Require auth or redirect to login
  requireAuth(redirectUrl = 'login.html') {
    if (!this.isAuthenticated()) {
      window.location.href = redirectUrl;
      return false;
    }
    return true;
  },

  // Require guest (e.g. on login/register pages)
  requireGuest(redirectUrl = 'index.html') {
    if (this.isAuthenticated()) {
      window.location.href = redirectUrl;
      return false;
    }
    return true;
  },

  // Initialize Page User Elements (Sidebar profile badge, avatars)
  async initNavbarUser() {
    const user = API.getCurrentUser();
    
    // Check if token exists; optionally fetch latest user profile
    if (this.isAuthenticated()) {
      try {
        const data = await API.auth.getMe();
        if (data.success && data.user) {
          API.setCurrentUser(data.user);
          this.renderUserBadges(data.user);
          return data.user;
        }
      } catch (err) {
        console.warn('Could not sync latest user:', err.message);
      }
    }

    if (user) {
      this.renderUserBadges(user);
      return user;
    }

    this.renderGuestBadges();
    return null;
  },

  // Render User Badges in sidebars
  renderUserBadges(user) {
    // Left sidebar user menu
    const userBadge = document.getElementById('sidebar-user-badge');
    if (userBadge) {
      userBadge.innerHTML = `
        <div class="user-badge-info" onclick="window.location.href='profile.html?id=${user._id}'">
          ${UI.renderAvatar(user, 'avatar-md')}
          <div class="user-badge-text">
            <span class="user-badge-name">${UI.escapeHTML(user.name)}</span>
            <span class="user-badge-handle">@${UI.escapeHTML(user.username)}</span>
          </div>
        </div>
        <button class="btn-icon" onclick="Auth.logout()" title="Log out" aria-label="Log out">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
        </button>
      `;
    }

    // Compose post avatar
    const composeAvatar = document.getElementById('compose-user-avatar');
    if (composeAvatar) {
      composeAvatar.innerHTML = UI.renderAvatar(user, 'avatar-md');
    }

    // Profile nav link href
    const profileLinks = document.querySelectorAll('.nav-profile-link');
    profileLinks.forEach((link) => {
      link.href = `profile.html?id=${user._id}`;
    });
  },

  renderGuestBadges() {
    const userBadge = document.getElementById('sidebar-user-badge');
    if (userBadge) {
      userBadge.innerHTML = `
        <a href="login.html" class="btn btn-primary" style="width: 100%;">Sign In</a>
      `;
    }

    const composeCard = document.querySelector('.create-post-card');
    if (composeCard) {
      composeCard.innerHTML = `
        <div style="text-align: center; padding: 10px;">
          <p style="color: var(--text-secondary); margin-bottom: 12px;">Sign in to share your thoughts and join the conversation.</p>
          <div style="display: flex; gap: 10px; justify-content: center;">
            <a href="login.html" class="btn btn-primary btn-sm">Sign In</a>
            <a href="register.html" class="btn btn-secondary btn-sm">Create Account</a>
          </div>
        </div>
      `;
    }
  },

  // Handle Login Submit
  async handleLogin(event) {
    event.preventDefault();
    const form = event.target;
    const submitBtn = form.querySelector('button[type="submit"]');
    const credential = form.credential.value.trim();
    const password = form.password.value;

    if (!credential || !password) {
      UI.toast('Please fill in all fields', 'error');
      return;
    }

    try {
      submitBtn.disabled = true;
      submitBtn.innerText = 'Signing in...';

      const data = await API.auth.login(credential, password);
      
      API.setToken(data.token);
      API.setCurrentUser(data.user);

      UI.toast('Welcome back! 👋', 'success');
      setTimeout(() => {
        window.location.href = 'index.html';
      }, 800);
    } catch (error) {
      UI.toast(error.message || 'Login failed', 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerText = 'Sign In';
    }
  },

  // Handle Register Submit
  async handleRegister(event) {
    event.preventDefault();
    const form = event.target;
    const submitBtn = form.querySelector('button[type="submit"]');
    
    const formData = new FormData(form);

    const password = formData.get('password');
    const confirmPassword = formData.get('confirmPassword');

    if (password !== confirmPassword) {
      UI.toast('Passwords do not match!', 'error');
      return;
    }

    if (password.length < 6) {
      UI.toast('Password must be at least 6 characters', 'error');
      return;
    }

    try {
      submitBtn.disabled = true;
      submitBtn.innerText = 'Creating account...';

      const data = await API.auth.register(formData);

      API.setToken(data.token);
      API.setCurrentUser(data.user);

      UI.toast('Account created successfully! 🎉', 'success');
      setTimeout(() => {
        window.location.href = 'index.html';
      }, 800);
    } catch (error) {
      UI.toast(error.message || 'Registration failed', 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerText = 'Create Account';
    }
  },

  // Log Out
  logout() {
    API.setToken(null);
    API.setCurrentUser(null);
    UI.toast('Logged out successfully', 'info');
    setTimeout(() => {
      window.location.href = 'login.html';
    }, 500);
  }
};
