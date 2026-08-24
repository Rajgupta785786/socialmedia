/**
 * Nexus Social Media - User Profile Page Logic (Instagram Grid & Saved Views)
 */

const Profile = {
  profileUser: null,
  currentUserId: null,
  isOwnProfile: false,
  selectedAvatarFile: null,
  currentViewMode: 'grid', // 'grid' | 'feed' | 'saved'
  userPosts: [],

  async init() {
    const currentUser = await Auth.initNavbarUser();
    this.currentUserId = currentUser ? currentUser._id : null;

    // Get user id or username from URL params
    const urlParams = new URLSearchParams(window.location.search);
    const userIdOrUsername = urlParams.get('id') || urlParams.get('username');

    if (!userIdOrUsername) {
      if (this.currentUserId) {
        await this.loadProfile(this.currentUserId);
      } else {
        window.location.href = 'login.html';
      }
    } else {
      await this.loadProfile(userIdOrUsername);
    }

    this.setupListeners();
  },

  setupListeners() {
    const avatarInput = document.getElementById('edit-avatar-input');
    if (avatarInput) {
      avatarInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
          this.selectedAvatarFile = file;
          const reader = new FileReader();
          reader.onload = (ev) => {
            const preview = document.getElementById('edit-avatar-preview');
            if (preview) preview.src = ev.target.result;
          };
          reader.readAsDataURL(file);
        }
      });
    }
  },

  async loadProfile(idOrUsername) {
    try {
      const data = await API.users.getProfile(idOrUsername);
      this.profileUser = data.user;
      this.isOwnProfile = this.currentUserId && this.currentUserId === this.profileUser._id;

      this.renderProfileHeader(this.profileUser);
      await this.loadUserPosts(this.profileUser._id);
    } catch (error) {
      UI.toast(error.message || 'User not found', 'error');
      document.getElementById('profile-content-area').innerHTML = `
        <div class="empty-state">
          <h3>User not found</h3>
          <p>The profile you are looking for does not exist or has been removed.</p>
          <a href="index.html" class="btn btn-primary" style="margin-top: 16px;">Back to Feed</a>
        </div>
      `;
    }
  },

  renderProfileHeader(user) {
    document.title = `${user.name} (@${user.username}) | Nexus`;

    const profileHeader = document.getElementById('profile-header');
    if (!profileHeader) return;

    profileHeader.innerHTML = `
      <div class="profile-card">
        <div class="profile-banner"></div>
        <div class="profile-header-content">
          <div class="profile-avatar-row">
            <div class="story-ring-wrap" style="padding: 4px;">
              ${UI.renderAvatar(user, 'avatar-xxl')}
            </div>
            <div class="profile-action-btns">
              ${this.isOwnProfile ? `
                <button class="btn btn-outline" onclick="Profile.openEditProfileModal()">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                  Edit Profile
                </button>
              ` : `
                <button class="btn btn-follow ${user.isFollowing ? 'following' : 'btn-primary'}" id="profile-follow-btn" onclick="Profile.toggleFollow('${user._id}')">
                  <span>${user.isFollowing ? 'Following' : 'Follow'}</span>
                </button>
              `}
            </div>
          </div>

          <div class="profile-user-info">
            <h2 class="profile-name">${UI.escapeHTML(user.name)}</h2>
            <div class="profile-handle">@${UI.escapeHTML(user.username)}</div>
            ${user.bio ? `<p class="profile-bio">${UI.formatContent(user.bio)}</p>` : ''}
            <div class="profile-joined-date">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
              <span>Joined ${new Date(user.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</span>
            </div>
          </div>

          <div class="profile-stats-row">
            <div class="stat-item" onclick="Profile.switchViewMode('grid')">
              <span class="stat-value" id="profile-posts-count">${user.postsCount || 0}</span>
              <span>Posts</span>
            </div>
            <div class="stat-item" onclick="Profile.openFollowListModal('followers')">
              <span class="stat-value" id="profile-followers-count">${user.followersCount || 0}</span>
              <span>Followers</span>
            </div>
            <div class="stat-item" onclick="Profile.openFollowListModal('following')">
              <span class="stat-value" id="profile-following-count">${user.followingCount || 0}</span>
              <span>Following</span>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  async toggleFollow(userId) {
    if (!Auth.isAuthenticated()) {
      UI.toast('Please sign in to follow creators', 'info');
      setTimeout(() => (window.location.href = 'login.html'), 1000);
      return;
    }

    const btn = document.getElementById('profile-follow-btn');
    const followersCountEl = document.getElementById('profile-followers-count');

    try {
      const data = await API.users.toggleFollow(userId);
      
      if (data.isFollowing) {
        btn.className = 'btn btn-follow following';
        btn.innerHTML = '<span>Following</span>';
      } else {
        btn.className = 'btn btn-follow btn-primary';
        btn.innerHTML = '<span>Follow</span>';
      }

      if (followersCountEl) {
        followersCountEl.innerText = data.followersCount;
      }

      UI.toast(data.message, 'success');
    } catch (error) {
      UI.toast(error.message || 'Failed to update follow status', 'error');
    }
  },

  // Switch between Instagram Grid, Feed, and Saved tabs
  switchViewMode(mode) {
    this.currentViewMode = mode;
    document.querySelectorAll('.profile-tab-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.id === `tab-${mode}`);
    });

    if (mode === 'saved') {
      this.loadSavedPosts();
    } else if (mode === 'grid') {
      this.renderPostsGrid(this.userPosts);
    } else {
      this.renderPostsFeed(this.userPosts);
    }
  },

  async loadUserPosts(userId) {
    const container = document.getElementById('user-posts-container');
    if (!container) return;

    container.innerHTML = `
      <div class="skeleton" style="height: 140px; margin-bottom: 20px; border-radius: var(--radius-xl);"></div>
      <div class="skeleton" style="height: 180px; margin-bottom: 20px; border-radius: var(--radius-xl);"></div>
    `;

    try {
      const data = await API.posts.getUserPosts(userId);
      this.userPosts = data.posts || [];

      if (this.currentViewMode === 'grid') {
        this.renderPostsGrid(this.userPosts);
      } else if (this.currentViewMode === 'saved') {
        this.loadSavedPosts();
      } else {
        this.renderPostsFeed(this.userPosts);
      }
    } catch (error) {
      container.innerHTML = `<p style="color: var(--danger); text-align: center;">Failed to load user posts</p>`;
    }
  },

  // Render Instagram-style 3-column square thumbnail grid
  renderPostsGrid(posts) {
    const container = document.getElementById('user-posts-container');
    if (!container) return;

    if (!posts || posts.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/></svg>
          <h3>No posts yet</h3>
          <p>${this.isOwnProfile ? 'Share your first photo or video!' : 'This user has not published any posts yet.'}</p>
        </div>
      `;
      return;
    }

    let gridHtml = `<div class="posts-grid">`;
    posts.forEach((post) => {
      const mediaUrl = post.media || post.image;
      const isVideo = post.mediaType === 'video' || ['.mp4', '.webm', '.ogg', '.mov'].some((ext) => (mediaUrl || '').toLowerCase().endsWith(ext));
      const resolvedSrc = UI.resolveMediaUrl(mediaUrl);

      gridHtml += `
        <div class="grid-post-item" onclick="window.location.href='post.html?id=${post._id}'">
          ${mediaUrl ? (isVideo ? `<video src="${resolvedSrc}#t=0.1" preload="metadata"></video>` : `<img src="${resolvedSrc}" alt="Post thumbnail">`) : `
            <div style="width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; padding: 16px; background: var(--bg-tertiary); color: var(--text-secondary); font-size: 13px; text-align: center;">
              ${UI.escapeHTML(post.content.substring(0, 70))}...
            </div>
          `}
          <div class="grid-post-overlay">
            <div class="grid-stat">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
              <span>${post.likesCount || (post.likes ? post.likes.length : 0)}</span>
            </div>
            <div class="grid-stat">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>
              <span>${post.commentsCount || 0}</span>
            </div>
          </div>
        </div>
      `;
    });
    gridHtml += `</div>`;

    container.innerHTML = gridHtml;
  },

  // Render Full Post Stream
  renderPostsFeed(posts) {
    const container = document.getElementById('user-posts-container');
    if (!container) return;

    if (!posts || posts.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <h3>No posts yet</h3>
          <p>${this.isOwnProfile ? 'Share your first update!' : 'This user has no posts.'}</p>
        </div>
      `;
      return;
    }

    const currentUser = API.getCurrentUser();
    container.innerHTML = '';
    posts.forEach((post) => {
      container.insertAdjacentHTML('beforeend', UI.renderPostCard(post, currentUser));
    });
  },

  // Load Saved / Bookmarked Posts
  async loadSavedPosts() {
    const container = document.getElementById('user-posts-container');
    if (!container) return;

    const savedIds = JSON.parse(localStorage.getItem('nexus_saved_posts') || '[]');

    if (savedIds.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>
          <h3>No Saved Posts</h3>
          <p>Save posts by clicking the bookmark icon to view them later in your private collection.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = '<div class="skeleton" style="height: 140px; margin-bottom: 20px; border-radius: var(--radius-xl);"></div>';

    try {
      const allPostsData = await API.posts.getAll({ limit: 50 });
      const savedPosts = (allPostsData.posts || []).filter((p) => savedIds.includes(p._id));
      this.renderPostsGrid(savedPosts);
    } catch (e) {
      container.innerHTML = '<p style="color: var(--danger); text-align: center;">Failed to load saved collection</p>';
    }
  },

  // Open Edit Profile Modal
  openEditProfileModal() {
    if (!this.profileUser) return;

    document.getElementById('edit-name').value = this.profileUser.name || '';
    document.getElementById('edit-username').value = this.profileUser.username || '';
    document.getElementById('edit-bio').value = this.profileUser.bio || '';

    const preview = document.getElementById('edit-avatar-preview');
    if (preview) {
      preview.src = this.profileUser.profileImage || '';
    }

    this.selectedAvatarFile = null;
    UI.openModal('edit-profile-modal');
  },

  // Handle Edit Profile Form Submission
  async handleEditProfileSubmit(event) {
    event.preventDefault();
    const form = event.target;
    const submitBtn = document.getElementById('btn-save-profile');

    const formData = new FormData();
    formData.append('name', form.name.value.trim());
    formData.append('username', form.username.value.trim());
    formData.append('bio', form.bio.value.trim());

    if (this.selectedAvatarFile) {
      formData.append('profileImage', this.selectedAvatarFile);
    }

    try {
      submitBtn.disabled = true;
      submitBtn.innerText = 'Saving...';

      const data = await API.users.updateProfile(formData);
      
      API.setCurrentUser(data.user);
      UI.toast('Profile updated successfully! ✨', 'success');
      UI.closeModal('edit-profile-modal');

      await this.loadProfile(data.user._id);
      Auth.renderUserBadges(data.user);
    } catch (error) {
      UI.toast(error.message || 'Failed to update profile', 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerText = 'Save Changes';
    }
  },

  // Open Followers/Following Modal
  async openFollowListModal(type = 'followers') {
    if (!this.profileUser) return;

    const modalTitle = document.getElementById('follow-modal-title');
    const modalList = document.getElementById('follow-modal-list');

    modalTitle.innerText = type === 'followers' ? 'Followers' : 'Following';
    modalList.innerHTML = '<div class="skeleton" style="height: 60px; border-radius: 8px;"></div>';

    UI.openModal('follow-list-modal');

    try {
      const data = type === 'followers'
        ? await API.users.getFollowers(this.profileUser._id)
        : await API.users.getFollowing(this.profileUser._id);

      const users = type === 'followers' ? data.followers : data.following;
      modalList.innerHTML = '';

      if (!users || users.length === 0) {
        modalList.innerHTML = `<p style="text-align: center; color: var(--text-muted); padding: 20px;">No ${type} found.</p>`;
        return;
      }

      users.forEach((u) => {
        modalList.insertAdjacentHTML(
          'beforeend',
          `
          <div class="suggested-user-card" style="padding: 8px 0; border-bottom: 1px solid var(--border-color);">
            <a href="profile.html?id=${u._id}" class="suggested-user-info" onclick="UI.closeModal('follow-list-modal')">
              <div class="story-ring-wrap" style="padding: 2px;">
                ${UI.renderAvatar(u, 'avatar-md')}
              </div>
              <div class="suggested-user-text">
                <span class="suggested-user-name">${UI.escapeHTML(u.name)}</span>
                <span class="suggested-user-handle">@${UI.escapeHTML(u.username)}</span>
              </div>
            </a>
            <a href="profile.html?id=${u._id}" class="btn btn-outline btn-sm" onclick="UI.closeModal('follow-list-modal')">View</a>
          </div>
        `
        );
      });
    } catch (error) {
      modalList.innerHTML = `<p style="color: var(--danger); text-align: center;">Failed to load ${type}</p>`;
    }
  }
};
