/**
 * Nexus Social Media - UI Helper Functions, Components & Stories Engine
 */

const UI = {
  // Initialize Toast Container
  initToast() {
    if (!document.getElementById('toast-container')) {
      const container = document.createElement('div');
      container.id = 'toast-container';
      document.body.appendChild(container);
    }
  },

  // Show Toast Message
  toast(message, type = 'info', duration = 3500) {
    this.initToast();
    const container = document.getElementById('toast-container');

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    let iconSvg = '';
    if (type === 'success') {
      iconSvg = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2"><path d="M20 6L9 17l-5-5"/></svg>`;
    } else if (type === 'error') {
      iconSvg = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>`;
    } else {
      iconSvg = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6366f1" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`;
    }

    toast.innerHTML = `
      ${iconSvg}
      <span>${this.escapeHTML(message)}</span>
    `;

    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(50px)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, duration);
  },

  // Initialize Theme System
  initTheme() {
    const savedTheme = localStorage.getItem('nexus_theme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
    this.updateThemeButtons(savedTheme);
  },

  // Toggle Theme
  toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme') || 'dark';
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('nexus_theme', newTheme);
    this.updateThemeButtons(newTheme);
    this.toast(`Switched to ${newTheme} theme`, 'info', 2000);
  },

  updateThemeButtons(theme) {
    const themeButtons = document.querySelectorAll('.theme-toggle-btn');
    themeButtons.forEach((btn) => {
      btn.innerHTML = theme === 'dark'
        ? `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>`
        : `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`;
    });
  },

  // Escape HTML to prevent XSS
  escapeHTML(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  },

  // Format Hashtags in content
  formatContent(content) {
    if (!content) return '';
    let escaped = this.escapeHTML(content);
    return escaped.replace(/#(\w+)/g, '<a href="explore.html?tag=$1" class="hashtag">#$1</a>');
  },

  // Relative Time Formatter (e.g. 5m, 2h, 3d)
  formatRelativeTime(dateString) {
    if (!dateString) return 'Just now';
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now - date) / 1000);

    if (diffInSeconds < 60) return 'Just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;

    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  },

  // Resolve media URLs to backend host if accessed from other ports
  resolveMediaUrl(url) {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
      return url;
    }
    const base = typeof SERVER_BASE_URL !== 'undefined' ? SERVER_BASE_URL : '';
    return `${base}${url}`;
  },

  // Render Avatar with Initials Fallback
  renderAvatar(user, sizeClass = 'avatar-md') {
    if (!user) {
      return `<div class="avatar ${sizeClass}">?</div>`;
    }

    const name = user.name || user.username || 'User';
    const initials = name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .substring(0, 2)
      .toUpperCase();

    if (user.profileImage) {
      const src = this.resolveMediaUrl(user.profileImage);
      return `
        <div class="avatar ${sizeClass}">
          <img src="${src}" alt="${this.escapeHTML(name)}" onerror="this.parentElement.innerHTML='${initials}'">
        </div>
      `;
    }

    return `<div class="avatar ${sizeClass}">${initials}</div>`;
  },

  // Modal Control
  openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
      modal.classList.add('active');
      document.body.style.overflow = 'hidden';
    }
  },

  closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
      modal.classList.remove('active');
      document.body.style.overflow = '';
    }
  },

  // Instagram Double-Tap Heart Burst Trigger
  triggerDoubleTapHeart(event, postId) {
    const heart = document.getElementById(`heart-burst-${postId}`);
    if (heart) {
      heart.classList.remove('animate');
      // Trigger reflow to restart CSS animation
      void heart.offsetWidth;
      heart.classList.add('animate');
    }

    const likeBtn = document.getElementById(`like-btn-${postId}`);
    if (likeBtn && !likeBtn.classList.contains('liked')) {
      Feed.toggleLike(postId);
    }
  },

  // Render Post Card HTML with Instagram Interactions
  renderPostCard(post, currentUser) {
    const isAuthor = currentUser && post.author && currentUser._id === post.author._id;
    const authorName = post.author ? post.author.name : 'Unknown User';
    const authorUsername = post.author ? post.author.username : 'user';
    const authorId = post.author ? post.author._id : '';

    const savedPosts = JSON.parse(localStorage.getItem('nexus_saved_posts') || '[]');
    const isSaved = savedPosts.includes(post._id);

    return `
      <article class="post-card" id="post-${post._id}" data-post-id="${post._id}">
        <header class="post-header">
          <a href="profile.html?id=${authorId}" class="post-author-info">
            <div class="story-ring-wrap" style="padding: 2px;">
              ${this.renderAvatar(post.author, 'avatar-md')}
            </div>
            <div class="post-author-details">
              <span class="post-author-name">${this.escapeHTML(authorName)}</span>
              <span class="post-meta">@${this.escapeHTML(authorUsername)} · ${this.formatRelativeTime(post.createdAt)}</span>
            </div>
          </a>

          ${isAuthor ? `
            <div class="post-menu-container">
              <button class="btn-icon" onclick="UI.togglePostMenu('${post._id}')" aria-label="Post actions">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/></svg>
              </button>
              <div class="dropdown-menu" id="menu-${post._id}">
                <button class="dropdown-item" onclick="Feed.openEditModal('${post._id}')">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                  Edit Post
                </button>
                <button class="dropdown-item danger" onclick="Feed.deletePost('${post._id}')">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                  Delete
                </button>
              </div>
            </div>
          ` : ''}
        </header>

        <div class="post-content">
          ${this.formatContent(post.content)}
        </div>

        ${(() => {
          const mediaUrl = post.media || post.image;
          if (!mediaUrl) return '';
          const isVideo = post.mediaType === 'video' || ['.mp4', '.webm', '.ogg', '.mov', '.mkv'].some(ext => mediaUrl.toLowerCase().endsWith(ext));
          const resolvedSrc = this.resolveMediaUrl(mediaUrl);

          if (isVideo) {
            return `
              <div class="post-video-container" ondblclick="UI.triggerDoubleTapHeart(event, '${post._id}')">
                <video src="${resolvedSrc}" controls playsinline preload="metadata"></video>
                <div class="heart-burst-overlay" id="heart-burst-${post._id}">
                  <svg width="90" height="90" viewBox="0 0 24 24" fill="#f43f5e"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
                </div>
              </div>
            `;
          } else {
            return `
              <div class="post-image-container" onclick="UI.openImageLightbox('${resolvedSrc}')" ondblclick="UI.triggerDoubleTapHeart(event, '${post._id}')">
                <img src="${resolvedSrc}" alt="Post attachment" loading="lazy">
                <div class="heart-burst-overlay" id="heart-burst-${post._id}">
                  <svg width="90" height="90" viewBox="0 0 24 24" fill="#f43f5e"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
                </div>
              </div>
            `;
          }
        })()}

        <footer class="post-actions">
          <div class="post-actions-left">
            <button class="action-btn like-btn ${post.isLiked ? 'liked' : ''}" onclick="Feed.toggleLike('${post._id}')" id="like-btn-${post._id}" title="Like">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
              <span class="like-count" id="like-count-${post._id}">${post.likesCount || 0}</span>
            </button>

            <button class="action-btn comment-btn" onclick="Feed.toggleComments('${post._id}')" title="Comments">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>
              <span class="comment-count" id="comment-count-${post._id}">${post.commentsCount || 0}</span>
            </button>

            <button class="action-btn share-btn" onclick="UI.sharePost('${post._id}')" title="Share link">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
            </button>
          </div>

          <button class="action-btn bookmark-btn ${isSaved ? 'saved' : ''}" onclick="Feed.toggleBookmark('${post._id}')" id="bookmark-btn-${post._id}" title="Save post">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>
          </button>
        </footer>

        <!-- Comments Section -->
        <div class="comments-section" id="comments-${post._id}">
          <div class="add-comment-box">
            ${this.renderAvatar(currentUser, 'avatar-sm')}
            <input type="text" class="comment-input" id="comment-input-${post._id}" placeholder="Add a comment..." onkeydown="if(event.key==='Enter') Feed.addComment('${post._id}')">
            <button class="btn btn-primary btn-sm" onclick="Feed.addComment('${post._id}')">Post</button>
          </div>
          <div class="comments-list" id="comments-list-${post._id}">
            <!-- Comments injected dynamically -->
          </div>
        </div>
      </article>
    `;
  },

  // Toggle Post Dropdown
  togglePostMenu(postId) {
    const menu = document.getElementById(`menu-${postId}`);
    const isShown = menu.classList.contains('show');
    document.querySelectorAll('.dropdown-menu.show').forEach((m) => m.classList.remove('show'));
    if (!isShown) {
      menu.classList.add('show');
    }
  },

  // Lightbox for Images
  openImageLightbox(imageUrl) {
    let lightbox = document.getElementById('image-lightbox');
    if (!lightbox) {
      lightbox = document.createElement('div');
      lightbox.id = 'image-lightbox';
      lightbox.className = 'modal-backdrop';
      lightbox.innerHTML = `
        <div style="position: relative; max-width: 90vw; max-height: 90vh;">
          <img id="lightbox-img" src="" style="max-width: 100%; max-height: 90vh; border-radius: 12px; object-fit: contain;">
          <button style="position: absolute; top: -14px; right: -14px; background: #fff; border: none; width: 32px; height: 32px; border-radius: 50%; cursor: pointer; font-weight: bold;" onclick="UI.closeModal('image-lightbox')">✕</button>
        </div>
      `;
      lightbox.onclick = (e) => {
        if (e.target === lightbox) UI.closeModal('image-lightbox');
      };
      document.body.appendChild(lightbox);
    }
    document.getElementById('lightbox-img').src = imageUrl;
    this.openModal('image-lightbox');
  },

  // Share Post Link
  sharePost(postId) {
    const postUrl = `${window.location.origin}/post.html?id=${postId}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(postUrl);
      this.toast('Link copied to clipboard! 📋', 'success');
    } else {
      this.toast(`Post Link: ${postUrl}`, 'info');
    }
  }
};

// ==========================================================================
// Instagram-Style Stories System
// ==========================================================================
const Stories = {
  activeStories: [
    {
      id: 'story-1',
      username: 'sarah_dev',
      name: 'Sarah Connor',
      media: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800&auto=format&fit=crop&q=80',
      caption: 'Late night coding session 💻✨ Launching our new dashboard!',
      time: '2h ago',
      seen: false
    },
    {
      id: 'story-2',
      username: 'alex_r',
      name: 'Alex Rivera',
      media: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=800&auto=format&fit=crop&q=80',
      caption: 'Testing glassmorphic UI interactions & micro-animations 🎨',
      time: '4h ago',
      seen: false
    },
    {
      id: 'story-3',
      username: 'techinsights',
      name: 'Tech Insights',
      media: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800&auto=format&fit=crop&q=80',
      caption: 'The future of Web & AI agents is here 🚀',
      time: '6h ago',
      seen: false
    }
  ],
  currentIndex: 0,
  timer: null,
  progressInterval: null,
  progress: 0,

  init() {
    this.renderTray();
    this.createViewerModal();
  },

  renderTray() {
    const tray = document.getElementById('stories-tray');
    if (!tray) return;

    const currentUser = API.getCurrentUser();
    let html = `
      <div class="story-item" onclick="Stories.openAddStoryModal()">
        <div class="story-ring-wrap your-story">
          ${UI.renderAvatar(currentUser, 'avatar-lg')}
          <div class="story-add-badge">+</div>
        </div>
        <span class="story-username">Your story</span>
      </div>
    `;

    this.activeStories.forEach((story, idx) => {
      html += `
        <div class="story-item" onclick="Stories.openViewer(${idx})">
          <div class="story-ring-wrap ${story.seen ? 'seen' : ''}">
            ${UI.renderAvatar({ name: story.name, profileImage: '' }, 'avatar-lg')}
          </div>
          <span class="story-username">${UI.escapeHTML(story.username)}</span>
        </div>
      `;
    });

    tray.innerHTML = html;
  },

  createViewerModal() {
    if (document.getElementById('story-viewer-modal')) return;

    const modal = document.createElement('div');
    modal.id = 'story-viewer-modal';
    modal.className = 'story-viewer-backdrop';
    modal.innerHTML = `
      <div class="story-viewer-card" id="story-viewer-card">
        <div class="story-progress-container" id="story-progress-container"></div>
        
        <div class="story-viewer-header">
          <div class="story-author-info">
            <div id="story-viewer-avatar"></div>
            <div>
              <span style="font-weight: 700; font-size: 14px;" id="story-viewer-name"></span>
              <span style="font-size: 12px; opacity: 0.8; margin-left: 6px;" id="story-viewer-time"></span>
            </div>
          </div>
          <button style="background: transparent; border: none; color: #fff; font-size: 20px; cursor: pointer;" onclick="Stories.closeViewer()">✕</button>
        </div>

        <div class="story-viewer-media" id="story-viewer-media"></div>
        <div class="story-viewer-caption" id="story-viewer-caption"></div>

        <div class="story-tap-area story-tap-left" onclick="Stories.prevStory()"></div>
        <div class="story-tap-area story-tap-right" onclick="Stories.nextStory()"></div>

        <div class="story-reply-footer">
          <input type="text" class="story-reply-input" placeholder="Send message..." onkeydown="if(event.key==='Enter'){UI.toast('Reply sent! 💬', 'success'); this.value='';}">
          <button class="btn btn-primary btn-sm" onclick="UI.toast('Reply sent! 💬', 'success')">Send</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
  },

  openViewer(index = 0) {
    this.currentIndex = index;
    const modal = document.getElementById('story-viewer-modal');
    if (modal) modal.classList.add('active');
    this.showStory(this.currentIndex);
  },

  closeViewer() {
    const modal = document.getElementById('story-viewer-modal');
    if (modal) modal.classList.remove('active');
    clearInterval(this.progressInterval);
    clearTimeout(this.timer);
  },

  showStory(index) {
    if (index >= this.activeStories.length) {
      this.closeViewer();
      return;
    }
    if (index < 0) {
      this.currentIndex = 0;
      return;
    }

    clearInterval(this.progressInterval);
    clearTimeout(this.timer);

    const story = this.activeStories[index];
    story.seen = true;
    this.renderTray();

    document.getElementById('story-viewer-avatar').innerHTML = UI.renderAvatar({ name: story.name }, 'avatar-xs');
    document.getElementById('story-viewer-name').innerText = story.username;
    document.getElementById('story-viewer-time').innerText = story.time;
    document.getElementById('story-viewer-caption').innerText = story.caption || '';

    const mediaContainer = document.getElementById('story-viewer-media');
    mediaContainer.innerHTML = `<img src="${story.media}" alt="Story Media">`;

    // Progress Bars
    const progressContainer = document.getElementById('story-progress-container');
    progressContainer.innerHTML = '';
    this.activeStories.forEach((s, idx) => {
      progressContainer.innerHTML += `
        <div class="story-progress-bar">
          <div class="story-progress-fill" id="story-progress-${idx}" style="width: ${idx < index ? '100%' : '0%'}"></div>
        </div>
      `;
    });

    // Animate current progress bar over 5 seconds
    this.progress = 0;
    const currentBar = document.getElementById(`story-progress-${index}`);
    this.progressInterval = setInterval(() => {
      this.progress += 2;
      if (currentBar) currentBar.style.width = `${this.progress}%`;
      if (this.progress >= 100) {
        clearInterval(this.progressInterval);
        this.nextStory();
      }
    }, 100);
  },

  nextStory() {
    this.currentIndex++;
    if (this.currentIndex < this.activeStories.length) {
      this.showStory(this.currentIndex);
    } else {
      this.closeViewer();
    }
  },

  prevStory() {
    this.currentIndex--;
    if (this.currentIndex >= 0) {
      this.showStory(this.currentIndex);
    }
  },

  openAddStoryModal() {
    if (!Auth.isAuthenticated()) {
      UI.toast('Please sign in to add your story', 'info');
      setTimeout(() => (window.location.href = 'login.html'), 1000);
      return;
    }
    UI.openModal('create-post-modal');
    UI.toast('Add a photo with caption to share your story! ✨', 'info');
  }
};

// Close dropdowns on outside click
document.addEventListener('click', (e) => {
  if (!e.target.closest('.post-menu-container')) {
    document.querySelectorAll('.dropdown-menu.show').forEach((m) => m.classList.remove('show'));
  }
});

// Initialize theme on script load
UI.initTheme();
