/**
 * Nexus Social Media - Single Post Thread View Logic
 */

const PostDetail = {
  postId: null,
  post: null,

  async init() {
    await Auth.initNavbarUser();
    
    const urlParams = new URLSearchParams(window.location.search);
    this.postId = urlParams.get('id');

    if (!this.postId) {
      window.location.href = 'index.html';
      return;
    }

    await this.loadPost();
    await Feed.loadSuggestedUsers();
  },

  async loadPost() {
    const container = document.getElementById('post-detail-container');
    container.innerHTML = `
      <div class="skeleton" style="height: 240px; margin-bottom: 20px; border-radius: var(--radius-xl);"></div>
    `;

    try {
      const data = await API.posts.getById(this.postId);
      this.post = data.post;
      container.innerHTML = '';

      const currentUser = API.getCurrentUser();
      container.innerHTML = UI.renderPostCard(this.post, currentUser);

      // Automatically open and load the comments section for this single post view
      const commentsSection = document.getElementById(`comments-${this.postId}`);
      if (commentsSection) {
        commentsSection.classList.add('open');
        await Feed.loadComments(this.postId);
      }
    } catch (error) {
      container.innerHTML = `
        <div class="empty-state">
          <h3>Post not found</h3>
          <p>This post may have been removed or the link is invalid.</p>
          <a href="index.html" class="btn btn-primary" style="margin-top: 16px;">Back to Feed</a>
        </div>
      `;
    }
  }
};
