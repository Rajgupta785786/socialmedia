/**
 * Nexus Social Media - Feed & Post Management Logic
 */

const Feed = {
  activeTab: 'all', // 'all' (For You) or 'following'
  currentPage: 1,
  totalPages: 1,
  isLoading: false,
  selectedPostImage: null,

  async init() {
    await Auth.initNavbarUser();
    this.setupEventListeners();
    if (typeof Stories !== 'undefined') {
      Stories.init();
    }
    await this.loadFeed(1, true);
    await this.loadSuggestedUsers();
  },

  // Save / Bookmark Post Toggle
  toggleBookmark(postId) {
    let saved = JSON.parse(localStorage.getItem('nexus_saved_posts') || '[]');
    const btn = document.getElementById(`bookmark-btn-${postId}`);
    const isSaved = saved.includes(postId);

    if (isSaved) {
      saved = saved.filter((id) => id !== postId);
      if (btn) btn.classList.remove('saved');
      UI.toast('Post removed from Saved', 'info');
    } else {
      saved.push(postId);
      if (btn) btn.classList.add('saved');
      UI.toast('Post saved to your collection 🔖', 'success');
    }

    localStorage.setItem('nexus_saved_posts', JSON.stringify(saved));
  },

  setupEventListeners() {
    // Post image/video input listeners
    const imageInput = document.getElementById('post-image-input');
    if (imageInput) {
      imageInput.addEventListener('change', (e) => this.handleImageSelect(e));
    }

    const videoInput = document.getElementById('post-video-input');
    if (videoInput) {
      videoInput.addEventListener('change', (e) => this.handleImageSelect(e));
    }

    // Modal post media listeners
    const modalImageInput = document.getElementById('modal-post-image-input');
    if (modalImageInput) {
      modalImageInput.addEventListener('change', (e) => this.handleImageSelect(e));
    }

    const modalVideoInput = document.getElementById('modal-post-video-input');
    if (modalVideoInput) {
      modalVideoInput.addEventListener('change', (e) => this.handleImageSelect(e));
    }
  },

  // Switch Feed Tabs
  async switchTab(tabName) {
    if (this.activeTab === tabName) return;

    if (tabName === 'following' && !Auth.isAuthenticated()) {
      UI.toast('Please sign in to view your Following feed', 'info');
      setTimeout(() => (window.location.href = 'login.html'), 1000);
      return;
    }

    this.activeTab = tabName;
    document.querySelectorAll('.feed-tab').forEach((tab) => {
      tab.classList.toggle('active', tab.dataset.tab === tabName);
    });

    await this.loadFeed(1, true);
  },

  // Load Feed Posts
  async loadFeed(page = 1, reset = false) {
    if (this.isLoading) return;
    this.isLoading = true;

    const feedContainer = document.getElementById('feed-posts-container');
    const loadMoreBtn = document.getElementById('btn-load-more');

    if (reset) {
      feedContainer.innerHTML = `
        <div class="skeleton" style="height: 140px; margin-bottom: 20px; border-radius: var(--radius-xl);"></div>
        <div class="skeleton" style="height: 180px; margin-bottom: 20px; border-radius: var(--radius-xl);"></div>
      `;
    }

    try {
      const data = await API.posts.getAll({
        type: this.activeTab,
        page: page,
        limit: 10
      });

      this.currentPage = data.page;
      this.totalPages = data.totalPages;

      if (reset) {
        feedContainer.innerHTML = '';
      }

      if (!data.posts || data.posts.length === 0) {
        if (reset) {
          feedContainer.innerHTML = `
            <div class="empty-state">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/></svg>
              <h3>No posts to show yet</h3>
              <p>${this.activeTab === 'following' ? 'Follow more creators to see their latest updates here!' : 'Be the first to create a post and start the conversation!'}</p>
            </div>
          `;
        }
        if (loadMoreBtn) loadMoreBtn.style.display = 'none';
        return;
      }

      const currentUser = API.getCurrentUser();
      data.posts.forEach((post) => {
        feedContainer.insertAdjacentHTML('beforeend', UI.renderPostCard(post, currentUser));
      });

      if (loadMoreBtn) {
        loadMoreBtn.style.display = this.currentPage < this.totalPages ? 'block' : 'none';
      }
    } catch (error) {
      if (reset) {
        feedContainer.innerHTML = `
          <div class="empty-state">
            <p style="color: var(--danger);">Failed to load posts: ${UI.escapeHTML(error.message)}</p>
          </div>
        `;
      }
    } finally {
      this.isLoading = false;
    }
  },

  // Load More Posts
  async loadMore() {
    if (this.currentPage < this.totalPages) {
      await this.loadFeed(this.currentPage + 1, false);
    }
  },

  // Handle Post Creation Media Selection (Image or Video)
  handleImageSelect(event) {
    const file = event.target.files[0];
    const previewBox = document.getElementById('post-media-preview');
    const previewImg = document.getElementById('post-preview-img');
    const previewVid = document.getElementById('post-preview-vid');

    if (file) {
      this.selectedPostImage = file;
      const isVideo = file.type.startsWith('video/');
      const reader = new FileReader();

      reader.onload = (e) => {
        if (isVideo) {
          if (previewImg) previewImg.style.display = 'none';
          if (previewVid) {
            previewVid.src = e.target.result;
            previewVid.style.display = 'block';
          }
        } else {
          if (previewVid) {
            previewVid.pause();
            previewVid.style.display = 'none';
          }
          if (previewImg) {
            previewImg.src = e.target.result;
            previewImg.style.display = 'block';
          }
        }
        if (previewBox) previewBox.style.display = 'block';
      };
      reader.readAsDataURL(file);
    }
  },

  // Clear Attached Media
  clearPostImage() {
    this.selectedPostImage = null;
    const previewBox = document.getElementById('post-media-preview');
    const previewImg = document.getElementById('post-preview-img');
    const previewVid = document.getElementById('post-preview-vid');
    const imageInput = document.getElementById('post-image-input');
    const videoInput = document.getElementById('post-video-input');

    if (previewBox) previewBox.style.display = 'none';
    if (previewImg) { previewImg.src = ''; previewImg.style.display = 'none'; }
    if (previewVid) { previewVid.pause(); previewVid.src = ''; previewVid.style.display = 'none'; }
    if (imageInput) imageInput.value = '';
    if (videoInput) videoInput.value = '';
  },

  // Submit Create Post
  async handleCreatePost(event) {
    event.preventDefault();
    if (!Auth.isAuthenticated()) {
      UI.toast('Please sign in to publish a post', 'info');
      setTimeout(() => (window.location.href = 'login.html'), 1000);
      return;
    }

    const textarea = document.getElementById('create-post-text') || document.getElementById('modal-create-post-text');
    const content = textarea ? textarea.value.trim() : '';
    const submitBtn = document.getElementById('btn-submit-post') || event.target.querySelector('button[type="submit"]');

    if (!content && !this.selectedPostImage) {
      UI.toast('Please write something or attach a photo/video', 'error');
      return;
    }

    const formData = new FormData();
    if (content) formData.append('content', content);
    if (this.selectedPostImage) formData.append('image', this.selectedPostImage);

    try {
      submitBtn.disabled = true;
      submitBtn.innerText = 'Publishing...';

      const data = await API.posts.create(formData);
      
      UI.toast('Post published successfully! 🚀', 'success');
      textarea.value = '';
      this.clearPostImage();

      // Prepend newly created post to feed
      const feedContainer = document.getElementById('feed-posts-container');
      const currentUser = API.getCurrentUser();
      feedContainer.insertAdjacentHTML('afterbegin', UI.renderPostCard(data.post, currentUser));

      // Remove empty state if present
      const emptyState = feedContainer.querySelector('.empty-state');
      if (emptyState) emptyState.remove();

      // Close modal if triggered from modal
      UI.closeModal('create-post-modal');
    } catch (error) {
      UI.toast(error.message || 'Failed to create post', 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerText = 'Post';
    }
  },

  // Toggle Like with Instant Heart Animation
  async toggleLike(postId) {
    if (!Auth.isAuthenticated()) {
      UI.toast('Please log in to like posts', 'info');
      return;
    }

    const likeBtn = document.getElementById(`like-btn-${postId}`);
    const likeCountSpan = document.getElementById(`like-count-${postId}`);
    
    // Optimistic UI update
    const currentlyLiked = likeBtn.classList.contains('liked');
    const currentCount = parseInt(likeCountSpan.innerText) || 0;

    likeBtn.classList.toggle('liked', !currentlyLiked);
    likeCountSpan.innerText = currentlyLiked ? Math.max(0, currentCount - 1) : currentCount + 1;

    try {
      const data = await API.posts.toggleLike(postId);
      // Sync with server confirmation
      likeBtn.classList.toggle('liked', data.isLiked);
      likeCountSpan.innerText = data.likesCount;
    } catch (error) {
      // Rollback on error
      likeBtn.classList.toggle('liked', currentlyLiked);
      likeCountSpan.innerText = currentCount;
      UI.toast(error.message || 'Failed to update like', 'error');
    }
  },

  // Expand / Collapse Comments Section
  async toggleComments(postId) {
    const commentsSection = document.getElementById(`comments-${postId}`);
    const isOpen = commentsSection.classList.contains('open');

    if (isOpen) {
      commentsSection.classList.remove('open');
    } else {
      commentsSection.classList.add('open');
      await this.loadComments(postId);
    }
  },

  // Fetch comments list
  async loadComments(postId) {
    const listContainer = document.getElementById(`comments-list-${postId}`);
    listContainer.innerHTML = '<div class="skeleton" style="height: 40px; border-radius: 8px;"></div>';

    try {
      const data = await API.comments.getByPost(postId);
      listContainer.innerHTML = '';

      if (!data.comments || data.comments.length === 0) {
        listContainer.innerHTML = '<p style="font-size: 13px; color: var(--text-muted); text-align: center; padding: 8px 0;">No comments yet. Say something friendly!</p>';
        return;
      }

      const currentUser = API.getCurrentUser();
      data.comments.forEach((comment) => {
        const isAuthor = currentUser && comment.author && currentUser._id === comment.author._id;
        const authorName = comment.author ? comment.author.name : 'User';
        const authorUsername = comment.author ? comment.author.username : 'user';

        listContainer.insertAdjacentHTML(
          'beforeend',
          `
          <div class="comment-item" id="comment-${comment._id}">
            ${UI.renderAvatar(comment.author, 'avatar-xs')}
            <div class="comment-content">
              <div class="comment-header">
                <a href="profile.html?id=${comment.author?._id}" class="comment-author">${UI.escapeHTML(authorName)}</a>
                <span class="comment-time">@${UI.escapeHTML(authorUsername)} · ${UI.formatRelativeTime(comment.createdAt)}</span>
              </div>
              <div class="comment-text">${UI.formatContent(comment.content)}</div>
            </div>
            ${isAuthor ? `
              <button class="btn-delete-comment" onclick="Feed.deleteComment('${comment._id}', '${postId}')" title="Delete comment">✕</button>
            ` : ''}
          </div>
        `
        );
      });
    } catch (error) {
      listContainer.innerHTML = `<p style="font-size: 13px; color: var(--danger);">Failed to load comments</p>`;
    }
  },

  // Add Comment
  async addComment(postId) {
    if (!Auth.isAuthenticated()) {
      UI.toast('Please log in to comment', 'info');
      return;
    }

    const input = document.getElementById(`comment-input-${postId}`);
    const content = input.value.trim();

    if (!content) {
      UI.toast('Comment cannot be empty', 'error');
      return;
    }

    try {
      const data = await API.comments.create(postId, content);
      input.value = '';

      // Update comment count
      const countSpan = document.getElementById(`comment-count-${postId}`);
      if (countSpan) countSpan.innerText = data.commentsCount;

      // Reload comments list
      await this.loadComments(postId);
      UI.toast('Comment added', 'success', 2000);
    } catch (error) {
      UI.toast(error.message || 'Failed to add comment', 'error');
    }
  },

  // Delete Comment
  async deleteComment(commentId, postId) {
    if (!confirm('Are you sure you want to delete this comment?')) return;

    try {
      const data = await API.comments.delete(commentId);
      
      // Remove element
      const commentEl = document.getElementById(`comment-${commentId}`);
      if (commentEl) commentEl.remove();

      // Update comment count
      const countSpan = document.getElementById(`comment-count-${postId}`);
      if (countSpan) countSpan.innerText = data.commentsCount;

      UI.toast('Comment removed', 'info');
    } catch (error) {
      UI.toast(error.message || 'Failed to delete comment', 'error');
    }
  },

  // Delete Post
  async deletePost(postId) {
    if (!confirm('Are you sure you want to delete this post? This action cannot be undone.')) return;

    try {
      await API.posts.delete(postId);
      const postCard = document.getElementById(`post-${postId}`);
      if (postCard) {
        postCard.style.opacity = '0';
        postCard.style.transform = 'scale(0.95)';
        postCard.style.transition = 'all 0.3s ease';
        setTimeout(() => postCard.remove(), 300);
      }
      UI.toast('Post deleted successfully', 'success');
    } catch (error) {
      UI.toast(error.message || 'Failed to delete post', 'error');
    }
  },

  // Open Edit Modal
  async openEditModal(postId) {
    try {
      const data = await API.posts.getById(postId);
      const post = data.post;

      document.getElementById('edit-post-id').value = post._id;
      document.getElementById('edit-post-content').value = post.content || '';

      UI.openModal('edit-post-modal');
    } catch (error) {
      UI.toast('Could not fetch post details for editing', 'error');
    }
  },

  // Submit Edit Post
  async handleEditPost(event) {
    event.preventDefault();
    const postId = document.getElementById('edit-post-id').value;
    const content = document.getElementById('edit-post-content').value.trim();
    const submitBtn = document.getElementById('btn-save-post-edit');

    const formData = new FormData();
    formData.append('content', content);

    try {
      submitBtn.disabled = true;
      submitBtn.innerText = 'Saving...';

      const data = await API.posts.update(postId, formData);
      UI.toast('Post updated successfully!', 'success');
      UI.closeModal('edit-post-modal');

      // Update post content in DOM
      const postCard = document.getElementById(`post-${postId}`);
      if (postCard) {
        const contentEl = postCard.querySelector('.post-content');
        if (contentEl) contentEl.innerHTML = UI.formatContent(data.post.content);
      }
    } catch (error) {
      UI.toast(error.message || 'Failed to update post', 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerText = 'Save Changes';
    }
  },

  // Load Suggested Users into Right Sidebar
  async loadSuggestedUsers() {
    const listContainer = document.getElementById('suggested-users-container');
    if (!listContainer) return;

    try {
      const data = await API.users.getSuggested();
      listContainer.innerHTML = '';

      if (!data.users || data.users.length === 0) {
        listContainer.innerHTML = '<p style="font-size: 13px; color: var(--text-muted);">No new recommendations</p>';
        return;
      }

      data.users.forEach((user) => {
        listContainer.insertAdjacentHTML(
          'beforeend',
          `
          <div class="suggested-user-card" id="suggested-user-${user._id}">
            <a href="profile.html?id=${user._id}" class="suggested-user-info">
              ${UI.renderAvatar(user, 'avatar-sm')}
              <div class="suggested-user-text">
                <span class="suggested-user-name">${UI.escapeHTML(user.name)}</span>
                <span class="suggested-user-handle">@${UI.escapeHTML(user.username)}</span>
              </div>
            </a>
            <button class="btn btn-primary btn-sm" onclick="Feed.followSuggested('${user._id}')">Follow</button>
          </div>
        `
        );
      });
    } catch (error) {
      listContainer.innerHTML = '<p style="font-size: 12px; color: var(--text-muted);">Explore creators in the Explore tab</p>';
    }
  },

  // Follow from Suggested Card
  async followSuggested(userId) {
    if (!Auth.isAuthenticated()) {
      UI.toast('Please sign in to follow users', 'info');
      return;
    }

    try {
      const res = await API.users.toggleFollow(userId);
      UI.toast(res.message, 'success');
      const card = document.getElementById(`suggested-user-${userId}`);
      if (card) card.remove();
    } catch (error) {
      UI.toast(error.message || 'Failed to follow', 'error');
    }
  }
};
